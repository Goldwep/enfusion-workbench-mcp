/**
 * Audit A131/A161: the shipped enfusion-mcp.config.example.json, copied as the repo-local
 * enfusion-mcp.config.json, must not blank projectPath or point dataDir/patternsDir at a path
 * relative to the MCP client's working directory. loadConfig applies every file key as given, so
 * the example must leave those keys to the defaults.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { isAbsolute, join, resolve, win32 } from "node:path";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { loadConfig } from "../../src/config.js";

const EXAMPLE = resolve(fileURLToPath(new URL("../..", import.meta.url)), "enfusion-mcp.config.example.json");

describe("enfusion-mcp.config.example.json (A131/A161)", () => {
  it("is valid JSON with no empty-string or relative path values", () => {
    const parsed = JSON.parse(readFileSync(EXAMPLE, "utf-8")) as Record<string, unknown>;
    for (const [key, value] of Object.entries(parsed)) {
      if (typeof value !== "string") continue;
      expect(value, `${key} is empty`).not.toBe("");
      // The example holds Windows paths, so judge them by Windows rules on every platform.
      if (/path|dir/i.test(key)) expect(win32.isAbsolute(value), `${key} is relative: ${value}`).toBe(true);
    }
  });

  it("used as the local config, keeps the default projectPath, dataDir and patternsDir", () => {
    const noHome = join(tmpdir(), "g7-no-such-home-config.json");
    const defaults = loadConfig({ env: {}, localConfigPath: join(tmpdir(), "g7-none.json"), homeConfigPath: noHome });
    const fromExample = loadConfig({ env: {}, localConfigPath: EXAMPLE, homeConfigPath: noHome });
    expect(fromExample.projectPath).toBe(defaults.projectPath);
    expect(fromExample.projectPath).not.toBe("");
    expect(fromExample.dataDir).toBe(defaults.dataDir);
    expect(fromExample.patternsDir).toBe(defaults.patternsDir);
    expect(isAbsolute(fromExample.dataDir)).toBe(true);
  });
});
