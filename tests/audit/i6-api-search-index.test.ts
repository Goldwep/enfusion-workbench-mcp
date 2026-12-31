import { describe, it, expect, afterAll } from "vitest";
import { writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { SearchEngine } from "../../src/index/search-engine.js";
import {
  engineDataDir,
  indexBuildLine,
  noEnumsText,
  registerApiSearch,
} from "../../src/tools/api-search.js";
import { registerComponentSearch } from "../../src/tools/component-search.js";
import { captureTool, textOf } from "../tools/_tool-harness.js";
import { writeFixtureDataDir } from "../index/api-fixture.js";

const REAL_DATA = resolve(dirname(fileURLToPath(import.meta.url)), "../../data");
const fixture = writeFixtureDataDir();
const withMeta = writeFixtureDataDir();
afterAll(() => {
  fixture.cleanup();
  withMeta.cleanup();
});
writeFileSync(
  join(withMeta.dataDir, "api", "scrape-meta.json"),
  JSON.stringify({ buildBranch: "stable_1_88_80", sourceBackfill: { build: "1.8.0.13" } }),
);

// A267: answers name the build the index was scraped from.
describe("index build line", () => {
  it("reads sourceBackfill.build and buildBranch", () => {
    expect(indexBuildLine(withMeta.dataDir)).toBe("Index: 1.8.0.13 scrape (stable_1_88_80)");
    expect(indexBuildLine(fixture.dataDir)).toBe("");
  });

  it("ends api_search and component_search answers with it", async () => {
    const engine = new SearchEngine(withMeta.dataDir);
    const api = captureTool((s) => registerApiSearch(s, engine));
    const text = textOf(
      await api({ query: "WorldEditorAPI", type: "any", source: "all", limit: 5, format: "detailed" }),
    );
    expect(text.endsWith("\n\nIndex: 1.8.0.13 scrape (stable_1_88_80)")).toBe(true);
    const comp = captureTool((s) => registerComponentSearch(s, engine));
    const ctext = textOf(await comp({ query: "zzzz_nothing", category: "any", source: "all", limit: 5 }));
    expect(ctext.endsWith("\n\nIndex: 1.8.0.13 scrape (stable_1_88_80)")).toBe(true);
  });

  // S08: the data folder comes from a public getter, not a cast to the private field.
  it("engineDataDir reads the engine's getDataDir()", () => {
    const engine = new SearchEngine(withMeta.dataDir);
    expect(engine.getDataDir()).toBe(withMeta.dataDir);
    const moved = Object.create(engine) as SearchEngine;
    Object.defineProperty(moved, "getDataDir", { value: () => fixture.dataDir });
    expect(engineDataDir(moved)).toBe(fixture.dataDir);
  });

  it("prints nothing extra when the data folder has no scrape-meta.json", async () => {
    const engine = new SearchEngine(fixture.dataDir);
    const api = captureTool((s) => registerApiSearch(s, engine));
    const text = textOf(
      await api({ query: "WorldEditorAPI", type: "any", source: "all", limit: 5, format: "detailed" }),
    );
    expect(text).not.toContain("Index:");
  });
});

// A256/A264: enum search and fuzzy method hits say what they are.
describe("enum and fuzzy wording", () => {
  it("says the index holds no enum declarations when it holds none", () => {
    expect(noEnumsText("EFoo", 0)).toContain("holds no enum declarations");
    expect(noEnumsText("EFoo", 3)).toBe('No enums found matching "EFoo".');
  });

  // The shipped index (data/): holds top-level enums from the source index (W9); GetPositon only fuzzy-matches.
  const real = new SearchEngine(REAL_DATA);
  const realApi = captureTool((s) => registerApiSearch(s, real));
  const ask = async (args: Record<string, unknown>): Promise<string> =>
    textOf(await realApi({ source: "all", limit: 5, format: "detailed", ...args }));

  it("api_search type enum finds a top-level enum on the shipped index", async () => {
    expect(real.getEnumDeclarationCount()).toBeGreaterThan(0);
    const hit = await ask({ query: "EAccessLevel", type: "enum" });
    expect(hit).toContain("EAccessLevel");
    expect(hit).toContain("top-level enum");
    const none = await ask({ query: "zzzzqqqq", type: "enum" });
    expect(none).toContain('No enums found matching "zzzzqqqq".');
    expect(none).not.toContain("holds no enum declarations");
  });

  it("marks a fuzzy method hit and leaves a name match unmarked", async () => {
    const typo = await ask({ query: "GetPositon", type: "method" });
    expect(typo).toContain("[fuzzy match: the name differs from the query]");
    const exact = await ask({ query: "GetOrigin", type: "method" });
    expect(exact).not.toContain("fuzzy match");
  });
});
