import { afterEach, describe, expect, it } from "vitest";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openProjectIndex } from "../../src/project-index/migrate.js";
import { crawl } from "../../src/project-index/crawler.js";
import { ProjectIndex } from "../../src/project-index/project-index.js";
import { registerMaterialFindUnusedTextures } from "../../src/tools/material-find-unused-textures.js";
import { captureTool, makeConfig, textOf } from "../tools/_tool-harness.js";

const dirs: string[] = [];
afterEach(() => {
  while (dirs.length) rmSync(dirs.pop()!, { recursive: true, force: true });
});

function file(root: string, rel: string, body: string, guid?: string): void {
  const abs = join(root, rel);
  mkdirSync(join(abs, ".."), { recursive: true });
  writeFileSync(abs, body);
  if (guid) writeFileSync(`${abs}.meta`, `MetaFileClass {\n Name "{${guid}}${rel}"\n}\n`);
}

describe("A088: material_find_unused_textures with projectPath = the addons folder", () => {
  it("reads each .emat from its own addon and compares addon-relative paths", async () => {
    const addons = mkdtempSync(join(tmpdir(), "g25-mat-"));
    dirs.push(addons);
    file(addons, "MyMod/addon.gproj", 'GameProject {\n ID "MyMod"\n GUID "AAAABBBBCCCCDDDD"\n}\n');
    file(
      addons,
      "MyMod/Materials/M.emat",
      'MatPBRBasic {\n BCRMap "{1111111111111111}Textures/used_BCR.edds"\n}\n',
      "2222222222222222",
    );
    file(addons, "MyMod/Textures/used_BCR.edds", "x");
    file(addons, "MyMod/Textures/dead_BCR.edds", "x");

    const db = openProjectIndex(":memory:");
    try {
      crawl(db, [{ path: addons, kind: "user" }]);
      const index = new ProjectIndex(db);
      const tool = captureTool((s) =>
        registerMaterialFindUnusedTextures(s, index, makeConfig({ projectPath: addons })),
      );
      const r = await tool({ limit: 50 });
      const t = textOf(r);
      expect(r.isError).toBeFalsy();
      expect(t).toContain("scanned 1 .emat file(s)");
      expect(t).toContain("mymod/textures/dead_bcr.edds");
      expect(t).not.toContain("used_bcr.edds");
    } finally {
      db.close();
    }
  });
});
