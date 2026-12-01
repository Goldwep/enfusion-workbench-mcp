// A258: a character AGR with no GlobalTags block (vanilla player_main.agr) is not a failure
// against the built-in default set; an explicit expected_tags list still fails it.
import { describe, expect, it } from "vitest";
import {
  formatPoseLintMarkdown,
  lintWeaponPose,
} from "../../src/animation/weapon-pose-lint.js";

const NO_BLOCK = 'AnimSrcGraph {\n ControlTemplate AnimSrcGCT "{DEF456}" {\n }\n}\n';

describe("A258 weapon_pose_lint: missing GlobalTags block", () => {
  it("passes with no findings when expected_tags is omitted", () => {
    const r = lintWeaponPose(NO_BLOCK);
    expect(r.ok).toBe(true);
    expect(r.globalTagsBlockFound).toBe(false);
    expect(r.findings).toEqual([]);
    expect(r.missingTags).toEqual([]);
    const md = formatPoseLintMarkdown({ filePath: "/tmp/player_main.agr", result: r });
    expect(md).toContain("Status: OK");
    expect(md).toContain("no GlobalTags { ... } block found");
    expect(md).not.toContain("FAILED");
  });

  it("still fails when the caller passes expected_tags explicitly", () => {
    const r = lintWeaponPose(NO_BLOCK, ["WEAPON"]);
    expect(r.ok).toBe(false);
    expect(r.missingTags).toEqual(["WEAPON"]);
    expect(formatPoseLintMarkdown({ filePath: "/tmp/x.agr", result: r })).toContain(
      "Status: FAILED",
    );
  });
});
