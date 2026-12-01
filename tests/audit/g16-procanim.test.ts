import { describe, it, expect } from "vitest";
import {
  applyOp,
  parseProcAnim,
  viewProcAnim,
  type ProcAnimOp,
} from "../../src/procanim/model.js";

function apply(text: string, ...ops: ProcAnimOp[]): string {
  const p = parseProcAnim(text);
  for (const op of ops) applyOp(p, op);
  return p.doc.serialize();
}

// A .siga whose Inputs section holds a scalar line before its two nodes.
const SIGA = [
  "ProcAnimSignalResClass {",
  " Inputs {",
  "  note 1",
  "  IOPItemInputClass {",
  "   id 1",
  '   name "A"',
  "   tl 0 0",
  "  }",
  "  IOPItemInputClass {",
  "   id 2",
  '   name "B"',
  "   tl 0 0",
  "  }",
  " }",
  "}",
].join("\n");

describe("A218: procanim node paths index every entry of a section", () => {
  it("the view's index is the CST path index", () => {
    const nodes = viewProcAnim(parseProcAnim(SIGA)).nodes;
    expect(nodes.map((n) => [n.id, n.index])).toEqual([
      [1, 1],
      [2, 2],
    ]);
  });

  it("remove_node removes the node it names, not its neighbour", () => {
    const out = apply(SIGA, { op: "remove_node", node: 2 });
    expect(out).toContain('name "A"');
    expect(out).not.toContain('name "B"');
    expect(out).toContain("note 1");
  });

  it("rename_node edits the named node", () => {
    const out = apply(SIGA, { op: "rename_node", node: 1, name: "Z" });
    expect(out).toContain('name "Z"');
    expect(out).toContain('name "B"');
    expect(out).not.toContain('name "A"');
  });
});

describe("A224: remove_node on a referenced .pap node says where the links are removed", () => {
  const PAP = [
    "ProcAnimProjectClass {",
    " funcs {",
    "  BoneClass {",
    "   id 20",
    '   name "Bone 20"',
    "   tl 100 0",
    "   outs {",
    "    30",
    "   }",
    "  }",
    "  RotationSetClass {",
    "   id 30",
    '   name "RotationSet 30"',
    "   tl 200 0",
    "  }",
    " }",
    "}",
  ].join("\n");

  it("names the ProcAnim Editor rather than asking for an op no tool has", () => {
    let msg = "";
    try {
      apply(PAP, { op: "remove_node", node: 30 });
    } catch (e) {
      msg = e instanceof Error ? e.message : String(e);
    }
    expect(msg).toMatch(/still referenced by .*BoneClass/);
    expect(msg).toMatch(/ProcAnim Editor/);
    expect(msg).not.toMatch(/remove those links first/);
  });
});
