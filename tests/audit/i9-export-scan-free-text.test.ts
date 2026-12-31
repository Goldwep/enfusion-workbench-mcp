// A174/A286: the release-hygiene scan flags an executable offset anywhere in the text, including
// free text such as E04 `unverified` claims, not only a "ref" field. Offsets under four hex digits
// are not reported.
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

  it("flags an offset inside E04 unverified free text", () => {
    const line = JSON.stringify({ unverified: [`named in the executable: yes (E05 ${OFF})`] });
    expect(scanText("e04.jsonl", line).map((f) => f.rule)).toEqual(["exe-strings"]);
  });

  it("leaves a short offset alone", () => {
    expect(scanText("s.txt", `at ${"exe"}:0x10`)).toEqual([]);
  });
});
