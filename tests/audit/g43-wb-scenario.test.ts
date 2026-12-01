/**
 * Audit group 43, A177: the live `scenario_create` tool (src/tools/wb-scenario.ts) had no
 * offline test. These drive its objective flow against a fake WorkbenchClient: the mode
 * gate, the required-parameter refusal, the placement/reparent sequence, and the cleanup
 * of placed entities when a create fails part-way.
 */
import { describe, expect, it, vi } from "vitest";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { WorkbenchClient } from "../../src/workbench/client.js";
import { registerScenarioTools } from "../../src/tools/wb-scenario.js";

type Raw = Record<string, unknown>;
type Result = { content: { type: string; text: string }[]; isError?: boolean };
type Handler = (a: Raw, x: unknown) => Promise<Result>;

function setup(mode: "edit" | "play" | "unknown", answer: (fn: string, p: Raw) => Raw) {
  const calls: { fn: string; params: Raw }[] = [];
  const client = {
    state: { connected: true, mode, lastUpdated: Date.now() },
    call: vi.fn(async (fn: string, params: Raw) => {
      calls.push({ fn, params });
      return answer(fn, params);
    }),
  } as unknown as WorkbenchClient;
  const handlers = new Map<string, Handler>();
  const server = {
    registerTool: (name: string, _m: unknown, h: Handler) => {
      handlers.set(name, h);
    },
  } as unknown as McpServer;
  registerScenarioTools(server, client);
  const tool = handlers.get("scenario_create");
  if (!tool) throw new Error("scenario_create not registered");
  return { tool, calls };
}

const OBJECTIVE: Raw = {
  type: "objective",
  taskType: "kill",
  taskName: "Eliminate_Patrol",
  description: "Kill the patrol",
  targetPrefab: "{0000000000000001}Prefabs/Characters/Target.et",
  aiGroupPrefab: "{0000000000000002}Prefabs/Groups/Group.et",
  triggerRadius: 100,
  position: "10 0 20",
};

const text = (r: Result) => r.content.map((c) => c.text).join("\n");

describe("scenario_create (wb-scenario.ts) objective", () => {
  it("refuses in play mode before any Workbench call", async () => {
    const { tool, calls } = setup("play", () => ({ status: "ok" }));
    const r = await tool(OBJECTIVE, {});
    expect(r.isError).toBe(true);
    expect(text(r)).toContain("wb_stop");
    expect(calls).toEqual([]);
  });

  it("refuses missing objective params before any Workbench call", async () => {
    const { tool, calls } = setup("edit", () => ({ status: "ok" }));
    const r = await tool({ type: "objective", taskType: "kill", position: "1 0 1", triggerRadius: 100 }, {});
    expect(r.isError).toBe(true);
    expect(text(r)).toMatch(/Required params for type='objective'/);
    expect(calls).toEqual([]);
  });

  it("places Area, LayerTask, Slot, Layer_AI, SlotAI and reparents each child", async () => {
    const { tool, calls } = setup("edit", () => ({ status: "ok" }));
    const r = await tool(OBJECTIVE, {});
    expect(r.isError).toBeUndefined();
    const creates = calls.filter((c) => c.fn === "EMCP_WB_CreateEntity").map((c) => c.params.name);
    expect(creates).toEqual([
      "Eliminate_Patrol_Area",
      "Eliminate_Patrol_LayerTask",
      "Eliminate_Patrol_Slot",
      "Eliminate_Patrol_Layer_AI",
      "Eliminate_Patrol_SlotAI",
    ]);
    expect(calls[0].params.position).toBe("10 0 20");
    const reparents = calls
      .filter((c) => c.fn === "EMCP_WB_ModifyEntity" && c.params.action === "reparent")
      .map((c) => [c.params.name, c.params.value]);
    expect(reparents).toEqual([
      ["Eliminate_Patrol_LayerTask", "Eliminate_Patrol_Area"],
      ["Eliminate_Patrol_Slot", "Eliminate_Patrol_LayerTask"],
      ["Eliminate_Patrol_Layer_AI", "Eliminate_Patrol_LayerTask"],
      ["Eliminate_Patrol_SlotAI", "Eliminate_Patrol_Layer_AI"],
    ]);
    expect(text(r)).toContain("**Objective created: Eliminate_Patrol**");
  });

  it("deletes what it placed, children first, when a create fails part-way", async () => {
    const { tool, calls } = setup("edit", (fn, p) =>
      fn === "EMCP_WB_CreateEntity" && p.name === "Eliminate_Patrol_Slot"
        ? { status: "error", message: "bad prefab" }
        : { status: "ok" },
    );
    const r = await tool(OBJECTIVE, {});
    expect(r.isError).toBe(true);
    const deletes = calls.filter((c) => c.fn === "EMCP_WB_DeleteEntity").map((c) => c.params.name);
    expect(deletes).toEqual(["Eliminate_Patrol_LayerTask", "Eliminate_Patrol_Area"]);
    expect(text(r)).toContain("bad prefab");
    expect(text(r)).toContain("Cleaned up 2 entities");
  });
});
