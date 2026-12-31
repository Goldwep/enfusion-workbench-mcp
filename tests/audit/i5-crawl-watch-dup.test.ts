/**
 * Cluster 5 follow-ups: journal recovery only on user sources (A067/A246), crawlAsync and the
 * watcher's per-project re-crawl (A126), wb_entity_duplicate's junction-aware destination
 * check (A142).
 */
import { describe, it, expect, afterEach, vi } from "vitest";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { WorkbenchClient } from "../../src/workbench/client.js";
import type { Config } from "../../src/config.js";
import { openProjectIndex } from "../../src/project-index/migrate.js";
import { crawl, crawlAsync } from "../../src/project-index/crawler.js";
import { crawlRootsFor } from "../../src/watch/project-watcher.js";
import { registerWbEntityDuplicate } from "../../src/tools/wb-entity-duplicate.js";

const dirs: string[] = [];
afterEach(() => {
  while (dirs.length) rmSync(dirs.pop()!, { recursive: true, force: true });
});
function tmp(): string {
  const d = mkdtempSync(join(tmpdir(), "i5-"));
  dirs.push(d);
  return d;
}
function addon(src: string, name: string, guid: string): string {
  const root = join(src, name);
  mkdirSync(join(root, "Prefabs"), { recursive: true });
  writeFileSync(join(root, "addon.gproj"), `GameProject {\n ID "${name}"\n GUID "${guid}"\n TITLE "${name}"\n}\n`);
  return root;
}

/** A torn in_progress journal under <root>/.emcp/journals for Prefabs/Foo.et. */
function tornJournal(root: string): { target: string; original: string; torn: string } {
  const target = join(root, "Prefabs", "Foo.et");
  const original = "GenericEntity {\n ID \"AAAA000000000001\"\n}\n";
  const torn = "GenericEntity {\n ID \"BBBB000000000001\"\n}\n";
  writeFileSync(target, torn);
  writeFileSync(`${target}.bak`, original);
  writeFileSync(`${target}.tmp.deadbeef`, torn);
  const journalDir = join(root, ".emcp", "journals");
  mkdirSync(journalDir, { recursive: true });
  writeFileSync(
    join(journalDir, ".atomic-commit.deadbeef.json"),
    JSON.stringify({
      id: "deadbeef",
      status: "in_progress",
      targets: [
        {
          path: target,
          bak: `${target}.bak`,
          tmp: `${target}.tmp.deadbeef`,
          bytes_before: original.length,
          bytes_after: torn.length,
        },
      ],
    }),
  );
  return { target, original, torn };
}

describe("A067/A246: crawl replays journals only under user sources", () => {
  for (const kind of ["workshop", "core"] as const) {
    it(`leaves a journal in a ${kind} source alone`, () => {
      const src = tmp();
      const { target, torn } = tornJournal(addon(src, "Dl", "DEAD000000000003"));
      const db = openProjectIndex(":memory:");
      try {
        const r = crawl(db, [{ path: src, kind }]);
        expect(r.journals.recovered).toBe(0);
        expect(readFileSync(target, "utf-8")).toBe(torn);
      } finally {
        db.close();
      }
    });
  }

  it("still replays one in a user source", () => {
    const src = tmp();
    const { target, original } = tornJournal(addon(src, "Mine", "DEAD000000000004"));
    const db = openProjectIndex(":memory:");
    try {
      expect(crawl(db, [{ path: src, kind: "user" }]).journals.recovered).toBe(1);
      expect(readFileSync(target, "utf-8")).toBe(original);
    } finally {
      db.close();
    }
  });
});

describe("A126: crawlAsync and the watcher's per-project re-crawl", () => {
  it("crawlAsync indexes what crawl indexes", async () => {
    const src = tmp();
    addon(src, "A", "1111000000000001");
    addon(src, "B", "1111000000000002");
    const db1 = openProjectIndex(":memory:");
    const db2 = openProjectIndex(":memory:");
    try {
      const s = crawl(db1, [{ path: src, kind: "user" }]);
      const a = await crawlAsync(db2, [{ path: src, kind: "user" }]);
      expect(a.projectsIndexed).toBe(2);
      expect(a.projectsIndexed).toBe(s.projectsIndexed);
      expect(db2.prepare("SELECT id FROM projects ORDER BY id").all()).toEqual(
        db1.prepare("SELECT id FROM projects ORDER BY id").all(),
      );
    } finally {
      db1.close();
      db2.close();
    }
  });

  it("re-crawls only the owning projects, the whole root for a .gproj or an unowned path", () => {
    const src = tmp();
    const a = addon(src, "A", "2222000000000001");
    const b = addon(src, "B", "2222000000000002");
    addon(src, "C", "2222000000000003");
    const db = openProjectIndex(":memory:");
    try {
      crawl(db, [{ path: src, kind: "user" }]);
      const roots = crawlRootsFor(db, src, [
        join(a, "Prefabs", "X.et"),
        join(a, "Prefabs", "Y.et"),
        join(b, "Prefabs", "Z.et.meta"),
      ]);
      expect(roots.sort()).toEqual([a, b].sort());
      expect(crawlRootsFor(db, src, [join(a, "addon.gproj")])).toEqual([src]);
      expect(crawlRootsFor(db, src, [join(src, "NewAddon", "X.et")])).toEqual([src]);
    } finally {
      db.close();
    }
  });
});

describe("A142: wb_entity_duplicate refuses a destination behind a junction", () => {
  it("does not write through a junction inside the addon", async () => {
    const root = tmp();
    const projectPath = join(root, "project");
    const modDir = join(projectPath, "MyMod");
    mkdirSync(modDir, { recursive: true });
    writeFileSync(join(modDir, "MyMod.gproj"), "GameProject {}");
    const outside = join(root, "outside");
    mkdirSync(outside);
    try {
      symlinkSync(outside, join(modDir, "Escape"), "junction");
    } catch {
      return; // the platform refuses the link: nothing to prove here
    }
    const call = vi.fn(async () => ({ status: "ok" }));
    const client = {
      state: { connected: true, mode: "edit", lastUpdated: Date.now() },
      lastLaunchNotes: [],
      queue: { inFlight: () => null, depth: 0 },
      openProjectMatch: vi.fn(async () => ({ match: "loaded", reported: "MyMod" })),
      call,
    } as unknown as WorkbenchClient;
    type Result = { content: { text: string }[]; isError?: boolean };
    let handler: ((a: Record<string, unknown>, x: unknown) => Promise<Result>) | undefined;
    const server = {
      registerTool: (_n: string, _m: unknown, h: typeof handler) => {
        handler = h;
      },
    } as unknown as McpServer;
    const config = { projectPath, gamePath: join(root, "no-game") } as unknown as Config;
    registerWbEntityDuplicate(server, config, client);
    const res = await handler!(
      { entityName: "Orig", destPath: "Escape/Sub/Copy.et", modName: "MyMod", replaceInScene: false },
      {},
    );
    expect(res.isError).toBe(true);
    expect(res.content[0].text).toMatch(/destPath resolves outside project root/);
    expect(call).not.toHaveBeenCalled();
    expect(existsSync(join(outside, "Sub"))).toBe(false);
  });
});
