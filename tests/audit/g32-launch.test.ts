/**
 * Audit group 32: wb_launch default-mod adoption (A005, A049), core-tool hints
 * (A160, A291) and the world path guard (A145).
 */
import { describe, it, expect, afterEach } from "vitest";
import { createServer } from "node:net";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { Config } from "../../src/config.js";
import { WorkbenchClient } from "../../src/workbench/client.js";
import {
  decodeInt32LE,
  decodePascalString,
  encodePascalString,
} from "../../src/workbench/protocol.js";
import { registerWbLaunch } from "../../src/tools/wb-launch.js";
import { textOf, type ToolHandler } from "../tools/_tool-harness.js";

function mockWorkbench(open: string): { port: number; requests: string[]; close: () => Promise<void> } {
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
      const json =
        APIFunc === "GetLoadedProjects"
          ? { "Loaded Projects": ["ArmaReforger", open] }
          : { status: "ok", mode: "edit" };
      socket.end(Buffer.concat([encodePascalString("Ok"), encodePascalString(JSON.stringify(json))]));
    });
  });
  server.listen(0);
  const addr = server.address();
  const port = addr && typeof addr !== "string" ? addr.port : 0;
  return { port, requests, close: () => new Promise((r) => server.close(() => r())) };
}

function makeAddon(parent: string, name: string): string {
  mkdirSync(join(parent, name), { recursive: true });
  const gproj = join(parent, name, `${name}.gproj`);
  writeFileSync(gproj, "GameProject {}");
  return gproj;
}

describe("g32 wb_launch", () => {
  let root = "";
  let wb: ReturnType<typeof mockWorkbench> | undefined;

  afterEach(async () => {
    if (wb) await wb.close();
    wb = undefined;
    rmSync(root, { recursive: true, force: true });
  });

  function setup(open: string): { addons: string; config: Config; launch: ToolHandler } {
    root = mkdtempSync(join(tmpdir(), "emcp-g32-"));
    const addons = join(root, "addons");
    mkdirSync(addons, { recursive: true });
    wb = mockWorkbench(open);
    const config = {
      workbenchPath: join(root, "absent-tools"),
      projectPath: addons,
      gamePath: join(root, "absent-game"),
      workbenchHost: "127.0.0.1",
      workbenchPort: wb.port,
      leasePath: join(root, "state", "workbench.lease.json"),
      noAutolaunchPath: join(root, "state", "no-autolaunch"),
    } as unknown as Config;
    const client = new WorkbenchClient(config.workbenchHost, config.workbenchPort, config);
    let launch: ToolHandler | undefined;
    const fake = {
      registerTool: (name: string, _d: unknown, h: ToolHandler) => {
        if (name === "wb_launch") launch = h;
      },
    } as unknown as McpServer;
    registerWbLaunch(fake, config, client);
    return { addons, config, launch: launch! };
  }

  it("A049: a gprojPath outside the project path leaves the configured default mod", async () => {
    // No copy of OutMod under the project path, so the running-project guard
    // matches the loaded name and the call reaches the default-mod branch.
    const s = setup("OutMod");
    makeAddon(s.addons, "ModA");
    const outside = makeAddon(join(root, "elsewhere"), "OutMod");
    s.config.defaultMod = "ModA";

    const r = await s.launch({ gprojPath: outside });
    expect(textOf(r)).toContain("Workbench Already Running");
    expect(s.config.defaultMod).toBe("ModA");
    expect(textOf(r)).toContain("not an addon folder under");
    expect(textOf(r)).toContain('default mod was left as "ModA"');
  });

  it("A049: a same-named second checkout outside the project path is refused and leaves the default mod", async () => {
    const s = setup("MyMod");
    makeAddon(s.addons, "ModA");
    makeAddon(s.addons, "MyMod");
    const outside = makeAddon(join(root, "elsewhere"), "MyMod");
    s.config.defaultMod = "ModA";

    const r = await s.launch({ gprojPath: outside });
    expect(textOf(r)).toContain("Workbench has another project open");
    expect(s.config.defaultMod).toBe("ModA");
  });

  it("A005: an addon under the project path is still adopted", async () => {
    const s = setup("ModB");
    makeAddon(s.addons, "ModA");
    const gproj = makeAddon(s.addons, "ModB");
    s.config.defaultMod = "ModA";

    const r = await s.launch({ gprojPath: gproj });
    expect(textOf(r)).toContain("Workbench Already Running");
    expect(s.config.defaultMod).toBe("ModB");
    expect(textOf(r)).not.toContain("not an addon folder under");
  });

  it("A291: several worlds are listed with the core wb_module route, not wb_open_resource", async () => {
    const s = setup("ModA");
    const gproj = makeAddon(s.addons, "ModA");
    mkdirSync(join(s.addons, "ModA", "worlds"), { recursive: true });
    writeFileSync(join(s.addons, "ModA", "worlds", "One.ent"), "");
    writeFileSync(join(s.addons, "ModA", "worlds", "Two.ent"), "");

    const r = await s.launch({ gprojPath: gproj });
    expect(textOf(r)).toContain("none opened automatically");
    expect(textOf(r)).toContain("`wb_module` action `setResource`");
    expect(textOf(r)).not.toContain("wb_open_resource");
    expect(textOf(r)).not.toContain("All `wb_*` tools are available");
  });

  it("A145: an absolute or $prefix world is refused before anything is sent", async () => {
    const s = setup("ModA");
    const gproj = makeAddon(s.addons, "ModA");
    for (const world of ["C:/other/worlds/X.ent", "$ArmaReforger:worlds/X.ent", "../Other/X.ent"]) {
      const r = await s.launch({ gprojPath: gproj, world });
      expect(r.isError).toBe(true);
      expect(textOf(r)).toContain("world is not a project-relative path");
    }
    expect(wb!.requests).toEqual([]);
  });
});
