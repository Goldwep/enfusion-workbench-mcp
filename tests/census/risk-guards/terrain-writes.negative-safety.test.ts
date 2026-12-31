/**
 * Negative-safety tests for wb_terrain_edit tileWrite and brush (DEC-125 item 4). The real
 * runTerrainEdit reads the repo's policy.json (no terrain_write_route): a confirmed write answers
 * GATED and nothing reaches Workbench, so no terrain sample is written.
 */
import { describe, expect, it } from "vitest";
import type { WorkbenchClient } from "../../../src/workbench/client.js";
import { loadTerrainPolicy, runTerrainEdit } from "../../../src/tools/wb-terrain-edit.js";

function recordingClient(): { client: WorkbenchClient; sent: string[] } {
  const sent: string[] = [];
  const client = {
    call: async (fn: string) => {
      sent.push(fn);
      return { status: "ok", code: "" };
    },
  } as unknown as WorkbenchClient;
  return { client, sent };
}

describe("negative-safety: wb_terrain_edit confirmed writes", () => {
  it("the repo's policy sets no terrain write route", () => {
    expect(loadTerrainPolicy().route).toBeUndefined();
  });

  // census:mcp:action/wb_terrain_edit.tileWrite
  // census:mcp:handler-action/EMCP_WB_TerrainEdit.tileWrite
  // census:api:WorldEditorAPI.BeginTerrainAction/2
  // census:api:WorldEditorAPI.SetTerrainSurfaceTile/4
  // census:api:WorldEditorAPI.EndTerrainAction/1
  it("tileWrite with confirm answers GATED and sends nothing", async () => {
    const { client, sent } = recordingClient();
    const r = await runTerrainEdit(client, {
      action: "tileWrite",
      patches: ["0 0 2 3|11 12 13"],
      confirm: true,
    });
    expect(r).toMatchObject({ ok: false, code: "GATED" });
    expect(sent).toHaveLength(0);
  });

  // census:mcp:action/wb_terrain_edit.brush
  // census:mcp:handler-action/EMCP_WB_TerrainEdit.brush
  it("brush with confirm answers GATED and sends nothing", async () => {
    const { client, sent } = recordingClient();
    const r = await runTerrainEdit(client, {
      action: "brush",
      mode: "sculpt",
      centre: "1 1",
      radius: "2",
      delta: "1",
      confirm: true,
    });
    expect(r).toMatchObject({ ok: false, code: "GATED" });
    expect(sent).toHaveLength(0);
  });
});
