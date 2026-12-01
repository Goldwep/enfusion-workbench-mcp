import { describe, it, expect } from "vitest";
import { formatPlan as renamePlan } from "../../src/tools/refactor-rename-project-id.js";
import { formatPlan as normalizePlan } from "../../src/tools/refactor-normalize-dependencies.js";
import { formatReport } from "../../src/tools/script-format.js";

// A071 follow-up: committed messages name the pre-write copy the write returned,
// not a fixed `<path>.bak`.
describe("i18: committed messages print the returned backupPath", () => {
  const bak = "C:/p/x.gproj.bak.1234-uuid";

  it("refactor_rename_project_id", () => {
    const out = renamePlan({ gprojPath: "C:/p/x.gproj", oldId: "A", newId: "B", replaced: 1, mode: "committed", backupPath: bak });
    expect(out).toContain(bak);
    expect(out).not.toContain("<path>.bak");
  });

  it("refactor_normalize_dependencies", () => {
    const out = normalizePlan({ gprojPath: "C:/p/x.gproj", before: ["a", "a"], after: [], changed: true, mode: "committed", backupPath: bak });
    expect(out).toContain(bak);
    expect(out).not.toContain("sidecar created");
  });

  it("script_format", () => {
    const out = formatReport({
      filePath: "C:/p/x.c",
      changes: { trailingWhitespaceLines: 1, blankLineRunsCollapsed: 0, trailingNewlineAdjusted: false },
      totalDelta: 1,
      mode: "committed",
      backupPath: bak,
    });
    expect(out).toContain(bak);
    expect(out).not.toContain("sidecar created");
  });
});
