// Audit group 36: multi-root .layer files in world_diff (A084), world_validate_refs (A085)
// and world_compose_summary (A096); world_diff root and size bound (A148).
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  diffWorlds,
  parseEntityContainer,
  parseTopLevelNodes,
  registerWorldDiff,
} from "../../src/tools/world-diff.js";
import { collectRefs, type WorldRefEntry } from "../../src/tools/world-validate-refs.js";
import { registerWorldComposeSummary } from "../../src/tools/world-compose-summary.js";
import { captureTool, makeConfig, textOf } from "../tools/_tool-harness.js";

const LAYER_A = [
  'GenericEntity : "{AAAAAAAAAAAAAAAA}Prefabs/Tree.et" {',
  ' ID "1000000000000001"',
  " coords 1 0 1",
  "}",
  'GenericEntity : "{BBBBBBBBBBBBBBBB}Prefabs/House.et" {',
  ' ID "1000000000000002"',
  " coords 5 0 5",
  "}",
].join("\r\n");

const LAYER_B = [
  'GenericEntity : "{AAAAAAAAAAAAAAAA}Prefabs/Tree.et" {',
  ' ID "1000000000000001"',
  " coords 1 0 1",
  "}",
  'GenericEntity : "{BBBBBBBBBBBBBBBB}Prefabs/House.et" {',
  ' ID "1000000000000002"',
  " coords 99 0 99",
  "}",
  'GenericEntity : "{CCCCCCCCCCCCCCCC}Prefabs/Car.et" {',
  ' ID "1000000000000003"',
  " coords 7 0 7",
  "}",
  '$grp GenericEntity : "{DDDDDDDDDDDDDDDD}Prefabs/Rock.et" {',
  " Rock1 {",
  "  coords 10 0 10",
  " }",
  " {",
  "  coords 11 0 11",
  " }",
  "}",
].join("\r\n");

describe("parseTopLevelNodes", () => {
  it("returns every top-level block and expands $grp members", () => {
    const nodes = parseTopLevelNodes(LAYER_B);
    expect(nodes).toHaveLength(5);
    expect(nodes.map((n) => n.inheritance)).toEqual([
      "{AAAAAAAAAAAAAAAA}Prefabs/Tree.et",
      "{BBBBBBBBBBBBBBBB}Prefabs/House.et",
      "{CCCCCCCCCCCCCCCC}Prefabs/Car.et",
      "{DDDDDDDDDDDDDDDD}Prefabs/Rock.et",
      "{DDDDDDDDDDDDDDDD}Prefabs/Rock.et",
    ]);
    expect(nodes[3].type).toBe("GenericEntity");
    expect(nodes[3].id).toBe("Rock1");
  });
});

describe("A084 world_diff on .layer files", () => {
  it("reports the moved and added entities of a multi-root layer", () => {
    const r = diffWorlds(
      parseEntityContainer(LAYER_A, "a.layer"),
      parseEntityContainer(LAYER_B, "b.layer"),
      0.01,
    );
    expect(r.moved.map((m) => m.key)).toEqual(["id:1000000000000002"]);
    expect(r.added).toHaveLength(3);
    expect(r.removed).toHaveLength(0);
  });

  it("still diffs the children of a single-root .ent", () => {
    const ent = "World {\n GenericEntity A { coords 0 0 0 }\n}";
    const root = parseEntityContainer(ent, "w.ent");
    expect(root.type).toBe("World");
    expect(root.children).toHaveLength(1);
  });
});

describe("A148 world_diff path guard", () => {
  let tmp: string;
  beforeAll(() => {
    tmp = mkdtempSync(join(tmpdir(), "g36-world-diff-"));
    mkdirSync(join(tmp, "proj"));
    writeFileSync(join(tmp, "proj", "a.layer"), LAYER_A);
    writeFileSync(join(tmp, "proj", "b.layer"), LAYER_B);
    writeFileSync(join(tmp, "outside.layer"), LAYER_A);
  });
  afterAll(() => rmSync(tmp, { recursive: true, force: true }));

  const handler = () =>
    captureTool((s) => registerWorldDiff(s, makeConfig({ projectPath: join(tmp, "proj") })));

  it("diffs two layers inside the project", async () => {
    const r = await handler()({
      before_path: join(tmp, "proj", "a.layer"),
      after_path: join(tmp, "proj", "b.layer"),
      position_epsilon: 0.01,
      max_diffs: 100,
    });
    expect(r.isError).toBeFalsy();
    expect(textOf(r)).toContain("Moved:    1 entities");
    expect(textOf(r)).toContain("Added:    3 entities");
  });

  it("refuses a file outside every configured root", async () => {
    const r = await handler()({
      before_path: join(tmp, "outside.layer"),
      after_path: join(tmp, "proj", "b.layer"),
      position_epsilon: 0.01,
      max_diffs: 100,
    });
    expect(r.isError).toBe(true);
    expect(textOf(r)).toMatch(/before_path resolves outside every configured root/);
  });
});

describe("A085 world_validate_refs on .layer files", () => {
  it("collects the refs of every entity, not only the first", () => {
    const refs: WorldRefEntry[] = [];
    for (const n of parseTopLevelNodes(LAYER_B)) collectRefs(n, refs);
    expect([...new Set(refs.map((r) => r.guid))]).toEqual([
      "AAAAAAAAAAAAAAAA",
      "BBBBBBBBBBBBBBBB",
      "CCCCCCCCCCCCCCCC",
      "DDDDDDDDDDDDDDDD",
    ]);
  });
});

describe("A096 world_compose_summary counts layer entities", () => {
  let tmp: string;
  beforeAll(() => {
    tmp = mkdtempSync(join(tmpdir(), "g36-world-summary-"));
    writeFileSync(
      join(tmp, "MyWorld.ent"),
      'SubScene {\r\n Parent "{853E92315D1D9EFE}worlds/Eden/Eden.ent"\r\n}\r\n',
    );
    mkdirSync(join(tmp, "MyWorld_Layers"));
    writeFileSync(join(tmp, "MyWorld_Layers", "default.layer"), LAYER_B);
    writeFileSync(join(tmp, "MyWorld_Layers", "broken.layer"), "GenericEntity {\n coords 1 2 3\n");
  });
  afterAll(() => rmSync(tmp, { recursive: true, force: true }));

  it("counts the placed entities of the sibling layers, not the SubScene stub", async () => {
    const handler = captureTool((s) => registerWorldComposeSummary(s));
    const r = await handler({ world_path: join(tmp, "MyWorld.ent") });
    const text = textOf(r);
    expect(r.isError).toBeFalsy();
    expect(text).toContain("**Total entities:** 5");
    expect(text).toContain("**Distinct classes:** 1");
    expect(text).toContain("  - GenericEntity: 5");
    expect(text).not.toContain("  - SubScene:");
    expect(text).toContain("**SubScene parent refs:** 1");
    expect(text).toContain("**Bounding (from 5 positions):**");
    expect(text).toMatch(/## Layers not counted\s+- broken\.layer:/);
  });
});
