import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { checkTest, ROWS } from "../../scripts/audit/write-safety.js";

describe("write-safety checkTest counts only a test call that runs (A178)", () => {
  const tmp = mkdtempSync(join(tmpdir(), "i8-ws-"));
  mkdirSync(join(tmp, "tests"));
  afterAll(() => rmSync(tmp, { recursive: true, force: true }));
  const found = (src: string): boolean => {
    writeFileSync(join(tmp, "tests", "x.test.ts"), src);
    return checkTest({ file: "tests/x.test.ts", needle: "gives every file back" }, tmp);
  };

  it("finds the needle at the start of an it( or test( name", () => {
    expect(found('it("gives every file back byte for byte", () => {});')).toBe(true);
    expect(found("test('gives every file back', () => {});")).toBe(true);
  });

  it("refuses a skipped, todo or commented test, or the text outside a test call", () => {
    expect(found('it.skip("gives every file back byte for byte", () => {});')).toBe(false);
    expect(found('it.todo("gives every file back");')).toBe(false);
    expect(found('// it("gives every file back", () => {});')).toBe(false);
    expect(found('/*\n it("gives every file back", () => {});\n*/')).toBe(false);
    expect(found('const s = "gives every file back";')).toBe(false);
    expect(found('describe("gives every file back", () => {});')).toBe(false);
    expect(found('it("x gives every file back", () => {});')).toBe(false);
  });

  it("still counts an environment-gated corpus test", () => {
    expect(found('it.skipIf(!existsSync(X))("gives every file back", () => {});')).toBe(true);
    expect(found("(n > 0 ? it : it.skip)(`gives every file back${s}`, () => {});")).toBe(true);
  });

  it("lists animation_graph author and setup as whole-replace (A068)", () => {
    const row = ROWS.find((r) => r.tool === "animation_graph")!;
    expect(row.actions.split(" ")).toEqual(expect.arrayContaining(["author", "setup"]));
    expect(row.writeClass?.kind).toBe("whole-replace");
  });
});
