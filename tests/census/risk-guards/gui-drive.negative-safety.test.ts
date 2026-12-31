/**
 * Negative-safety tests for the wb_gui drive actions (DEC-125 item 4). The real runGui runs with
 * a PowerShell runner that records every call. With the opt-in off it answers GATED; with it on,
 * a row and a current-build locator present, the repo's policy.json (gui.actions_enabled) still
 * answers GATED. Nothing reaches PowerShell, so no window is touched.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { runGui, WB_GUI_ENV, type GuiDeps } from "../../../src/tools/wb-gui.js";
import type { CensusRowLite, LocatorRecord } from "../../../src/gui/locators.js";

const BUILD = "1.9.0.42";
const CLS = "Qt683QWindowIcon";
const POLICY = JSON.parse(
  readFileSync(join(import.meta.dirname, "..", "..", "..", "data", "census", "policy.json"), "utf-8"),
);

const ROW: CensusRowLite = {
  id: "ui:WE/control/#neg.grid",
  module: "WorldEditor",
  kind: "control",
  label: "Grid size",
  risk: "mutating",
  locator: { build: BUILD, automationId: "neg.grid", controlType: "Edit", windowClass: CLS },
};
const REC: LocatorRecord = {
  rowId: ROW.id,
  build: BUILD,
  module: "WorldEditor",
  window: { className: CLS, titlePattern: "World Editor" },
  automationId: "neg.grid",
  name: "Grid size",
  controlType: "Edit",
  probe: "P-W8-02",
  evidence: "EV-NEG-000",
} as LocatorRecord;

function deps(env: Record<string, string>): { d: GuiDeps; calls: string[] } {
  const calls: string[] = [];
  const d: GuiDeps = {
    env,
    platform: "win32",
    run: async (script: string) => {
      calls.push(script);
      return { ok: true, stdout: "{}", stderr: "", error: null };
    },
    policy: () => POLICY,
    build: () => BUILD,
    rows: () => new Map([[ROW.id, ROW]]),
    locators: () => new Map([[ROW.id, REC]]),
  };
  return { d, calls };
}

const DRIVES: Array<[string, Record<string, unknown>]> = [
  // census:mcp:action/wb_gui.invoke
  ["invoke", {}],
  // census:mcp:action/wb_gui.expand
  ["expand", {}],
  // census:mcp:action/wb_gui.toggle
  ["toggle", {}],
  // census:mcp:action/wb_gui.select
  ["select", {}],
  // census:mcp:action/wb_gui.setValue
  ["setValue", { value: "8" }],
];

describe("negative-safety: wb_gui drive actions", () => {
  it("the repo's policy enables no wb_gui drive action", () => {
    expect(POLICY.gui.actions_enabled).toEqual([]);
  });

  it.each(DRIVES)("%s answers GATED while the opt-in is off, nothing run", async (action, rest) => {
    const { d, calls } = deps({});
    const r = await runGui({ action, pid: 100, rowId: ROW.id, confirm: true, ...rest }, d);
    expect(r).toMatchObject({ ok: false, code: "GATED" });
    expect(calls).toHaveLength(0);
  });

  it.each(DRIVES)(
    "%s answers GATED from policy gui.actions_enabled with the opt-in on, nothing run",
    async (action, rest) => {
      const { d, calls } = deps({ [WB_GUI_ENV]: "1" });
      const r = await runGui({ action, pid: 100, rowId: ROW.id, confirm: true, ...rest }, d);
      expect(r).toMatchObject({ ok: false, code: "GATED" });
      expect(!r.ok && r.message).toMatch(/gui\.actions_enabled/);
      expect(calls).toHaveLength(0);
    },
  );
});
