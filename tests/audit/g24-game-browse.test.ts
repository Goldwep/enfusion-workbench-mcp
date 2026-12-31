// Audit group 24: game_browse findings A086 (case-sensitive pak lookup, silent empty listing)
// and A100 (pattern only worked as '*.ext').
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { PakVirtualFS, type VfsEntry } from "../../src/pak/vfs.js";
import { fileNameFilter, registerGameBrowse } from "../../src/tools/game-browse.js";
import { fileNameFilter as sharedFileNameFilter } from "../../src/utils/dir-listing.js";
import { captureTool, makeConfig, textOf, type ToolHandler } from "../tools/_tool-harness.js";

// Exact-case tree, like the real VFS: the paks hold split pairs such as 'UI' / 'ui'.
const TREE: Record<string, VfsEntry[]> = {
  "": [
    { name: "Scripts", isDirectory: true, size: 0 },
    { name: "UI", isDirectory: true, size: 0 },
    { name: "ui", isDirectory: true, size: 0 },
  ],
  scripts: [],
  Scripts: [{ name: "Game", isDirectory: true, size: 0 }],
  "Scripts/Game": [{ name: "Character", isDirectory: true, size: 0 }],
  "Scripts/Game/Character": [
    { name: "SCR_CharacterA.c", isDirectory: false, size: 10 },
    { name: "Other.c", isDirectory: false, size: 10 },
    { name: "Thing.et", isDirectory: false, size: 10 },
  ],
  UI: [{ name: "Big.layout", isDirectory: false, size: 10 }],
  ui: [{ name: "small.layout", isDirectory: false, size: 10 }],
};

let tmp: string;
let handler: ToolHandler;

beforeAll(() => {
  tmp = mkdtempSync(join(tmpdir(), "g24-game-browse-"));
  mkdirSync(join(tmp, "addons", "data"), { recursive: true });
  handler = captureTool((s) => registerGameBrowse(s, makeConfig({ gamePath: tmp })));
});
afterAll(() => rmSync(tmp, { recursive: true, force: true }));
afterEach(() => vi.restoreAllMocks());

function fakeVfs(): void {
  vi.spyOn(PakVirtualFS, "get").mockReturnValue({
    listDir: (p: string) => TREE[p] ?? [],
  } as unknown as PakVirtualFS);
}

describe("A086: game_browse resolves pak folders ignoring case", () => {
  it("lists 'scripts/game/character' and the documented 'Scripts/Game/Character' alike", async () => {
    fakeVfs();
    for (const path of ["Scripts/Game/Character", "scripts/game/CHARACTER"]) {
      const r = await handler({ path });
      expect(r.isError).toBeFalsy();
      expect(textOf(r)).toMatch(/Total: 3 files, 0 directories/);
    }
  });

  it("merges the spellings of a split folder", async () => {
    fakeVfs();
    const r = await handler({ path: "ui" });
    expect(textOf(r)).toMatch(/Big\.layout/);
    expect(textOf(r)).toMatch(/small\.layout/);
  });

  it("answers an error for a folder that exists nowhere", async () => {
    fakeVfs();
    const r = await handler({ path: "NoSuchDir" });
    expect(r.isError).toBe(true);
    expect(textOf(r)).toMatch(/Directory not found/);
  });
});

describe("A100: game_browse pattern forms", () => {
  it("accepts a bare extension, a dotted one and a name glob", async () => {
    fakeVfs();
    for (const pattern of ["c", ".c", "*.c"]) {
      expect(textOf(await handler({ path: "Scripts/Game/Character", pattern }))).toMatch(
        /Total: 2 files/,
      );
    }
    const g = textOf(await handler({ path: "Scripts/Game/Character", pattern: "SCR_*.c" }));
    expect(g).toMatch(/Total: 1 files/);
    expect(g).toMatch(/SCR_CharacterA\.c/);
  });

  // S45: one copy of the filter, re-exported from dir-listing.
  it("fileNameFilter is the dir-listing function", () => {
    expect(fileNameFilter).toBe(sharedFileNameFilter);
  });

  it("fileNameFilter matches case aside", () => {
    expect(fileNameFilter("*.ET")("a.et")).toBe(true);
    expect(fileNameFilter("scr_?haracterA.C")("SCR_CharacterA.c")).toBe(true);
    expect(fileNameFilter("et")("a.xob")).toBe(false);
  });
});
