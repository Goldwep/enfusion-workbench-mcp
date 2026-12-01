// Audit group 22: animation_graph author/setup write safety (A068, A215, A216), the authored
// link and ids (A222), validate of an .agr (A223), edit read-back (A219), and animation_set
// addColumn/addAnimation on a group without the block (A217).
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

const flip = vi.hoisted(() => ({ corrupt: false }));
vi.mock("../../src/utils/atomic-write.js", async (orig) => {
  const real = await orig<typeof import("../../src/utils/atomic-write.js")>();
  return {
    ...real,
    writeFileAtomic: (p: string, data: string | Buffer, ...rest: unknown[]) => {
      if (flip.corrupt) return (real.writeFileAtomic as (...a: unknown[]) => unknown)(p, "corrupt");
      return (real.writeFileAtomic as (...a: unknown[]) => unknown)(p, data, ...rest);
    },
  };
});

import { CstDocument } from "../../src/formats/enfusion-cst.js";
import {
  runAnimationGraph,
  type AnimationGraphArgs,
} from "../../src/tools/animation-graph.js";
import { addAnimation, addColumn, viewAst } from "../../src/tools/animation-set.js";
import { makeConfig } from "../tools/_tool-harness.js";

const tmp = mkdtempSync(join(tmpdir(), "g22-anim-"));
const project = join(tmp, "project");
const config = makeConfig({
  projectPath: project,
  gamePath: join(tmp, "game"),
  dataDir: join(tmp, "data"),
});

function put(rel: string, text: string): void {
  const p = join(project, rel);
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, text);
}
const read = (rel: string) => readFileSync(join(project, rel), "utf-8");
const run = (a: Partial<AnimationGraphArgs> & { action: AnimationGraphArgs["action"] }) =>
  runAnimationGraph(a as AnimationGraphArgs, config);

beforeEach(() => {
  flip.corrupt = false;
  rmSync(project, { recursive: true, force: true });
  mkdirSync(project, { recursive: true });
});
afterAll(() => rmSync(tmp, { recursive: true, force: true }));

describe("A068/A215: author and setup keep an existing .agr/.ast", () => {
  it("author refuses, setup skips the write, overwrite:true replaces with a .bak", () => {
    put("anims/Truck.agr", "USER AGR");
    put("anims/Truck.ast", "USER AST");
    const a = run({ action: "author", vehicleName: "Truck", outputPath: "anims" });
    expect(a.isError).toBe(true);
    expect(a.text).toContain("overwrite");
    const s = run({ action: "setup", vehicleName: "Truck", outputPath: "anims" });
    expect(s.text).toContain("Not written");
    expect(s.text).toContain("Verification Checklist");
    expect(read("anims/Truck.agr")).toBe("USER AGR");
    expect(read("anims/Truck.ast")).toBe("USER AST");

    const o = run({ action: "author", vehicleName: "Truck", outputPath: "anims", overwrite: true });
    expect(o.isError).toBe(false);
    expect(read("anims/Truck.agr")).toContain('DefaultRunNode "MasterControl"');
    expect(read("anims/Truck.agr.bak")).toBe("USER AGR");
    expect(read("anims/Truck.ast.bak")).toBe("USER AST");
    expect(o.text).toContain("anims/Truck.agr.bak");
  });

  it("refuses when only one of the pair exists", () => {
    put("anims/Truck.ast", "USER AST");
    expect(run({ action: "author", vehicleName: "Truck", outputPath: "anims" }).isError).toBe(true);
    expect(existsSync(join(project, "anims/Truck.agr"))).toBe(false);
    expect(read("anims/Truck.ast")).toBe("USER AST");
  });
});

describe("A216: no outputPath writes nothing", () => {
  it("author refuses and setup says why, no folder named undefined", () => {
    const a = run({ action: "author", vehicleName: "Jeep" });
    expect(a.isError).toBe(true);
    expect(a.text).toContain("outputPath");
    const s = run({ action: "setup", vehicleName: "Jeep" });
    expect(s.text).toContain("outputPath");
    expect(existsSync(join(project, "undefined"))).toBe(false);
  });
});

describe("A222: the authored pair links to itself with real object ids", () => {
  it("AnimSetTemplate names the written .ast; ids are 16 hex and distinct", () => {
    expect(run({ action: "author", vehicleName: "Jeep", outputPath: "Out/V" }).isError).toBe(false);
    const agr = read("Out/V/Jeep.agr");
    expect(agr).toContain('AnimSetTemplate "{PLACEHOLDER_GUID}Out/V/Jeep.ast"');
    expect(agr).not.toMatch(/PLACEHOLDER_GUID_\d/);
    expect(agr).toMatch(/ControlTemplate AnimSrcGCT "\{[0-9A-F]{16}\}"/);
    expect(agr).toMatch(/Debug AnimSrcGD "\{[0-9A-F]{16}\}"/);
    const ast = read("Out/V/Jeep.ast");
    expect(ast).not.toContain("PLACEHOLDER");
    const run2 = run({
      action: "author",
      vehicleName: "Two",
      outputPath: "Out/V",
      seatTypes: ["driver", "gunner"],
    });
    expect(run2.isError).toBe(false);
    const ids = [...read("Out/V/Two.ast").matchAll(/AnimationGroup "\{([0-9A-F]{16})\}"/g)].map(
      (m) => m[1],
    );
    expect(ids).toHaveLength(2);
    expect(new Set(ids).size).toBe(2);
  });
});

const agf = (node: string) =>
  [
    "AnimSrcGraphFile {",
    " Sheets {",
    "  AnimSrcGraphSheet Master {",
    "   Nodes {",
    `    AnimSrcNodeBindPose ${node} {`,
    "    }",
    "   }",
    "  }",
    " }",
    "}",
    "",
  ].join("\n");

describe("A223: validate of an .agr reports the .agr rules once", () => {
  it("V15 fires once per missing tag, not once per listed .agf", () => {
    put("G/a.agf", agf("MasterControl"));
    put("G/b.agf", agf("Other"));
    put(
      "G/g.agr",
      [
        "AnimSrcGraph {",
        " GraphFilesResourceNames {",
        '  "{3333333333333333}G/a.agf"',
        '  "{4444444444444444}G/b.agf"',
        " }",
        ' DefaultRunNode "Nowhere"',
        "}",
        "",
      ].join("\n"),
    );
    const res = JSON.parse(run({ action: "validate", path: "G/g.agr", limit: 200 }).text) as {
      readback: {
        files: { path: string }[];
        errorCount: number;
        warningCount: number;
        issues: { id: string; file: string }[];
      };
    };
    const rb = res.readback;
    const byId = (id: string) => rb.issues.filter((i) => i.id === id);
    expect(byId("V15")).toHaveLength(2);
    expect(byId("V06")).toHaveLength(1);
    expect(byId("V14").length).toBeLessThanOrEqual(1);
    for (const id of ["V06", "V14", "V15"]) for (const i of byId(id)) expect(i.file).toBe("G/g.agr");
    expect(rb.files.map((f) => f.path)).toEqual(["G/a.agf", "G/b.agf"]);
    expect(rb.errorCount + rb.warningCount).toBe(rb.issues.length);
  });
});

describe("A219: edit with a read-back that differs is SAVE_FAILED", () => {
  it("answers SAVE_FAILED naming the backup, not ok", () => {
    put("G/a.agf", agf("MasterControl"));
    flip.corrupt = true;
    const r = run({
      action: "edit",
      path: "G/a.agf",
      op: "addSheet",
      name: "S2",
      confirm: true,
    });
    flip.corrupt = false;
    const res = JSON.parse(r.text) as { ok: boolean; code?: string; next?: string };
    expect(r.isError).toBe(true);
    expect(res.ok).toBe(false);
    expect(res.code).toBe("SAVE_FAILED");
    expect(res.next).toContain("G/a.agf.bak");
  });
});

describe("A217: addColumn/addAnimation create a missing block", () => {
  const ast = (inner: string[]) =>
    [
      "AnimSetTemplateSource {",
      " Groups {",
      '  AnimSetTemplateSource_AnimationGroup "{5555555555555555}" {',
      '   Name "Loco"',
      ...inner,
      "  }",
      " }",
      "}",
      "",
    ].join("\n");

  it("adds Columns after Animations when the group has none", () => {
    const w = { doc: new CstDocument(ast(["   Animations {", '    "Idle"', "   }"])) };
    addColumn(w, { group: "Loco", column: "Default" });
    expect(viewAst(w.doc).groups[0].columns).toEqual(["Default"]);
    const t = w.doc.serialize();
    expect(t.indexOf("Columns")).toBeGreaterThan(t.indexOf("Animations"));
  });

  it("adds Animations before Columns when the group has none", () => {
    const w = { doc: new CstDocument(ast(["   Columns {", '    "Default"', "   }"])) };
    addAnimation(w, { group: "Loco", animation: "Idle" });
    expect(viewAst(w.doc).groups[0].animations).toEqual(["Idle"]);
    const t = w.doc.serialize();
    expect(t.indexOf("Animations")).toBeLessThan(t.indexOf("Columns"));
    expect(t.indexOf("Animations")).toBeGreaterThan(t.indexOf("Name"));
  });
});
