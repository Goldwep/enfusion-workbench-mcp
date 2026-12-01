/**
 * Audit A019, A018, A144, A017: source-level guards of four handlers. The handlers cannot run
 * offline, so these pin the order of the checks in the source text; the live behaviour needs a
 * Workbench check (see each case).
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const DIR = join(
  fileURLToPath(new URL("../..", import.meta.url)),
  "mod",
  "Scripts",
  "WorkbenchGame",
  "EnfusionMCP",
);
const src = (name: string): string => readFileSync(join(DIR, name), "utf-8");

/** The body of a method from its signature up to the next method separator line. */
function body(source: string, signature: string): string {
  const start = source.indexOf(signature);
  expect(start, `${signature} not found`).toBeGreaterThanOrEqual(0);
  const end = source.indexOf("//----", start);
  return source.slice(start, end < 0 ? undefined : end);
}

describe("EMCP_WB_GetState mode (A019)", () => {
  const s = src("EMCP_WB_GetState.c");
  it("never answers \"game\" and takes the mode from IsGameMode after NoWorldReason", () => {
    expect(s).not.toMatch(/resp\.mode\s*=\s*"game"/);
    expect(s).toMatch(/resp\.mode\s*=\s*"no_world"/);
    expect(s).toMatch(/resp\.mode\s*=\s*"play"/);
    const noWorld = s.indexOf("EMCP_WB_Common.NoWorldReason");
    const gameMode = s.indexOf("api.IsGameMode()");
    expect(noWorld).toBeGreaterThan(0);
    expect(gameMode).toBeGreaterThan(noWorld);
  });
});

describe("EMCP_WB_Audio PlayApi (A018)", () => {
  it("asks NoWorldReason before IsGameMode", () => {
    const b = body(src("EMCP_WB_Audio.c"), "static WorldEditorAPI PlayApi(");
    const noWorld = b.indexOf("EMCP_WB_Common.NoWorldReason");
    expect(noWorld).toBeGreaterThan(0);
    expect(b.indexOf("IsGameMode")).toBeGreaterThan(noWorld);
  });
});

describe("EMCP_WB_ExecuteAction gate (A144)", () => {
  const s = src("EMCP_WB_ExecuteAction.c");
  it("checks the deny list and the compiled allow-list before GetModule and ExecuteAction", () => {
    const denied = s.indexOf("EMCP_WB_ModuleUtil.DeniedSegment(");
    const allowed = s.indexOf("EMCP_WB_ModuleUtil.PathAllowed(");
    const getModule = s.indexOf("Workbench.GetModule(WorldEditor)");
    const run = s.indexOf("worldEditor.ExecuteAction(");
    expect(denied).toBeGreaterThan(0);
    expect(allowed).toBeGreaterThan(0);
    expect(getModule).toBeGreaterThan(Math.max(denied, allowed));
    expect(run).toBeGreaterThan(getModule);
  });
  it("refuses play mode only past NoWorldReason, and answers refusals wb_menu's shapeRun reads", () => {
    const noWorld = s.indexOf("EMCP_WB_Common.NoWorldReason");
    expect(noWorld).toBeGreaterThan(0);
    expect(s.indexOf("api.IsGameMode()")).toBeGreaterThan(noWorld);
    expect(s).toContain('status = "refused"');
    expect(s).toContain('RegV("code")');
    expect(s).toContain('RegV("nextStep")');
  });
});

describe("EMCP_WB_Container kept walk (A017)", () => {
  it("keeps a describe walk between pages for class: targets only", () => {
    const b = body(src("EMCP_WB_Container.c"), "protected static bool KeepsWalk(");
    expect(b).toContain('StartsWith("class:")');
    expect(b).not.toContain('StartsWith("path:")');
  });
});
