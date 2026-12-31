// Audit follow-ups S07 (A160 / A267 README halves) and S39 (A104 ERROR-UX extra_args row).
// The docs are checked against the code they describe, so a drift on either side fails here.
import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { CORE_TOOLS, EXTENDED_TOOLS } from "../../src/manifest/tiers.js";
import { indexBuildLine } from "../../src/tools/api-search.js";
import { validateExtraArgs } from "../../src/server-mgmt/launch.js";

const ROOT = join(__dirname, "..", "..");
const README = readFileSync(join(ROOT, "README.md"), "utf-8");
const ERROR_UX = readFileSync(join(ROOT, "docs", "ERROR-UX.md"), "utf-8");

describe("S07 README: publish-cleanup tools outside the core toolset", () => {
  it("wb_cleanup and workshop_validate_manifest are extended-tier, and the README says how to enable them", () => {
    for (const tool of ["wb_cleanup", "workshop_validate_manifest"]) {
      expect((CORE_TOOLS as readonly string[]).includes(tool)).toBe(false);
      expect((EXTENDED_TOOLS as readonly string[]).includes(tool)).toBe(true);
    }
    expect(README).toContain("ENFUSION_TOOLS=+wb_cleanup,+workshop_validate_manifest");
  });
});

describe("S07 README: api_search / component_search name the index build", () => {
  it("the README quotes the build the shipped index line prints", () => {
    const line = indexBuildLine(join(ROOT, "data"));
    const build = /^Index: (\S+) scrape/.exec(line)?.[1];
    expect(build).toBeTruthy();
    expect(README).toMatch(/`api_search` and `component_search` end every answer with the build/);
    expect(README).toContain(`Index: ${build} scrape`);
  });
});

describe("S39 ERROR-UX: the extra_args row describes value entries", () => {
  it("the validator accepts a value after a flag without '=' and refuses one after a flag with '='", () => {
    expect(() => validateExtraArgs(["-maxFPS", "60"])).not.toThrow();
    expect(() => validateExtraArgs(["-a=b", "60"])).toThrow();
    expect(() => validateExtraArgs(["-maxFPS", '6"0'])).toThrow();
  });

  it("the server_launch extra_args row says so", () => {
    const row = ERROR_UX.split(/\r?\n/).find((l) => l.startsWith("| `server_launch` | invalid extra_args"));
    expect(row).toBeDefined();
    expect(row).not.toContain("Each extra_arg must match");
    expect(row).toContain("a flag without `=` may be followed by one value entry");
    expect(row).toContain("no leading `-`, no double quote or control character");
  });
});
