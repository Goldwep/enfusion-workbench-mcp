import { describe, expect, it, vi, beforeEach, afterAll } from "vitest";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { Config } from "../../src/config.js";
import type { RunResult } from "../../src/workbench/cli-runner.js";

vi.mock("../../src/workbench/cli-runner.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../src/workbench/cli-runner.js")>();
  return { ...actual, runWorkbench: vi.fn(), headlessSpawnBlocker: () => null };
});
vi.mock("../../src/workbench/wb-deps.js", () => ({
  checkWorkbenchVisibleDeps: () => ({
    gprojPath: "",
    wbAddonsDir: "",
    workshopDir: null,
    findings: [],
    allWbVisible: true,
    scannedRoots: [],
  }),
}));

import { runWorkbench } from "../../src/workbench/cli-runner.js";
import { registerWbCliRun, RUN_VERBS, type CliPolicy } from "../../src/tools/wb-cli-run.js";

const mockedRun = vi.mocked(runWorkbench);

const base = mkdtempSync(join(tmpdir(), "g29-cli-target-"));
const root = join(base, "proj");
const other = join(base, "other");
mkdirSync(join(root, "worlds"), { recursive: true });
mkdirSync(join(other, "worlds"), { recursive: true });
const gproj = join(root, "addon.gproj");
writeFileSync(gproj, 'GameProject {\n ID "MyMod"\n}\n');
writeFileSync(join(root, "worlds", "w.ent"), "");
writeFileSync(join(other, "worlds", "x.ent"), "");
const artifacts = join(base, "artifacts");
mkdirSync(artifacts, { recursive: true });
mkdirSync(join(base, "logs"), { recursive: true });
afterAll(() => rmSync(base, { recursive: true, force: true }));

const config = {
  workbenchPath: base,
  projectPath: root,
  gamePath: base,
  dataDir: base,
  patternsDir: base,
  workbenchHost: "127.0.0.1",
  workbenchPort: 5775,
  projectIndexPath: join(base, "idx.db"),
  corePath: base,
  logsPath: join(base, "logs"),
} as unknown as Config;

type Handler = (args: Record<string, unknown>) => Promise<{
  content: { type: "text"; text: string }[];
  isError?: boolean;
}>;

function tool(): Handler {
  const policy: CliPolicy = {
    verbs: new Set(RUN_VERBS),
    plugins: new Set(),
    pluginArgs: new Map(),
    source: "policy.json:cli_run.allow_list",
  };
  let captured: { def: { inputSchema: z.ZodRawShape }; handler: Handler } | null = null;
  const server = {
    registerTool: (_n: string, def: { inputSchema: z.ZodRawShape }, handler: Handler) => {
      captured = { def, handler };
    },
  } as unknown as McpServer;
  registerWbCliRun(server, config, { policy: () => policy, artifactsDir: () => artifacts });
  const { def, handler } = captured as unknown as {
    def: { inputSchema: z.ZodRawShape };
    handler: Handler;
  };
  const schema = z.object(def.inputSchema);
  return (args) => handler(schema.parse(args));
}

function bodyOf(res: { content: { text: string }[] }): Record<string, unknown> {
  return JSON.parse(res.content[0].text) as Record<string, unknown>;
}

beforeEach(() => mockedRun.mockReset());

// A044 / A112: an absolute resource target must lie inside the project folder.
describe("A044/A112 wb_cli_run: absolute resource target stays in the project", () => {
  it("refuses forceSaveAll on an absolute world of another project", async () => {
    const res = await tool()({ verb: "forceSaveAll", gproj, target: join(other, "worlds", "x.ent") });
    expect(res.isError).toBe(true);
    expect(bodyOf(res).code).toBe("NOT_IN_PROJECT");
    expect(mockedRun).not.toHaveBeenCalled();
  });

  it("accepts an absolute world inside the project", async () => {
    mockedRun.mockResolvedValue({
      exitCode: 0,
      signal: null,
      stdout: "",
      stderr: "",
      durationMs: 1000,
      timedOut: false,
      earlySignal: null,
    } as RunResult);
    const target = join(root, "worlds", "w.ent");
    await tool()({ verb: "forceSaveAll", gproj, target });
    expect(mockedRun).toHaveBeenCalledTimes(1);
    expect(mockedRun.mock.calls[0][0].args).toContain(target);
  });
});
