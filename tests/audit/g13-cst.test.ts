/**
 * Audit A116: CST diagnostics must not rescan from byte 0 each time.
 * Audit A243: arrayAdd/createObject with a malformed object spec must answer
 * INVALID_ARGUMENT instead of writing a header-less block or a TypeError.
 */
import { describe, expect, it } from "vitest";
import { CstEditError, parseCst } from "../../src/formats/enfusion-cst.js";

describe("CST diagnostics (A116)", () => {
  it("reports correct line numbers", () => {
    const doc = parseCst("A {\n}\n}\r\n}\r}\n");
    const lines = doc.diagnostics.filter((d) => d.message === "unmatched '}'").map((d) => d.line);
    expect(lines).toEqual([3, 4, 5]);
  });

  it("stays fast on a file full of stray braces", () => {
    const text = "}\n".repeat(80_000); // 160 KB: ~20 s with the per-diagnostic rescan
    const t0 = Date.now();
    const doc = parseCst(text);
    const ms = Date.now() - t0;
    expect(doc.diagnostics).toHaveLength(80_000);
    expect(doc.diagnostics[79_999].line).toBe(80_000);
    expect(ms).toBeLessThan(3000);
  });
});

describe("CST object specs (A243)", () => {
  const base = "Root {\n m_aList {\n }\n}\n";

  function code(fn: () => unknown): string | undefined {
    try {
      fn();
    } catch (e) {
      return e instanceof CstEditError ? e.code : `other: ${String(e)}`;
    }
    return undefined;
  }

  it("refuses an object spec with no key", () => {
    const doc = parseCst(base);
    expect(code(() => doc.arrayAdd("m_aList", { object: {} } as never))).toBe("INVALID_ARGUMENT");
    expect(doc.text).toBe(base);
  });

  it("refuses a nested entry whose value is an object", () => {
    const doc = parseCst(base);
    const spec = { object: { key: "Item", entries: [{ key: "x", value: { a: 1 } }] } };
    expect(code(() => doc.arrayAdd("m_aList", spec as never))).toBe("INVALID_ARGUMENT");
  });

  it("refuses a non-string name", () => {
    const doc = parseCst(base);
    expect(code(() => doc.arrayAdd("m_aList", { object: { key: "Item", name: 5 } } as never))).toBe(
      "INVALID_ARGUMENT",
    );
  });

  it("still writes a valid object spec", () => {
    const doc = parseCst(base);
    doc.arrayAdd("m_aList", { object: { key: "Item", entries: [{ key: "x", value: 1 }] } });
    expect(doc.text).toContain("Item {");
    expect(doc.text).toContain("x 1");
  });
});
