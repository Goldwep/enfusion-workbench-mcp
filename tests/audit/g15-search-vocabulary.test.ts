import { describe, it, expect } from "vitest";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { SearchEngine } from "../../src/index/search-engine.js";
import { checkRelativePath, VocabularyError, ERROR_CODES } from "../../src/manifest/vocabulary.js";

const dataDir = resolve(dirname(fileURLToPath(import.meta.url)), "../../data");

function codeOf(fn: () => unknown): string | undefined {
  try {
    fn();
  } catch (e) {
    if (e instanceof VocabularyError) return e.code;
    throw e;
  }
  return undefined;
}

describe("g15 search engine (A256, A264, A265)", () => {
  const engine = new SearchEngine(dataDir);

  it("A265: a class both sets hold is reachable under either source", () => {
    const enf = engine.searchClasses("ServerInfo", "enfusion", 10);
    const arma = engine.searchClasses("ServerInfo", "arma", 10);
    expect(enf.some((c) => c.name === "ServerInfo" && c.source === "enfusion")).toBe(true);
    expect(arma.some((c) => c.name === "ServerInfo" && c.source === "arma")).toBe(true);
    const all = engine.searchClasses("GraphNode", "all", 10).filter((c) => c.name === "GraphNode");
    expect(new Set(all.map((c) => c.source))).toEqual(new Set(["enfusion", "arma"]));
    const any = engine
      .searchAny("RplComponent", "enfusion", 50)
      .filter((r) => r.type === "class" && r.classInfo?.name === "RplComponent");
    expect(any).toHaveLength(1);
  });

  it("A265: getStats counts every loaded class", () => {
    expect(engine.getStats().totalClasses).toBe(engine.getAllClassNames().length);
  });

  it("A264: Class.Method and Method() resolve against the named class and its ancestors", () => {
    const q = engine.searchMethods("IEntity.GetOrigin", "all", 5);
    expect(q.length).toBeGreaterThan(0);
    expect(q.every((r) => r.className === "IEntity")).toBe(true);
    expect(q[0].method.name).toBe("GetOrigin");

    // GenericEntity's parent is IEntity: the inherited method answers.
    const inh = engine.searchMethods("GenericEntity.GetOrigin", "all", 5);
    expect(inh.some((r) => r.className === "IEntity" && r.method.name === "GetOrigin")).toBe(true);

    const paren = engine.searchMethods("GetOrigin()", "all", 5);
    expect(paren.length).toBeGreaterThan(0);
    expect(paren.every((r) => r.method.name === "GetOrigin" && !r.fuzzy)).toBe(true);
  });

  it("A264: fuzzy fallback results are marked", () => {
    const typo = engine.searchMethods("GetPositon", "all", 5);
    expect(typo.length).toBeGreaterThan(0);
    expect(typo.every((r) => r.fuzzy === true)).toBe(true);
    expect(engine.searchMethods("GetOrigin", "all", 3).every((r) => !r.fuzzy)).toBe(true);
  });

  it("A256: plain data structs are not offered as enums; constant classes still are", () => {
    const dmg = engine.searchEnums("BaseDamageContext", "all", 10);
    expect(dmg.some((r) => r.enumInfo.name === "BaseDamageContext")).toBe(false);
    const ts = engine.searchEnums("TraceSphere", "all", 10);
    expect(ts.some((r) => r.enumInfo.name === "TraceSphere")).toBe(false);
    const ok = engine.searchEnums("SCR_SoundEvent", "all", 10);
    expect(ok.some((r) => r.enumInfo.name === "SCR_SoundEvent")).toBe(true);
    // W9: top-level enum declarations from the source index are searchable too.
    expect(engine.getEnumDeclarationCount()).toBeGreaterThan(0);
    const top = engine.searchEnums("EAccessLevel", "all", 10);
    expect(top.some((r) => r.enumInfo.name === "EAccessLevel" && r.topLevel === true)).toBe(true);
    expect(top.find((r) => r.enumInfo.name === "EAccessLevel")?.enumInfo.values.length).toBeGreaterThan(0);
  });
});

describe("g15 vocabulary (A236, A300)", () => {
  it("A236: a colon past the start of a resource path is refused", () => {
    expect(codeOf(() => checkRelativePath("Configs/b.conf:ads.conf"))).toBe("INVALID_ARGUMENT");
    expect(codeOf(() => checkRelativePath("Language/t.st:x.st"))).toBe("INVALID_ARGUMENT");
    expect(codeOf(() => checkRelativePath("{0123456789ABCDEF}Prefabs/a.et:s"))).toBe(
      "INVALID_ARGUMENT",
    );
    expect(checkRelativePath("{0123456789ABCDEF}Prefabs/a.et")).toBe(
      "{0123456789ABCDEF}Prefabs/a.et",
    );
    expect(checkRelativePath("Prefabs\\A.et")).toBe("Prefabs/A.et");
    // The absolute forms keep their own code.
    expect(codeOf(() => checkRelativePath("C:/x/a.et"))).toBe("ABSOLUTE_PATH");
    expect(codeOf(() => checkRelativePath("$profile:a.et"))).toBe("ABSOLUTE_PATH");
  });

  it("A300: the MODAL_OPEN hint no longer claims nothing was sent", () => {
    expect(ERROR_CODES.MODAL_OPEN).not.toContain("nothing was sent");
  });
});
