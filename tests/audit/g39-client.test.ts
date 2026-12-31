/**
 * Audit group 39: WorkbenchClient fixes (src/workbench/client.ts).
 * A002 recovery refuses when a loaded entry does not resolve; A007 a name match
 * does not stand in for a different .gproj; A290 refusals no longer send the
 * model to wb_stop; A003/A138 a refused launch installs nothing; A106 a failed
 * spawn is a LAUNCH_FAILED, not a process crash; A249 a mutating call cut off
 * after the request was sent is LOST; A268 diagnose finds handlers outside the
 * addons scan; A008/A252/A302 a failed install never deletes the handler folder;
 * A298 the compile-failure text names a core tool.
 * `spawn` is mocked: nothing is ever started.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { EventEmitter } from "node:events";
import { createServer, type Server, type Socket } from "node:net";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const spawnMock = vi.hoisted(() => vi.fn());
vi.mock("node:child_process", async (importOriginal) => {
  const actual = await importOriginal<typeof import("node:child_process")>();
  return { ...actual, spawn: spawnMock };
});

import type { Config } from "../../src/config.js";
import {
  WorkbenchClient,
  WorkbenchError,
  resolveLoadedProjectGproj,
} from "../../src/workbench/client.js";
import {
  decodeInt32LE,
  decodePascalString,
  encodePascalString,
} from "../../src/workbench/protocol.js";

async function closedPort(): Promise<number> {
  const server = createServer();
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", () => r()));
  const addr = server.address();
  const port = addr && typeof addr !== "string" ? addr.port : 0;
  await new Promise<void>((r) => server.close(() => r()));
  return port;
}

/** NET API mock: `reply(apiFunc)` returns a JSON payload, or null to close with no data. */
function mockServer(reply: (apiFunc: string) => unknown | null): {
  port: number;
  close: () => Promise<void>;
} {
  const server: Server = createServer((socket: Socket) => {
    const chunks: Buffer[] = [];
    socket.on("error", () => {});
    socket.on("data", (c) => chunks.push(c));
    socket.on("end", () => {
      const buf = Buffer.concat(chunks);
      let offset = decodeInt32LE(buf, 0).bytesRead;
      offset += decodePascalString(buf, offset).bytesRead;
      offset += decodePascalString(buf, offset).bytesRead;
      const { APIFunc } = JSON.parse(decodePascalString(buf, offset).value) as { APIFunc: string };
      const r = reply(APIFunc);
      if (r === null) {
        socket.end();
        return;
      }
      socket.end(
        Buffer.concat([encodePascalString("Ok"), encodePascalString(JSON.stringify(r))]),
      );
    });
  });
  server.listen(0);
  const addr = server.address();
  const port = addr && typeof addr !== "string" ? addr.port : 0;
  return { port, close: () => new Promise((r) => server.close(() => r())) };
}

function makeAddon(dir: string, name: string): string {
  mkdirSync(join(dir, name), { recursive: true });
  const gproj = join(dir, name, `${name}.gproj`);
  writeFileSync(gproj, "GameProject {}");
  return gproj;
}

const handlerDir = (mod: string) => join(mod, "Scripts", "WorkbenchGame", "EnfusionMCP");

let root: string;
let addons: string;
let config: Config;

beforeEach(() => {
  spawnMock.mockReset();
  root = mkdtempSync(join(tmpdir(), "emcp-g39-"));
  addons = join(root, "addons");
  mkdirSync(addons, { recursive: true });
  const tools = join(root, "tools");
  mkdirSync(join(tools, "Workbench"), { recursive: true });
  writeFileSync(join(tools, "Workbench", "ArmaReforgerWorkbenchSteamDiag.exe"), "");
  config = {
    workbenchPath: tools,
    projectPath: addons,
    gamePath: join(root, "absent-game"),
    leasePath: join(root, "state", "workbench.lease.json"),
    noAutolaunchPath: join(root, "state", "no-autolaunch"),
  } as unknown as Config;
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

describe("A002: open-project resolution with an unresolved entry", () => {
  it("refuses one resolved addon beside an entry that resolves to nothing", () => {
    makeAddon(addons, "SomeLib");
    const r = resolveLoadedProjectGproj(
      { "Loaded Projects": ["ArmaReforger", "SomeLib", "MyMod"] },
      addons,
    );
    expect(r.gproj).toBeNull();
    expect(r.candidates).toHaveLength(1);
    expect(r.unresolved).toEqual(["MyMod"]);
  });

  it("accepts the open project beside a Workshop dependency kept outside projectPath", () => {
    const gproj = makeAddon(addons, "MyMod");
    writeFileSync(
      gproj,
      'GameProject {\n ID "MyMod"\n GUID "1111222233334444"\n Dependencies {\n  "58D0FB3206B6F859" "AAAABBBBCCCCDDDD"\n }\n}\n',
    );
    const r = resolveLoadedProjectGproj(
      { "Loaded Projects": ["ArmaReforger", "SomeWorkshopMod", "MyMod"] },
      addons,
    );
    expect(r.gproj).toBe(gproj);
    expect(r.unresolved).toEqual(["SomeWorkshopMod"]);
  });

  it("refuses when the resolved addon declares fewer dependencies than there are unresolved entries", () => {
    const lib = makeAddon(addons, "SomeLib");
    writeFileSync(
      lib,
      'GameProject {\n ID "SomeLib"\n Dependencies {\n  "58D0FB3206B6F859" "AAAABBBBCCCCDDDD"\n }\n}\n',
    );
    // Open project MyMod (outside projectPath) -> SomeLib -> LibDep: two unresolved, one dependency.
    const r = resolveLoadedProjectGproj(
      { "Loaded Projects": ["ArmaReforger", "LibDep", "SomeLib", "MyMod"] },
      addons,
    );
    expect(r.gproj).toBeNull();
  });

  it("still resolves the live-verified [base game, open project] shape", () => {
    const gproj = makeAddon(addons, "OpenMod");
    const r = resolveLoadedProjectGproj({ "Loaded Projects": ["ArmaReforger", "OpenMod"] }, addons);
    expect(r.gproj).toBe(gproj);
    expect(r.unresolved).toEqual([]);
  });
});

describe("A007 / A290: openProjectMatch and the LAUNCH_MISMATCH text", () => {
  it("a same-named project at another path is not 'loaded'; the refusal does not name wb_stop", async () => {
    const open = makeAddon(addons, "MyMod");
    const other = makeAddon(join(root, "dev"), "MyMod");
    const wb = mockServer(() => ({ "Loaded Projects": ["ArmaReforger", "MyMod"] }));
    try {
      const client = new WorkbenchClient("127.0.0.1", wb.port, config);
      expect((await client.openProjectMatch(open)).match).toBe("loaded");
      expect((await client.openProjectMatch(other)).match).toBe("other");
      const err = await client.assertProjectLoaded(other).catch((e: unknown) => e);
      expect((err as WorkbenchError).code).toBe("LAUNCH_MISMATCH");
      expect((err as WorkbenchError).message).toContain("by hand");
      expect((err as WorkbenchError).message).not.toMatch(/\(wb_stop, or close it\)/);
    } finally {
      await wb.close();
    }
  });
});

describe("A003 / A138: a refused launch installs nothing", () => {
  it("refuses beside a running Workbench before any handler is copied", async () => {
    const gproj = makeAddon(addons, "ModA");
    const client = new WorkbenchClient("127.0.0.1", await closedPort(), config);
    client.workbenchPids = () => [4242];
    const err = await client.ensureRunning(gproj).catch((e: unknown) => e);
    expect((err as WorkbenchError).code).toBe("LAUNCH_FAILED");
    expect((err as WorkbenchError).message).toContain("pid 4242");
    expect(existsSync(handlerDir(join(addons, "ModA")))).toBe(false);
    expect(spawnMock).not.toHaveBeenCalled();
  });

  it("refuses a .gproj that does not exist and creates no folder", async () => {
    const missing = join(root, "nowhere", "Typo", "Typo.gproj");
    const client = new WorkbenchClient("127.0.0.1", await closedPort(), config);
    client.workbenchPids = () => [];
    const err = await client.ensureRunning(missing).catch((e: unknown) => e);
    expect((err as WorkbenchError).code).toBe("LAUNCH_FAILED");
    expect((err as WorkbenchError).message).toContain("not found");
    expect(existsSync(join(root, "nowhere"))).toBe(false);
    expect(spawnMock).not.toHaveBeenCalled();
  });
});

describe("A106 / A004: a failed spawn", () => {
  it("is a LAUNCH_FAILED, not an unhandled 'error' event", async () => {
    spawnMock.mockImplementation(() => {
      const proc = Object.assign(new EventEmitter(), { pid: undefined, unref: () => {} });
      process.nextTick(() =>
        proc.emit("error", Object.assign(new Error("spawn EACCES"), { code: "EACCES" })),
      );
      return proc;
    });
    const gproj = makeAddon(addons, "ModA");
    const client = new WorkbenchClient("127.0.0.1", await closedPort(), config);
    client.workbenchPids = () => [];
    const err = await client.ensureRunning(gproj).catch((e: unknown) => e);
    expect(spawnMock).toHaveBeenCalledTimes(1);
    expect(err).toBeInstanceOf(WorkbenchError);
    expect((err as WorkbenchError).code).toBe("LAUNCH_FAILED");
    expect((err as WorkbenchError).message).toContain("EACCES");
  }, 20_000);
});

describe("A249: a connection closed with no answer after the request was sent", () => {
  it("is LOST for a mutating call and PROTOCOL_ERROR for a read-only one", async () => {
    const wb = mockServer(() => null);
    try {
      const client = new WorkbenchClient("127.0.0.1", wb.port);
      const mut = await client
        .call("EMCP_WB_Something", {}, { skipAutoLaunch: true, access: "mutate" })
        .catch((e: unknown) => e);
      expect((mut as WorkbenchError).code).toBe("LOST");
      expect((mut as WorkbenchError).connectionDropped).toBe(true);
      const read = await client
        .call("EMCP_WB_Something", {}, { skipAutoLaunch: true, access: "read" })
        .catch((e: unknown) => e);
      expect((read as WorkbenchError).code).toBe("PROTOCOL_ERROR");
    } finally {
      await wb.close();
    }
  });
});

describe("A010: a failure records whether the connect got through", () => {
  it("is false for a port that never opened, even when the timer fires before the refusal", async () => {
    const port = await closedPort();
    const client = new WorkbenchClient("127.0.0.1", port);
    client.refusalRetryDelaysMs = [];
    for (const timeout of [1, 3000]) {
      const err = await client
        .call("EMCP_WB_Ping", {}, { skipAutoLaunch: true, access: "read", timeout })
        .catch((e: unknown) => e);
      expect(err).toBeInstanceOf(WorkbenchError);
      expect(["CONNECTION_REFUSED", "TIMEOUT"]).toContain((err as WorkbenchError).code);
      expect((err as WorkbenchError).connected).toBe(false);
    }
  });

  it("is true when the port accepted the connection but gave no answer", async () => {
    const wb = mockServer(() => null);
    try {
      const client = new WorkbenchClient("127.0.0.1", wb.port);
      const err = await client
        .call("EMCP_WB_Ping", {}, { skipAutoLaunch: true, access: "read" })
        .catch((e: unknown) => e);
      expect((err as WorkbenchError).code).toBe("PROTOCOL_ERROR");
      expect((err as WorkbenchError).connected).toBe(true);
    } finally {
      await wb.close();
    }
  });
});

describe("A268: diagnose finds handlers outside the addons scan", () => {
  it("checks projectPath itself", async () => {
    mkdirSync(handlerDir(addons), { recursive: true });
    writeFileSync(join(handlerDir(addons), "EMCP_WB_Ping.c"), "//");
    const client = new WorkbenchClient("127.0.0.1", await closedPort(), config);
    const r = await client.diagnose();
    expect(r.installedMods.map((m) => m.modDir)).toContain(addons);
  });

  it("checks the project the lease records (a launch outside projectPath)", async () => {
    const outside = makeAddon(join(root, "elsewhere"), "Far");
    const noExe = { ...config, workbenchPath: join(root, "no-tools") } as Config;
    const client = new WorkbenchClient("127.0.0.1", await closedPort(), noExe);
    client.workbenchPids = () => [];
    // An exe path that passes the lookup; the mocked spawn fails, so the launch
    // stops after the handler install (the exe check runs before it, A003/A138).
    (client as unknown as { findWorkbenchExe: () => string | null }).findWorkbenchExe = () =>
      join(root, "absent", "ArmaReforgerWorkbenchSteamDiag.exe");
    spawnMock.mockImplementation(() => {
      const proc = Object.assign(new EventEmitter(), { pid: undefined, unref: () => {} });
      process.nextTick(() =>
        proc.emit("error", Object.assign(new Error("spawn ENOENT"), { code: "ENOENT" })),
      );
      return proc;
    });
    const err = await client.ensureRunning(outside).catch((e: unknown) => e);
    expect((err as WorkbenchError).message).toContain("could not be started");
    const r = await client.diagnose();
    expect(r.installedMods.map((m) => m.modDir)).toContain(join(root, "elsewhere", "Far"));
  });
});

describe("A008 / A252 / A302: a failed handler install", () => {
  it("keeps the existing folder and its other files, and leaves no staged files", () => {
    const mod = join(root, "Mod");
    const dir = handlerDir(mod);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "MyNotes.txt"), "mine");
    writeFileSync(join(dir, "EMCP_WB_GetState.c"), "// older build");
    // A directory where a handler file goes: replacing it fails.
    mkdirSync(join(dir, "EMCP_WB_Ping.c"));
    const client = new WorkbenchClient("127.0.0.1", 1);
    let err: unknown;
    try {
      (
        client as unknown as { installHandlerScripts(d: string, f?: boolean): void }
      ).installHandlerScripts(mod, true);
    } catch (e) {
      err = e;
    }
    expect(err).toBeInstanceOf(WorkbenchError);
    expect(existsSync(join(dir, "MyNotes.txt"))).toBe(true);
    expect(readdirSync(dir).filter((f) => f.endsWith(".emcp-tmp"))).toEqual([]);
  });
});

describe("A298 / A290: hint texts name tools that do what they say", () => {
  it("client.ts no longer points at wb_reload or at wb_stop to close Workbench", () => {
    const here = dirname(fileURLToPath(import.meta.url));
    const src = readFileSync(join(here, "..", "..", "src", "workbench", "client.ts"), "utf-8");
    expect(src).not.toContain("(wb_reload,");
    expect(src).not.toContain("with wb_stop");
    expect(src).not.toContain("(wb_stop, or close it)");
  });
});
