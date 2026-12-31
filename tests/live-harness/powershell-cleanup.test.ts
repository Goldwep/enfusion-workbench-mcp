import { afterAll, describe, expect, it, vi } from "vitest";

// A failing rmSync (EBUSY/EPERM from a scanner holding the temp script) must not leave
// runPowerShell's promise unresolved (delta audit, live-and-release), and a temp folder that
// cannot be written must give ok:false, not a throw.
const state = vi.hoisted(() => ({ failWrite: false, kept: [] as string[] }));

vi.mock("node:fs", async (orig) => {
  const real = await orig<typeof import("node:fs")>();
  return {
    ...real,
    rmSync: (p: string) => {
      state.kept.push(String(p));
      throw Object.assign(new Error("EBUSY: resource busy or locked"), { code: "EBUSY" });
    },
    writeFileSync: (...a: Parameters<typeof real.writeFileSync>) => {
      if (state.failWrite) throw Object.assign(new Error("EPERM: operation not permitted"), { code: "EPERM" });
      return real.writeFileSync(...a);
    },
  };
});

import {
  MAX_ENCODED_SCRIPT_CHARS,
  runPowerShell,
} from "../../scripts/live/powershell.js";

// The mock keeps every temp folder it was asked to remove; remove them for real afterwards.
afterAll(async () => {
  const { rmSync: realRmSync } = await vi.importActual<typeof import("node:fs")>("node:fs");
  for (const p of state.kept) realRmSync(p, { recursive: true, force: true });
});

const longScript = (body: string): string => `${body}\n# ${"x".repeat(MAX_ENCODED_SCRIPT_CHARS)}`;

describe.runIf(process.platform === "win32")("runPowerShell temp-script cleanup", () => {
  it("resolves with the script output when removing the temp folder throws", async () => {
    const r = await runPowerShell(longScript("Write-Output 'cleanup-ok'"), { timeoutMs: 60_000 });
    expect(r.ok).toBe(true);
    expect(r.stdout).toContain("cleanup-ok");
    expect(state.kept.length).toBeGreaterThan(0);
  }, 90_000);

  it("returns ok:false, without throwing, when the script cannot be written", async () => {
    state.failWrite = true;
    try {
      const r = await runPowerShell(longScript("Write-Output 'never-runs'"));
      expect(r.ok).toBe(false);
      expect(r.error).toContain("could not write the script");
    } finally {
      state.failWrite = false;
    }
  });
});
