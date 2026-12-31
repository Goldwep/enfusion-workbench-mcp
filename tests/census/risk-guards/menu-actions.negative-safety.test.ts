/**
 * Negative-safety tests for menu rows whose only drive is wb_menu run or wb_module action
 * (DEC-125 item 4). Each case runs the real tool entry point with the real ledger items and the
 * real compiled allow-list (no stub deps), so the guard under test is the shipped menuRunGate:
 * without confirm a mutating item is a dry run and nothing reaches Workbench; in play mode a
 * World Editor item refuses WRONG_MODE; a path off the allow-list refuses NOT_ALLOWLISTED.
 */
import { describe, expect, it } from "vitest";
import type { WorkbenchClient } from "../../../src/workbench/client.js";
import { defaultDeps, runMenu } from "../../../src/tools/wb-menu.js";
import { runModule, type ModuleArgs } from "../../../src/tools/wb-module.js";

interface Sent {
  fn: string;
  params: Record<string, unknown>;
}

/** A client that records every call; any call at all fails the guard test. */
function recordingClient(mode: string): { client: WorkbenchClient; sent: Sent[] } {
  const sent: Sent[] = [];
  const client = {
    state: { mode },
    call: async (fn: string, params: Record<string, unknown>) => {
      sent.push({ fn, params });
      return { status: "ok", code: "" };
    },
  } as unknown as WorkbenchClient;
  return { client, sent };
}

const deps = defaultDeps();

// World Editor rows: wb_menu run.
const WORLD_EDITOR: Array<[string, string]> = [
  // census:ui:WorldEditor/menu-item/Edit/Undo
  ["ui:WorldEditor/menu-item/Edit/Undo", "Edit,Undo"],
  // census:ui:WorldEditor/menu-item/Entities/Select Layer
  ["ui:WorldEditor/menu-item/Entities/Select Layer", "Entities,Select Layer"],
  // census:ui:WorldEditor/menu-item/Window/Basic Tools
  ["ui:WorldEditor/menu-item/Window/Basic Tools", "Window,Basic Tools"],
  // census:ui:WorldEditor/menu-item/Window/Main Toolbar
  ["ui:WorldEditor/menu-item/Window/Main Toolbar", "Window,Main Toolbar"],
  // census:ui:WorldEditor/menu-item/Window/Scripted Tools
  ["ui:WorldEditor/menu-item/Window/Scripted Tools", "Window,Scripted Tools"],
];

// Other modules' rows: wb_module action (the same menuRunGate).
const OTHER_MODULES: Array<[string, ModuleArgs["module"], string[]]> = [
  // census:ui:AnimEditor/menu-item/Edit/Undo
  ["ui:AnimEditor/menu-item/Edit/Undo", "AnimEditor", ["Edit", "Undo"]],
  // census:ui:AudioEditor/menu-item/Edit/Undo
  ["ui:AudioEditor/menu-item/Edit/Undo", "AudioEditor", ["Edit", "Undo"]],
  // census:ui:BehaviorEditor/menu-item/Edit/Undo
  ["ui:BehaviorEditor/menu-item/Edit/Undo", "BehaviorEditor", ["Edit", "Undo"]],
  // census:ui:LocalizationEditor/menu-item/Edit/Undo
  ["ui:LocalizationEditor/menu-item/Edit/Undo", "LocalizationEditor", ["Edit", "Undo"]],
  // census:ui:ProcAnimEditor/menu-item/Edit/Undo
  ["ui:ProcAnimEditor/menu-item/Edit/Undo", "ProcAnimEditor", ["Edit", "Undo"]],
  // census:ui:ResourceManager/menu-item/Edit/Undo
  ["ui:ResourceManager/menu-item/Edit/Undo", "ResourceManager", ["Edit", "Undo"]],
  // census:ui:ResourceManager/menu-item/Utilities/Qt Introspection Tool
  [
    "ui:ResourceManager/menu-item/Utilities/Qt Introspection Tool",
    "ResourceManager",
    ["Utilities", "Qt Introspection Tool"],
  ],
  // census:ui:ScriptEditor/menu-item/Edit/Undo
  ["ui:ScriptEditor/menu-item/Edit/Undo", "ScriptEditor", ["Edit", "Undo"]],
];

describe("negative-safety: wb_menu run guards the World Editor menu rows", () => {
  it.each(WORLD_EDITOR)("%s: no confirm is a dry run and sends nothing", async (_id, path) => {
    const { client, sent } = recordingClient("edit");
    const r = await runMenu(client, { action: "run", module: "WorldEditor", path }, deps);
    expect(r.ok, JSON.stringify(r)).toBe(true);
    if (r.ok) {
      expect(r.readback).toMatchObject({ dryRun: true, ran: false, path, risk: "mutating" });
      expect(r.changed).toBeNull();
    }
    expect(sent).toHaveLength(0);
  });

  it.each(WORLD_EDITOR)("%s: play mode refuses WRONG_MODE even with confirm", async (_id, path) => {
    const { client, sent } = recordingClient("play");
    const r = await runMenu(
      client,
      { action: "run", module: "WorldEditor", path, confirm: true },
      deps,
    );
    expect(r.ok === false && r.code).toBe("WRONG_MODE");
    expect(sent).toHaveLength(0);
  });

  it("a path off the allow-list is refused NOT_ALLOWLISTED with confirm, nothing sent", async () => {
    const { client, sent } = recordingClient("edit");
    const r = await runMenu(
      client,
      { action: "run", module: "WorldEditor", path: "Entities,Not A Listed Item", confirm: true },
      deps,
    );
    expect(r.ok === false && r.code).toBe("NOT_ALLOWLISTED");
    expect(sent).toHaveLength(0);
  });
});

describe("negative-safety: wb_module action guards the other modules' menu rows", () => {
  it.each(OTHER_MODULES)(
    "%s: no confirm is a dry run and sends nothing",
    async (_id, module, menuPath) => {
      const { client, sent } = recordingClient("edit");
      const r = await runModule(client, { action: "action", module, menuPath }, deps);
      expect(r.ok, JSON.stringify(r)).toBe(true);
      if (r.ok) {
        expect(r.readback).toMatchObject({ dryRun: true, ran: false, risk: "mutating" });
        expect(r.changed).toBeNull();
      }
      expect(sent).toHaveLength(0);
    },
  );

  // census:mcp:action/wb_module.action
  it("wb_module action refuses an unlisted path NOT_ALLOWLISTED with confirm, nothing sent", async () => {
    const { client, sent } = recordingClient("edit");
    const r = await runModule(
      client,
      { action: "action", module: "ResourceManager", menuPath: ["Edit", "Not Listed"], confirm: true },
      deps,
    );
    expect(r.ok === false && r.code).toBe("NOT_ALLOWLISTED");
    expect(sent).toHaveLength(0);
  });
});
