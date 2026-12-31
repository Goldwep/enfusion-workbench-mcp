import { afterEach, describe, expect, it } from "vitest";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { openProjectIndex } from "../../src/project-index/migrate.js";
import { crawl } from "../../src/project-index/crawler.js";
import { ProjectIndex } from "../../src/project-index/project-index.js";
import {
  encodeCursor,
  registerMaterialFindUnusedTextures,
} from "../../src/tools/material-find-unused-textures.js";
import { captureTool, makeConfig, textOf, type ToolHandler } from "../tools/_tool-harness.js";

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

describe("W5: a same-path texture in another addon does not mask an unused one", () => {
  it("compares GUIDs when the texture has a .meta sidecar", async () => {
    const addons = mkdtempSync(join(tmpdir(), "g25-mat-w5-"));
    dirs.push(addons);
    file(addons, "ModA/addon.gproj", 'GameProject {\n ID "ModA"\n GUID "A1A1A1A1A1A1A1A1"\n}\n');
    file(addons, "ModB/addon.gproj", 'GameProject {\n ID "ModB"\n GUID "B2B2B2B2B2B2B2B2"\n}\n');
    // Both addons carry Textures/shared.edds, with different GUIDs.
    file(addons, "ModA/Textures/shared.edds", "a", "AAAAAAAAAAAAAAAA");
    file(addons, "ModB/Textures/shared.edds", "b", "BBBBBBBBBBBBBBBB");
    // ModB's material references its own copy by GUID.
    file(
      addons,
      "ModB/Materials/M.emat",
      'MatPBRBasic {\n BCRMap "{BBBBBBBBBBBBBBBB}Textures/shared.edds"\n}\n',
      "4444444444444444",
    );
    const db = openProjectIndex(":memory:");
    try {
      crawl(db, [{ path: addons, kind: "user" }]);
      const index = new ProjectIndex(db);
      const tool = captureTool((s) =>
        registerMaterialFindUnusedTextures(s, index, makeConfig({ projectPath: addons })),
      );
      const t = textOf(await tool({ project_id: "ModA", limit: 50 }));
      // ModA's copy is unused: the path matches but the GUID does not.
      expect(t).toContain("textures/shared.edds");
      expect(t).toContain("total_count: 1");
      const all = textOf(await tool({ limit: 50 }));
      expect(all).toContain("moda/textures/shared.edds");
      expect(all).not.toContain("modb/textures/shared.edds");
    } finally {
      db.close();
    }
  });
});

describe("textures copied together with their .meta (one GUID on two files)", () => {
  const G = "CCCCCCCCCCCCCCCC";
  async function scan(emat: string): Promise<string> {
    const mod = mkdtempSync(join(tmpdir(), "g25-mat-dup-"));
    dirs.push(mod);
    file(mod, "addon.gproj", 'GameProject {\n ID "ModA"\n GUID "A1A1A1A1A1A1A1A1"\n}\n');
    file(mod, "Textures/a.edds", "x", G);
    file(mod, "Textures/a_copy.edds", "x", G);
    file(mod, "Materials/M.emat", emat, "4444444444444444");
    const db = openProjectIndex(":memory:");
    try {
      crawl(db, [{ path: mod, kind: "user" }]);
      const tool = captureTool((s) =>
        registerMaterialFindUnusedTextures(s, new ProjectIndex(db), makeConfig({ projectPath: mod })),
      );
      return textOf(await tool({ limit: 50 }));
    } finally {
      db.close();
    }
  }

  it("lists the copy when a material names the original, and reports the shared GUID", async () => {
    const t = await scan(`MatPBRBasic {\n BCRMap "{${G}}Textures/a.edds"\n}\n`);
    expect(t).toContain("1. textures/a_copy.edds");
    expect(t).toContain("total_count: 1");
    expect(t).toContain("1 .meta GUID(s) are on more than one .edds file");
    expect(t).toContain(`{${G}}: `);
  });

  it("lists both when no material names the GUID", async () => {
    const t = await scan("MatPBRBasic {\n}\n");
    expect(t).toContain("total_count: 2");
  });

  it("lists neither when the reference's path fits no file, and still reports the shared GUID", async () => {
    const t = await scan(`MatPBRBasic {\n BCRMap "{${G}}Old/place.edds"\n}\n`);
    expect(t).toContain("No unused textures found");
    expect(t).toContain("1 .meta GUID(s) are on more than one .edds file");
  });
});

describe("material_find_unused_textures project_id filter", () => {
  /** Two addons under one root; ModB's material uses a texture that lives in ModA. */
  async function withTwoAddons(
    run: (tool: ToolHandler) => Promise<void>,
  ): Promise<void> {
    const addons = mkdtempSync(join(tmpdir(), "g25-mat-proj-"));
    dirs.push(addons);
    file(addons, "ModA/addon.gproj", 'GameProject {\n ID "ModA"\n GUID "A1A1A1A1A1A1A1A1"\n}\n');
    file(addons, "ModB/addon.gproj", 'GameProject {\n ID "ModB"\n GUID "B2B2B2B2B2B2B2B2"\n}\n');
    file(addons, "ModA/Textures/a_dead.edds", "x");
    file(addons, "ModA/Textures/a_cross.edds", "x");
    file(addons, "ModB/Textures/b_dead.edds", "x");
    file(
      addons,
      "ModB/Materials/M.emat",
      'MatPBRBasic {\n BCRMap "{3333333333333333}Textures/a_cross.edds"\n}\n',
      "4444444444444444",
    );
    const db = openProjectIndex(":memory:");
    try {
      crawl(db, [{ path: addons, kind: "user" }]);
      const index = new ProjectIndex(db);
      const tool = captureTool((s) =>
        registerMaterialFindUnusedTextures(s, index, makeConfig({ projectPath: addons })),
      );
      await run(tool);
    } finally {
      db.close();
    }
  }

  it("lists only the named project's textures, relative to its root", async () => {
    await withTwoAddons(async (tool) => {
      const r = await tool({ project_id: "ModA", limit: 50 });
      const t = textOf(r);
      expect(r.isError).toBeFalsy();
      expect(t).toContain("[project=ModA]");
      expect(t).toContain("1. textures/a_dead.edds");
      expect(t).not.toContain("moda/");
      expect(t).not.toContain("b_dead.edds");
      // Used by ModB's material: cross-project use counts.
      expect(t).not.toContain("a_cross.edds");
      expect(t).not.toContain("pass `project_id`");
    });
  });

  it("without project_id keeps the full scan and names the project ids", async () => {
    await withTwoAddons(async (tool) => {
      const t = textOf(await tool({ limit: 50 }));
      expect(t).toContain("moda/textures/a_dead.edds");
      expect(t).toContain("modb/textures/b_dead.edds");
      expect(t).not.toContain("a_cross.edds");
      expect(t).toContain("pass `project_id` to limit it to one: ModA, ModB.");
    });
  });

  it("errors on an unknown project_id and names the known ids", async () => {
    await withTwoAddons(async (tool) => {
      const r = await tool({ project_id: "NoSuchMod", limit: 50 });
      const t = textOf(r);
      expect(r.isError).toBe(true);
      expect(t).toContain('unknown project_id "NoSuchMod"');
      expect(t).toContain("ModA, ModB");
    });
  });

  it("binds the cursor to the project_id filter; old cursors mean no filter", async () => {
    await withTwoAddons(async (tool) => {
      const first = textOf(await tool({ limit: 1 }));
      const cursor = /next_cursor: (\S+)/.exec(first)?.[1];
      expect(cursor).toBeTruthy();
      const mismatch = await tool({ project_id: "ModA", limit: 1, cursor });
      expect(mismatch.isError).toBe(true);
      expect(textOf(mismatch)).toContain("project_id filter");

      const projCursor = encodeCursor({ o: 0, s: "*", p: "ModA", v: 1 });
      const noFilter = await tool({ limit: 1, cursor: projCursor });
      expect(noFilter.isError).toBe(true);

      // A pre-project_id cursor (no `p`) resumes an unfiltered scan.
      const legacy = Buffer.from(JSON.stringify({ o: 1, s: "*", v: 1 }), "utf-8").toString(
        "base64url",
      );
      const resumed = await tool({ limit: 1, cursor: legacy });
      expect(resumed.isError).toBeFalsy();
      expect(textOf(resumed)).toContain("showing 2-2");
    });
  });
});
