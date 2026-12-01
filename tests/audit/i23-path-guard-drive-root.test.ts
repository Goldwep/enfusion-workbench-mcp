import { parse, resolve, sep } from "node:path";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { isPathInsideRoot } from "../../src/utils/path-guard.js";

describe("A129: isPathInsideRoot with a filesystem root as root", () => {
  it("accepts a child of the drive / filesystem root", () => {
    const root = parse(resolve(".")).root; // "C:\\" on Windows, "/" elsewhere
    expect(isPathInsideRoot(resolve(root, "some-dir", "file.txt"), root)).toBe(true);
  });

  it("still refuses a sibling that shares the root's name as a prefix", () => {
    const base = resolve("i23-root");
    expect(isPathInsideRoot(base + "-evil" + sep + "x", base)).toBe(false);
    expect(isPathInsideRoot(base + sep + "x", base)).toBe(true);
  });
});

describe("A143: wb_terrain_edit strips a hyphenated $ID: prefix", () => {
  it("FS_PREFIX accepts any characters but ':', '\\\\' and '/'", () => {
    const src = readFileSync(resolve("src/tools/wb-terrain-edit.ts"), "utf-8");
    const m = /const FS_PREFIX = \/(.*)\/;/.exec(src);
    expect(m).not.toBeNull();
    const re = new RegExp(m![1]);
    expect("$My-Mod_1:worlds/a.ent".replace(re, "")).toBe("worlds/a.ent");
    expect("$:worlds/a.ent".replace(re, "")).toBe("$:worlds/a.ent");
    expect("$a/b:worlds/a.ent".replace(re, "")).toBe("$a/b:worlds/a.ent");
  });
});

describe("A290: headless-run refusal does not point at wb_stop", () => {
  it("cli-runner.ts no longer says wb_stop closes Workbench", () => {
    const src = readFileSync(resolve("src/workbench/cli-runner.ts"), "utf-8");
    expect(src).not.toContain("wb_stop your session");
    expect(src).toContain("Close Workbench by hand first (no tool closes it)");
  });
});
