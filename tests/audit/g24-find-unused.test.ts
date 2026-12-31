// Audit group 24: A087. find_unused_resources must say which referrer kinds the index does not read.
import { describe, expect, it } from "vitest";
import { formatUnusedPage } from "../../src/tools/find-unused-resources.js";
import type { ResourceRow } from "../../src/project-index/types.js";

describe("A087: find_unused_resources states the unscanned referrer kinds", () => {
  it("says swept formats count only {GUID} references and mesh materials are read", () => {
    const row = {
      file_path: "Prefabs/House.et",
      root_type: "GenericEntity",
      class_name: null,
      guid: "AAAAAAAAAAAAAAAA",
      source: "user",
    } as unknown as ResourceRow;
    const text = formatUnusedPage({ rows: [row], total: 1, offset: 0, sourceFilter: "user", nextCursor: null });
    for (const ext of [".layer", ".c)", ".bt", ".ct", ".agr", ".agf", ".asi"]) expect(text).toContain(ext);
    expect(text).toMatch(/only references written with their \{GUID\} are counted/);
    expect(text).toMatch(/bare path .* is NOT counted/);
    expect(text).toMatch(/Materials \(\.emat\) named by a mesh count as used/);
    expect(text).toMatch(/Script string references are not indexed/);
    expect(text).not.toMatch(/world layers \(\.layer\), scripts \(\.c[^)]*\) and meshes .* are NOT counted/);
    expect(text).toMatch(/can still be in use/);
  });
});
