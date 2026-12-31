/**
 * DEC-123 (owner ruling A9): the `.ae` engine-accept clause rests on the `.aw` workspace written with
 * ours being ACCEPTED (EV-W11-433) and on this byte comparison. animation_workspace `create` writes
 * its empty event table into a temp project, offline (no client, nothing registered), and the bytes
 * are compared with the vanilla table the W11 battery plants as its control (tests/live/w11.live.ts
 * AE_CONTROLS: `Assets/Weapons/Rifles/AK74/ak_type.ae`, 18 bytes).
 *
 * Read from the installed game's paks; skipped, as the other vanilla-corpus tests are, when there is
 * no game install (openVanillaCorpus). Nothing from the game is copied into the repository.
 */
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parseCstBytes } from "../../src/formats/enfusion-cst.js";
import { runAnimationWorkspace } from "../../src/tools/animation-workspace.js";
import { makeConfig } from "../tools/_tool-harness.js";
import { REPO_ROOT, loadBaseline, openVanillaCorpus } from "./_corpus.js";

const open = openVanillaCorpus(loadBaseline(), { ignoreBaseline: true });

/** The vanilla control W11 compares against (w11.live.ts AE_CONTROLS, first entry). */
const VANILLA_AE = "Assets/Weapons/Rifles/AK74/ak_type.ae";

describe.skipIf(open.skip !== undefined)("animation_workspace create: the .ae against the vanilla table", () => {
  const corpus = open.corpus!;

  it("names the same vanilla control as the W11 battery", () => {
    const w11 = readFileSync(join(REPO_ROOT, "tests", "live", "w11.live.ts"), "utf-8");
    expect(w11).toContain(`from: "${VANILLA_AE}"`);
  });

  it("the created .ae is byte-identical to the vanilla ak_type.ae", async () => {
    const vanillaPath = corpus.list("ae").find((p) => p.toLowerCase() === VANILLA_AE.toLowerCase());
    expect(vanillaPath, `${VANILLA_AE} in the paks`).toBeDefined();
    const vanilla = corpus.read(vanillaPath!);
    const root = mkdtempSync(join(tmpdir(), "ae-bytes-"));
    try {
      const r = await runAnimationWorkspace(
        { action: "create", target: "anims/W.aw", confirm: true },
        makeConfig({ projectPath: root }),
        { vfs: null },
      );
      if (!r.ok) throw new Error(`${r.code}: ${r.message}`);
      const ours = readFileSync(join(root, "anims", "W_EventTable.ae"));
      expect(ours.length).toBe(18);
      expect(Buffer.compare(ours, vanilla)).toBe(0);
      // Ours parses and serialises back to the same bytes, as every vanilla .ae does (gate 1).
      expect(Buffer.compare(parseCstBytes(ours).toBytes(), ours)).toBe(0);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
