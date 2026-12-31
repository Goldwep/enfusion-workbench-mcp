/**
 * Audit A102/A103/A140: `mod action:build` runs through executeBuildData
 * (input checks, -gproj required, tree kill, artefact check) instead of its
 * own spawn. These cases all return before any Workbench spawn.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { existsSync, mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { captureTool, makeConfig, textOf, type ToolHandler } from "../tools/_tool-harness.js";

// No case may spawn a Workbench: the spawn side is mocked (finishRun and the
// rest of cli-runner stay real), and the dependency preflight is neutral.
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

import { runWorkbench, type RunResult } from "../../src/workbench/cli-runner.js";
import { registerMod, detectBuildGproj } from "../../src/tools/mod.js";
import type { SearchEngine } from "../../src/index/search-engine.js";
import type { PatternLibrary } from "../../src/patterns/loader.js";

let base: string;
let root: string;
let wb: string;
let tool: ToolHandler;
const mockedRun = vi.mocked(runWorkbench);

beforeEach(() => {
  mockedRun.mockReset();
  base = mkdtempSync(join(tmpdir(), "g26-mod-"));
  root = join(base, "addons");
  wb = join(base, "tools");
  mkdirSync(join(wb, "Workbench"), { recursive: true });
  writeFileSync(join(wb, "Workbench", "ArmaReforgerWorkbenchSteamDiag.exe"), "");
  mkdirSync(root, { recursive: true });
  const searchEngine = { hasClass: () => true, getClass: () => undefined } as unknown as SearchEngine;
  const patterns = { get: () => undefined, list: () => [] } as unknown as PatternLibrary;
  tool = captureTool((s) =>
    registerMod(s, makeConfig({ projectPath: root, workbenchPath: wb }), searchEngine, patterns),
  );
});

afterEach(() => {
  rmSync(base, { recursive: true, force: true });
});

describe("mod build (A102/A103/A140)", () => {
  it("refuses a double quote in a path before spawning", async () => {
    const r = await tool({
      action: "build",
      addonName: "M",
      gprojPath: 'x" -clearSettings "',
      outputPath: join(base, "out"),
    });
    expect(r.isError).toBe(true);
    expect(textOf(r)).toMatch(/double quotes/);
  });

  it("refuses a .gproj that does not exist", async () => {
    const r = await tool({
      action: "build",
      addonName: "M",
      gprojPath: join(base, "missing.gproj"),
      outputPath: join(base, "out"),
    });
    expect(r.isError).toBe(true);
    expect(textOf(r)).toMatch(/\.gproj not found/);
  });

  it("A141: refuses a caller outputPath outside the project and artifacts folders, creating nothing", async () => {
    mkdirSync(join(root, "M"));
    const gp = join(root, "M", "M.gproj");
    writeFileSync(gp, "GameProject {}\n");
    const out = join(base, "elsewhere", "out");
    const r = await tool({ action: "build", addonName: "M", gprojPath: gp, outputPath: out });
    expect(r.isError).toBe(true);
    expect(textOf(r)).toMatch(/must lie inside the project folder/);
    expect(existsSync(join(base, "elsewhere"))).toBe(false);
  });

  it("A141: refuses a gprojPath that is not a .gproj file", async () => {
    const notGproj = join(base, "M.txt");
    writeFileSync(notGproj, "");
    const r = await tool({
      action: "build",
      addonName: "M",
      gprojPath: notGproj,
      outputPath: join(base, "out"),
    });
    expect(r.isError).toBe(true);
    expect(textOf(r)).toMatch(/must name a \.gproj/);
  });

  it("asks for gprojPath when none can be detected", async () => {
    const r = await tool({ action: "build", addonName: "NoSuchAddon", outputPath: join(base, "out") });
    expect(r.isError).toBe(true);
    expect(textOf(r)).toMatch(/Pass gprojPath/);
  });

  it("forwards filterPath to the shared build path, resolved from the .gproj folder", async () => {
    // A quote reaches executeBuildData's path checks, which echo the
    // forwarded value; nothing is spawned.
    const r = await tool({
      action: "build",
      addonName: "M",
      gprojPath: join(base, "M.gproj"),
      outputPath: join(base, "out"),
      filterPath: 'worlds/x"y',
    });
    expect(r.isError).toBe(true);
    expect(textOf(r)).toMatch(/double quotes/);
    expect(textOf(r)).toContain(join(base, "worlds", 'x"y'));
  });

  it("refuses a filterPath that starts with '-'", async () => {
    const r = await tool({ action: "build", addonName: "M", filterPath: "-gproj" });
    expect(r.isError).toBe(true);
    expect(textOf(r)).toMatch(/Invalid filterPath/);
  });

  it("A141: refuses a '..' addonName before anything is resolved or spawned", async () => {
    for (const addonName of ["..", "../../escape", "a..b"]) {
      const r = await tool({ action: "build", addonName });
      expect(r.isError).toBe(true);
      expect(textOf(r)).toMatch(/Invalid addonName/);
    }
    expect(existsSync(join(wb, "escape"))).toBe(false);
    expect(mockedRun).not.toHaveBeenCalled();
  });

  it("A141: refuses an absolute addonName", async () => {
    const abs = join(base, "elsewhere");
    for (const addonName of [abs, "/abs/x", "C:\\abs\\x"]) {
      const r = await tool({ action: "build", addonName });
      expect(r.isError).toBe(true);
      expect(textOf(r)).toMatch(/Invalid addonName/);
    }
    expect(existsSync(abs)).toBe(false);
    expect(mockedRun).not.toHaveBeenCalled();
  });

  it("A141: a plain addonName keeps the default <workbench>/addons/<addonName>/output folder", async () => {
    mkdirSync(join(root, "M"));
    writeFileSync(join(root, "M", "M.gproj"), "GameProject {}\n");
    const out = join(wb, "addons", "M", "output");
    mockedRun.mockImplementation(async () => {
      writeFileSync(join(out, "resourceDatabase.rdb"), "x");
      return {
        exitCode: 0,
        signal: null,
        stdout: "",
        stderr: "",
        timedOut: false,
        durationMs: 1,
        earlySignal: null,
      } satisfies RunResult;
    });
    const r = await tool({ action: "build", addonName: "M" });
    expect(textOf(r)).not.toMatch(/must lie inside the project folder/);
    expect(mockedRun).toHaveBeenCalledTimes(1);
    expect(existsSync(out)).toBe(true);
    expect(r.isError).toBeFalsy();
  });

  it("detects the single .gproj under <projectPath>/<addonName>", () => {
    mkdirSync(join(root, "MyMod"));
    writeFileSync(join(root, "MyMod", "MyMod.gproj"), "");
    expect(detectBuildGproj(root, "MyMod")).toBe(join(root, "MyMod", "MyMod.gproj"));
    writeFileSync(join(root, "MyMod", "Other.gproj"), "");
    expect(detectBuildGproj(root, "MyMod")).toBeNull();
    expect(detectBuildGproj(root, "Absent")).toBeNull();
  });
});
