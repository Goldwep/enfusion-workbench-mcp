import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import { SearchEngine } from "../../src/index/search-engine.js";
import { registerApiSearch } from "../../src/tools/api-search.js";
import { runAnimationWorkspace, workspaceSkeleton } from "../../src/tools/animation-workspace.js";
import { buildOrphanList, computeOrphans } from "../../src/tools/asset-orphan-scan.js";
import { invalidateAssetCache, registerAssetSearch } from "../../src/tools/asset-search.js";
import { runAudio } from "../../src/tools/audio.js";
import { registerBuildingSetup } from "../../src/tools/building-setup.js";
import { captureTool, makeConfig, textOf } from "../tools/_tool-harness.js";
import { cls, method, writeFixtureDataDir } from "../index/api-fixture.js";

const dirs: string[] = [];
function tmp(tag: string): string {
  const d = mkdtempSync(join(tmpdir(), `g23-${tag}-`));
  dirs.push(d);
  return d;
}
function put(root: string, rel: string, text: string): void {
  const f = join(root, rel);
  mkdirSync(join(f, ".."), { recursive: true });
  writeFileSync(f, text);
}
afterAll(() => {
  for (const d of dirs) rmSync(d, { recursive: true, force: true });
});

const GUID = "0123456789ABCDEF";

// ── A225 ─────────────────────────────────────────────────────────────────────

describe("A225: animation_workspace create removes what it wrote when a later write fails", () => {
  it("an event table under a file leaves no .aw behind, and a retry is not refused", async () => {
    const root = tmp("aw");
    put(root, "A/readme.txt", "x");
    const config = makeConfig({ projectPath: root });
    const r = await runAnimationWorkspace(
      {
        action: "create",
        target: "A/x.aw",
        eventTable: "A/readme.txt/x.ae",
        confirm: true,
      },
      config,
      { vfs: null },
    );
    expect(r.ok).toBe(false);
    expect(existsSync(join(root, "A", "x.aw"))).toBe(false);
    if (!r.ok) expect(r.message).toContain("removed again");
    const again = await runAnimationWorkspace(
      { action: "create", target: "A/x.aw", skipEventTable: true, confirm: true },
      config,
      { vfs: null },
    );
    expect(again.ok).toBe(true);
  });
});

// ── A227 ─────────────────────────────────────────────────────────────────────

describe("A227: animation_workspace read says how many warnings it cut", () => {
  it("55 unresolved instances give 50 warnings and a count of the rest", async () => {
    const root = tmp("awr");
    const instances = Array.from({ length: 55 }, (_, i) => `{${GUID}}A/missing_${i}.asi`);
    put(root, "A/w.aw", workspaceSkeleton({ instances }));
    const r = await runAnimationWorkspace(
      { action: "read", path: "A/w.aw" },
      makeConfig({ projectPath: root }),
      { vfs: null },
    );
    if (!r.ok) throw new Error(r.message);
    expect(r.warnings).toHaveLength(51);
    expect(r.warnings[50]).toBe("5 more warning(s) not shown");
  });
});

// ── A266 ─────────────────────────────────────────────────────────────────────

const apiFixture = writeFixtureDataDir({
  arma: [
    cls("BaseThing", { methods: [method("void BaseCall()")] }),
    cls("Thing", {
      parents: ["BaseThing"],
      methods: [method("void Own()")],
      protectedMethods: [method("void Hidden()")],
    }),
    cls("ThingHelper", { protectedMethods: [method("void HelperHidden()")] }),
  ],
});
afterAll(() => apiFixture.cleanup());

describe("A266: api_search shows the exactly named class in full when other classes match too", () => {
  const engine = new SearchEngine(apiFixture.dataDir);
  const apiSearch = captureTool((server) => registerApiSearch(server, engine));

  it.each(["class", "any"])(
    "type %s: inherited and protected members of the exact match",
    async (type) => {
      const text = textOf(
        await apiSearch({ query: "Thing", type, source: "all", limit: 10, format: "detailed" }),
      );
      expect(text).toContain("ThingHelper");
      expect(text).toContain("void Hidden()");
      expect(text).toContain("BaseCall");
    },
  );

  it("the short form counts the protected members it leaves out", async () => {
    const text = textOf(
      await apiSearch({ query: "Thin", type: "any", source: "all", limit: 10, format: "detailed" }),
    );
    expect(text).not.toContain("HelperHidden");
    expect(text).toContain("1 protected member(s) not shown");
  });
});

// ── A094 ─────────────────────────────────────────────────────────────────────

describe("A094: asset_orphan_scan matching", () => {
  it("compares paths without regard to case", () => {
    expect(computeOrphans(["Textures/wall_BCR.edds"], new Set(["textures/Wall_BCR.edds"]))).toEqual(
      [],
    );
  });

  it("counts an .fbx as used when its imported .xob is referenced", () => {
    const rows = buildOrphanList(
      [{ project_id: "p", root_path: "/p", source: "user", indexed_files: ["Prefabs/a.et"] }],
      new Set(["fbx"]),
      (abs) =>
        abs === join("/p", "Prefabs/a.et") ? `MeshObject { Object "{${GUID}}Assets/a.xob" }` : null,
      (_root, exts) => (exts.has("fbx") ? ["Assets/a.fbx", "Assets/dead.fbx"] : []),
    );
    expect(rows.map((r) => r.file_path)).toEqual(["Assets/dead.fbx"]);
  });

  it("reads .imageset files on disk as reference sources", () => {
    const rows = buildOrphanList(
      [{ project_id: "p", root_path: "/p", source: "user", indexed_files: [] }],
      new Set(["edds"]),
      (abs) =>
        abs === join("/p", "UI/icons.imageset")
          ? `ImageSet { Texture "{${GUID}}UI/icons.edds" }`
          : null,
      (_root, exts) => (exts.has("imageset") ? ["UI/icons.imageset"] : ["UI/icons.edds"]),
    );
    expect(rows).toEqual([]);
  });
});

// ── A093 ─────────────────────────────────────────────────────────────────────

describe("A093: asset_search indexes worlds, behaviour trees and imagesets", () => {
  it.each([
    ["worlds/Arland/Arland.ent", "Arland"],
    ["AI/BT/Zeta_Tree.bt", "Zeta_Tree"],
    ["UI/Zeta_Icons.imageset", "Zeta_Icons"],
  ])("finds %s", async (rel, query) => {
    invalidateAssetCache();
    const root = tmp("as");
    put(join(root, "addons", "data"), rel, "X {}");
    const search = captureTool((server) =>
      registerAssetSearch(server, makeConfig({ gamePath: root })),
    );
    const text = textOf(await search({ query, type: "any", limit: 20, refresh: true }));
    expect(text).toContain(rel);
    invalidateAssetCache();
  });

  it("names the indexed extensions when nothing matches", async () => {
    invalidateAssetCache();
    const root = tmp("as0");
    put(join(root, "addons", "data"), "Sounds/Zeta.wav", "RIFF");
    const search = captureTool((server) =>
      registerAssetSearch(server, makeConfig({ gamePath: root })),
    );
    const text = textOf(await search({ query: "Zeta", type: "any", limit: 20, refresh: true }));
    expect(text).toContain("only these extensions are indexed");
    expect(text).toContain(".wav/.ogg are not");
    invalidateAssetCache();
  });
});

// ── A220 / A221 ──────────────────────────────────────────────────────────────

const ACP = [
  "AudioClass {",
  " sounds {",
  '  SoundClass "69641" {',
  "   id 69641",
  '   name "SOUND_ONE"',
  "   version 5",
  "   priority 50",
  "   volume_dB -3",
  "  }",
  " }",
  "}",
].join("\n");

describe("A220: audio set warns when the key is not on the node", () => {
  it("a key that differs in case names the existing key", () => {
    const root = tmp("au");
    put(root, "Sounds/T.acp", ACP);
    const r = runAudio(
      {
        action: "set",
        path: "Sounds/T.acp",
        node: 69641,
        key: "volume_db",
        value: -6,
        projectPath: root,
      },
      makeConfig({ projectPath: root }),
    );
    if (!r.ok) throw new Error(r.message);
    expect(r.warnings.join(" ")).toContain("but volume_dB is (the case differs)");
  });

  it("a new key lists the node's keys; an existing key gives no warning", () => {
    const root = tmp("au2");
    put(root, "Sounds/T.acp", ACP);
    const config = makeConfig({ projectPath: root });
    const r = runAudio(
      {
        action: "set",
        path: "Sounds/T.acp",
        node: 69641,
        key: "pitch",
        value: 1,
        projectPath: root,
      },
      config,
    );
    if (!r.ok) throw new Error(r.message);
    expect(r.warnings.join(" ")).toContain("pitch is not set on this node");
    expect(r.warnings.join(" ")).toContain("volume_dB");
    const same = runAudio(
      {
        action: "set",
        path: "Sounds/T.acp",
        node: 69641,
        key: "priority",
        value: 60,
        projectPath: root,
      },
      config,
    );
    if (!same.ok) throw new Error(same.message);
    expect(same.warnings).toEqual([]);
  });
});

describe("A221: audio catalog says when the project walk was cut", () => {
  it("a folder deeper than 14 levels is reported, not silently dropped", () => {
    const root = tmp("ac");
    const deep = Array.from({ length: 16 }, (_, i) => `d${i}`).join("/");
    put(root, `Sounds/T.acp`, ACP);
    put(root, `${deep}/Deep.acp`, ACP);
    const r = runAudio({ action: "catalog", projectPath: root }, makeConfig({ projectPath: root }));
    if (!r.ok) throw new Error(r.message);
    expect(r.warnings.join(" ")).toContain("the project list is incomplete");
    expect(JSON.stringify(r.readback)).toContain("Sounds/T.acp");
  });
});

// ── A081 ─────────────────────────────────────────────────────────────────────

describe("A081: building_setup wires a registered part by its .meta GUID", () => {
  const manifest = {
    building_name: "Shed",
    export_root: "",
    structure: { fbx: "Shed.fbx", sockets: ["s1"] },
    parts: [
      {
        name: "door",
        type: "x",
        socket_prefix: "d_",
        socket_name: "s1",
        unique: true,
        fbx: "door.fbx",
        phases: [],
      },
      {
        name: "wall",
        type: "x",
        socket_prefix: "w_",
        socket_name: "s1",
        unique: false,
        fbx: "wall.fbx",
        phases: [],
      },
    ],
  };

  it("uses the .meta GUID and flags the part that has none", async () => {
    const root = tmp("bs");
    put(root, "manifest.json", JSON.stringify(manifest));
    const META = "FEDCBA9876543210";
    put(
      root,
      "Prefabs/Structures/Shed/Parts/door.et.meta",
      `MetaFileClass {\n Name "{${META}}Prefabs/Structures/Shed/Parts/door.et"\n}\n`,
    );
    const tool = captureTool((server) =>
      registerBuildingSetup(server, makeConfig({ projectPath: root })),
    );
    const text = textOf(
      await tool({ manifestPath: join(root, "manifest.json"), modPrefix: "", dryRun: false }),
    );
    const building = readFileSync(join(root, "Prefabs/Structures/Shed/Shed.et"), "utf-8");
    expect(building).toContain(`EntityPrefab "{${META}}Prefabs/Structures/Shed/Parts/door.et"`);
    expect(text).toContain("Fix the slot GUIDs: wall had no .meta yet");
    expect(text).not.toContain("door had no .meta");
  });
});
