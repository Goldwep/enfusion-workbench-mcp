// Audit group 36: workshop_validate_manifest (A259 publish-dialog fields, A270 path/size bounds).
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  formatManifestReport,
  registerWorkshopValidateManifest,
  validateManifest,
} from "../../src/tools/workshop-validate-manifest.js";
import { captureTool, textOf } from "../tools/_tool-harness.js";

const FIXTURE = resolve(__dirname, "../fixtures/sample-project/addon.gproj");

describe("A259 a Workbench-shaped .gproj", () => {
  it("raises no AUTHOR/VERSION warning and reaches the clean result", () => {
    const { findings, summary } = validateManifest(FIXTURE, readFileSync(FIXTURE, "utf-8"));
    expect(findings).toEqual([]);
    const report = formatManifestReport({ gprojPath: FIXTURE, findings, summary });
    expect(report).toContain("manifest is clean and publish-ready");
    expect(report).not.toMatch(/Author:|Version:|Scenarios:/);
  });

  it("still checks a hand-added VERSION's format", () => {
    const text = 'GameProject {\n ID "X"\n GUID "11AA22BB33CC44DD"\n TITLE "T"\n VERSION "abc"\n}';
    const { findings } = validateManifest(FIXTURE, text);
    expect(findings.map((f) => f.path)).toEqual(["VERSION"]);
  });
});

describe("A270 path bounds", () => {
  let tmp: string;
  beforeAll(() => {
    tmp = mkdtempSync(join(tmpdir(), "g36-manifest-"));
    mkdirSync(join(tmp, "addon"));
    writeFileSync(join(tmp, "secret.png"), "x");
    writeFileSync(join(tmp, "notes.txt"), "hello");
  });
  afterAll(() => rmSync(tmp, { recursive: true, force: true }));

  it("refuses a PREVIEW path outside the addon folder", () => {
    const gproj = join(tmp, "addon", "addon.gproj");
    const text =
      'GameProject {\n ID "X"\n GUID "11AA22BB33CC44DD"\n TITLE "T"\n PREVIEW "../secret.png"\n}';
    const { findings } = validateManifest(gproj, text);
    expect(findings).toEqual([
      expect.objectContaining({ severity: "error", path: "PREVIEW", message: expect.stringMatching(/outside the addon folder/) }),
    ]);
  });

  it("refuses a path that is not a .gproj", async () => {
    const handler = captureTool((s) => registerWorkshopValidateManifest(s));
    const r = await handler({ gproj_path: join(tmp, "notes.txt") });
    expect(r.isError).toBe(true);
    expect(textOf(r)).toMatch(/must name a \.gproj file/);
  });
});
