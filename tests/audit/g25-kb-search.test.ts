import { describe, it, expect } from "vitest";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { searchKb } from "../../src/tools/kb-loader.js";

const kbDir = resolve(dirname(fileURLToPath(import.meta.url)), "../../data/kb");

describe("A263: index keywords with '_', '.', a space or capitals match the query", () => {
  it("an exact class-name keyword returns the note that lists it first", () => {
    const r = searchKb(kbDir, "SCR_FeetLoadoutSlotInfo", 2);
    expect(r.files[0]?.title).toBe("Arma Reforger 1.8 Migration Notes");
  });

  it("a snake_case tool keyword and a spaced keyword match their notes", () => {
    expect(searchKb(kbDir, "weapon_pose_lint", 1).files[0]?.title).toBe("Animation Lint Tools");
    expect(searchKb(kbDir, "far hide", 1).files[0]?.title).toBe(
      "Arma Reforger 1.8 Migration Notes",
    );
  });
});
