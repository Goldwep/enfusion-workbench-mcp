/**
 * Audit A079: refactor_move_resource_path treats a case-only rename as a
 * rename, not as "Destination already exists". On a case-insensitive file
 * system (Windows, default macOS) the destination resolves to the source.
 */
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type Database from "better-sqlite3";
import { openProjectIndex } from "../../src/project-index/migrate.js";
import { crawl } from "../../src/project-index/crawler.js";
import { ProjectIndex } from "../../src/project-index/project-index.js";
import {
  registerRefactorMoveResourcePath,
  isCaseOnlySameFile,
} from "../../src/tools/refactor-move-resource-path.js";
import { captureTool, makeConfig, textOf } from "../tools/_tool-harness.js";

const G = "7E7E0000000000AA";
const G_REF = "7E7E0000000000AB";

let base: string;
let mod: string;
let db: Database.Database;
let index: ProjectIndex;

const put = (rel: string, content: string): void => {
  const abs = join(mod, rel);
  mkdirSync(join(abs, ".."), { recursive: true });
  writeFileSync(abs, content);
};

beforeEach(() => {
  base = mkdtempSync(join(tmpdir(), "g26-case-"));
  mod = join(base, "Mod");
  put("addon.gproj", "GameProject {\n ID \"Mod\"\n GUID \"5A5A0000000000AA\"\n TITLE \"Mod\"\n}\n");
  put("Prefabs/base.et", "GenericEntity {\n}\n");
  put("Prefabs/base.et.meta", `MetaFileClass {\n Name "{${G}}Prefabs/base.et"\n}\n`);
  put("Prefabs/Child.et", `GenericEntity : "{${G}}Prefabs/base.et" {\n}\n`);
  put("Prefabs/Child.et.meta", `MetaFileClass {\n Name "{${G_REF}}Prefabs/Child.et"\n}\n`);
  db = openProjectIndex(":memory:");
  index = new ProjectIndex(db);
  crawl(db, [{ path: base, kind: "user" }]);
});

afterEach(() => {
  db.close();
  rmSync(base, { recursive: true, force: true });
});

const caseInsensitiveFs = (): boolean => {
  try {
    readFileSync(join(mod, "PREFABS", "BASE.ET"));
    return true;
  } catch {
    return false;
  }
};

describe("refactor_move_resource_path case-only rename (A079)", () => {
  it("isCaseOnlySameFile: different files and non-case changes are false", () => {
    expect(isCaseOnlySameFile(join(mod, "Prefabs/base.et"), join(mod, "Prefabs/Child.et"))).toBe(false);
    expect(isCaseOnlySameFile(join(mod, "Prefabs/base.et"), join(mod, "Prefabs/base.et"))).toBe(false);
    expect(isCaseOnlySameFile(join(mod, "Prefabs/base.et"), join(mod, "Prefabs/Base.et"))).toBe(
      caseInsensitiveFs(),
    );
  });

  it("commits Prefabs/base.et -> Prefabs/Base.et and rewrites the refs", async () => {
    const tool = captureTool((s) =>
      registerRefactorMoveResourcePath(s, db, index, makeConfig({ projectPath: base })),
    );
    const r = await tool({
      project_root: mod,
      old_path: "Prefabs/base.et",
      new_path: "Prefabs/Base.et",
      commit: true,
      force: true,
    });
    expect(textOf(r)).not.toMatch(/already exists/);
    expect(r.isError).toBeUndefined();
    const names = readdirSync(join(mod, "Prefabs"));
    expect(names).toContain("Base.et");
    expect(names).toContain("Base.et.meta");
    expect(names).not.toContain("base.et");
    expect(readFileSync(join(mod, "Prefabs", "Base.et.meta"), "utf-8")).toContain(`{${G}}Prefabs/Base.et`);
    expect(readFileSync(join(mod, "Prefabs", "Child.et"), "utf-8")).toContain(`{${G}}Prefabs/Base.et`);
  });
});
