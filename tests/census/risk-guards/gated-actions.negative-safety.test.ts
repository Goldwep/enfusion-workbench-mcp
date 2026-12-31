/**
 * Negative-safety tests for rows whose only drive is a tool action guarded before anything is
 * sent (DEC-125 item 4). Every case calls the tool's real run function with a client that records
 * calls, and asserts the guard's refusal code and that Workbench received nothing. No gate switch,
 * allow-list or policy is stubbed: each test reads the shipped switches and the repo's policy.json.
 */
import { describe, expect, it } from "vitest";
import type { WorkbenchClient } from "../../../src/workbench/client.js";
import { runAnimDebug } from "../../../src/tools/wb-anim-debug.js";
import { runAnim } from "../../../src/tools/wb-anim.js";
import { runShape } from "../../../src/tools/wb-shape.js";
import { runLink } from "../../../src/tools/wb-link.js";
import { runAudio } from "../../../src/tools/wb-audio.js";
import { runLocalization } from "../../../src/tools/wb-localization.js";
import { runBi } from "../../../src/tools/wb-bi.js";
import { runDiag } from "../../../src/tools/wb-diag.js";

interface Sent {
  fn: string;
  params: Record<string, unknown>;
}

function recordingClient(): { client: WorkbenchClient; sent: Sent[] } {
  const sent: Sent[] = [];
  const client = {
    call: async (fn: string, params: Record<string, unknown>) => {
      sent.push({ fn, params });
      return { status: "ok", code: "" };
    },
  } as unknown as WorkbenchClient;
  return { client, sent };
}

/** The refusal of a response, or a failed expectation when it answered ok. */
function refusal(r: { ok: boolean; code?: string; message?: string }): { code: string; message: string } {
  expect(r.ok, JSON.stringify(r)).toBe(false);
  return { code: String(r.code), message: String(r.message ?? "") };
}

const ENTITY = "entity:id:0xABCDEF";
const SHAPE = "id:0x00000000000000aa";
const TXA = "Anim/Fire.txa";

describe("negative-safety: wb_anim_debug set, command and btBreakpoint (GATED switches)", () => {
  const cases: Array<[string, string[], Record<string, unknown>]> = [
    // census:mcp:action/wb_anim_debug.set
    // census:mcp:handler-action/EMCP_WB_AnimDebug.set
    [
      "set",
      ["mcp:action/wb_anim_debug.set", "mcp:handler-action/EMCP_WB_AnimDebug.set"],
      { name: "Speed", varType: "float", value: "1" },
    ],
    // census:mcp:action/wb_anim_debug.command
    // census:mcp:handler-action/EMCP_WB_AnimDebug.command
    [
      "command",
      ["mcp:action/wb_anim_debug.command", "mcp:handler-action/EMCP_WB_AnimDebug.command"],
      { name: "Jump" },
    ],
    // census:mcp:action/wb_anim_debug.btBreakpoint
    // census:mcp:handler-action/EMCP_WB_AnimDebug.btBreakpoint
    [
      "btBreakpoint",
      ["mcp:action/wb_anim_debug.btBreakpoint", "mcp:handler-action/EMCP_WB_AnimDebug.btBreakpoint"],
      { enable: true },
    ],
  ];
  it.each(cases)("%s answers GATED and sends nothing", async (action, _rows, rest) => {
    const { client, sent } = recordingClient();
    const r = refusal(await runAnimDebug(client, { action, target: ENTITY, ...rest }));
    expect(r.code).toBe("GATED");
    expect(sent).toHaveLength(0);
  });
});

describe("negative-safety: wb_anim check and txaEdit", () => {
  // census:mcp:action/wb_anim.check
  // census:mcp:handler-action/EMCP_WB_Anim.check
  it("check answers GATED (P-W4-14) and sends nothing", async () => {
    const { client, sent } = recordingClient();
    const r = refusal(await runAnim(client, { action: "check", path: "Anim/a.agr" }));
    expect(r.code).toBe("GATED");
    expect(r.message).toMatch(/P-W4-14/);
    expect(sent).toHaveLength(0);
  });

  // Each op reaches its own TxaExporter call in EMCP_WB_Anim.txaEdit only on a confirmed write.
  const ops: Array<[string, Record<string, unknown>]> = [
    // census:mcp:action/wb_anim.txaEdit
    // census:mcp:handler-action/EMCP_WB_Anim.txaEdit
    // census:api:TxaExporter.TrackEditEvent/1
    ["edit (TrackEditEvent)", { op: "edit", index: 0, fields: ["Time"], values: ["0.3"] }],
    // census:api:TxaExporter.TrackAddGenericEvent/0
    ["add generic (TrackAddGenericEvent)", { op: "add", eventType: "generic" }],
    // census:api:TxaExporter.TrackAddAudioEvent/0
    ["add audio (TrackAddAudioEvent)", { op: "add", eventType: "audio" }],
    // census:api:TxaExporter.TrackAddWeightedEvent/0
    ["add weighted (TrackAddWeightedEvent)", { op: "add", eventType: "weighted" }],
    // census:api:TxaExporter.TrackSetCustomProperty/2
    ["setProp (TrackSetCustomProperty)", { op: "setProp", propName: "Speed", propValue: "1" }],
  ];
  it.each(ops)("txaEdit %s with confirm answers GATED (P-W4-06) and sends nothing", async (_n, op) => {
    const { client, sent } = recordingClient();
    const r = refusal(await runAnim(client, { action: "txaEdit", path: TXA, ...op, confirm: true }));
    expect(r.code).toBe("GATED");
    expect(r.message).toMatch(/P-W4-06/);
    expect(sent).toHaveLength(0);
  });
  it.each(ops)("txaEdit %s without confirm sends confirm false (a dry run)", async (_n, op) => {
    const { client, sent } = recordingClient();
    await runAnim(client, { action: "txaEdit", path: TXA, ...op });
    expect(sent).toHaveLength(1);
    expect(sent[0].params.confirm).toBe(false);
  });
});

describe("negative-safety: wb_shape edit and parallel (GATED switches)", () => {
  // census:mcp:handler-action/EMCP_WB_Shape.parallel
  it("parallel answers GATED and sends nothing", async () => {
    const { client, sent } = recordingClient();
    const r = refusal(await runShape(client, { action: "parallel", entity: SHAPE, offsets: ["5"] }));
    expect(r.code).toBe("GATED");
    expect(sent).toHaveLength(0);
  });
  // census:mcp:handler-action/EMCP_WB_Shape.edit
  it("edit answers GATED (P-W7-14) and sends nothing", async () => {
    const { client, sent } = recordingClient();
    const r = refusal(
      await runShape(client, {
        action: "edit",
        entity: SHAPE,
        op: "set",
        points: ["0 0 0", "1 0 0", "1 0 1"],
      }),
    );
    expect(r.code).toBe("GATED");
    expect(r.message).toMatch(/P-W7-14/);
    expect(sent).toHaveLength(0);
  });
});

describe("negative-safety: confirm-gated opens", () => {
  // census:mcp:action/wb_link.open
  it("wb_link open with confirm answers GATED (P-W8-11) and sends nothing", async () => {
    const { client, sent } = recordingClient();
    for (const link of ["enfusion://AnimEditor", "enfusion://ScriptEditor/a/b.c;1"]) {
      const r = refusal(await runLink(client, { action: "open", link, confirm: true }));
      expect(r.code).toBe("GATED");
      expect(r.message).toMatch(/P-W8-11/);
    }
    expect(sent).toHaveLength(0);
  });

  // census:mcp:action/wb_audio.open
  // census:mcp:handler-action/EMCP_WB_Audio.open
  it("wb_audio open with confirm answers GATED (P-W5-12) and sends nothing", async () => {
    const { client, sent } = recordingClient();
    const r = refusal(await runAudio(client, { action: "open", path: "Sounds/Rifle.acp", confirm: true }));
    expect(r.code).toBe("GATED");
    expect(r.message).toMatch(/P-W5-12/);
    expect(sent).toHaveLength(0);
  });

  // census:mcp:action/wb_localization.buildRuntime
  it("wb_localization buildRuntime answers GATED with or without confirm and sends nothing", async () => {
    for (const input of [{ action: "buildRuntime" }, { action: "buildRuntime", confirm: true }]) {
      const { client, sent } = recordingClient();
      const r = refusal(await runLocalization(client, input));
      expect(r.code).toBe("GATED");
      expect(sent).toHaveLength(0);
    }
  });
});

describe("negative-safety: wb_bi call and callMutating", () => {
  // census:mcp:action/wb_bi.callMutating
  it("callMutating answers GATED for any handler and sends nothing", async () => {
    const { client, sent } = recordingClient();
    for (const handler of ["RegisterResource", "GetTerrainInfo"]) {
      const r = refusal(await runBi({ action: "callMutating", handler }, { client }));
      expect(r.code).toBe("GATED");
    }
    expect(sent).toHaveLength(0);
  });

  // Handlers not verified live are refused by call's allow-list (VERIFIED_READ).
  const handlers: string[] = [
    // census:net:handler/GetAnimationExporProfileChannelsInfo
    "GetAnimationExporProfileChannelsInfo",
    // census:net:handler/GetAnimationExportProfileInfosInProject
    "GetAnimationExportProfileInfosInProject",
    // census:net:handler/GetSurfaceMaterials
    "GetSurfaceMaterials",
    // census:net:handler/GetTerrainInfo
    "GetTerrainInfo",
    // census:net:handler/GetTileHeightmap
    "GetTileHeightmap",
  ];
  // census:mcp:action/wb_bi.call
  it.each(handlers)("call %s is refused by the allow-list and sends nothing", async (handler) => {
    const { client, sent } = recordingClient();
    const r = refusal(await runBi({ action: "call", handler, request: {} }, { client }));
    expect(["NOT_ALLOWLISTED", "GATED"]).toContain(r.code);
    expect(sent).toHaveLength(0);
  });
});

describe("negative-safety: wb_diag set (policy diag.set_allow_list)", () => {
  // census:mcp:action/wb_diag.set
  // census:mcp:handler-action/EMCP_WB_Diag.set
  it("set is refused while the repo's allow-list does not name the option, nothing sent", async () => {
    const { client, sent } = recordingClient();
    const r = refusal(
      await runDiag(client, { action: "set", name: "DEBUGUI_AI_PRINT_DEBUG", value: "1" }),
    );
    expect(r.code).toBe("NOT_ALLOWLISTED");
    expect(sent).toHaveLength(0);
  });
});
