/**
 * Negative-safety tests of the W11 file-writer tool actions (T4 rung of their census rows).
 *
 * Each case calls the tool's own handler (or, for animation_workspace, the function its handler
 * calls) with a request its write guard must refuse: a target outside the configured project
 * root, a traversal, a missing confirm, a core project, or an existing destination. Each asserts
 * the refusal and that the file tree is byte-for-byte what it was before the call. The guards
 * exercised are the tools' real ones (utils/path-guard.ts assertInsideRoot / assertInsideAnyRoot /
 * pinnedProjectRoot, safe-path validateProjectPath, the dry-run and confirm defaults, the
 * replace-guid source gating); nothing here is stubbed but the Workbench client and pak reader.
 *
 * census:mcp:action/animation_workspace.duplicate
 * census:mcp:action/mod.create
 * census:mcp:action/prefab.create
 * census:mcp:action/project.write
 * census:mcp:action/building_setup.run
 * census:mcp:action/config_create.run
 * census:mcp:action/game_duplicate.run
 * census:mcp:action/layout_create.run
 * census:mcp:action/refactor_replace_guid.run
 * census:mcp:action/scenario_apply_template.run
 * census:mcp:action/scenario_clone_area.run
 * census:mcp:action/scenario_create_conflict.run
 * census:mcp:action/script_create.run
 * census:mcp:action/script_format.run
 */
import { createHash } from "node:crypto";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { SearchEngine } from "../../src/index/search-engine.js";
import type { PatternLibrary } from "../../src/patterns/loader.js";
import { openProjectIndex } from "../../src/project-index/migrate.js";
import { ProjectIndex } from "../../src/project-index/project-index.js";
import {
  runAnimationWorkspace,
  type PakLike,
  type WorkspaceResponse,
} from "../../src/tools/animation-workspace.js";
import { registerBuildingSetup } from "../../src/tools/building-setup.js";
import { registerConfigCreate } from "../../src/tools/config-create.js";
import { registerGameDuplicate } from "../../src/tools/game-duplicate.js";
import { registerLayoutCreate } from "../../src/tools/layout-create.js";
import { registerMod } from "../../src/tools/mod.js";
import { registerPrefab } from "../../src/tools/prefab.js";
import { registerProject } from "../../src/tools/project.js";
import { registerRefactorReplaceGuid } from "../../src/tools/refactor-replace-guid.js";
import { registerScenarioApplyTemplate } from "../../src/tools/scenario-apply-template.js";
import { registerScenarioCloneArea } from "../../src/tools/scenario-clone-area.js";
import { registerScenarioCreate } from "../../src/tools/scenario-create.js";
import { registerScriptCreate } from "../../src/tools/script-create.js";
import { registerScriptFormat } from "../../src/tools/script-format.js";
import type { WorkbenchClient } from "../../src/workbench/client.js";
import { captureTool, makeConfig, textOf } from "./_tool-harness.js";

let base: string;
let root: string;
let outside: string;

/** Every file under `dir` with a hash of its bytes, and every directory: the tree a refusal must leave. */
function snapshot(dir: string): string[] {
  const out: string[] = [];
  const walk = (d: string): void => {
    for (const name of readdirSync(d)) {
      const p = join(d, name);
      const rel = relative(dir, p).replace(/\\/g, "/");
      if (statSync(p).isDirectory()) {
        out.push(`${rel}/`);
        walk(p);
      } else {
        out.push(`${rel} ${createHash("sha256").update(readFileSync(p)).digest("hex")}`);
      }
    }
  };
  walk(dir);
  return out.sort();
}

function put(file: string, text: string): string {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text);
  return file;
}

beforeEach(() => {
  base = mkdtempSync(join(tmpdir(), "w11-neg-"));
  root = join(base, "root");
  outside = join(base, "outside");
  mkdirSync(root, { recursive: true });
  // A file already outside the project: a refused write must neither add beside it nor change it.
  put(join(outside, "keep.txt"), "untouched\n");
});

afterEach(() => {
  rmSync(base, { recursive: true, force: true });
});

const LAYER =
  'GenericEntity Lamp_1 : "{AAAAAAAAAAAAAAAA}Prefabs/Props/Lamp.et" {\r\n' +
  '\tID "1234567890ABCDEF"\r\n' +
  "\tcoords 100 0 100\r\n" +
  "}";

describe("W11 file writers refuse a write their guard forbids and leave the tree unchanged", () => {
  // census:mcp:action/project.write
  it("project write: projectPath outside the root, and a '..' path, are refused", async () => {
    const tool = captureTool((s) => registerProject(s, makeConfig({ projectPath: root })));
    const before = snapshot(base);
    const a = await tool({ action: "write", path: "x.txt", content: "hi", projectPath: outside });
    expect(a.isError).toBe(true);
    expect(textOf(a)).toMatch(/projectPath resolves outside project root/);
    const b = await tool({ action: "write", path: "../outside/keep.txt", content: "overwritten" });
    expect(b.isError).toBe(true);
    expect(snapshot(base)).toEqual(before);
  });

  // census:mcp:action/prefab.create
  it("prefab create: projectPath outside the root is refused", async () => {
    const tool = captureTool((s) => registerPrefab(s, makeConfig({ projectPath: root })));
    const before = snapshot(base);
    const r = await tool({
      action: "create",
      name: "Thing",
      prefabType: "generic",
      projectPath: outside,
      includeAncestry: false,
    });
    expect(r.isError).toBe(true);
    expect(textOf(r)).toMatch(/projectPath resolves outside project root/);
    expect(snapshot(base)).toEqual(before);
  });

  // census:mcp:action/mod.create
  it("mod create: projectPath outside the root is refused", async () => {
    const searchEngine = { hasClass: () => true, getClass: () => undefined } as unknown as SearchEngine;
    const patterns = { get: () => undefined, list: () => [] } as unknown as PatternLibrary;
    const tool = captureTool((s) =>
      registerMod(s, makeConfig({ projectPath: root }), searchEngine, patterns),
    );
    const before = snapshot(base);
    const r = await tool({ action: "create", name: "EvilMod", projectPath: outside });
    expect(r.isError).toBe(true);
    expect(textOf(r)).toMatch(/projectPath resolves outside project root/);
    expect(snapshot(base)).toEqual(before);
  });

  // census:mcp:action/config_create.run
  it("config_create: projectPath outside the root is refused", async () => {
    const tool = captureTool((s) => registerConfigCreate(s, makeConfig({ projectPath: root })));
    const before = snapshot(base);
    const r = await tool({ configType: "faction", name: "MyFaction", projectPath: outside });
    expect(r.isError).toBe(true);
    expect(textOf(r)).toMatch(/projectPath resolves outside project root/);
    expect(snapshot(base)).toEqual(before);
  });

  // census:mcp:action/layout_create.run
  it("layout_create: projectPath outside the root is refused", async () => {
    const tool = captureTool((s) => registerLayoutCreate(s, makeConfig({ projectPath: root })));
    const before = snapshot(base);
    const r = await tool({ name: "Hud", layoutType: "hud", projectPath: outside });
    expect(r.isError).toBe(true);
    expect(textOf(r)).toMatch(/projectPath resolves outside project root/);
    expect(snapshot(base)).toEqual(before);
  });

  // census:mcp:action/script_create.run
  it("script_create: projectPath outside the root is refused", async () => {
    const tool = captureTool((s) => registerScriptCreate(s, makeConfig({ projectPath: root })));
    const before = snapshot(base);
    const r = await tool({ className: "TAG_Thing", scriptType: "basic", projectPath: outside });
    expect(r.isError).toBe(true);
    expect(textOf(r)).toMatch(/projectPath resolves outside project root/);
    expect(snapshot(base)).toEqual(before);
  });

  // census:mcp:action/scenario_create_conflict.run
  it("scenario_create_conflict: projectPath outside the root is refused", async () => {
    const tool = captureTool((s) => registerScenarioCreate(s, makeConfig({ projectPath: root })));
    const before = snapshot(base);
    const r = await tool({
      scenarioName: "TestScenario",
      worldName: "Eden",
      bases: [{ name: "BaseAlpha", position: "1 0 1", faction: "US" }],
      projectPath: outside,
    });
    expect(r.isError).toBe(true);
    expect(textOf(r)).toMatch(/projectPath resolves outside project root/);
    expect(snapshot(base)).toEqual(before);
  });

  // census:mcp:action/building_setup.run
  it("building_setup: outputDir outside the root is refused", async () => {
    const tool = captureTool((s) => registerBuildingSetup(s, makeConfig({ projectPath: root })));
    const manifestPath = put(
      join(base, "m.json"),
      JSON.stringify({
        building_name: "House",
        export_root: "C:/exports",
        structure: { fbx: "house.fbx", sockets: ["S1"] },
        parts: [
          {
            name: "wall_01",
            type: "wall",
            socket_prefix: "S",
            socket_name: "S1",
            unique: false,
            fbx: "Walls/wall_01.fbx",
            phases: [],
          },
        ],
      }),
    );
    const before = snapshot(base);
    const r = await tool({ manifestPath, modPrefix: "", outputDir: outside, dryRun: false });
    expect(r.isError).toBe(true);
    expect(textOf(r)).toMatch(/outputDir resolves outside project root/);
    expect(snapshot(base)).toEqual(before);
  });

  // census:mcp:action/game_duplicate.run
  it("game_duplicate: a destPath that climbs out of the addon is refused", async () => {
    put(join(root, "addon.gproj"), 'GameProject {\n ID "MyMod"\n}\n');
    const extracted = join(base, "extracted");
    put(join(extracted, "Configs", "X.conf"), "SCR_Config {\n}\n");
    const tool = captureTool((s) =>
      registerGameDuplicate(
        s,
        makeConfig({ projectPath: root, extractedPath: extracted }),
        {} as WorkbenchClient,
      ),
    );
    const before = snapshot(base);
    const r = await tool({
      sourcePath: "Configs/X.conf",
      destPath: "../outside/Escape.conf",
      flatten: false,
      register: false,
    });
    expect(r.isError).toBe(true);
    expect(textOf(r)).toMatch(/Invalid destination path/);
    expect(snapshot(base)).toEqual(before);
  });

  // census:mcp:action/scenario_apply_template.run
  it("scenario_apply_template: a target layer outside the root is refused even with dry_run false and force", async () => {
    const target = put(join(outside, "a.layer"), LAYER);
    const tool = captureTool((s) => registerScenarioApplyTemplate(s, makeConfig({ projectPath: root })));
    const before = snapshot(base);
    const r = await tool({
      target_layer_path: target,
      template_name: "checkpoint",
      position: { x: 0, y: 0, z: 0 },
      rotation_yaw_deg: 0,
      dry_run: false,
      force: true,
    });
    expect(r.isError).toBe(true);
    expect(textOf(r)).toMatch(/target_layer_path resolves outside project root/);
    expect(snapshot(base)).toEqual(before);
  });

  // census:mcp:action/scenario_clone_area.run
  it("scenario_clone_area: a destination outside the root, or an existing one without force, is refused", async () => {
    const source = put(join(root, "worlds", "src.layer"), LAYER);
    const existing = put(join(root, "worlds", "dest.layer"), "keep me\n");
    const tool = captureTool((s) => registerScenarioCloneArea(s, makeConfig({ projectPath: root })));
    const area = { minX: 0, minZ: 0, maxX: 1000, maxZ: 1000 };
    const before = snapshot(base);
    const a = await tool({
      source_layer_path: source,
      dest_layer_path: join(outside, "dest.layer"),
      area,
      dry_run: false,
      force: true,
    });
    expect(a.isError).toBe(true);
    expect(textOf(a)).toMatch(/dest_layer_path resolves outside project root/);
    const b = await tool({
      source_layer_path: source,
      dest_layer_path: existing,
      area,
      dry_run: false,
      force: false,
    });
    expect(b.isError).toBe(true);
    expect(snapshot(base)).toEqual(before);
  });

  // census:mcp:action/script_format.run
  it("script_format: a script outside every root is refused even with commit and force", async () => {
    const script = put(join(outside, "A.c"), "class A {   \n}\n\n\n\n");
    const tool = captureTool((s) => registerScriptFormat(s, makeConfig({ projectPath: root })));
    const before = snapshot(base);
    const r = await tool({ script_path: script, commit: true, force: true });
    expect(r.isError).toBe(true);
    expect(textOf(r)).toMatch(/script_path resolves outside every configured root/);
    // A non-script inside the root is refused too: the tool rewrites only .c files.
    const notes = put(join(root, "notes.txt"), "x   \n\n\n\n");
    const before2 = snapshot(base);
    const n = await tool({ script_path: notes, commit: true, force: true });
    expect(n.isError).toBe(true);
    expect(textOf(n)).toMatch(/only handles \.c files/);
    expect(snapshot(base)).toEqual(before2);
    expect(before2.filter((l) => !l.startsWith("root/notes.txt"))).toEqual(before);
  });

  // census:mcp:action/refactor_replace_guid.run
  it("refactor_replace_guid: a call without commit writes nothing, and a commit never edits a core project", async () => {
    const OLD = "DEAD000000000001";
    const NEW = "BEEF000000000001";
    const user = join(root, "User");
    const core = join(base, "Core");
    const et = `GenericEntity : "{${OLD}}Prefabs/Base.et" {\n ID "AAAA000000000099"\n}\n`;
    put(join(user, "Prefabs", "Foo.et"), et);
    put(join(core, "Prefabs", "Foo.et"), et);
    const db = openProjectIndex(":memory:");
    try {
      const now = Date.now();
      const ins = db.prepare(
        "INSERT INTO projects (id, guid, title, root_path, source, last_scan) VALUES (?,?,?,?,?,?)",
      );
      ins.run("User", "1111111111111111", "User", user, "user", now);
      ins.run("Core", "4444444444444444", "Core", core, "core", now);
      const ref = db.prepare(
        "INSERT INTO resource_refs (project_id, source_file, target_guid, ref_kind, context) VALUES (?,?,?,?,?)",
      );
      ref.run("User", "Prefabs/Foo.et", OLD, "inheritance", "GenericEntity");
      ref.run("Core", "Prefabs/Foo.et", OLD, "inheritance", "GenericEntity");
      const tool = captureTool((s) =>
        registerRefactorReplaceGuid(s, db, new ProjectIndex(db), makeConfig({ projectPath: root })),
      );

      const before = snapshot(base);
      const dry = await tool({ old_guid: OLD, new_guid: NEW });
      expect(dry.isError).toBeFalsy();
      expect(snapshot(base)).toEqual(before);

      const coreBefore = snapshot(core);
      const commit = await tool({
        old_guid: OLD,
        new_guid: NEW,
        commit: true,
        force: true,
        references_only: true,
      });
      expect(commit.isError).toBeFalsy();
      // The user copy is rewritten (the guard is not just refusing everything) ...
      expect(readFileSync(join(user, "Prefabs", "Foo.et"), "utf-8")).toContain(`{${NEW}}`);
      // ... and the core copy is not.
      expect(snapshot(core)).toEqual(coreBefore);
      expect(readFileSync(join(core, "Prefabs", "Foo.et"), "utf-8")).toBe(et);
    } finally {
      db.close();
    }
  });

  // census:mcp:action/animation_workspace.duplicate
  it("animation_workspace duplicate: a target out of the project, a projectPath outside the root, and no confirm all write nothing", async () => {
    const files: Record<string, string> = {
      "ws/foo.aw": "BaseSource {\n}",
    };
    const vfs: PakLike = {
      exists: (p) => p in files,
      readFile: (p) => {
        if (!(p in files)) throw new Error(`no ${p}`);
        return Buffer.from(files[p], "utf-8");
      },
    };
    const sent: string[] = [];
    const client = {
      call: async (fn: string) => {
        sent.push(fn);
        return { status: "ok", code: "", registered: 1, dryRun: 0, resourceName: "{BBBBBBBB00000001}x" };
      },
    } as never;
    const config = makeConfig({ projectPath: root });
    const code = (r: WorkspaceResponse): string => (r.ok ? "ok" : r.code);
    const before = snapshot(base);

    const climb = await runAnimationWorkspace(
      { action: "duplicate", path: "ws/foo.aw", target: "../outside/bar.aw", confirm: true },
      config,
      { vfs, client },
    );
    expect(code(climb)).toBe("ABSOLUTE_PATH");

    const pinned = await runAnimationWorkspace(
      { action: "duplicate", path: "ws/foo.aw", target: "new/bar.aw", projectPath: outside, confirm: true },
      config,
      { vfs, client },
    );
    expect(code(pinned)).toBe("NOT_IN_PROJECT");

    const dry = await runAnimationWorkspace(
      { action: "duplicate", path: "ws/foo.aw", target: "new/bar.aw" },
      config,
      { vfs, client },
    );
    expect(dry.ok).toBe(true);
    expect(dry.ok && dry.dryRun).toBe(true);

    expect(sent).toEqual([]);
    expect(snapshot(base)).toEqual(before);
  });
});
