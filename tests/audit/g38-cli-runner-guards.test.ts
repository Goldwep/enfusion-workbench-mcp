import { describe, it, expect } from "vitest";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  headlessSpawnBlocker,
  probeWorkbenchPids,
  resolveWorkbenchExe,
  runWorkbench,
} from "../../src/workbench/cli-runner.js";

const EXE = "ArmaReforgerWorkbenchSteamDiag.exe";

// A109: an unreadable process table must not read as "no Workbench running".
describe("headless spawn guard fails closed (A109)", () => {
  it.runIf(process.platform === "win32")("probeWorkbenchPids returns null when tasklist throws", () => {
    expect(
      probeWorkbenchPids(() => {
        throw new Error("ENOENT");
      }),
    ).toBeNull();
  });

  it("headlessSpawnBlocker refuses on an unknown process table", () => {
    const msg = headlessSpawnBlocker(null);
    expect(msg).not.toBeNull();
    expect(msg).toContain("could not read the process table");
  });

  it("still allows a spawn when the table is read and empty", () => {
    expect(headlessSpawnBlocker([])).toBeNull();
  });
});

// A009: workbenchPath may be the Tools root or its Workbench subdirectory.
describe("headless exe resolution accepts both layouts (A009)", () => {
  it("finds the exe under <tools>/Workbench and directly under <workbenchPath>", () => {
    const tools = mkdtempSync(join(tmpdir(), "emcp-g38-"));
    try {
      const wbDir = join(tools, "Workbench");
      mkdirSync(wbDir);
      writeFileSync(join(wbDir, EXE), "");
      expect(resolveWorkbenchExe(tools)).toBe(join(wbDir, EXE));
      // ENFUSION_WORKBENCH_PATH set to the Workbench subdirectory itself.
      expect(resolveWorkbenchExe(wbDir)).toBe(join(wbDir, EXE));
    } finally {
      rmSync(tools, { recursive: true, force: true });
    }
  });

  it("reports the Tools-root form when neither exists", async () => {
    const empty = mkdtempSync(join(tmpdir(), "emcp-g38-"));
    try {
      expect(resolveWorkbenchExe(empty)).toBe(join(empty, "Workbench", EXE));
      await expect(runWorkbench({ workbenchPath: empty, args: [] })).rejects.toThrow(
        /Workbench exe not found/,
      );
    } finally {
      rmSync(empty, { recursive: true, force: true });
    }
  });
});
