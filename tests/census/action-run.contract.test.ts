/**
 * Request-schema contract of single-action MCP file-writer tools (the `.run` rows), the offline
 * T3 rung of their census rows (a contract test whose file names census:<id>).
 *
 * For each tool below, registered under ENFUSION_TOOLSET=all as the server registers it, the
 * declared input schema must accept a minimal request holding only its required fields, refuse
 * that request with any one of those fields left out, and refuse it with a wrong-typed value.
 * This proves the request contract the tool is driven through, not that the write works (T5 is
 * the live run).
 *
 * census:mcp:action/building_setup.run
 * census:mcp:action/config_create.run
 * census:mcp:action/game_duplicate.run
 * census:mcp:action/layout_create.run
 * census:mcp:action/refactor_replace_guid.run
 * census:mcp:action/scenario_apply_template.run
 * census:mcp:action/scenario_clone_area.run
 * census:mcp:action/scenario_create_conflict.run
 * census:mcp:action/script_create.run
 * census:mcp:action/script_format.run
 */
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { z, type ZodRawShape, type ZodTypeAny } from "zod";
import { loadConfig } from "../../src/config.js";
import { registerTools } from "../../src/server.js";

/** [census id, minimal request (required fields only), a field and a wrong-typed value for it]. */
const RUN_ACTIONS: [string, Record<string, unknown>, [string, unknown]][] = [
  ["census:mcp:action/building_setup.run", { manifestPath: "C:/m.json" }, ["manifestPath", 7]],
  ["census:mcp:action/config_create.run", { configType: "faction", name: "F" }, ["configType", "nope"]],
  [
    "census:mcp:action/game_duplicate.run",
    { sourcePath: "Configs/X.conf", destPath: "Configs/Y.conf" },
    ["destPath", 1],
  ],
  ["census:mcp:action/layout_create.run", { name: "Hud", layoutType: "hud" }, ["layoutType", "nope"]],
  [
    "census:mcp:action/refactor_replace_guid.run",
    { old_guid: "DEAD000000000001", new_guid: "BEEF000000000001" },
    ["commit", "yes"],
  ],
  [
    "census:mcp:action/scenario_apply_template.run",
    { target_layer_path: "C:/p/a.layer", template_name: "checkpoint", position: { x: 0, y: 0, z: 0 } },
    ["template_name", "nope"],
  ],
  [
    "census:mcp:action/scenario_clone_area.run",
    {
      source_layer_path: "C:/p/a.layer",
      dest_layer_path: "C:/p/b.layer",
      area: { minX: 0, minZ: 0, maxX: 1, maxZ: 1 },
    },
    ["area", { minX: 0 }],
  ],
  [
    "census:mcp:action/scenario_create_conflict.run",
    { scenarioName: "S", worldName: "Eden", bases: [{ name: "A", position: "1 0 1", faction: "US" }] },
    ["bases", []],
  ],
  ["census:mcp:action/script_create.run", { className: "TAG_X", scriptType: "basic" }, ["scriptType", "nope"]],
  ["census:mcp:action/script_format.run", { script_path: "C:/p/A.c" }, ["commit", "yes"]],
];

const defs = new Map<string, { inputSchema?: unknown }>();
let tmp: string;

beforeAll(() => {
  tmp = mkdtempSync(join(tmpdir(), "emcp-run-actions-"));
  vi.stubEnv("ENFUSION_TOOLSET", "all");
  vi.stubEnv("ENFUSION_TOOLS", "");
  const fake = {
    registerTool: (n: string, d: { inputSchema?: unknown }) => void defs.set(n, d),
    registerPrompt: () => undefined,
    registerResource: () => undefined,
  };
  const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
  const em = process as unknown as NodeJS.EventEmitter;
  const events = ["exit", "SIGINT", "SIGTERM"];
  const before = new Map(events.map((ev) => [ev, em.listeners(ev)]));
  try {
    registerTools(fake as never, {
      ...loadConfig(),
      projectPath: join(tmp, "none-project"),
      corePath: join(tmp, "none-core"),
      workshopPath: undefined,
      projectIndexPath: join(tmp, "index.db"),
    });
  } finally {
    spy.mockRestore();
    for (const ev of events)
      for (const l of em.listeners(ev))
        if (!before.get(ev)!.includes(l)) em.off(ev, l as (...a: unknown[]) => void);
    vi.unstubAllEnvs();
  }
});

afterAll(() => {
  try {
    rmSync(tmp, { recursive: true, force: true });
  } catch {
    /* an open sqlite handle can pin the file on Windows */
  }
});

function schemaOf(tool: string): z.ZodObject<ZodRawShape> {
  const def = defs.get(tool);
  expect(def, `${tool} is registered`).toBeDefined();
  const raw = def!.inputSchema as ZodTypeAny | ZodRawShape;
  return raw instanceof z.ZodObject ? raw : z.object(raw as ZodRawShape);
}

describe("single-action writer tools: the request schema holds its required fields", () => {
  it.each(RUN_ACTIONS)("%s", (census, minimal, [badKey, badValue]) => {
    const tool = census.replace(/^census:mcp:action\//, "").replace(/\.run$/, "");
    const schema = schemaOf(tool);
    expect(schema.safeParse(minimal).success, "the minimal request validates").toBe(true);
    for (const k of Object.keys(minimal)) {
      const { [k]: _drop, ...rest } = minimal;
      void _drop;
      expect(schema.safeParse(rest).success, `${k} is required`).toBe(false);
    }
    expect(schema.safeParse({ ...minimal, [badKey]: badValue }).success, `${badKey} is typed`).toBe(false);
  });
});
