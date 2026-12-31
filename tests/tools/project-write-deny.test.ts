import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  existsSync,
  mkdtempSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  symlinkSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { captureTool, makeConfig, textOf, type ToolHandler } from "./_tool-harness.js";
import { registerProject } from "../../src/tools/project.js";
import { registerScriptCreate } from "../../src/tools/script-create.js";

/** The NTFS 8.3 name of an existing folder found by probing `<stem>~1..9`, or null. */
function shortNameOf(dir: string, stem: string): string | null {
  const real = realpathSync.native(dir);
  for (let i = 1; i <= 9; i++) {
    const name = `${stem}~${i}`;
    try {
      if (realpathSync.native(join(dir, "..", name)) === real) return name;
    } catch {
      // no such short name
    }
  }
  return null;
}

let base: string;
let root: string;
let tool: ToolHandler;

beforeEach(() => {
  base = mkdtempSync(join(tmpdir(), "proj-write-deny-"));
  root = join(base, "project");
  mkdirSync(root, { recursive: true });
  tool = captureTool((s) => registerProject(s, makeConfig({ projectPath: root })));
});

afterEach(() => {
  rmSync(base, { recursive: true, force: true });
});

describe("project write exclusions (A137)", () => {
  it("refuses a write inside Scripts/WorkbenchGame/EnfusionMCP (any case or separator)", async () => {
    for (const p of [
      "Scripts/WorkbenchGame/EnfusionMCP/EMCP_WB_Guard.c",
      "scripts/workbenchgame/enfusionmcp/EMCP_WB_Ping.c",
      "Scripts\\WorkbenchGame\\EnfusionMCP\\x.c",
    ]) {
      const r = await tool({ action: "write", path: p, content: "modded class EMCP_WB_Guard {}" });
      expect(r.isError).toBe(true);
      expect(textOf(r)).toMatch(/EnfusionMCP/);
    }
    expect(existsSync(join(root, "Scripts", "WorkbenchGame", "EnfusionMCP"))).toBe(false);
  });

  it("refuses a write inside .git (hooks and config) and creates nothing", async () => {
    for (const p of [".git/hooks/pre-commit", ".git/config", "sub/.git/config"]) {
      const r = await tool({ action: "write", path: p, content: "x" });
      expect(r.isError).toBe(true);
      expect(textOf(r)).toMatch(/\.git/);
    }
    expect(existsSync(join(root, ".git"))).toBe(false);
  });

  it("refuses the handler folder of an addon when the root is the addons folder", async () => {
    const handlers = join("MyMod", "Scripts", "WorkbenchGame", "EnfusionMCP");
    for (const args of [
      { path: "MyMod/Scripts/WorkbenchGame/EnfusionMCP/EMCP_WB_Guard.c" },
      { path: "mymod\\scripts\\workbenchgame\\enfusionmcp\\x.c" },
      { path: "EnfusionMCP/x.c", projectPath: join(root, "MyMod", "Scripts", "WorkbenchGame") },
    ]) {
      const r = await tool({ action: "write", content: "modded class EMCP_WB_Guard {}", ...args });
      expect(r.isError).toBe(true);
      expect(textOf(r)).toMatch(/is inside Scripts\/WorkbenchGame\/EnfusionMCP\//);
    }
    expect(existsSync(join(root, handlers))).toBe(false);
  });

  it("script_create refuses the handler folder of an addon under the addons folder", async () => {
    const create = captureTool((s) => registerScriptCreate(s, makeConfig({ projectPath: root })));
    const handlers = join(root, "MyMod", "Scripts", "WorkbenchGame", "EnfusionMCP");
    const r = await create({ className: "TAG_X", scriptType: "basic", projectPath: handlers });
    expect(r.isError).toBe(true);
    expect(textOf(r)).toMatch(/^Refused: .*EnfusionMCP/);
    expect(existsSync(handlers)).toBe(false);
  });

  it("refuses the 8.3 short name of a denied folder (project write and script_create)", async (ctx) => {
    const wbGame = join(root, "Mod", "Scripts", "WorkbenchGame");
    const handlers = join(wbGame, "EnfusionMCP");
    const git = join(root, "..x", ".git");
    mkdirSync(handlers, { recursive: true });
    mkdirSync(git, { recursive: true });
    const wbShort = shortNameOf(wbGame, "WORKBE");
    const mcpShort = shortNameOf(handlers, "ENFUSI");
    const gitShort = shortNameOf(git, "GIT");
    if (!wbShort || !mcpShort || !gitShort) {
      ctx.skip("the temp volume makes no 8.3 short names");
      return;
    }
    for (const [path, label, projectPath] of [
      [`Mod/Scripts/${wbShort}/${mcpShort}/y.c`, "EnfusionMCP", root],
      [`Mod/Scripts/WorkbenchGame/${mcpShort}/new/y.c`, "EnfusionMCP", root],
      // A folder name that starts with two dots is still inside the root.
      ["config", ".git/", join(root, "..x", gitShort)],
    ] as const) {
      const r = await tool({ action: "write", path, projectPath, content: "x" });
      expect(r.isError, path).toBe(true);
      expect(textOf(r)).toContain(`is inside ${label === ".git/" ? label : "Scripts/WorkbenchGame/EnfusionMCP/"}`);
    }
    const create = captureTool((s) => registerScriptCreate(s, makeConfig({ projectPath: root })));
    const r = await create({
      className: "TAG_X",
      scriptType: "basic",
      projectPath: join(root, "Mod", "Scripts", wbShort, mcpShort),
    });
    expect(textOf(r)).toMatch(/^Refused: .*EnfusionMCP/);
    expect(readdirSync(handlers)).toEqual([]);
    expect(readdirSync(git)).toEqual([]);
  });

  it("refuses a junction whose target is a denied folder", async () => {
    const handlers = join(root, "Scripts", "WorkbenchGame", "EnfusionMCP");
    const git = join(root, ".git");
    mkdirSync(handlers, { recursive: true });
    mkdirSync(git);
    symlinkSync(handlers, join(root, "LinkA"), "junction");
    symlinkSync(git, join(root, "LinkB"), "junction");
    for (const path of ["LinkA/y.c", "LinkB/hooks/pre-commit"]) {
      const r = await tool({ action: "write", path, content: "x" });
      expect(r.isError, path).toBe(true);
      expect(textOf(r)).toContain("which the project write action never writes");
    }
    expect(readdirSync(handlers)).toEqual([]);
    expect(readdirSync(git)).toEqual([]);
  });

  it("still writes through a short name or junction of an ordinary folder", async (ctx) => {
    const plain = join(root, "OrdinaryFolder");
    mkdirSync(plain);
    symlinkSync(plain, join(root, "Link"), "junction");
    const linked = await tool({ action: "write", path: "Link/a.c", content: "a" });
    expect(linked.isError).toBeUndefined();
    expect(readFileSync(join(plain, "a.c"), "utf-8")).toBe("a");
    const short = shortNameOf(plain, "ORDINA");
    if (!short) {
      ctx.skip("the temp volume makes no 8.3 short names");
      return;
    }
    const r = await tool({ action: "write", path: `${short}/b.c`, content: "b" });
    expect(r.isError).toBeUndefined();
    expect(readFileSync(join(plain, "b.c"), "utf-8")).toBe("b");
  });

  it("still writes an addon's other WorkbenchGame scripts under the addons folder", async () => {
    const path = "MyMod/Scripts/WorkbenchGame/MyMod/Plugin.c";
    const r = await tool({ action: "write", path, content: "class X {}" });
    expect(r.isError).toBeUndefined();
    expect(readFileSync(join(root, path), "utf-8")).toBe("class X {}");
  });

  it("still writes an ordinary WorkbenchGame script outside the handler folder", async () => {
    const r = await tool({ action: "write", path: "Scripts/WorkbenchGame/MyMod/Plugin.c", content: "class X {}" });
    expect(r.isError).toBeUndefined();
    expect(readFileSync(join(root, "Scripts", "WorkbenchGame", "MyMod", "Plugin.c"), "utf-8")).toBe(
      "class X {}",
    );
  });
});
