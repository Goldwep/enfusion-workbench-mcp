// A mesh's materials are indexed as refs from the .xob: read from its .meta
// sidecar (MaterialAssigns) and, when the sidecar names none, from the .xob
// bytes. Synthetic addon: three materials, one assigned in a sidecar, one
// bound only in the mesh bytes, one unused.
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import type Database from "better-sqlite3";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { openProjectIndex } from "../../src/project-index/migrate.js";
import { crawl } from "../../src/project-index/crawler.js";
import { ProjectIndex } from "../../src/project-index/project-index.js";
import { modelRefNodes } from "../../src/project-index/resource-scan.js";
import { registerFindUnusedResources } from "../../src/tools/find-unused-resources.js";
import { registerRefactorRemoveUnused } from "../../src/tools/refactor-remove-unused.js";
import { registerFindReferences } from "../../src/tools/find-references.js";
import { registerFindBrokenRefs } from "../../src/tools/find-broken-refs.js";
import { registerAssetOrphanScan } from "../../src/tools/asset-orphan-scan.js";

const G_PROJECT = "5A1D0000000000A1";
const G_CRATE = "5A1D0000000000B1";
const G_BARREL = "5A1D0000000000B2";
const G_ASSIGNED = "5A1D0000000000E1";
const G_EMBEDDED = "5A1D0000000000E2";
const G_UNUSED = "5A1D0000000000E3";
const G_PARTIAL = "5A1D0000000000E4"; // bound only in the bytes of a mesh whose sidecar assigns another
const G_DRUM = "5A1D0000000000B3";
const G_PC_COMMON = "5A1D0000000000C1"; // base-game conf, not in the index
const G_ASSIGN_ID = "5A1D0000000000D1"; // MaterialAssignClass node id, not a ref

type Handler = (args: Record<string, unknown>) => Promise<{ content: { text: string }[] }>;

function fakeServer(): { server: McpServer; tools: Map<string, Handler> } {
  const tools = new Map<string, Handler>();
  const server = {
    registerTool: (name: string, _cfg: unknown, h: Handler) => tools.set(name, h),
  } as unknown as McpServer;
  return { server, tools };
}

function meta(guid: string, path: string, configs = ""): string {
  return `MetaFileClass {\n Name "{${guid}}${path}"\n Configurations {\n${configs} }\n}\n`;
}

function xobConfigs(assigns: string): string {
  return (
    `  FBXResourceClass PC {\n   MaterialAssigns {\n${assigns}   }\n` +
    `   Common TXOCommonClass "{5A1D0000000000F1}" : "{${G_PC_COMMON}}Configs/System/ResourceTypes/PC/MeshObjectCommon.conf" {\n   }\n  }\n`
  );
}

/** Build the synthetic addon under `base`; returns the addon root. */
function buildAddon(base: string): string {
  const root = join(base, "SidecarMod");
  const put = (rel: string, data: string | Buffer): void => {
    const abs = join(root, rel);
    mkdirSync(dirname(abs), { recursive: true });
    writeFileSync(abs, data);
  };
  put(
    "addon.gproj",
    `GameProject {\n ID "SidecarMod"\n GUID "${G_PROJECT}"\n TITLE "Sidecar Mod"\n}\n`,
  );
  for (const [g, name] of [
    [G_ASSIGNED, "Assigned"],
    [G_EMBEDDED, "Embedded"],
    [G_UNUSED, "Unused"],
    [G_PARTIAL, "Partial"],
  ]) {
    const rel = `Assets/Props/Data/${name}.emat`;
    put(rel, "MatPBRBasic {\n Roughness 0.5\n}\n");
    put(`${rel}.meta`, meta(g, rel, "  EMATResourceClass PC {\n  }\n"));
  }
  // Crate: material assigned in the sidecar; the mesh bytes carry no strings.
  put("Assets/Props/Crate.xob", Buffer.from([0x46, 0x4f, 0x52, 0x4d, 0, 1, 2, 3, 0xff, 0xfe]));
  put(
    "Assets/Props/Crate.xob.meta",
    meta(
      G_CRATE,
      "Assets/Props/Crate.xob",
      xobConfigs(
        `    MaterialAssignClass "{${G_ASSIGN_ID}}" {\n     SourceMaterial "Wood"\n` +
          `     AssignedMaterial "{${G_ASSIGNED}}Assets/Props/Data/Assigned.emat"\n    }\n`,
      ),
    ),
  );
  // Barrel: empty MaterialAssigns; the material is bound only in the bytes.
  put(
    "Assets/Props/Barrel.xob",
    Buffer.concat([
      Buffer.from([0x46, 0x4f, 0x52, 0x4d, 0x00, 0x10, 0x8a, 0x00]),
      Buffer.from(`{${G_EMBEDDED}}Assets/Props/Data/Embedded.emat`, "latin1"),
      Buffer.from([0x00, 0x00, 0x7b, 0xc3, 0x00, 0x99]),
    ]),
  );
  put("Assets/Props/Barrel.xob.meta", meta(G_BARREL, "Assets/Props/Barrel.xob", xobConfigs("")));
  // Drum: the sidecar assigns one slot; a second material is only in the bytes.
  put(
    "Assets/Props/Drum.xob",
    Buffer.concat([
      Buffer.from([0x46, 0x4f, 0x52, 0x4d, 0x00, 0xff]),
      Buffer.from(`{${G_ASSIGNED}}Assets/Props/Data/Assigned.emat`, "latin1"),
      Buffer.from([0x00, 0x9c]),
      Buffer.from(`{${G_PARTIAL}}Assets/Props/Data/Partial.emat`, "latin1"),
      Buffer.from([0x00]),
    ]),
  );
  put(
    "Assets/Props/Drum.xob.meta",
    meta(
      G_DRUM,
      "Assets/Props/Drum.xob",
      xobConfigs(
        `    MaterialAssignClass "{${G_ASSIGN_ID}}" {\n     SourceMaterial "Steel"\n` +
          `     AssignedMaterial "{${G_ASSIGNED}}Assets/Props/Data/Assigned.emat"\n    }\n`,
      ),
    ),
  );
  return root;
}

describe("model sidecar refs: a mesh is a referrer of its materials", () => {
  let base: string;
  let addonRoot: string;
  let db: Database.Database;
  let index: ProjectIndex;

  beforeEach(() => {
    base = mkdtempSync(join(tmpdir(), "sidecar-refs-"));
    addonRoot = buildAddon(base);
    db = openProjectIndex(":memory:");
    index = new ProjectIndex(db);
    crawl(db, [{ path: base, kind: "user" }]);
  });

  afterEach(() => {
    db.close();
    rmSync(base, { recursive: true, force: true });
  });

  const refsFrom = (file: string): { target_guid: string; ref_kind: string; context: string }[] =>
    db
      .prepare(
        "SELECT target_guid, ref_kind, context FROM resource_refs WHERE source_file = ? ORDER BY target_guid",
      )
      .all(file) as { target_guid: string; ref_kind: string; context: string }[];

  it("records sidecar refs from the .xob, without its own Name GUID or node ids", () => {
    expect(refsFrom("Assets/Props/Crate.xob")).toEqual([
      { target_guid: G_PC_COMMON, ref_kind: "value", context: ".meta" },
      { target_guid: G_ASSIGNED, ref_kind: "value", context: ".meta" },
    ]);
  });

  it("falls back to the .xob bytes when the sidecar names no material", () => {
    expect(refsFrom("Assets/Props/Barrel.xob")).toEqual([
      { target_guid: G_PC_COMMON, ref_kind: "value", context: ".meta" },
      { target_guid: G_EMBEDDED, ref_kind: "value", context: ".xob" },
    ]);
  });

  it("sweeps the .xob bytes even when the sidecar already names a material", () => {
    expect(refsFrom("Assets/Props/Drum.xob")).toEqual([
      { target_guid: G_PC_COMMON, ref_kind: "value", context: ".meta" },
      { target_guid: G_ASSIGNED, ref_kind: "value", context: ".meta" },
      { target_guid: G_PARTIAL, ref_kind: "value", context: ".xob" },
    ]);
  });

  it("does not offer the binary mesh as a file to rewrite", () => {
    expect(index.referencingFiles(G_ASSIGNED)).toEqual([]);
    expect(index.referencingFiles(G_PARTIAL)).toEqual([]);
  });

  it("an unreadable sidecar is reported as a failure, not as an empty result", () => {
    // Replace the sidecar with a directory: stat works, the read throws.
    rmSync(join(addonRoot, "Assets/Props/Crate.xob.meta"));
    mkdirSync(join(addonRoot, "Assets/Props/Crate.xob.meta"));
    const failed = modelRefNodes(join(addonRoot, "Assets/Props/Crate.xob"), true, true, 10, G_CRATE);
    expect(failed.failed).toMatch(/sidecar read failed/);
    expect(failed.nodes).toEqual([]);
  });

  it("findUnusedResources lists exactly the truly unused material", () => {
    const r = index.findUnusedResources({ limit: 100, offset: 0 });
    expect(r.rows.map((x) => x.file_path)).toEqual(["Assets/Props/Data/Unused.emat"]);
    expect(r.total).toBe(1);
  });

  it("find_unused_resources and refactor_remove_unused list only the unused material", async () => {
    const { server, tools } = fakeServer();
    registerFindUnusedResources(server, index);
    registerRefactorRemoveUnused(server, index);
    const unused = (await tools.get("find_unused_resources")!({ limit: 50 })).content[0].text;
    expect(unused).toContain("Unused.emat");
    expect(unused).not.toContain("Assigned.emat");
    expect(unused).not.toContain("Embedded.emat");
    const script = (
      await tools.get("refactor_remove_unused")!({ source: "user", shell: "bash", limit: 500 })
    ).content[0].text;
    expect(script).toContain("Unused.emat");
    expect(script).not.toContain("Assigned.emat");
    expect(script).not.toContain("Embedded.emat");
  });

  it("find_references reports the mesh as a referrer of each material", async () => {
    const { server, tools } = fakeServer();
    registerFindReferences(server, db);
    const assigned = (await tools.get("find_references")!({ guid: G_ASSIGNED, limit: 50, kind: "any" })).content[0].text;
    expect(assigned).toContain("Assets/Props/Crate.xob");
    expect(assigned).toContain(".meta");
    const embedded = (await tools.get("find_references")!({ guid: G_EMBEDDED, limit: 50, kind: "any" })).content[0].text;
    expect(embedded).toContain("Assets/Props/Barrel.xob");
  });

  it("find_broken_refs does not flag sidecar refs to base-game files outside the index", async () => {
    const { server, tools } = fakeServer();
    registerFindBrokenRefs(server, index);
    const text = (await tools.get("find_broken_refs")!({ limit: 50 })).content[0].text;
    expect(text).not.toContain(G_PC_COMMON);
    expect(text).toMatch(/No broken references found/);
  });

  it("asset_orphan_scan counts a mesh's materials as referenced", async () => {
    const { server, tools } = fakeServer();
    registerAssetOrphanScan(server, index);
    const text = (
      await tools.get("asset_orphan_scan")!({ asset_extensions: ["emat"], limit: 50 })
    ).content[0].text;
    expect(text).toContain("Unused.emat");
    expect(text).not.toContain("Assigned.emat");
    expect(text).not.toContain("Embedded.emat");
    expect(text).toMatch(/Found 1 orphan asset/);
  });

  it("an index built before sidecar refs picks them up on the next normal crawl", () => {
    // Simulate the old index: signatures without the sidecar tag, no sidecar refs.
    db.prepare("UPDATE files SET hash = replace(hash, 'sidecar1;', '')").run();
    db.prepare("DELETE FROM resource_refs WHERE context IN ('.meta', '.xob')").run();
    expect(refsFrom("Assets/Props/Crate.xob")).toEqual([]);
    expect(index.findUnusedResources({ limit: 100, offset: 0 }).total).toBe(4);

    const again = crawl(db, [{ path: base, kind: "user" }]);
    expect(again.files.filesSkipped).toBe(1); // only the .gproj (no sidecar) is unchanged
    expect(refsFrom("Assets/Props/Crate.xob").map((r) => r.target_guid)).toContain(G_ASSIGNED);
    expect(refsFrom("Assets/Props/Barrel.xob").map((r) => r.target_guid)).toContain(G_EMBEDDED);
    expect(index.findUnusedResources({ limit: 100, offset: 0 }).rows.map((x) => x.file_path)).toEqual([
      "Assets/Props/Data/Unused.emat",
    ]);

    // Signatures now carry the tag: a further crawl re-reads nothing.
    const third = crawl(db, [{ path: base, kind: "user" }]);
    expect(third.files.filesSkipped).toBe(third.files.filesScanned);
  });

  it("sidecar refs merge with refs parsed from the resource's own text", () => {
    const rel = "Configs/Merge.conf";
    mkdirSync(join(addonRoot, "Configs"), { recursive: true });
    writeFileSync(
      join(addonRoot, rel),
      `SCR_Thing {\n Mat "{${G_ASSIGNED}}Assets/Props/Data/Assigned.emat"\n}\n`,
    );
    writeFileSync(
      join(addonRoot, `${rel}.meta`),
      meta("5A1D0000000000C9", rel, `  ConfResourceClass PC {\n   Extra "{${G_UNUSED}}Assets/Props/Data/Unused.emat"\n  }\n`),
    );
    crawl(db, [{ path: base, kind: "user" }]);
    expect(refsFrom(rel)).toEqual([
      { target_guid: G_ASSIGNED, ref_kind: "asset_path", context: "Mat" },
      { target_guid: G_UNUSED, ref_kind: "value", context: ".meta" },
    ]);
  });
});
