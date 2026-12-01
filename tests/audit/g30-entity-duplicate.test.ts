/**
 * Audit group 30, A038: wb_entity_duplicate refuses a child, an unreadable placement and a taken
 * temporary name BEFORE createTemplate, so nothing is written and no "scene was NOT modified"
 * claim follows a write that converted the entity.
 */
import { describe, expect, it, vi } from "vitest";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { WorkbenchClient } from "../../src/workbench/client.js";
import type { Config } from "../../src/config.js";
import { registerWbEntityDuplicate } from "../../src/tools/wb-entity-duplicate.js";

type Raw = Record<string, unknown>;
type Result = { content: { type: string; text: string }[]; isError?: boolean };
const REL = "Prefabs/Copy.et";

const top = (extra: Raw = {}): Raw => ({
  status: "ok",
  coords: "1 2 3",
  angles: "0 0 0",
  parentId: "",
  parentName: "",
  layer: "default",
  subScene: 0,
  ...extra,
});

async function run(orig: Raw | null, stale: Raw | null, replaceInScene = true) {
  const root = mkdtempSync(join(tmpdir(), "g30-dup-"));
  try {
    const projectPath = join(root, "project");
    mkdirSync(join(projectPath, "MyMod"), { recursive: true });
    writeFileSync(join(projectPath, "MyMod", "MyMod.gproj"), "GameProject {}");
    const dest = join(projectPath, "MyMod", "Prefabs", "Copy.et");
    const config = { projectPath, gamePath: join(root, "no-game") } as unknown as Config;
    const calls: { fn: string; params: Raw }[] = [];
    const client = {
      state: { connected: true, mode: "edit", lastUpdated: Date.now() },
      lastLaunchNotes: [],
      queue: { inFlight: () => null, depth: 0 },
      openProjectMatch: vi.fn(async () => ({ match: "loaded", reported: "MyMod" })),
      call: vi.fn(async (fn: string, params: Raw) => {
        calls.push({ fn, params });
        if (fn === "EMCP_WB_Prefabs") {
          writeFileSync(dest, "GenericEntity {}");
          return { status: "ok", dryRun: false, resourceName: `{2222222222222222}${REL}` };
        }
        if (fn === "EMCP_WB_Entity" && params.action === "get") {
          const a = params.entity === "name:Orig" ? orig : stale;
          return a ?? { status: "error", code: "ENTITY_NOT_FOUND", message: "none" };
        }
        return { status: "error", message: "unexpected" };
      }),
    } as unknown as WorkbenchClient;
    let handler: ((a: Raw, x: unknown) => Promise<Result>) | undefined;
    const server = {
      registerTool: (_n: string, _m: unknown, h: typeof handler) => {
        handler = h;
      },
    } as unknown as McpServer;
    registerWbEntityDuplicate(server, config, client);
    const res = await handler!({ entityName: "Orig", destPath: REL, modName: "MyMod", replaceInScene }, {});
    return {
      res,
      text: res.content.map((c) => c.text).join("\n"),
      templates: calls.filter((c) => c.fn === "EMCP_WB_Prefabs"),
      fileExists: existsSync(dest),
    };
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

describe("A038: wb_entity_duplicate refuses before writing", () => {
  it("a child entity: no createTemplate, no file, no 'Prefab saved'", async () => {
    const r = await run(top({ parentId: "id:0xaa", parentName: "Building" }), null);
    expect(r.res.isError).toBe(true);
    expect(r.templates).toHaveLength(0);
    expect(r.fileExists).toBe(false);
    expect(r.text).toContain("is a child of Building");
    expect(r.text).not.toContain("Prefab saved");
  });

  it("an unreadable placement: no createTemplate, no file", async () => {
    const r = await run(null, null);
    expect(r.res.isError).toBe(true);
    expect(r.templates).toHaveLength(0);
    expect(r.fileExists).toBe(false);
    expect(r.text).toContain("NOT deleted");
  });

  it("a taken temporary name: no createTemplate, no file", async () => {
    const r = await run(top(), top({ coords: "9 9 9" }));
    expect(r.res.isError).toBe(true);
    expect(r.templates).toHaveLength(0);
    expect(r.fileExists).toBe(false);
    expect(r.text).toContain('An entity named "Orig_copy" already stands in the world');
  });

  it("replaceInScene false still saves a child without reading the scene", async () => {
    const r = await run(top({ parentId: "id:0xaa", parentName: "Building" }), null, false);
    expect(r.res.isError).not.toBe(true);
    expect(r.templates).toHaveLength(1);
    expect(r.text).toContain("Prefab saved successfully");
  });
});
