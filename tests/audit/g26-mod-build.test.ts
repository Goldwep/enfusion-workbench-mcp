/**
 * Audit A102/A103/A140: `mod action:build` runs through executeBuildData
 * (input checks, -gproj required, tree kill, artefact check) instead of its
 * own spawn. These cases all return before any Workbench spawn.
 */
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { captureTool, makeConfig, textOf, type ToolHandler } from "../tools/_tool-harness.js";
import { registerMod, detectBuildGproj } from "../../src/tools/mod.js";
import type { SearchEngine } from "../../src/index/search-engine.js";
import type { PatternLibrary } from "../../src/patterns/loader.js";

let base: string;
let root: string;
let wb: string;
let tool: ToolHandler;

beforeEach(() => {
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

  it("asks for gprojPath when none can be detected", async () => {
    const r = await tool({ action: "build", addonName: "NoSuchAddon", outputPath: join(base, "out") });
    expect(r.isError).toBe(true);
    expect(textOf(r)).toMatch(/Pass gprojPath/);
  });

  it("refuses filterPath instead of silently dropping it", async () => {
    const r = await tool({ action: "build", addonName: "M", filterPath: "worlds/x" });
    expect(r.isError).toBe(true);
    expect(textOf(r)).toMatch(/filterPath is not supported/);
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
