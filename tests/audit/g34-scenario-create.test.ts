/**
 * Audit group 34 (A014, A059, A251, A062, A029, A063, A255, A065): scenario_create
 * reports cleanup from the delete answers, tracks an entity CreateEntity placed under
 * an auto name after a failed rename, flags a failed camera read as an error, and
 * parses the base position with the handler's rule (commas or blanks).
 */
import { describe, expect, it, vi } from "vitest";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { WorkbenchClient } from "../../src/workbench/client.js";
import { registerScenarioTools } from "../../src/tools/wb-scenario.js";

type Raw = Record<string, unknown>;
type Result = { content: { type: string; text: string }[]; isError?: boolean };
type Call = { fn: string; params: Raw; options?: Raw };

function setup(answer: (fn: string, params: Raw) => Raw | Promise<Raw>) {
  const calls: Call[] = [];
  const client = {
    state: { connected: true, mode: "edit", lastUpdated: Date.now() },
    lastLaunchNotes: [],
    queue: { inFlight: () => null, depth: 0 },
    call: vi.fn(async (fn: string, params: Raw, options?: Raw) => {
      calls.push({ fn, params, options });
      return answer(fn, params);
    }),
  } as unknown as WorkbenchClient;
  let handler: ((a: Raw, x: unknown) => Promise<Result>) | undefined;
  const server = {
    registerTool: (name: string, _m: unknown, h: typeof handler) => {
      if (name === "scenario_create") handler = h;
    },
  } as unknown as McpServer;
  registerScenarioTools(server, client);
  return {
    calls,
    run: async (args: Raw) => {
      const res = await handler!(args, {});
      return { res, text: res.content.map((c) => c.text).join("\n") };
    },
  };
}

const OBJECTIVE = {
  type: "objective",
  taskType: "kill",
  taskName: "T",
  description: "d",
  targetPrefab: "{AAAAAAAAAAAAAAAA}Prefabs/C.et",
  aiGroupPrefab: "{BBBBBBBBBBBBBBBB}Prefabs/G.et",
  triggerRadius: 100,
  position: "1 2 3",
};

describe("scenario_create cleanup reads the delete answers (A014, A062, A251)", () => {
  it("a refused delete is not counted as cleaned; cleanup does not auto-launch", async () => {
    const { calls, run } = setup((fn, params) => {
      if (fn === "EMCP_WB_CreateEntity" && params.name === "T_Slot") {
        return { status: "error", message: "CreateEntity returned null" };
      }
      if (fn === "EMCP_WB_DeleteEntity" && params.name === "T_Area") {
        return { status: "error", message: "DeleteEntity returned false" };
      }
      return { status: "ok" };
    });
    const { res, text } = await run(OBJECTIVE);
    expect(res.isError).toBe(true);
    expect(text).toContain("Cleaned up 1 entities: T_LayerTask");
    expect(text).toContain("T_Area (DeleteEntity returned false)");
    expect(text).not.toMatch(/Cleaned up 2/);
    const deletes = calls.filter((c) => c.fn === "EMCP_WB_DeleteEntity");
    // children first, so a parent delete does not leave the child answering "not found"
    expect(deletes.map((c) => c.params.name)).toEqual(["T_LayerTask", "T_Area"]);
    for (const d of deletes) expect(d.options?.skipAutoLaunch).toBe(true);
  });
});

describe("scenario_create tracks an entity created under an auto name (A014, A059, A251)", () => {
  it("rename failure: the standing auto-named entity is deleted, not 'No entities needed cleanup'", async () => {
    const { calls, run } = setup((fn, params) => {
      if (fn === "EMCP_WB_CreateEntity" && params.name === "T_Area") {
        return {
          status: "error",
          created: true,
          entityName: "Area_7",
          message: "RenameEntity returned false. The entity was created and stands in the world as: Area_7",
        };
      }
      return { status: "ok" };
    });
    const { res, text } = await run(OBJECTIVE);
    expect(res.isError).toBe(true);
    expect(text).not.toContain("No entities needed cleanup.");
    expect(text).toContain("Cleaned up 1 entities: Area_7");
    const deletes = calls.filter((c) => c.fn === "EMCP_WB_DeleteEntity");
    expect(deletes.map((c) => c.params.name)).toEqual(["Area_7"]);
  });

  it("a create call that threw is reported as possibly standing and is not deleted by name", async () => {
    const { calls, run } = setup((fn) => {
      if (fn === "EMCP_WB_CreateEntity") throw new Error("LOST: whether it took effect is unknown");
      return { status: "ok" };
    });
    const { text } = await run(OBJECTIVE);
    expect(text).toContain("May stand in the world");
    expect(text).toContain("T_Area");
    expect(calls.filter((c) => c.fn === "EMCP_WB_DeleteEntity")).toHaveLength(0);
  });
});

describe("scenario_create camera position failure (A029, A063, A255)", () => {
  for (const type of ["objective", "base"]) {
    it(`${type}: isError set and the camera read is classified as a read`, async () => {
      const { calls, run } = setup((fn) =>
        fn === "EMCP_WB_GetCameraPos" ? { status: "error", message: "No world loaded" } : { status: "ok" },
      );
      const args =
        type === "objective"
          ? { ...OBJECTIVE, position: undefined }
          : { type: "base", baseName: "B", baseFaction: "US", patrolCount: 2 };
      const { res, text } = await run(args);
      expect(res.isError).toBe(true);
      expect(text).toContain("Could not get camera position");
      const cam = calls.find((c) => c.fn === "EMCP_WB_GetCameraPos");
      expect(cam?.options?.access).toBe("read");
    });
  }
});

describe("scenario_create (base) position parsing (A065)", () => {
  it("'x,y,z' places patrols at the offsets, not near 0", async () => {
    const { calls, run } = setup(() => ({ status: "ok" }));
    const { res } = await run({
      type: "base",
      baseName: "B",
      baseFaction: "FIA",
      patrolCount: 2,
      position: "1200,10,3400",
    });
    expect(res.isError).not.toBe(true);
    const patrols = calls.filter(
      (c) => c.fn === "EMCP_WB_CreateEntity" && String(c.params.name).startsWith("B_Patrol_"),
    );
    expect(patrols.map((c) => c.params.position)).toEqual(["1230 10 3400", "1170 10 3400"]);
  });

  it("a position without three numbers is refused before anything is placed", async () => {
    const { calls, run } = setup(() => ({ status: "ok" }));
    const { res, text } = await run({
      type: "base",
      baseName: "B",
      baseFaction: "FIA",
      patrolCount: 2,
      position: "1200 10",
    });
    expect(res.isError).toBe(true);
    expect(text).toContain("position");
    expect(calls.filter((c) => c.fn === "EMCP_WB_CreateEntity")).toHaveLength(0);
  });
});
