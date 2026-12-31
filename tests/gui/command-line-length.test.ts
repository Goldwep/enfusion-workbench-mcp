import { describe, expect, it } from "vitest";
import {
  FILE_BOOTSTRAP,
  MAX_ENCODED_SCRIPT_CHARS,
  UTF8_OUTPUT_PRELUDE,
  buildListWindowsScript,
  buildSnapshotScript,
  planPowerShellStart,
  powershellArgs,
} from "../../src/gui/uia.js";
import { buildDriverScript } from "../../src/gui/driver.js";

/**
 * Windows refuses a command line past 32,767 characters with ENAMETOOLONG. The snapshot script
 * crossed that in the 2026-11-30 audit fixes and every wb_gui snapshot and find failed live on
 * 2026-12-01.
 */
const WINDOWS_LIMIT = 32_767;
/** The argv joined, plus room for the PowerShell exe path and quoting. */
const argvLength = (text: string): number => powershellArgs(text).join(" ").length + 200;

describe("GUI PowerShell scripts fit the Windows command line", () => {
  const scripts: Array<[string, string]> = [
    ["list windows", buildListWindowsScript()],
    ["snapshot", buildSnapshotScript()],
    ["driver", buildDriverScript()],
  ];

  for (const [name, script] of scripts) {
    it(`${name}: the argv that is started stays under the limit`, () => {
      const start = planPowerShellStart(script);
      const sent = start.viaFile ? FILE_BOOTSTRAP : start.text;
      expect(argvLength(sent)).toBeLessThan(WINDOWS_LIMIT);
    });
  }

  it("the threshold itself leaves room under the limit", () => {
    expect(argvLength("x".repeat(MAX_ENCODED_SCRIPT_CHARS))).toBeLessThan(WINDOWS_LIMIT);
  });

  it("the snapshot script takes the file route (it no longer fits argv)", () => {
    const start = planPowerShellStart(buildSnapshotScript());
    expect(start.viaFile).toBe(true);
    expect(start.text.startsWith(UTF8_OUTPUT_PRELUDE)).toBe(true);
  });

  it("a short script still travels as -EncodedCommand", () => {
    expect(planPowerShellStart("Write-Output 1").viaFile).toBe(false);
  });
});
