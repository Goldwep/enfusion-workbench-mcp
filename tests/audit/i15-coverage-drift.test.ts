import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { run as runReport } from "../../scripts/census/report.js";
import { memoryIo } from "../../scripts/census/cli-common.js";

// A183: report.ts --check existed but nothing ran it, so docs/v2/COVERAGE.md drifted from the
// ledger for two weeks. This guard fails when the committed file differs from what report.ts
// would write. docs/v2/** is not in the public export, so a public clone skips it.
const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..");
const COVERAGE = join(REPO, "docs", "v2", "COVERAGE.md");

describe.skipIf(!existsSync(COVERAGE))("docs/v2/COVERAGE.md drift guard (A183)", () => {
  it("matches report.ts output for the committed ledger", () => {
    const io = memoryIo();
    const code = runReport(["--check"], io);
    expect(io.stdout() + io.stderr()).toContain("COVERAGE.md is up to date");
    expect(code).toBe(0);
  }, 180_000);
});
