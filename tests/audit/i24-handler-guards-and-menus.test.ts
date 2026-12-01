/**
 * Audit follow-ups of cluster 24 (A294/A146/A023, A144, A295, A208). The handlers cannot run
 * offline, so the handler cases pin the order of the checks in the Enforce source; the live
 * behaviour needs a Workbench check. The menus.ts case runs summarize directly.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { LEFT_OPEN_UNKNOWN_NOTE, summarize } from "../../tools/uia/menus.js";

const DIR = join(
  fileURLToPath(new URL("../..", import.meta.url)),
  "mod",
  "Scripts",
  "WorkbenchGame",
  "EnfusionMCP",
);
/** Source with comments removed, so a word in a comment never counts. */
const code = (name: string): string =>
  readFileSync(join(DIR, name), "utf-8")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/.*$/gm, "");

describe("EMCP_WB_ModifyEntity guard pair (A294/A146/A023)", () => {
  const s = code("EMCP_WB_ModifyEntity.c");
  const noWorld = s.indexOf("EMCP_WB_Common.NoWorldReason(worldEditor, api)");
  const project = s.indexOf("EMCP_WB_Guard.IsProjectFound()");
  const mode = s.indexOf("api.IsGameMode()");
  const find = s.indexOf("EMCP_WB_Common.FindEntityByName(api, req.name)");

  it("asks NoWorldReason, then the project, then play mode, before the entity lookup", () => {
    expect(noWorld).toBeGreaterThan(0);
    expect(project).toBeGreaterThan(noWorld);
    expect(mode).toBeGreaterThan(project);
    expect(find).toBeGreaterThan(mode);
  });

  it("guards every engine edit call", () => {
    for (const edit of [
      "api.SetVariableValue(",
      "api.RenameEntity(",
      "api.ParentEntity(",
      "api.ClearVariableValue(",
      "api.CreateObjectArrayVariableMember(",
      "api.RemoveObjectArrayVariableMember(",
      "api.ChangeObjectClass(",
    ]) {
      expect(s.indexOf(edit), edit).toBeGreaterThan(mode);
    }
  });

  it("names each mutating action in the guard, and not the read or selection actions", () => {
    const guard = s.slice(noWorld, project);
    for (const a of [
      "move",
      "rotate",
      "rename",
      "reparent",
      "setProperty",
      "clearProperty",
      "addArrayItem",
      "removeArrayItem",
      "setObjectClass",
    ])
      expect(guard, a).toContain(`req.action == "${a}"`);
    for (const a of [
      "getProperty",
      "listProperties",
      "listArrayItems",
      "getWorldTransform",
      "makeVisible",
    ])
      expect(guard, a).not.toContain(`"${a}"`);
    expect(s).toContain("EMCP_WB_Guard.NOT_IN_PROJECT +");
    expect(s).toContain('"WRONG_MODE: the World Editor is in play mode');
  });
});

describe("EMCP_WB_ExecuteAction project check (A144/A294)", () => {
  it("refuses NOT_IN_PROJECT after the allow-list and before GetModule and ExecuteAction", () => {
    const s = code("EMCP_WB_ExecuteAction.c");
    const allowed = s.indexOf("EMCP_WB_ModuleUtil.PathAllowed(");
    const project = s.indexOf("EMCP_WB_Guard.IsProjectFound()");
    const getModule = s.indexOf("Workbench.GetModule(WorldEditor)");
    expect(project).toBeGreaterThan(allowed);
    expect(getModule).toBeGreaterThan(project);
    expect(s.indexOf("worldEditor.ExecuteAction(")).toBeGreaterThan(getModule);
    expect(s).toContain("resp.Refuse(EMCP_WB_Guard.NOT_IN_PROJECT,");
  });
});

describe("EMCP_WB_Ping mode (A295)", () => {
  it("answers no_world, play or edit from NoWorldReason then IsGameMode, never game", () => {
    const s = code("EMCP_WB_Ping.c");
    expect(s).not.toMatch(/resp\.mode\s*=\s*"game"/);
    expect(s).toMatch(/resp\.mode\s*=\s*"no_world"/);
    expect(s).toMatch(/resp\.mode\s*=\s*"play"/);
    expect(s).toMatch(/resp\.mode\s*=\s*"no_world_editor"/);
    const noWorld = s.indexOf("EMCP_WB_Common.NoWorldReason(worldEditor, api)");
    expect(noWorld).toBeGreaterThan(0);
    expect(s.indexOf("api.IsGameMode()")).toBeGreaterThan(noWorld);
  });
});

describe("menus.ts summarize with no document (A208)", () => {
  it("reports leftOpen unknown with the Esc handoff, not an empty list", () => {
    const s = summarize(null, null, null, false);
    expect(s.leftOpen).toBeNull();
    expect(s.leftOpenNote).toBe(LEFT_OPEN_UNKNOWN_NOTE);
    expect(s.leftOpenNote).toMatch(/Esc/);
  });

  it("keeps the document's leftOpen (or []) and no note when a document came back", () => {
    expect(summarize({ result: "ok" }, 0, null, false)).toMatchObject({
      leftOpen: [],
      leftOpenNote: null,
    });
    expect(summarize({ result: "stopped", leftOpen: [["File"]] }, 6, null, false)).toMatchObject({
      leftOpen: [["File"]],
      leftOpenNote: null,
    });
  });
});
