// A278: preflight refuses a --gproj that is not <sandbox>/EMCP2_sandbox.gproj.
// A281: after a real launch, step 9 refuses a --session-log born before the spawn.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { Lane } from "../../scripts/live/lane.js";
import {
  main,
  sandboxProjectRefusal,
  stepAssertProject,
  type PreflightContext,
} from "../../scripts/live/preflight.js";

describe("pre-flight project guard (A278)", () => {
  it("accepts only <sandbox>/EMCP2_sandbox.gproj in a folder named EMCP2_sandbox", () => {
    const sb = join("T:", "addons", "EMCP2_sandbox");
    expect(sandboxProjectRefusal(sb, join(sb, "EMCP2_sandbox.gproj"))).toBeNull();
    expect(sandboxProjectRefusal(sb, join(sb, "emcp2_SANDBOX.gproj"))).toBeNull();
    expect(sandboxProjectRefusal(sb, join("T:", "addons", "MyMod", "addon.gproj"))).toMatch(
      /^Refusing to launch /,
    );
    expect(sandboxProjectRefusal(join("T:", "addons", "MyMod"), join("T:", "addons", "MyMod", "EMCP2_sandbox.gproj"))).toMatch(
      /not named EMCP2_sandbox/,
    );
  });

  it("main returns 2 for an owner project before any step runs", async () => {
    const root = mkdtempSync(join(tmpdir(), "g10-pre-"));
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const log = vi.spyOn(console, "log").mockImplementation(() => {});
    try {
      const sandbox = join(root, "EMCP2_sandbox");
      mkdirSync(sandbox);
      const code = await main([
        "--purpose",
        "x",
        "--id",
        "g10",
        "--sandbox",
        sandbox,
        "--gproj",
        join(root, "MyMod", "addon.gproj"),
        "--workbench-path",
        join(root, "tools"),
        "--game-path",
        join(root, "game"),
        "--session-log",
        join(root, "none.log"),
        "--lease-path",
        join(root, "lease.json"),
        "--marker-path",
        join(root, "marker"),
        "--lint",
        "passed",
        "--really",
      ]);
      expect(code).toBe(2);
      expect(err.mock.calls.flat().join("\n")).toContain("Refusing to launch");
      expect(log).not.toHaveBeenCalled();
    } finally {
      err.mockRestore();
      log.mockRestore();
      rmSync(root, { recursive: true, force: true });
    }
  });
});

describe("step 9 with a named session log after a real launch (A281)", () => {
  it("refuses a named log whose folder was born before the spawn", async () => {
    const root = mkdtempSync(join(tmpdir(), "g10-pre9-"));
    try {
      const sandbox = join(root, "EMCP2_sandbox");
      mkdirSync(sandbox);
      const old = join(root, "logs", "logs_2026-10-01_09-00-00");
      mkdirSync(old, { recursive: true });
      const named = join(old, "console.log");
      writeFileSync(
        named,
        "ENGINE : Using autosave directory: C:/x/profile/Projects/EMCP2_sandbox/autosaves\n",
      );
      const lane = new Lane({
        id: "g10",
        leasePath: join(root, "lease.json"),
        markerPath: join(root, "marker"),
      });
      lane.start("test");
      const ctx = {
        variant: "default",
        lane,
        really: true,
        platform: "win32",
        sandboxDir: sandbox,
        gproj: join(sandbox, "EMCP2_sandbox.gproj"),
        openedProjectPattern: null,
        sessionLog: named,
        sessionLogAuto: false,
        logsPath: join(root, "logs"),
        pollMs: 1,
        assertWaitMs: 1,
        state: { launchedAt: Date.now() + 60_000 },
      } as unknown as PreflightContext;
      const r = await stepAssertProject(ctx);
      expect(r.ok).toBe(false);
      expect(r.detail).toContain("born before this launch");

      // Without a launch in this run, the named log is still read as given.
      const asGiven = await stepAssertProject({ ...ctx, state: {} });
      expect(asGiven.ok).toBe(true);
      lane.end();
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
