/**
 * wb_launch under the plan 5.1 guards: no project means a refusal (never a
 * guessed addon), an explicit project works while the no-autolaunch marker
 * exists, and the Workbench lease is honoured.
 *
 * workbenchPath is a directory that does not exist and the port is closed,
 * so every launch that gets past the guards fails at "Cannot find ...exe"
 * without spawning anything. Tests that need the install stub the exe lookup
 * with a path that does not exist, so the spawn fails with ENOENT.
 */
import { describe, it, expect, afterEach, vi } from "vitest";
import { createServer } from "node:net";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { Config } from "../../src/config.js";
import { WorkbenchClient } from "../../src/workbench/client.js";
import { readLease } from "../../src/workbench/lease.js";
import {
  decodeInt32LE,
  decodePascalString,
  encodePascalString,
} from "../../src/workbench/protocol.js";
import {
  RECORD_KIND,
  RECORD_SUFFIX,
  recordText,
  scratchDir,
  sha256,
} from "../../src/settings/ini-edit.js";
import { registerWbLaunch } from "../../src/tools/wb-launch.js";
import { textOf, type ToolHandler } from "./_tool-harness.js";

/** registerWbLaunch registers two tools; capture the one named `name`. */
function captureNamed(register: (server: McpServer) => void, name: string): ToolHandler {
  const handlers = new Map<string, ToolHandler>();
  const fake = {
    registerTool: (toolName: string, _def: unknown, h: ToolHandler) => {
      handlers.set(toolName, h);
    },
  } as unknown as McpServer;
  register(fake);
  const handler = handlers.get(name);
  if (!handler) throw new Error(`register() did not register ${name}`);
  return handler;
}

async function closedPort(): Promise<number> {
  const server = createServer();
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", () => r()));
  const addr = server.address();
  const port = addr && typeof addr !== "string" ? addr.port : 0;
  await new Promise<void>((r) => server.close(() => r()));
  return port;
}

interface Setup {
  root: string;
  addons: string;
  leasePath: string;
  markerPath: string;
  config: Config;
  client: WorkbenchClient;
  launch: ToolHandler;
}

async function setup(overrides: Partial<Config> = {}): Promise<Setup> {
  const root = mkdtempSync(join(tmpdir(), "emcp-wblaunch-"));
  const addons = join(root, "addons");
  mkdirSync(addons, { recursive: true });
  const leasePath = join(root, "state", "workbench.lease.json");
  const markerPath = join(root, "state", "no-autolaunch");
  const config = {
    workbenchPath: join(root, "absent-tools"),
    projectPath: addons,
    gamePath: join(root, "absent-game"),
    workbenchHost: "127.0.0.1",
    workbenchPort: await closedPort(),
    leasePath,
    noAutolaunchPath: markerPath,
    ...overrides,
  } as unknown as Config;
  const client = new WorkbenchClient(config.workbenchHost, config.workbenchPort, config);
  // No running Workbench: without this the launch consults this machine's real
  // tasklist and refuses as "already running" while a Workbench is open (A003).
  client.workbenchPids = () => [];
  const launch = captureNamed((s) => registerWbLaunch(s, config, client), "wb_launch");
  return { root, addons, leasePath, markerPath, config, client, launch };
}

function makeAddon(addons: string, name: string): string {
  mkdirSync(join(addons, name), { recursive: true });
  const gproj = join(addons, name, `${name}.gproj`);
  writeFileSync(gproj, "GameProject {}");
  return gproj;
}

function handlerDir(modDir: string): string {
  return join(modDir, "Scripts", "WorkbenchGame", "EnfusionMCP");
}

/**
 * Let a launch get past the exe lookup (which runs before any handler is
 * copied, A003/A138) to the install and the spawn. The exe named here does not
 * exist, so the spawn fails with ENOENT and nothing runs.
 */
function pastExeCheck(s: Setup): void {
  (s.client as unknown as { findWorkbenchExe: () => string | null }).findWorkbenchExe = () =>
    join(s.root, "absent", "ArmaReforgerWorkbenchSteamDiag.exe");
}

describe("wb_launch", () => {
  let s: Setup;

  afterEach(() => {
    rmSync(s.root, { recursive: true, force: true });
  });

  it("refuses without gprojPath and without defaultMod, and installs nothing", async () => {
    s = await setup();
    makeAddon(s.addons, "OnlyAddon");

    const r = await s.launch({});
    expect(r.isError).toBe(true);
    expect(textOf(r)).toContain("Launch Refused — no project given");
    expect(textOf(r)).toContain("gprojPath");
    expect(existsSync(handlerDir(join(s.addons, "OnlyAddon")))).toBe(false);
    expect(existsSync(s.leasePath)).toBe(false);
  });

  it("refuses when defaultMod names an addon without a .gproj", async () => {
    s = await setup();
    mkdirSync(join(s.addons, "Empty"), { recursive: true });
    s.config.defaultMod = "Empty";

    const r = await s.launch({});
    expect(r.isError).toBe(true);
    expect(textOf(r)).toContain('default mod "Empty" has no .gproj');
  });

  it("uses the defaultMod project when gprojPath is omitted", async () => {
    s = await setup();
    const gproj = makeAddon(s.addons, "ModA");
    s.config.defaultMod = "ModA";

    const r = await s.launch({});
    expect(r.isError).toBe(true);
    expect(textOf(r)).toContain("Launch Failed");
    expect(textOf(r)).toContain("Cannot find");
    expect(readLease(s.leasePath)!.project).toBe(resolve(gproj));
  });

  it("launches an explicit project while the no-autolaunch marker exists", async () => {
    s = await setup();
    const gproj = makeAddon(s.addons, "ModA");
    mkdirSync(join(s.root, "state"), { recursive: true });
    writeFileSync(s.markerPath, "");
    pastExeCheck(s);

    const r = await s.launch({ gprojPath: gproj });
    expect(textOf(r)).toContain("could not be started");
    expect(textOf(r)).not.toContain("Launch Refused");
    expect(existsSync(handlerDir(join(s.addons, "ModA")))).toBe(true);
  });

  it("installs nothing when the Workbench exe cannot be found", async () => {
    s = await setup();
    const gproj = makeAddon(s.addons, "ModA");

    const r = await s.launch({ gprojPath: gproj });
    expect(r.isError).toBe(true);
    expect(textOf(r)).toContain("Cannot find");
    expect(existsSync(handlerDir(join(s.addons, "ModA")))).toBe(false);
  });

  it("refuses an explicit project while another session holds the lease", async () => {
    s = await setup();
    const gproj = makeAddon(s.addons, "ModA");
    s.config.defaultMod = "Previous";
    const iso = new Date().toISOString();
    mkdirSync(join(s.root, "state"), { recursive: true });
    writeFileSync(
      s.leasePath,
      JSON.stringify({
        session: "other",
        purpose: "live-session",
        started_at: iso,
        heartbeat_at: iso,
        wb_pid: null,
        project: null,
      }),
    );

    const r = await s.launch({ gprojPath: gproj });
    expect(r.isError).toBe(true);
    expect(textOf(r)).toContain("Workbench lease held by another session");
    expect(textOf(r)).toContain("other (live-session");
    expect(existsSync(handlerDir(join(s.addons, "ModA")))).toBe(false);
    expect(s.config.defaultMod).toBe("Previous");
    expect(readLease(s.leasePath)!.session).toBe("other");
  });

  it("takes over a stale lease left by a dead session instead of refusing", async () => {
    s = await setup();
    const gproj = makeAddon(s.addons, "ModA");
    // Heartbeat 16 hours old and no recorded Workbench pid: stale by the plan's rule.
    const old = new Date(Date.now() - 16 * 3_600_000).toISOString();
    mkdirSync(join(s.root, "state"), { recursive: true });
    writeFileSync(
      s.leasePath,
      JSON.stringify({
        session: "registered:dead-session",
        purpose: "registered-server",
        started_at: old,
        heartbeat_at: old,
        wb_pid: null,
        project: null,
      }),
    );
    pastExeCheck(s);

    const r = await s.launch({ gprojPath: gproj });
    expect(textOf(r)).not.toContain("Launch Refused");
    // The launch went on to the (absent) Workbench exe: the lease did not stop it.
    expect(textOf(r)).toContain("could not be started");
    expect(existsSync(handlerDir(join(s.addons, "ModA")))).toBe(true);
    const now = readLease(s.leasePath)!;
    expect(now.session).not.toBe("registered:dead-session");
    expect(now.project).toBe(resolve(gproj));
  });
});

describe("wb_launch forceSettings (A139)", () => {
  let s: Setup;

  afterEach(() => {
    vi.unstubAllEnvs();
    rmSync(s.root, { recursive: true, force: true });
  });

  /** Runs wb_launch with `forceSettings`; answers what ensureRunning was given. */
  async function launchWith(forceSettings: string) {
    const gproj = makeAddon(s.addons, "ModA");
    const options: unknown[] = [];
    s.client.ensureRunning = async (_gproj, o) => {
      options.push(o);
    };
    return { r: await s.launch({ gprojPath: gproj, forceSettings }), options };
  }

  /** A scratch folder under the test root with one ini and, on request, its record. */
  async function scratchIni(withRecord: boolean): Promise<string> {
    s = await setup();
    const artifacts = join(s.root, "artifacts");
    vi.stubEnv("ENFUSION_ARTIFACTS_DIR", artifacts);
    mkdirSync(scratchDir(artifacts), { recursive: true });
    const ini = join(scratchDir(artifacts), "dev.ini");
    writeFileSync(ini, "[General]\n");
    if (withRecord) {
      const record = recordText({
        kind: RECORD_KIND,
        file: "dev.ini",
        sha256: sha256("[General]\n"),
        created: "",
        from: "profile",
      });
      writeFileSync(ini + RECORD_SUFFIX, record);
    }
    return ini;
  }

  it("refuses a settings file outside the scratch folder and launches nothing", async () => {
    await scratchIni(true);
    const own = join(s.root, "own-settings.ini");
    writeFileSync(own, "[General]\n");
    const { r, options } = await launchWith(own);
    expect(r.isError).toBe(true);
    expect(textOf(r)).toContain("forceSettings is not a wb_settings scratch ini");
    expect(options).toEqual([]);
  });

  it("refuses an ini in the scratch folder that wb_settings has no record of", async () => {
    const { r, options } = await launchWith(await scratchIni(false));
    expect(r.isError).toBe(true);
    expect(textOf(r)).toContain("no wb_settings record");
    expect(options).toEqual([]);
  });

  it("passes the absolute path of a recorded scratch ini, given by name", async () => {
    const ini = await scratchIni(true);
    const { r, options } = await launchWith("dev");
    expect(r.isError).toBeUndefined();
    expect(options).toEqual([{ forceSettings: ini, requireProject: true }]);
  });
});

// ── A Workbench that already answers (total audit live-client-02, -04) ─────────

type Reply = { json: unknown } | { status: string };

/** Mock NET API: `handler` answers each API function; the requests are recorded. */
function mockWorkbench(handler: (apiFunc: string) => Reply): {
  port: number;
  requests: string[];
  close: () => Promise<void>;
} {
  const requests: string[] = [];
  const server = createServer((socket) => {
    const chunks: Buffer[] = [];
    socket.on("error", () => {});
    socket.on("data", (c) => chunks.push(c));
    socket.on("end", () => {
      const buf = Buffer.concat(chunks);
      let offset = decodeInt32LE(buf, 0).bytesRead;
      offset += decodePascalString(buf, offset).bytesRead;
      offset += decodePascalString(buf, offset).bytesRead;
      const { APIFunc } = JSON.parse(decodePascalString(buf, offset).value) as { APIFunc: string };
      requests.push(APIFunc);
      const reply = handler(APIFunc);
      socket.end(
        "status" in reply
          ? encodePascalString(reply.status)
          : Buffer.concat([encodePascalString("Ok"), encodePascalString(JSON.stringify(reply.json))]),
      );
    });
  });
  server.listen(0);
  const addr = server.address();
  const port = addr && typeof addr !== "string" ? addr.port : 0;
  return { port, requests, close: () => new Promise((r) => server.close(() => r())) };
}

describe("wb_launch against a running Workbench", () => {
  let s: Setup;
  let wb: ReturnType<typeof mockWorkbench> | undefined;

  afterEach(async () => {
    if (wb) await wb.close();
    wb = undefined;
    rmSync(s.root, { recursive: true, force: true });
  });

  /** A Workbench with `open` loaded; Ping answers once handlers exist in `handlersIn`. */
  async function running(open: string, handlersIn?: () => string): Promise<void> {
    wb = mockWorkbench((apiFunc) => {
      if (apiFunc === "GetLoadedProjects") return { json: { "Loaded Projects": ["ArmaReforger", open] } };
      if (handlersIn && !existsSync(join(handlerDir(handlersIn()), "EMCP_WB_Ping.c"))) {
        return { status: "Undefined API func" };
      }
      return { json: { status: "ok", mode: "edit" } };
    });
    s = await setup({ workbenchPort: wb.port } as Partial<Config>);
  }

  it("live-client-04: refuses a gprojPath the running Workbench does not have open", async () => {
    await running("ModB");
    const gproj = makeAddon(s.addons, "ModA");
    makeAddon(s.addons, "ModB");
    mkdirSync(join(s.addons, "ModA", "worlds"), { recursive: true });
    writeFileSync(join(s.addons, "ModA", "worlds", "Only.ent"), "");
    s.config.defaultMod = "ModB";

    const r = await s.launch({ gprojPath: gproj });
    expect(r.isError).toBe(true);
    expect(textOf(r)).toContain("Launch Refused — Workbench has another project open");
    expect(textOf(r)).not.toContain("Already Running");
    expect(s.config.defaultMod).toBe("ModB");
    expect(wb!.requests).not.toContain("EMCP_WB_EditorControl");
    expect(existsSync(handlerDir(join(s.addons, "ModA")))).toBe(false);
  });

  it("answers Already Running and adopts the addon when the gprojPath is the open project", async () => {
    await running("ModA");
    const gproj = makeAddon(s.addons, "ModA");

    const r = await s.launch({ gprojPath: gproj });
    expect(r.isError).toBeUndefined();
    expect(textOf(r)).toContain("Workbench Already Running");
    expect(s.config.defaultMod).toBe("ModA");
  });

  it("does not auto-open the default mod's world in a Workbench running another project", async () => {
    await running("ModB");
    makeAddon(s.addons, "ModA");
    makeAddon(s.addons, "ModB");
    mkdirSync(join(s.addons, "ModA", "worlds"), { recursive: true });
    writeFileSync(join(s.addons, "ModA", "worlds", "Only.ent"), "");
    s.config.defaultMod = "ModA";

    const r = await s.launch({});
    expect(textOf(r)).toContain("Workbench Already Running");
    expect(wb!.requests).not.toContain("EMCP_WB_EditorControl");
  });

  /** A running Workbench with ModA, whose only world is worlds/Only.ent, and a given World state. */
  async function runningWithState(state: Record<string, unknown>) {
    wb = mockWorkbench((apiFunc) => {
      if (apiFunc === "GetLoadedProjects") return { json: { "Loaded Projects": ["ArmaReforger", "ModA"] } };
      if (apiFunc === "EMCP_WB_World") return { json: state };
      return { json: { status: "ok", mode: "edit" } };
    });
    s = await setup({ workbenchPort: wb.port } as Partial<Config>);
    const gproj = makeAddon(s.addons, "ModA");
    mkdirSync(join(s.addons, "ModA", "worlds"), { recursive: true });
    writeFileSync(join(s.addons, "ModA", "worlds", "Only.ent"), "");
    return s.launch({ gprojPath: gproj });
  }

  it("A047: leaves an open world alone instead of opening the mod's only world", async () => {
    const r = await runningWithState({ status: "ok", mode: "edit", worldPath: "worlds/Mine.ent" });
    expect(r.isError).toBeUndefined();
    expect(textOf(r)).toContain("already has a world open (**worlds/Mine.ent**) — left it alone");
    expect(wb!.requests).not.toContain("EMCP_WB_EditorControl");
  });

  it("A047: leaves a prefab open for editing alone although it has no world path", async () => {
    const r = await runningWithState({ status: "ok", mode: "prefab", worldPath: "" });
    expect(r.isError).toBeUndefined();
    expect(textOf(r)).toContain("prefab edit mode");
    expect(wb!.requests).not.toContain("EMCP_WB_EditorControl");
  });

  it("A047: opens nothing when the open world cannot be read", async () => {
    const r = await runningWithState({ status: "error", message: "boom" });
    expect(textOf(r)).toContain("Could not read the open world");
    expect(wb!.requests).not.toContain("EMCP_WB_EditorControl");
  });

  it("A047: opens the mod's only world when State answers NO_WORLD", async () => {
    const r = await runningWithState({
      status: "refused",
      code: "NO_WORLD",
      mode: "edit",
      worldPath: "",
    });
    expect(textOf(r)).toContain("Opening world **worlds/Only.ent**");
    expect(wb!.requests).toContain("EMCP_WB_EditorControl");
  });

  it("live-client-02: a Workbench without handlers gets them in its open project, no second launch", async () => {
    let modDir = "";
    await running("ModA", () => modDir);
    const gproj = makeAddon(s.addons, "ModA");
    modDir = join(s.addons, "ModA");

    const r = await s.launch({ gprojPath: gproj });
    expect(textOf(r)).toContain("Workbench Already Running");
    expect(textOf(r)).toContain("No second Workbench was started");
    expect(textOf(r)).not.toContain("Cannot find");
    expect(existsSync(join(handlerDir(modDir), "EMCP_WB_Ping.c"))).toBe(true);
  }, 20_000);

  it("live-client-02: a Workbench without handlers and another project open is refused", async () => {
    await running("ModB", () => join(s.addons, "ModB"));
    const gproj = makeAddon(s.addons, "ModA");
    makeAddon(s.addons, "ModB");

    const r = await s.launch({ gprojPath: gproj });
    expect(r.isError).toBe(true);
    expect(textOf(r)).toContain("Launch Refused — Workbench has another project open");
    expect(textOf(r)).not.toContain("Cannot find");
    expect(existsSync(handlerDir(join(s.addons, "ModA")))).toBe(false);
    expect(existsSync(handlerDir(join(s.addons, "ModB")))).toBe(false);
  });

  it("DEC-116: a running Workbench with stale handlers is reported as such, not as usable", async () => {
    for (const withWorld of [false, true]) {
      wb = mockWorkbench((apiFunc) => {
        if (apiFunc === "GetLoadedProjects") return { json: { "Loaded Projects": ["ArmaReforger", "ModA"] } };
        if (apiFunc === "EMCP_WB_Ping") return { json: { status: "ok", buildStamp: "0".repeat(40) } };
        return { json: { status: "ok" } };
      });
      s = await setup({ workbenchPort: wb.port } as Partial<Config>);
      const gproj = makeAddon(s.addons, "ModA");
      mkdirSync(join(s.addons, "ModA", "worlds"), { recursive: true });
      writeFileSync(join(s.addons, "ModA", "worlds", "Only.ent"), "");
      s.config.defaultMod = "Previous";

      const r = await s.launch({ gprojPath: gproj, ...(withWorld ? { world: "worlds/Only.ent" } : {}) });
      expect(r.isError).toBe(true);
      expect(textOf(r)).toContain("Workbench Running With Stale Handlers");
      expect(textOf(r)).toContain("STAMP_MISMATCH");
      expect(textOf(r)).not.toContain("Already Running");
      expect(textOf(r)).not.toContain("Launch Failed");
      expect(s.config.defaultMod).toBe("Previous");
      expect(wb.requests).not.toContain("EMCP_WB_EditorControl");
      await wb.close();
      wb = undefined;
      rmSync(s.root, { recursive: true, force: true });
    }
    s = await setup();
  });

  it("DEC-116: a launch that ends on a stale-handler Workbench is not reported Ready", async () => {
    s = await setup();
    const gproj = makeAddon(s.addons, "ModA");
    s.client.ensureRunning = async () => {
      s.client.lastBuildCheck = {
        status: "mismatch",
        stamp: "0".repeat(40),
        bundle: "abc",
        warning: "the loaded handlers differ",
      };
      s.client.lastLaunchNotes = ["Dependency ModZ was not found"];
    };
    const r = await s.launch({ gprojPath: gproj });
    expect(r.isError).toBe(true);
    expect(textOf(r)).toContain("Workbench Running With Stale Handlers");
    expect(textOf(r)).not.toContain("Workbench Ready");
    // The launch's own notes are still reported on this path.
    expect(textOf(r)).toContain("Dependency ModZ was not found");
    expect(s.config.defaultMod).toBeUndefined();
  });

  it("live-client-02: a Workbench giving an unusable Ping answer is refused, not launched beside", async () => {
    wb = mockWorkbench(() => ({ status: "Some engine error" }));
    s = await setup({ workbenchPort: wb.port } as Partial<Config>);
    const gproj = makeAddon(s.addons, "ModA");

    const r = await s.launch({ gprojPath: gproj });
    expect(r.isError).toBe(true);
    expect(textOf(r)).toContain("Workbench is running but not answering");
    expect(existsSync(handlerDir(join(s.addons, "ModA")))).toBe(false);
  });
});
