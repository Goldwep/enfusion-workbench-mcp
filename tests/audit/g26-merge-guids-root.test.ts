/**
 * Audit A226: refactor_merge_duplicate_guids only scans a project_root that
 * is inside the configured project or workshop root.
 */
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtempSync, mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { captureTool, makeConfig, textOf, type ToolHandler } from "../tools/_tool-harness.js";
import { registerRefactorMergeDuplicateGuids } from "../../src/tools/refactor-merge-duplicate-guids.js";

let base: string;
let root: string;
let outside: string;
let tool: ToolHandler;

beforeEach(() => {
  base = mkdtempSync(join(tmpdir(), "g26-guid-"));
  root = join(base, "addons");
  outside = join(base, "elsewhere");
  mkdirSync(join(root, "Mod"), { recursive: true });
  mkdirSync(outside, { recursive: true });
  tool = captureTool((s) =>
    registerRefactorMergeDuplicateGuids(s, makeConfig({ projectPath: root, workshopPath: undefined })),
  );
});

afterEach(() => {
  rmSync(base, { recursive: true, force: true });
});

describe("refactor_merge_duplicate_guids containment (A226)", () => {
  it("refuses a directory outside every configured root", async () => {
    const r = await tool({ project_root: outside });
    expect(r.isError).toBe(true);
    expect(textOf(r)).toMatch(/outside every configured root/);
  });

  it("scans a project inside the configured root", async () => {
    const r = await tool({ project_root: join(root, "Mod") });
    expect(r.isError).toBeUndefined();
    expect(textOf(r)).toMatch(/No duplicate GUIDs found/);
  });
});
