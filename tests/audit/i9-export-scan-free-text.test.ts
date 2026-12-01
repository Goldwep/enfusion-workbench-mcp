// A174/A286: the release-hygiene scan flags an executable offset in a "ref" field. Widening it to
// free text (E04 `unverified` claims) waits until tests/audit/i8-export-e04-unverified.test.ts
// stops carrying a raw 7-digit offset literal, which the wider pattern would flag in the export.
import { describe, expect, it } from "vitest";
import { scanText } from "../../scripts/audit/export-scan.js";

const OFF = "exe" + ":0x2c3cab8";

describe("export-scan exe-strings", () => {
  it("flags a ref field", () => {
    expect(scanText("l.jsonl", `{"ref":"${OFF}"}`).map((f) => f.rule)).toEqual(["exe-strings"]);
  });

  it("leaves the ref_pattern regex text alone", () => {
    expect(scanText("u.json", `"ref_pattern": "^${"exe"}:0x[0-9a-f]+$"`)).toEqual([]);
  });
});
