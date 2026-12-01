/**
 * Audit A132: a config file that is valid JSON but the wrong shape must not
 * crash loadConfig; bad keys are ignored and the rest of the file applies.
 */
import { afterAll, describe, expect, it } from "vitest";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { loadConfig } from "../../src/config.js";

const dir = mkdtempSync(join(tmpdir(), "g13-config-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

function withFile(name: string, content: string) {
  const p = join(dir, name);
  writeFileSync(p, content);
  return loadConfig({ env: {}, localConfigPath: p, homeConfigPath: join(dir, "none.json") });
}

describe("loadConfig file validation (A132)", () => {
  const defaults = loadConfig({
    env: {},
    localConfigPath: join(dir, "none-a.json"),
    homeConfigPath: join(dir, "none-b.json"),
  });

  it("a file holding null is ignored", () => {
    const c = withFile("null.json", "null");
    expect(c.projectPath).toBe(defaults.projectPath);
  });

  it("a file holding an array is ignored", () => {
    const c = withFile("array.json", "[1,2]");
    expect(c.workbenchPort).toBe(defaults.workbenchPort);
  });

  it("a non-string projectPath is ignored, not a TypeError", () => {
    const c = withFile("num.json", JSON.stringify({ projectPath: 5 }));
    expect(c.projectPath).toBe(defaults.projectPath);
  });

  it("a string or out-of-range workbenchPort is ignored", () => {
    expect(withFile("port-s.json", JSON.stringify({ workbenchPort: "abc" })).workbenchPort).toBe(5775);
    expect(withFile("port-r.json", JSON.stringify({ workbenchPort: 70000 })).workbenchPort).toBe(5775);
  });

  it("well-typed keys in the same file still apply", () => {
    const c = withFile(
      "mixed.json",
      JSON.stringify({ workbenchPort: 6000, workbenchHost: "10.0.0.2", projectPath: null }),
    );
    expect(c.workbenchPort).toBe(6000);
    expect(c.workbenchHost).toBe("10.0.0.2");
    expect(c.projectPath).toBe(defaults.projectPath);
  });
});
