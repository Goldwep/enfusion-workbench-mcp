/**
 * Negative-safety tests for wb_cli_run navmeshBake and plugin (DEC-125 item 4).
 * The tool is registered with the repo's own cli_run policy (loadCliPolicy() of policy.json):
 * an unlisted verb or plugin refuses NOT_ALLOWLISTED, a gated one GATED, and the Workbench
 * runner is never spawned.
 */
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { Config } from "../../../src/config.js";

vi.mock("../../../src/workbench/cli-runner.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../../src/workbench/cli-runner.js")>();
  return { ...actual, runWorkbench: vi.fn(), headlessSpawnBlocker: () => null };
});
vi.mock("../../../src/workbench/wb-deps.js", () => ({
  checkWorkbenchVisibleDeps: () => ({
    gprojPath: "",
    wbAddonsDir: "",
    workshopDir: null,
    findings: [],
    allWbVisible: true,
    scannedRoots: [],
  }),
}));

import { runWorkbench } from "../../../src/workbench/cli-runner.js";
import { GATED_PLUGINS, loadCliPolicy, registerWbCliRun } from "../../../src/tools/wb-cli-run.js";

const mockedRun = vi.mocked(runWorkbench);
const root = mkdtempSync(join(tmpdir(), "neg-cli-run-"));
const gproj = join(root, "addon.gproj");
writeFileSync(gproj, 'GameProject {\n ID "MyMod"\n GUID "0123456789ABCDEF"\n}\n');
const artifacts = join(root, "artifacts");
mkdirSync(join(artifacts, "out"), { recursive: true });
mkdirSync(join(root, "worlds"), { recursive: true });
writeFileSync(join(root, "worlds", "w.ent"), "");
mkdirSync(join(root, "logs"), { recursive: true });
afterAll(() => rmSync(root, { recursive: true, force: true }));

const config = {
  workbenchPath: root,
  projectPath: root,
  gamePath: root,
  dataDir: root,
  patternsDir: root,
  workbenchHost: "127.0.0.1",
  workbenchPort: 5775,
  projectIndexPath: join(root, "idx.db"),
  corePath: root,
  logsPath: join(root, "logs"),
} as unknown as Config;

type Handler = (args: Record<string, unknown>) => Promise<{ content: { text: string }[]; isError?: boolean }>;

const REPO_POLICY = loadCliPolicy();

function tool(): (args: Record<string, unknown>) => Promise<Record<string, unknown>> {
  let captured: { def: { inputSchema: z.ZodRawShape }; handler: Handler } | null = null;
  const server = {
    registerTool: (_n: string, def: { inputSchema: z.ZodRawShape }, handler: Handler) => {
      captured = { def, handler };
    },
  } as unknown as McpServer;
  registerWbCliRun(server, config, { policy: () => REPO_POLICY, artifactsDir: () => artifacts });
  if (!captured) throw new Error("tool not registered");
  const { def, handler } = captured as { def: { inputSchema: z.ZodRawShape }; handler: Handler };
  const schema = z.object(def.inputSchema);
  return async (args) => JSON.parse((await handler(schema.parse(args))).content[0].text);
}

beforeEach(() => mockedRun.mockReset());

describe("negative-safety: wb_cli_run under the repo's cli_run allow-list", () => {
  it("the repo's list names neither the navmesh verb nor any W6 candidate plugin", () => {
    expect(REPO_POLICY.verbs.has("navmeshBake")).toBe(false);
    for (const name of GATED_PLUGINS) expect(REPO_POLICY.plugins.has(name), name).toBe(false);
  });

  // census:mcp:action/wb_cli_run.navmeshBake
  it("navmeshBake answers GATED, naming the open item, and spawns nothing", async () => {
    const body = await tool()({
      verb: "navmeshBake",
      gproj,
      target: "worlds/w.ent",
      save_dir: join(artifacts, "out"),
    });
    expect(body.code).toBe("GATED");
    expect(String(body.message)).toContain(
      "a completed bake on a world with a NavmeshWorld entity",
    );
    expect(mockedRun).not.toHaveBeenCalled();
  });

  it("the removed verb navmeshGenerate is rejected by the input schema; nothing spawned", async () => {
    await expect(
      tool()({ verb: "navmeshGenerate", gproj, target: "worlds/w.ent" }),
    ).rejects.toThrow(z.ZodError);
    expect(mockedRun).not.toHaveBeenCalled();
  });

  // census:mcp:action/wb_cli_run.plugin
  // census:cli:-plugin
  it("plugin: every W6 candidate answers GATED, an unlisted plugin NOT_ALLOWLISTED; nothing spawned", async () => {
    const call = tool();
    for (const name of GATED_PLUGINS) {
      const body = await call({ verb: "plugin", gproj, plugin: { name } });
      expect(body.code, name).toBe("GATED");
    }
    const other = await call({ verb: "plugin", gproj, plugin: { name: "SomeUnlistedPlugin" } });
    expect(other.code).toBe("NOT_ALLOWLISTED");
    expect(mockedRun).not.toHaveBeenCalled();
  });
});
