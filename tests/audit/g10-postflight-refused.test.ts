// A279: postflight --really must fail, not exit 0, when the lane does not hold the lease.
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { Lane } from "../../scripts/live/lane.js";
import { SANDBOX_NAME } from "../../scripts/live/paths.js";
import { runPostflight, type PostflightContext } from "../../scripts/live/postflight.js";
import { takeSnapshot } from "../../scripts/live/snapshot.js";

const NONE = "INFO: No tasks are running which match the specified criteria.\r\n";

function setup(): { root: string; probe: string; ctx: PostflightContext } {
  const root = mkdtempSync(join(tmpdir(), "g10-post-"));
  const sandbox = join(root, SANDBOX_NAME);
  const packDir = join(sandbox, "Scripts", "WorkbenchGame", "EnfusionCensus");
  mkdirSync(packDir, { recursive: true });
  const probe = join(packDir, "ECEN_ProbeMut.c");
  writeFileSync(probe, "// mutating probe\n");
  const before = join(root, "before.json");
  writeFileSync(before, JSON.stringify(takeSnapshot(sandbox, ["Scripts"])));
  const ctx: PostflightContext = {
    // No lease file: the lane holds nothing (a wrong --id, or an expired lease).
    lane: new Lane({ id: "g10", leasePath: join(root, "lease.json"), markerPath: join(root, "m") }),
    really: true,
    platform: "win32",
    beforeManifest: before,
    noise: [],
    registryBefore: null,
    registryKey: null,
    sandboxDir: sandbox,
    removeProbeMut: true,
    closeTimeoutMs: 1_000,
    artifactsDir: join(root, "artifacts"),
    exec: () => NONE,
    powershell: () => Promise.reject(new Error("unexpected PowerShell")),
    windowTitles: () => Promise.reject(new Error("unexpected window probe")),
    now: () => new Date("2026-10-01T12:00:00Z"),
  };
  return { root, probe, ctx };
}

describe("postflight with a refused live gate (A279)", () => {
  it("fails the probe-pack and release steps instead of skipping them as ok", async () => {
    const { root, probe, ctx } = setup();
    try {
      const r = await runPostflight(ctx);
      const step = (n: number) => r.steps.find((s) => s.step === n)!;
      expect(step(1).ok).toBe(true);
      expect(step(4).ok).toBe(false);
      expect(step(4).detail).toMatch(/^refused: /);
      expect(step(5).ok).toBe(false);
      expect(step(5).detail).toContain("does not hold a live lease");
      expect(r.released).toBe(false);
      expect(r.steps.every((s) => s.ok)).toBe(false);
      expect(existsSync(probe)).toBe(true);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("a dry run still reports the same steps as ok and skipped", async () => {
    const { root, ctx } = setup();
    try {
      const r = await runPostflight({ ...ctx, really: false });
      expect(r.steps.find((s) => s.step === 4)!.ok).toBe(true);
      expect(r.steps.find((s) => s.step === 5)!.ok).toBe(true);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
