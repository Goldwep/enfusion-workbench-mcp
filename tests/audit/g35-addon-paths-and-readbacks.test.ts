import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { Config } from "../../src/config.js";
import type { WorkbenchClient } from "../../src/workbench/client.js";
import { readNativeReadiness, runScripts, type ScriptsClient } from "../../src/tools/wb-scripts.js";
import { registerWbShape } from "../../src/tools/wb-shape.js";
import { toResourcePath } from "../../src/tools/wb-validate.js";
import { registerWbWorldTools } from "../../src/tools/wb-world-tools.js";
import { runWorld, type WorldClient } from "../../src/tools/wb-world.js";
import { registerWorkshopInfo } from "../../src/tools/workshop-info.js";

type Handler = (args: Record<string, unknown>) => Promise<{
  content: Array<{ type: string; text: string }>;
  isError?: boolean;
}>;

function capture(register: (s: McpServer) => void): Handler {
  let h: Handler | undefined;
  const server = {
    registerTool: (_n: string, _d: unknown, fn: Handler) => {
      h = fn;
    },
  } as unknown as McpServer;
  register(server);
  return h!;
}

let base: string;
beforeEach(() => {
  base = mkdtempSync(join(tmpdir(), "g35-"));
});
afterEach(() => rmSync(base, { recursive: true, force: true }));

function put(rel: string, body: string | Buffer): string {
  const p = join(base, rel);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, body);
  return p;
}

const gproj = (id: string) => `GameProject {\r\n ID "${id}"\r\n GUID "0123456789ABCDEF"\r\n}\r\n`;

const noCall = {
  async call() {
    throw new Error("no call expected");
  },
  async probe() {
    throw new Error("no probe expected");
  },
} as unknown as WorkbenchClient;

describe("A275 readNativeReadiness tells a busy Workbench from missing handlers", () => {
  const client = (kind: "timeout" | "no_handlers") =>
    ({
      queue: { depth: 0, inFlight: () => null },
      lastBuildCheck: null,
      async probe() {
        return { ScriptsCompiled: true };
      },
      async call() {
        return {};
      },
      async ping() {
        return false;
      },
      async pingStatus() {
        return { kind, message: kind };
      },
    }) as unknown as ScriptsClient;

  it("a Ping timeout is reported as a timeout, not as handlers not loaded", async () => {
    const r = await readNativeReadiness(client("timeout"));
    expect(r).toMatchObject({ running: true, handlersAnswer: false });
    expect(r.pingFailure?.kind).toBe("timeout");
    const s = await runScripts(client("timeout"), { action: "status" });
    const w = s.warnings.join(" ");
    expect(w).toMatch(/did not answer within 3 s/);
    expect(w).not.toMatch(/not loaded/);
  });

  it("no_handlers still says the handlers are not loaded", async () => {
    const s = await runScripts(client("no_handlers"), { action: "status" });
    expect(s.warnings.join(" ")).toMatch(/the shipped handlers are not loaded/);
  });
});

describe("A060 wb_shape import resolves the path in the project addon", () => {
  it("Data/x.shp is read from <addons>/MyMod, not from the addons folder", async () => {
    put("MyMod/MyMod.gproj", gproj("MyMod"));
    put("MyMod/Data/broken.shp", Buffer.alloc(40));
    const h = capture((s) =>
      registerWbShape(s, noCall, { projectPath: base } as Pick<Config, "projectPath">),
    );
    const r = JSON.parse((await h({ action: "import", path: "Data/broken.shp" })).content[0]!.text);
    // Before the fix: PATH_NOT_FOUND (looked for <addons>/Data/broken.shp).
    expect(r.code).toBe("INVALID_ARGUMENT");
    expect(r.message).toMatch(/not a readable shapefile/);
  });

  it("an unresolved addon says why", async () => {
    put("A/A.gproj", gproj("A"));
    put("B/B.gproj", gproj("B"));
    const h = capture((s) =>
      registerWbShape(s, noCall, { projectPath: base } as Pick<Config, "projectPath">),
    );
    const r = JSON.parse((await h({ action: "import", path: "Data/x.shp" })).content[0]!.text);
    expect(r.code).toBe("NOT_IN_PROJECT");
    expect(r.message).toMatch(/2 addons/);
  });
});

describe("A061 wb_validate strips the addon folder from an absolute path", () => {
  it("project, workshop and .gproj-ID default mod", () => {
    put("addons/MyMod/MyMod.gproj", gproj("MYID"));
    put("ws/SomeMod_5D1A/addon.gproj", gproj("SomeMod"));
    const roots = {
      projectPath: join(base, "addons"),
      workshopPath: join(base, "ws"),
      corePath: join(base, "core"),
    };
    expect(toResourcePath(join(base, "addons", "MyMod", "Assets", "x.emat"), roots)).toBe(
      "Assets/x.emat",
    );
    expect(
      toResourcePath(join(base, "addons", "MyMod", "Assets", "x.emat"), {
        ...roots,
        defaultMod: "MYID",
      }),
    ).toBe("Assets/x.emat");
    expect(toResourcePath(join(base, "ws", "SomeMod_5D1A", "Assets", "x.emat"), roots)).toBe(
      "Assets/x.emat",
    );
    expect(toResourcePath(join(base, "addons", "MyMod", "T", "a.png"), roots, true)).toBe(
      "T/a.png",
    );
  });
});

describe("A064 wb_world_tools importObjects carries the addon refusal", () => {
  it("two addons and no default mod: the message names the real reason", async () => {
    put("A/A.gproj", gproj("A"));
    put("B/B.gproj", gproj("B"));
    const h = capture((s) => registerWbWorldTools(s, { projectPath: base } as Config, noCall));
    const r = JSON.parse(
      (await h({ action: "importObjects", path: "data/s.csv" })).content[0]!.text,
    );
    expect(r.code).toBe("NOT_IN_PROJECT");
    expect(r.message).toMatch(/2 addons/);
    expect(r.message).toMatch(/ENFUSION_DEFAULT_MOD/);
  });
});

describe("A066 wb_world play/stop record no change when the mode never switched", () => {
  it("a stop that never lands answers changed: null", async () => {
    const client = {
      async call(_api: string, p: Record<string, unknown>) {
        return {
          status: "ok",
          code: "",
          mode: "play",
          ...(p.action === "stop" ? { eventSeq: 8 } : {}),
        };
      },
    } as unknown as WorldClient;
    const r = await runWorld(
      client,
      { action: "stop" },
      { sleep: async () => {}, pollIntervalMs: 0, pollTries: 3 },
    );
    expect(r).toMatchObject({ ok: true, changed: null, readback: { settled: false } });
  });
});

describe("A262 workshop_info picks the addon, never silently the first", () => {
  const run = async (cfg: Partial<Config>, args: Record<string, unknown> = {}) => {
    const h = capture((s) => registerWorkshopInfo(s, { projectPath: base, ...cfg } as Config));
    return (await h(args)).content[0]!.text;
  };

  it("several addons and no name: lists them instead of reporting the first", async () => {
    put("Alpha/Alpha.gproj", gproj("Alpha"));
    put("Beta/Beta.gproj", gproj("Beta"));
    const t = await run({});
    expect(t).not.toMatch(/\*\*ID:\*\* Alpha/);
    expect(t).toMatch(/2 addons/);
    expect(t).toMatch(/- Alpha/);
    expect(t).toMatch(/- Beta/);
  });

  it("uses the default mod, and finds an addon.gproj by folder name", async () => {
    put("Alpha/Alpha.gproj", gproj("Alpha"));
    put("Beta/addon.gproj", gproj("BetaId"));
    expect(await run({ defaultMod: "Beta" })).toMatch(/\*\*ID:\*\* BetaId/);
    expect(await run({}, { modName: "Beta" })).toMatch(/\*\*ID:\*\* BetaId/);
  });
});

describe("A261 workshop_info publishing steps name the census menu items", () => {
  it("no Steam Workshop or Addon Publishing", async () => {
    put("Alpha/Alpha.gproj", gproj("Alpha"));
    const h = capture((s) => registerWorkshopInfo(s, { projectPath: base } as Config));
    const t = (await h({})).content[0]!.text;
    expect(t).not.toMatch(/Steam|Addon Publishing/);
    expect(t).toMatch(/File > Publish to Workshop/);
  });
});
