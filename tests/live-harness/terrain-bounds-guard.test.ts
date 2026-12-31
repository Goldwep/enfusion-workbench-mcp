import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { REPO_ROOT } from "../../scripts/live/paths.js";

/**
 * The live run of 2026-12-01 on Workbench 1.9.0.42 crashed in EMCP_WB_GetState: after "can't load
 * world" the World Editor API existed with no world, and the no-world branch still called
 * WorldEditor.GetTerrainBounds (unhandled exception at that line in the crash log). No handler may
 * call GetTerrainBounds before EMCP_WB_Common.NoWorldReason has passed.
 */
const DIR = join(REPO_ROOT, "mod", "Scripts", "WorkbenchGame", "EnfusionMCP");
const CALL = /\.GetTerrainBounds\(/g;

describe("GetTerrainBounds runs only with a world loaded (the 2026-12-01 crash in EMCP_WB_GetState)", () => {
  const files = readdirSync(DIR).filter((f) => f.endsWith(".c"));

  it("finds the callers", () => {
    const callers = files.filter((f) => CALL.test(readFileSync(join(DIR, f), "utf-8")));
    expect(callers.length).toBeGreaterThanOrEqual(5);
  });

  for (const f of files) {
    const text = readFileSync(join(DIR, f), "utf-8").replace(/\r\n/g, "\n");
    const calls = [...text.matchAll(CALL)].map((m) => m.index ?? 0);
    if (calls.length === 0) continue;
    it(`${f}: NoWorldReason is checked before the first GetTerrainBounds call`, () => {
      const guard = text.indexOf("EMCP_WB_Common.NoWorldReason(");
      expect(guard).toBeGreaterThanOrEqual(0);
      expect(guard).toBeLessThan(calls[0]);
    });
  }

  it("EMCP_WB_GetState: the no_world branch makes no terrain call", () => {
    const text = readFileSync(join(DIR, "EMCP_WB_GetState.c"), "utf-8").replace(/\r\n/g, "\n");
    const start = text.indexOf('resp.mode = "no_world"');
    const end = text.indexOf("return resp;", start);
    expect(start).toBeGreaterThan(0);
    expect(text.slice(start, end)).not.toMatch(CALL);
  });

  it("EMCP_WB_Terrain Inspect: the bounds read sits behind the check", () => {
    const text = readFileSync(join(DIR, "EMCP_WB_Terrain.c"), "utf-8").replace(/\r\n/g, "\n");
    const fn = text.slice(text.indexOf("static void Inspect("));
    const call = fn.indexOf("GetTerrainBounds(boundsMinVec");
    expect(fn.slice(0, call)).toContain('NoWorldReason(worldEditor, boundsApi) == ""');
  });
});
