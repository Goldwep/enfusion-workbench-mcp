/**
 * A131/A161 defence in depth: a hand-written config file with "" or a relative
 * dataDir / patternsDir / projectPath must not resolve against the server's cwd.
 */
import { afterAll, describe, expect, it } from "vitest";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";
import { loadConfig } from "../../src/config.js";

const dir = mkdtempSync(join(tmpdir(), "i15-config-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

function load(sub: string, content: unknown) {
  const d = join(dir, sub);
  mkdirSync(d, { recursive: true });
  const p = join(d, "config.json");
  writeFileSync(p, JSON.stringify(content));
  return { d, c: loadConfig({ env: {}, localConfigPath: p, homeConfigPath: join(dir, "none.json") }) };
}

describe("loadConfig file paths (A131/A161)", () => {
  const defaults = loadConfig({
    env: {},
    localConfigPath: join(dir, "none-a.json"),
    homeConfigPath: join(dir, "none-b.json"),
  });

  it("empty strings are skipped, keeping the defaults", () => {
    const { c } = load("empty", { dataDir: "", patternsDir: "", projectPath: "" });
    expect(c.dataDir).toBe(defaults.dataDir);
    expect(c.patternsDir).toBe(defaults.patternsDir);
    expect(c.projectPath).toBe(defaults.projectPath);
  });

  it("relative paths resolve against the config file's directory", () => {
    const { d, c } = load("rel", {
      dataDir: "./data",
      patternsDir: "data/patterns",
      projectPath: "../addons",
    });
    expect(c.dataDir).toBe(resolve(d, "data"));
    expect(c.patternsDir).toBe(resolve(d, "data", "patterns"));
    expect(c.projectPath).toBe(resolve(d, "..", "addons"));
  });

  it("absolute paths are kept as written", () => {
    const abs = resolve(dir, "abs-data");
    const { c } = load("abs", { dataDir: abs });
    expect(c.dataDir).toBe(abs);
  });
});
