/**
 * Audit group 8: source pins for handler fixes that cannot run offline (A020, A025, A026, A028,
 * A030, A033, A034, A037). Each pin fails on the pre-fix source and passes on the fix.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const DIR = join(__dirname, "..", "..", "mod", "Scripts", "WorkbenchGame", "EnfusionMCP");
const read = (f: string) => readFileSync(join(DIR, f), "utf8").replace(/\r\n/g, "\n");

/** The text of `static ... name(` up to the next method separator line. */
function method(src: string, name: string): string {
  const start = src.search(new RegExp(`static [\\w<> ]+ ${name}\\(`));
  expect(start, name).toBeGreaterThanOrEqual(0);
  const end = src.indexOf("//----", start);
  return end < 0 ? src.slice(start) : src.slice(start, end);
}

describe("g8 handler fixes", () => {
  it("A020: wb_layers delete withContents is a dry run without confirm when only child items are held", () => {
    const body = method(read("EMCP_WB_Layers.c"), "DeleteItem");
    const dry = body.indexOf("if ((heldCount > 0 || childTotal > 0) && !req.confirm)");
    expect(dry).toBeGreaterThan(0);
    expect(dry).toBeLessThan(body.indexOf("api.BeginEntityAction("));
  });

  it("A026: wb_layers tree answers the requested sub-scene's active layer", () => {
    const body = method(read("EMCP_WB_Layers.c"), "ReadTree");
    expect(body).toMatch(
      /if \(requested != -1\)\s*current = firstSub;\s*resp\.activeLayer = api\.GetActiveSubsceneLayer\(current\);/,
    );
  });

  it("A028: listArrayItems checks the property exists and resolves dotted paths", () => {
    const src = read("EMCP_WB_ModifyEntity.c");
    const start = src.indexOf('req.action == "listArrayItems"');
    const branch = src.slice(start, src.indexOf('req.action == "addArrayItem"', start));
    expect(branch).toContain("source = ResolveContainerPath(entSrc, req.propertyPath, resolveErr);");
    const varCheck = branch.indexOf("if (source.GetVarIndex(req.propertyKey) < 0)");
    expect(varCheck).toBeGreaterThan(0);
    expect(varCheck).toBeLessThan(branch.indexOf("source.GetObjectArray(req.propertyKey)"));
  });

  it("A025: wb_module save dry run names the refusal confirm would meet", () => {
    const body = method(read("EMCP_WB_Module.c"), "SaveWorld");
    const dry = body.slice(body.indexOf("if (!req.confirm)"), body.indexOf('resp.worldPathForm != "project"'));
    expect(dry).toContain("EMCP_WB_Common.NoWorldReason(worldEditor, api)");
    expect(dry).toContain("would be refused NOT_IN_PROJECT");
    expect(dry).toContain("would be refused NO_WORLD");
  });

  it("A033: wb_validate Answer sends the bare text when there is no code", () => {
    const body = method(read("EMCP_WB_Validate.c"), "Answer");
    expect(body).toMatch(/if \(code == ""\)\s*resp\.message = text;/);
  });

  it("A034: fixTexture names an unfixed fatal check instead of 'nothing to fix'", () => {
    const body = method(read("EMCP_WB_Validate.c"), "FixTexture");
    const fatal = body.indexOf("if (!changed && resp.fatal)");
    const nothing = body.indexOf('Answer(resp, "ok", "", "nothing to fix');
    expect(fatal).toBeGreaterThan(0);
    expect(fatal).toBeLessThan(nothing);
    expect(body.slice(fatal, nothing)).toContain("UnfixedFatalIssue");
  });

  it("A037: wb_view focus says when an explicit distance 0 was replaced", () => {
    const body = method(read("EMCP_WB_View.c"), "FocusEntity");
    expect(body).toMatch(/if \(req\.distance != ""\)\s*replaced = /);
    expect(body).toContain('" m" + replaced, "");');
  });

  it("A030: floaters reports a capped sphere query", () => {
    const src = read("EMCP_WB_WorldTools.c");
    expect(src).toMatch(/if \(m_Found\.Count\(\) >= m_Cap\)\s*\{\s*m_Capped = true;\s*return false;/);
    const body = method(src, "Floaters");
    expect(body).toContain("sphereCapped = collector.m_Capped;");
    expect(body).toMatch(/if \(sphereCapped\)\s*capNote = /);
    expect(body).toContain('answered)" + capNote, "");');
  });
});
