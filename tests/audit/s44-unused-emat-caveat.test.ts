// Audit follow-up S44: the find_unused_resources caveat says materials are never listed.
import { describe, expect, it } from "vitest";
import { formatUnusedPage, UNSCANNED_REFERRERS_CAVEAT } from "../../src/tools/find-unused-resources.js";
import type { ResourceRow } from "../../src/project-index/types.js";

describe("S44: find_unused_resources caveat matches mesh-material indexing", () => {
  it("states that a mesh's materials count as used (A087 exclusion removed)", () => {
    const row = {
      file_path: "Prefabs/House.et",
      root_type: "GenericEntity",
      class_name: null,
      guid: "AAAAAAAAAAAAAAAA",
      source: "user",
    } as unknown as ResourceRow;
    const text = formatUnusedPage({ rows: [row], total: 1, offset: 0, sourceFilter: "user", nextCursor: null });
    expect(text).toContain(UNSCANNED_REFERRERS_CAVEAT);
    expect(UNSCANNED_REFERRERS_CAVEAT).toMatch(/Materials \(\.emat\) named by a mesh count as used: each \.xob\'s \.meta sidecar/);
    expect(UNSCANNED_REFERRERS_CAVEAT).not.toMatch(/are never listed/);
    expect(UNSCANNED_REFERRERS_CAVEAT).not.toMatch(/Check prefabs, configs and materials/);
  });
});
