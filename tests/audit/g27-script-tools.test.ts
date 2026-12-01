/**
 * Audit group 27 — script_find_rpc_handlers fields (A089), script_class_hierarchy
 * cycle/truncation (A098), script_format mixed EOL (A082), script_lint
 * if_paren_spacing (A090) and missing_super_modded (A091).
 */
import { describe, it, expect, afterAll } from "vitest";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { findRpcHandlers, formatRpcReport } from "../../src/tools/script-find-rpc-handlers.js";
import { indexClassRecords, buildHierarchy, formatHierarchy } from "../../src/tools/script-class-hierarchy.js";
import { formatSource } from "../../src/tools/script-format.js";
import { lintScript } from "../../src/tools/script-lint.js";

const dirs: string[] = [];
function project(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), "g27-"));
  dirs.push(root);
  for (const [rel, text] of Object.entries(files)) {
    const abs = join(root, rel);
    mkdirSync(join(abs, ".."), { recursive: true });
    writeFileSync(abs, text);
  }
  return root;
}
afterAll(() => {
  for (const d of dirs) rmSync(d, { recursive: true, force: true });
});

describe("A089 script_find_rpc_handlers reads fields", () => {
  const src = `class Foo : ScriptComponent
{
	[RplProp(onRplName: "OnX")]
	protected bool m_bX;
	[Attribute("1")]
	protected int m_iY;
	[RplRpc(RplChannel.Reliable, RplRcver.Server)]
	protected void RpcDo() {}
}
`;
  it("finds RplProp and Attribute fields and still finds the RPC method", () => {
    const root = project({ "Scripts/Game/Foo.c": src });
    const prop = findRpcHandlers(root, { attributeName: "RplProp" });
    expect(prop.map((h) => [h.methodName, h.kind])).toEqual([["m_bX", "field"]]);
    expect(prop[0].returnType).toBe("bool");
    expect(findRpcHandlers(root, { attributeName: "Attribute" }).map((h) => h.methodName)).toEqual(["m_iY"]);
    expect(findRpcHandlers(root).map((h) => [h.methodName, h.kind])).toEqual([["RpcDo", "method"]]);
    const text = formatRpcReport({ projectRoot: root, attributeName: "RplProp", hits: prop, filesScanned: 1 });
    expect(text).toContain("protected bool m_bX;");
    expect(text).not.toContain("No RplProp handlers found");
  });
});

describe("A098 script_class_hierarchy cycle and max_depth", () => {
  it("reports a two-class cycle on the start class", () => {
    const root = project({ "A.c": "class A : B\n{\n}\n", "B.c": "class B : A\n{\n}\n" });
    const h = buildHierarchy(indexClassRecords(root), "A");
    expect(h.cycleDetected).toBe(true);
    expect(formatHierarchy({ projectRoot: root, root: h })).toContain("CYCLE DETECTED");
  });

  it("says when max_depth cut the walk", () => {
    const files: Record<string, string> = {};
    for (let i = 0; i < 10; i++) files[`C${i}.c`] = `class C${i} : C${i + 1}\n{\n}\n`;
    const root = project(files);
    const idx = indexClassRecords(root);
    const cut = buildHierarchy(idx, "C0", 5);
    expect(formatHierarchy({ projectRoot: root, root: cut })).toMatch(/Stopped at max_depth after 5 classes: C4/);
    const full = buildHierarchy(idx, "C0", 32);
    expect(full.truncated).not.toBe(true);
    expect(formatHierarchy({ projectRoot: root, root: full })).not.toContain("max_depth");
  });
});

describe("A082 script_format keeps each line's own EOL", () => {
  it("does not rewrite LF lines of a mixed-EOL file to CRLF", () => {
    const src = "a\nb  \r\nc\nd\n";
    const { output, changes } = formatSource(src);
    expect(output).toBe("a\nb\r\nc\nd\n");
    expect(changes.trailingWhitespaceLines).toBe(1);
  });
  it("adds a missing final newline in the dominant EOL", () => {
    expect(formatSource("a\r\nb\r\nc").output).toBe("a\r\nb\r\nc\r\n");
    expect(formatSource("a\nb\nc").output).toBe("a\nb\nc\n");
  });
  it("collapses blank runs and trailing blanks as before", () => {
    const r = formatSource("a\r\n\r\n\r\n\r\nb\r\n\r\n\r\n");
    expect(r.output).toBe("a\r\n\r\n\r\nb\r\n");
    expect(r.changes.blankLineRunsCollapsed).toBeGreaterThan(0);
    expect(r.changes.trailingNewlineAdjusted).toBe(true);
  });
});

describe("A090 script_lint if_paren_spacing follows BI `if (` style", () => {
  it("does not flag `if (` and flags `if(`; ignores comments and strings", () => {
    const src = `class Foo
{
	void Bar()
	{
		if (!m_x) return;
		while(true) {}
		// if(commented)
		string s = "for(x)";
	}
}
`;
    const f = lintScript(src, "Foo.c", ["if_paren_spacing"]).findings;
    expect(f.map((x) => x.line)).toEqual([6]);
    expect(f[0].message).toContain("BI style is `if (...)`");
  });
});

describe("A091 script_lint missing_super_modded checks overrides only", () => {
  it("skips new helpers, statics and constructors; a commented super does not count", () => {
    const src = `modded class SCR_PlayerController
{
	void MyNewHelper() { Print("x"); }
	static void MyStatic() { Print("y"); }
	void SCR_PlayerController() { Print("z"); }
	override void EOnInit(IEntity owner)
	{
		// super.EOnInit(owner);
		Print("w");
	}
	override void EOnFrame(IEntity owner, float t) { super.EOnFrame(owner, t); }
}
`;
    const f = lintScript(src, "X.c", ["missing_super_modded"]).findings;
    expect(f.map((x) => x.message)).toEqual([expect.stringContaining("EOnInit")]);
  });
});
