/**
 * Audit group 33: wb_menu, wb_module and wb_navmesh (A057, A299, A050, A292, A055, A056).
 */
import { describe, expect, it } from "vitest";
import { WorkbenchError, type WorkbenchClient } from "../../src/workbench/client.js";
import { ERROR_CODES } from "../../src/manifest/vocabulary.js";
import {
  WB_MENU_DESCRIPTION,
  opensDialog,
  runMenu,
  type AllowListPack,
  type MenuDeps,
  type MenuItem,
} from "../../src/tools/wb-menu.js";
import {
  API_ERROR_NEXT,
  LEASE_HELD_NEXT,
  TIMEOUT_NEXT,
  codeOfClientError,
  runModule,
  type ModuleClient,
} from "../../src/tools/wb-module.js";
import { runNavmesh } from "../../src/tools/wb-navmesh.js";

type Answer = Record<string, unknown> | Error;

function fake(...answers: Answer[]) {
  const sent: Array<{ api: string; params: Record<string, unknown> }> = [];
  const client = {
    async call(api: string, params: Record<string, unknown> = {}) {
      sent.push({ api, params });
      const a = answers.shift() ?? { status: "ok" };
      if (a instanceof Error) throw a;
      return a;
    },
    async probe() {
      throw new Error("probe not expected");
    },
  };
  return { client: client as unknown as ModuleClient & WorkbenchClient, sent };
}

const item = (module: string, segments: string[], risk: string): MenuItem => ({
  module,
  path: segments.join(","),
  segments,
  risk,
  verified: true,
  opensDialog: opensDialog(segments[segments.length - 1] as string),
});

const PACK: AllowListPack = {
  paths: [
    ["Window", "Playlist"],
    ["Window", "Hierarchy"],
  ],
  denyLabels: [],
  denyWords: [],
};

const deps = (): MenuDeps => ({
  items: () => [
    item("AudioEditor", ["Window", "Playlist"], "safe"),
    item("WorldEditor", ["Window", "Hierarchy"], "safe"),
  ],
  allowList: () => PACK,
});

describe("A057: wb_menu run points another module's allow-listed item at wb_module action", () => {
  it("refuses MODULE_NOT_SUPPORTED with a wb_module action next, sending nothing", async () => {
    const { client, sent } = fake();
    const r = await runMenu(
      client,
      { action: "run", module: "AudioEditor", path: "Window,Playlist" },
      deps(),
    );
    expect(r).toMatchObject({ ok: false, code: "MODULE_NOT_SUPPORTED" });
    expect(!r.ok && r.next).toContain(
      'wb_module action module AudioEditor menuPath ["Window","Playlist"]',
    );
    expect(sent).toHaveLength(0);
  });

  it("wb_module action runs the same item", async () => {
    const { client, sent } = fake({
      status: "ok",
      result: true,
      executedPath: "Window > Playlist",
    });
    const r = await runModule(
      client,
      { action: "action", module: "AudioEditor", menuPath: ["Window", "Playlist"] },
      deps(),
    );
    expect(r).toMatchObject({ ok: true, readback: { result: true } });
    expect(sent).toHaveLength(1);
  });

  it("the description says run drives the World Editor only", () => {
    expect(WB_MENU_DESCRIPTION).toMatch(/World Editor item/);
    expect(WB_MENU_DESCRIPTION).toMatch(/wb_module action/);
    expect(WB_MENU_DESCRIPTION.length).toBeLessThanOrEqual(307);
  });
});

describe("A299: wb_module (core) hints mark extended tools", () => {
  it("a NOT_ALLOWLISTED refusal names wb_menu as extended", async () => {
    const { client, sent } = fake();
    const r = await runModule(
      client,
      { action: "action", module: "WorldEditor", menuPath: ["File", "Wipe"], confirm: true },
      deps(),
    );
    expect(r).toMatchObject({ ok: false, code: "NOT_ALLOWLISTED" });
    expect(!r.ok && r.next).toMatch(/wb_menu list \(extended toolset\)/);
    expect(sent).toHaveLength(0);
  });

  it("a setResource in the wrong module names wb_resources as extended", async () => {
    const { client } = fake();
    const r = await runModule(client, {
      action: "setResource",
      module: "WorldEditor",
      target: "path:Configs/a.conf",
    });
    expect(!r.ok && r.next).toMatch(/wb_resources open, extended toolset/);
  });
});

describe("A050: wb_module action answers an ExecuteAction false as ENGINE_FALSE", () => {
  it("is an error with the readback kept", async () => {
    const { client } = fake({ status: "ok", result: false, executedPath: "Window > Hierarchy" });
    const r = await runModule(
      client,
      { action: "action", module: "WorldEditor", menuPath: ["Window", "Hierarchy"] },
      deps(),
    );
    expect(r).toMatchObject({ ok: false, code: "ENGINE_FALSE", readback: { result: false } });
  });
});

describe("A292: codeOfClientError keeps Workbench-is-running failures out of UNREACHABLE", () => {
  it("maps each client code", () => {
    const m = (code: ConstructorParameters<typeof WorkbenchError>[1]) =>
      codeOfClientError(new WorkbenchError("x", code));
    expect(m("CONNECTION_REFUSED")).toEqual({ code: "UNREACHABLE", message: "x" });
    expect(m("TIMEOUT")).toEqual({ code: "BUSY", message: "x", next: TIMEOUT_NEXT });
    expect(m("API_ERROR")).toEqual({ code: "HANDLER_ERROR", message: "x", next: API_ERROR_NEXT });
    expect(m("LEASE_HELD")).toEqual({ code: "UNREACHABLE", message: "x", next: LEASE_HELD_NEXT });
    for (const c of [
      "AUTOLAUNCH_REFUSED",
      "PROTOCOL_ERROR",
      "LAUNCH_FAILED",
      "LAUNCH_MISMATCH",
    ] as const) {
      const r = m(c);
      expect(r.code).toBe("UNREACHABLE");
      expect(r.next).toBeDefined();
      expect(r.next).not.toBe(ERROR_CODES.UNREACHABLE);
    }
    for (const c of ["MODAL_OPEN", "LOST", "WEDGED"] as const) expect(m(c).code).toBe(c);
  });

  it("wb_module, wb_menu and wb_navmesh pass the next on", async () => {
    const t = () => new WorkbenchError("timed out", "TIMEOUT");
    const mod = await runModule(fake(t()).client, { action: "list" });
    expect(mod).toMatchObject({ ok: false, code: "BUSY", next: TIMEOUT_NEXT });
    const menu = await runMenu(
      fake(new WorkbenchError("lease", "LEASE_HELD")).client,
      { action: "run", module: "WorldEditor", path: "Window,Hierarchy" },
      deps(),
    );
    expect(menu).toMatchObject({ ok: false, code: "UNREACHABLE", next: LEASE_HELD_NEXT });
    const nav = await runNavmesh(fake(t()).client, { action: "status" });
    expect(nav).toMatchObject({ ok: false, code: "BUSY", next: TIMEOUT_NEXT });
  });
});

describe("A055: wb_module front says its read-back may open the module", () => {
  it("readback carries mayHaveOpened and a GetModule warning", async () => {
    const { client } = fake({}, { status: "ok", isOpen: true, mayHaveOpened: true });
    const r = await runModule(client, { action: "front", module: "AudioEditor" });
    expect(r).toMatchObject({ ok: true, readback: { isOpen: true, mayHaveOpened: true } });
    expect(r.warnings.join(" ")).toMatch(/GetModule, which opens the module window/);
  });
});

describe("A056: wb_navmesh load answers a false LoadTileIn as ENGINE_FALSE", () => {
  it("is an error with the position in readback", async () => {
    const { client } = fake({ status: "ok", code: "", position: "5 0 5", requested: 0, loaded: 0 });
    const r = await runNavmesh(client, { action: "load", position: "5 0 5" });
    expect(r).toMatchObject({
      ok: false,
      code: "ENGINE_FALSE",
      readback: { position: "5 0 5", requested: false, loaded: false },
    });
  });

  it("a requested load is still ok", async () => {
    const { client } = fake({ status: "ok", code: "", position: "5 0 5", requested: 1, loaded: 0 });
    const r = await runNavmesh(client, { action: "load", position: "5 0 5" });
    expect(r.ok && r.warnings[0]).toMatch(/many frames/);
  });
});
