import { describe, expect, it } from "vitest";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { extractAnmRefs, findUnusedClips } from "../../src/animation/find-unused-clips.js";

// A118: a quoted .anm reference whose path contains a space must count as a reference.
describe("A118 animation_find_unused_clips: paths with spaces", () => {
  it("extracts a quoted reference whose folder name has a space", () => {
    const refs = extractAnmRefs('Source "{0123456789ABCDEF}Anims/Weapons/My Rifle/reload.anm"');
    expect([...refs]).toEqual(["anims/weapons/my rifle/reload.anm"]);
  });

  it("still stops at the first .anm on an unquoted line and skips .anm.bak", () => {
    const refs = extractAnmRefs(
      "{1111111111111111}Anims/a.anm {2222222222222222}Anims/b.anm\n" +
        '"{3333333333333333}Anims/c.anm.bak"',
    );
    expect([...refs].sort()).toEqual(["anims/a.anm", "anims/b.anm"]);
  });

  it("does not list a clip in a spaced folder as unused when an AGF references it", () => {
    const root = mkdtempSync(join(tmpdir(), "g11-fuc-"));
    mkdirSync(join(root, "Anims", "My Rifle"), { recursive: true });
    writeFileSync(join(root, "Anims", "My Rifle", "reload.anm"), "x");
    writeFileSync(
      join(root, "graph.agf"),
      'AnimSrcNodeSource Reload {\n Source "{0123456789ABCDEF}Anims/My Rifle/reload.anm"\n}\n',
    );
    const r = findUnusedClips([{ rootPath: root }]);
    expect(r.totalOnDisk).toBe(1);
    expect(r.unused).toEqual([]);
  });
});
