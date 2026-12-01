import { describe, expect, it } from "vitest";
import { auditMechanisms, hasTestName, type FileReader, type Mechanism } from "../../scripts/audit/live-safety.js";

// A178: a cited test counted as proof when its title appeared anywhere in the file.
describe("live-safety hasTestName counts only a test that runs", () => {
  it("counts it( and test( calls, also across a line break", () => {
    expect(hasTestName('it("refuses x", () => {})', "refuses x")).toBe(true);
    expect(hasTestName("test('refuses x', () => {})", "refuses x")).toBe(true);
    expect(hasTestName('it.only(\n    "refuses x",\n    () => {})', "refuses x")).toBe(true);
  });

  it("does not count a skipped, todo or conditional test", () => {
    expect(hasTestName('it.skip("refuses x", () => {})', "refuses x")).toBe(false);
    expect(hasTestName('it.todo("refuses x")', "refuses x")).toBe(false);
    expect(hasTestName('it.skipIf(true)("refuses x", () => {})', "refuses x")).toBe(false);
  });

  it("does not count a title in a comment or as a bare string", () => {
    expect(hasTestName('// it("refuses x", () => {})', "refuses x")).toBe(false);
    expect(hasTestName('/*\n it("refuses x", () => {})\n*/', "refuses x")).toBe(false);
    expect(hasTestName('const t = "refuses x";', "refuses x")).toBe(false);
    expect(hasTestName('describe("refuses x", () => {})', "refuses x")).toBe(false);
  });

  it("a glob string holding /* earlier in the file is not taken for a comment", () => {
    expect(hasTestName('const g = `a/**`;\nit("refuses x", () => {})', "refuses x")).toBe(true);
  });

  it("flags a live-harness citation when docs/v2/sessions is absent, not when present", () => {
    const m: Mechanism = {
      id: "m",
      name: "m",
      source: "test",
      impl: [],
      positive: [],
      negative: [{ file: "tests/live-harness/a.test.ts", name: "refuses" }],
    };
    const reader = (files: Record<string, string>, dirs: string[]): FileReader => ({
      exists: (rel) => rel in files || dirs.includes(rel),
      read: (rel) => files[rel]!,
    });
    const files = { "tests/live-harness/a.test.ts": 'it("refuses", () => {});' };
    expect(auditMechanisms([m], reader(files, []))[0]!.negative[0]!.uncollected).toBe(true);
    expect(auditMechanisms([m], reader(files, ["docs/v2/sessions"]))[0]!.negative[0]!.uncollected).toBeUndefined();
  });
});
