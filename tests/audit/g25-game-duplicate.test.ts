import { afterEach, describe, expect, it } from "vitest";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  decodeSource,
  encodeDuplicate,
  registerGameDuplicate,
  transformDuplicate,
} from "../../src/tools/game-duplicate.js";
import { parseComponents, type AncestorLevel } from "../../src/utils/prefab-ancestry.js";
import type { WorkbenchClient } from "../../src/workbench/client.js";
import { captureTool, makeConfig, textOf } from "../tools/_tool-harness.js";

const dirs: string[] = [];
afterEach(() => {
  while (dirs.length) rmSync(dirs.pop()!, { recursive: true, force: true });
});
function tmp(): string {
  const d = mkdtempSync(join(tmpdir(), "g25-dup-"));
  dirs.push(d);
  return d;
}

function level(path: string, depth: number, rawContent: string): AncestorLevel {
  return { path, depth, entityClass: "GenericEntity", components: parseComponents(rawContent), rawContent };
}

const BASE = [
  "GenericEntity {",
  ' ID "1111111111111111"',
  " components {",
  '  MeshObject "{AAAAAAAAAAAAAAAA}" {',
  '   Object "{0000000000000001}base.xob"',
  "   LODFactors 1 2 3",
  "  }",
  '  RplComponent "{BBBBBBBBBBBBBBBB}" {',
  "  }",
  " }",
  "}",
].join("\n");

const LEAF = [
  'GenericEntity : "{2222222222222222}Prefabs/Base.et" {',
  ' ID "3333333333333333"',
  " components {",
  '  MeshObject "{AAAAAAAAAAAAAAAA}" {',
  '   Object "{0000000000000002}leaf.xob"',
  "  }",
  " }",
  "}",
].join("\n");

describe("A074: flatten does not drop the inherited body of an overridden component", () => {
  it("names the loss and keeps the parent reference", () => {
    const levels = [level("Prefabs/Base.et", 0, BASE), level("Prefabs/Leaf.et", 1, LEAF)];
    const r = transformDuplicate(LEAF, { levels, flatten: true, newEntityId: "4444444444444444" });
    expect(r.flattenLoss.some((l) => l.includes("MeshObject {AAAAAAAAAAAAAAAA}"))).toBe(true);
    expect(r.content).toContain('GenericEntity : "{2222222222222222}Prefabs/Base.et" {');
  });

  it("flattens when the ancestors carry only components the source does not declare", () => {
    const leaf = LEAF.replace(/ components \{[\s\S]*?\n \}\n/, "");
    const levels = [level("Prefabs/Base.et", 0, BASE), level("Prefabs/Leaf.et", 1, leaf)];
    const r = transformDuplicate(leaf, { levels, flatten: true, newEntityId: "4444444444444444" });
    expect(r.flattenLoss).toEqual([]);
    expect(r.content.startsWith("GenericEntity {")).toBe(true);
    expect(r.content).toContain("LODFactors 1 2 3");
  });

  it("names an ancestor's entity property the source does not set", () => {
    const base = BASE.replace(' ID "1111111111111111"', ' ID "1111111111111111"\n Flags 3');
    const leaf = LEAF.replace(/ components \{[\s\S]*?\n \}\n/, "");
    const levels = [level("Prefabs/Base.et", 0, base), level("Prefabs/Leaf.et", 1, leaf)];
    const r = transformDuplicate(leaf, { levels, flatten: true, newEntityId: "4444444444444444" });
    expect(r.flattenLoss).toEqual(["property Flags of [0] Prefabs/Base.et"]);
  });
});

describe("A080: a non-UTF-8 source is copied byte for byte", () => {
  it("keeps a latin-1 byte instead of writing U+FFFD", () => {
    const src = Buffer.concat([
      Buffer.from('SCR_Config {\n m_sName "Caf'),
      Buffer.from([0xe9]),
      Buffer.from('"\n}\n'),
    ]);
    const { text, encoding } = decodeSource(src);
    expect(encoding).toBe("latin1");
    expect(encodeDuplicate(text, encoding, text).equals(src)).toBe(true);
  });

  it("refuses text a latin-1 copy cannot hold", () => {
    expect(() => encodeDuplicate("Ж", "latin1", "")).toThrow(/latin-1/);
  });
});

describe("A142: game_duplicate resolves the addon like the other writers and checks the realpath", () => {
  function setup(): { addon: string; extracted: string } {
    const root = tmp();
    const addon = join(root, "MyMod");
    mkdirSync(addon, { recursive: true });
    writeFileSync(join(addon, "addon.gproj"), 'GameProject {\n ID "MyMod"\n}\n');
    const extracted = join(root, "extracted");
    mkdirSync(join(extracted, "Configs"), { recursive: true });
    writeFileSync(join(extracted, "Configs", "X.conf"), "SCR_Config {\n}\n");
    return { addon, extracted };
  }
  const client = {} as WorkbenchClient;

  it("writes into ENFUSION_PROJECT_PATH when that folder is the addon itself", async () => {
    const { addon, extracted } = setup();
    const tool = captureTool((s) =>
      registerGameDuplicate(
        s,
        makeConfig({ projectPath: addon, extractedPath: extracted, defaultMod: "MyMod" }),
        client,
      ),
    );
    const r = await tool({
      sourcePath: "Configs/X.conf",
      destPath: "Configs/Copy.conf",
      flatten: false,
      register: false,
    });
    expect(r.isError).toBeFalsy();
    expect(readFileSync(join(addon, "Configs", "Copy.conf"), "utf8")).toBe("SCR_Config {\n}\n");
  });

  it("refuses a destination that a junction inside the addon leads outside it", async () => {
    const { addon, extracted } = setup();
    const outside = tmp();
    symlinkSync(outside, join(addon, "Link"), "junction");
    const tool = captureTool((s) =>
      registerGameDuplicate(s, makeConfig({ projectPath: addon, extractedPath: extracted }), client),
    );
    const r = await tool({
      sourcePath: "Configs/X.conf",
      destPath: "Link/Copy.conf",
      flatten: false,
      register: false,
    });
    expect(r.isError).toBe(true);
    expect(textOf(r)).toMatch(/outside project root/);
    expect(readdirSync(outside)).toEqual([]);
    expect(existsSync(join(outside, "Copy.conf"))).toBe(false);
  });
});
