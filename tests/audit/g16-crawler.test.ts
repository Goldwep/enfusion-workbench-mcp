import { describe, it, expect, afterEach } from "vitest";
import { join } from "node:path";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { openProjectIndex } from "../../src/project-index/migrate.js";
import { crawl } from "../../src/project-index/crawler.js";
import { ProjectIndex } from "../../src/project-index/project-index.js";

const dirs: string[] = [];
afterEach(() => {
  while (dirs.length) rmSync(dirs.pop()!, { recursive: true, force: true });
});

function tmp(): string {
  const d = mkdtempSync(join(tmpdir(), "g16-crawl-"));
  dirs.push(d);
  return d;
}

function gproj(id: string, guid: string): string {
  return `GameProject {\n ID "${id}"\n GUID "${guid}"\n TITLE "${id}"\n}\n`;
}

/** Write `rel` under `root` with a .meta naming `guid` (when given). */
function file(root: string, rel: string, body: string, guid?: string): void {
  const abs = join(root, rel);
  mkdirSync(join(abs, ".."), { recursive: true });
  writeFileSync(abs, body);
  if (guid) writeFileSync(`${abs}.meta`, `MetaFileClass {\n Name "{${guid}}${rel}"\n}\n`);
}

describe("A123: .gproj discovery ignores case", () => {
  it("indexes a project whose file is addon.GPROJ", () => {
    const src = tmp();
    file(src, "Mod/addon.GPROJ", gproj("UpperMod", "1111222233334444"));
    const db = openProjectIndex(":memory:");
    try {
      const r = crawl(db, [{ path: src, kind: "user" }]);
      expect(r.projectsFound).toBe(1);
      expect(r.projectsIndexed).toBe(1);
      expect(db.prepare("SELECT id FROM projects").all()).toEqual([{ id: "UpperMod" }]);
    } finally {
      db.close();
    }
  });
});

describe("A114: two live roots with one project ID", () => {
  it("keeps the user copy, reports the workshop copy, and does not flip on a re-crawl", () => {
    const user = tmp();
    const workshop = tmp();
    file(user, "MyMod/addon.gproj", gproj("MyMod", "AAAABBBBCCCCDDDD"));
    file(user, "MyMod/Prefabs/OnlyUser.et", "GenericEntity {\n}\n", "0123456789ABCDEF");
    file(workshop, "MyMod/addon.gproj", gproj("MyMod", "AAAABBBBCCCCDDDD"));
    const db = openProjectIndex(":memory:");
    try {
      const r = crawl(db, [
        { path: user, kind: "user" },
        { path: workshop, kind: "workshop" },
      ]);
      expect(r.projectsFound).toBe(2);
      expect(r.projectsIndexed).toBe(1);
      expect(r.errors).toHaveLength(1);
      expect(r.errors[0].reason).toMatch(/already indexed from .*\(user\)/);
      const row = db.prepare("SELECT root_path, source FROM projects WHERE id = ?").get("MyMod") as {
        root_path: string;
        source: string;
      };
      expect(row.source).toBe("user");
      expect(row.root_path).toBe(join(user, "MyMod"));
      expect(new ProjectIndex(db).resolveGuid("0123456789ABCDEF")).not.toBeNull();

      // The workshop watcher re-crawls only its own root: the user row stays.
      crawl(db, [{ path: workshop, kind: "workshop" }]);
      const again = db.prepare("SELECT source FROM projects WHERE id = ?").get("MyMod") as {
        source: string;
      };
      expect(again.source).toBe("user");
      expect(new ProjectIndex(db).resolveGuid("0123456789ABCDEF")).not.toBeNull();
    } finally {
      db.close();
    }
  });

  it("lets the copy take the row once the first root no longer declares the ID", () => {
    const a = tmp();
    const b = tmp();
    file(a, "Mod/addon.gproj", gproj("Same", "AAAABBBBCCCCDDDD"));
    file(b, "Mod/addon.gproj", gproj("Same", "AAAABBBBCCCCDDDD"));
    const db = openProjectIndex(":memory:");
    try {
      crawl(db, [{ path: a, kind: "user" }]);
      // The first copy is re-identified; the second root now owns "Same".
      file(a, "Mod/addon.gproj", gproj("Renamed", "AAAABBBBCCCCDDDE"));
      const r = crawl(db, [{ path: b, kind: "user" }]);
      expect(r.errors).toEqual([]);
      const row = db.prepare("SELECT root_path FROM projects WHERE id = ?").get("Same") as {
        root_path: string;
      };
      expect(row.root_path).toBe(join(b, "Mod"));
    } finally {
      db.close();
    }
  });
});

describe("A115: references from layers and scripts count", () => {
  it("a prefab placed only in a .layer, or named only in a .c, is not unused", () => {
    const src = tmp();
    file(src, "M/addon.gproj", gproj("M", "AAAABBBBCCCCDDDD"));
    file(src, "M/Prefabs/Placed.et", "GenericEntity {\n}\n", "1111111111111111");
    file(src, "M/Prefabs/Scripted.et", "GenericEntity {\n}\n", "2222222222222222");
    file(src, "M/Prefabs/Dead.et", "GenericEntity {\n}\n", "3333333333333333");
    file(
      src,
      "M/worlds/w_Layers/default.layer",
      'GenericEntity : "{1111111111111111}Prefabs/Placed.et" {\n coords 0 0 0\n}\n' +
        'GenericEntity : "{9999999999999999}Prefabs/Other.et" {\n}\n' +
        'SCR_Thing "{5A5A5A5A5A5A5A5A}" {\n}\n',
    );
    file(
      src,
      "M/Scripts/Game/Spawn.c",
      'class X { ResourceName m = "{2222222222222222}Prefabs/Scripted.et"; }\n',
    );
    const db = openProjectIndex(":memory:");
    try {
      const r = crawl(db, [{ path: src, kind: "user" }]);
      expect(r.errors).toEqual([]);
      const unused = new ProjectIndex(db)
        .findUnusedResources({ limit: 50, offset: 0 })
        .rows.map((x) => x.file_path);
      expect(unused).toEqual(["Prefabs/Dead.et"]);
      // A bare braced component id is not recorded as a reference.
      const ids = db.prepare("SELECT target_guid FROM resource_refs").all() as {
        target_guid: string;
      }[];
      expect(ids.map((x) => x.target_guid)).not.toContain("5A5A5A5A5A5A5A5A");
      expect(ids.map((x) => x.target_guid)).toContain("9999999999999999");
    } finally {
      db.close();
    }
  });

  it("re-reads a script an index built before the sweep stored as unchanged", () => {
    const src = tmp();
    file(src, "M/addon.gproj", gproj("M", "AAAABBBBCCCCDDDD"));
    file(src, "M/Prefabs/Scripted.et", "GenericEntity {\n}\n", "2222222222222222");
    // A script with a sidecar: schema v4 gave it a files row but read no refs.
    file(
      src,
      "M/Scripts/Game/Spawn.c",
      'class X { ResourceName m = "{2222222222222222}Prefabs/Scripted.et"; }\n',
      "4444444444444444",
    );
    const db = openProjectIndex(":memory:");
    try {
      crawl(db, [{ path: src, kind: "user" }]);
      // Put the index back to what the pre-sweep scanner left: the bare
      // sidecar signature in `hash` and no refs from the script.
      db.prepare(
        "UPDATE files SET hash = substr(hash, length('sweep1;') + 1) WHERE path = 'Scripts/Game/Spawn.c'",
      ).run();
      db.prepare("DELETE FROM resource_refs WHERE source_file = 'Scripts/Game/Spawn.c'").run();
      const idx = new ProjectIndex(db);
      expect(idx.findUnusedResources({ limit: 50, offset: 0 }).rows.map((x) => x.file_path)).toContain(
        "Prefabs/Scripted.et",
      );

      const r = crawl(db, [{ path: src, kind: "user" }]);
      expect(r.errors).toEqual([]);
      expect(
        idx.findUnusedResources({ limit: 50, offset: 0 }).rows.map((x) => x.file_path),
      ).not.toContain("Prefabs/Scripted.et");

      // Once re-read, an untouched script is skipped again.
      const before = db.prepare("SELECT last_indexed FROM files WHERE path = 'Scripts/Game/Spawn.c'").get();
      crawl(db, [{ path: src, kind: "user" }]);
      expect(db.prepare("SELECT last_indexed FROM files WHERE path = 'Scripts/Game/Spawn.c'").get()).toEqual(before);
    } finally {
      db.close();
    }
  });
});

describe("A120: oversized text files are not handed to the parser", () => {
  it("records the file and still reads its refs by the sweep", () => {
    const src = tmp();
    file(src, "M/addon.gproj", gproj("M", "AAAABBBBCCCCDDDD"));
    file(src, "M/Prefabs/Target.et", "GenericEntity {\n}\n", "4444444444444444");
    const pad = " ".repeat(9 * 1024 * 1024);
    file(
      src,
      "M/worlds/Big.ent",
      `World {\n Ref "{4444444444444444}Prefabs/Target.et"\n${pad}\n}\n`,
      "5555555555555555",
    );
    const db = openProjectIndex(":memory:");
    try {
      const r = crawl(db, [{ path: src, kind: "user" }]);
      const big = r.files.errors.find((e) => e.path === "worlds/Big.ent");
      expect(big?.reason).toMatch(/parse limit/);
      const unused = new ProjectIndex(db)
        .findUnusedResources({ limit: 50, offset: 0 })
        .rows.map((x) => x.file_path);
      expect(unused).not.toContain("Prefabs/Target.et");
    } finally {
      db.close();
    }
  });
});
