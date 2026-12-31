/**
 * Audit group 31 (src/tools/wb-gui.ts): A053/A212 window screenshot title anchoring and redaction,
 * A054 window arguments without pid, A210 title-bar Close in dismiss, A211 dismiss runner failure.
 */
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { ModalWatchdog } from "../../src/gui/modal-watchdog.js";
import type { PowerShellRunner, UiaNode, WindowInfo } from "../../src/gui/uia.js";
import { runGui, type GuiDeps } from "../../src/tools/wb-gui.js";
import { fakeRunner, node, win as fakeWin } from "../gui/fake-runner.js";

const CLS = "Qt683QWindowIcon";
const BUILD = "1.9.0.37";
const WB_EXE = "C:\\Tools\\Workbench\\ArmaReforgerWorkbenchSteamDiag.exe";
/** A Workbench window (A206) of the census build (A207) unless the test says otherwise. */
function win(p: Partial<WindowInfo> & { hwnd: number }): WindowInfo {
  return fakeWin({ image: WB_EXE, fileVersion: `${BUILD} (stable)`, ...p });
}
const POLICY_FILE = JSON.parse(
  readFileSync(join(import.meta.dirname, "..", "..", "data", "census", "policy.json"), "utf-8"),
);

const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

interface Drive {
  hwnd: string;
  name: string;
  path: string;
}

function setup(
  windows: WindowInfo[],
  trees: Record<number, UiaNode>,
  driveFails: boolean | "error" = false,
) {
  const dir = mkdtempSync(join(tmpdir(), "g31-"));
  dirs.push(dir);
  const base = fakeRunner({ windows: () => windows, trees });
  const drives: Drive[] = [];
  const run: PowerShellRunner = async (script, opts) => {
    if (!script.includes("EmcpGuiDrive]::Run")) return base.run(script, opts);
    const req = JSON.parse(opts.env.EMCP_GUI_DRIVE) as { path: string; name: string };
    drives.push({ hwnd: opts.env.EMCP_GUI_HWND, name: req.name, path: req.path });
    if (driveFails === "error") {
      const doc = { ok: false, code: "error", reason: "COMException", acted: false };
      return { ok: true, stdout: JSON.stringify(doc), stderr: "", error: null };
    }
    if (driveFails) {
      return { ok: false, stdout: "", stderr: "", error: "PowerShell was killed (timeout)" };
    }
    const st = { name: req.name, controlType: "Button", automationId: "", enabled: true };
    return {
      ok: true,
      stdout: JSON.stringify({ ok: true, acted: true, before: st, after: st }),
      stderr: "",
      error: null,
    };
  };
  const d: GuiDeps = {
    run,
    env: { ENFUSION_GUI: "1" },
    platform: "win32",
    artifactsDir: () => dir,
    policy: () => ({ ...POLICY_FILE, gui: { actions_enabled: ["dismiss"], rows_enabled: [] } }),
    now: () => new Date("2026-10-10T00:00:00Z"),
    watchdog: new ModalWatchdog({ run }, () => ({ source: "default", answers: [] })),
    build: () => BUILD,
    settleMs: 0,
  };
  return { d, calls: base.calls, drives };
}

describe("A053/A212: window screenshot matches the whole title and redacts it", () => {
  it("windowTitle is anchored: 'Editor' does not select 'Script Editor - foo.c'", async () => {
    const { d, calls } = setup(
      [win({ hwnd: 11, title: "Script Editor - foo.c", className: CLS })],
      {},
    );
    const r = await runGui({ action: "screenshot", pid: 100, windowTitle: "Editor" }, d);
    expect(r).toMatchObject({ ok: false, code: "INVALID_ARGUMENT" });
    expect(calls.some((c) => c.kind === "capture")).toBe(false);
  });
  it("the readback title and the 'N windows match' message carry no home path", async () => {
    const t1 = "C:\\Users\\someone\\proj\\a.ent - World Editor";
    const t2 = "C:\\Users\\someone\\proj\\b.ent - World Editor";
    const one = setup([win({ hwnd: 11, title: t1, className: CLS })], {});
    const r = await runGui({ action: "screenshot", pid: 100, windowTitle: ".*World Editor" }, one.d);
    expect(r.ok, JSON.stringify(r)).toBe(true);
    expect(JSON.stringify(r)).not.toMatch(/Users/);
    const two = setup(
      [win({ hwnd: 11, title: t1, className: CLS }), win({ hwnd: 12, title: t2, className: CLS })],
      {},
    );
    const r2 = await runGui(
      { action: "screenshot", pid: 100, windowTitle: ".*World Editor" },
      two.d,
    );
    expect(r2).toMatchObject({ ok: false, code: "INVALID_ARGUMENT" });
    expect(!r2.ok && r2.message).toMatch(/2 windows match/);
    expect(JSON.stringify(r2)).not.toMatch(/Users/);
  });
});

describe("A054: window arguments without pid never fall through to the desktop", () => {
  for (const extra of [{ windowTitle: "World Editor.*" }, { hwnd: 1234 }, { className: CLS }]) {
    it(`screenshot ${JSON.stringify(extra)} without pid refuses and captures nothing`, async () => {
      const { d, calls } = setup([win({ hwnd: 11, title: "World Editor", className: CLS })], {});
      const r = await runGui({ action: "screenshot", ...extra }, d);
      expect(r).toMatchObject({ ok: false, code: "INVALID_ARGUMENT" });
      expect(calls).toHaveLength(0);
    });
  }
  it("a bare screenshot is still the desktop", async () => {
    const { d, calls } = setup([], {});
    const r = await runGui({ action: "screenshot" }, d);
    expect(r).toMatchObject({ ok: true, target: "desktop" });
    expect(calls[0].kind).toBe("capture");
  });
});

const MAIN = win({ hwnd: 11, title: "World Editor", className: CLS });
const titleBar = node({
  controlType: "TitleBar",
  children: [node({ controlType: "Button", name: "Close", patterns: ["Invoke"] })],
});

describe("A210: dismiss never counts the title bar's Close", () => {
  it("a dialog with its own Close and a title-bar Close presses its own Close", async () => {
    const dlg = win({ hwnd: 50, title: "Info", className: CLS, owned: true });
    const tree = node({
      controlType: "Window",
      name: "Info",
      children: [titleBar, node({ controlType: "Button", name: "Close", patterns: ["Invoke"] })],
    });
    const { d, drives } = setup([MAIN, dlg], { 50: tree });
    const r = await runGui({ action: "dismiss", pid: 100 }, d);
    expect(r.ok, JSON.stringify(r)).toBe(true);
    expect(r.ok && r.readback).toMatchObject({ pressed: "Close" });
    expect(drives).toEqual([{ hwnd: "50", name: "Close", path: "0/1" }]);
  });
  it("a Yes/No dialog with a title bar answers through No, not the title-bar Close", async () => {
    const dlg = win({ hwnd: 51, title: "Confirm", className: CLS, owned: true });
    const tree = node({
      controlType: "Window",
      name: "Confirm",
      children: [
        titleBar,
        node({ controlType: "Button", name: "Yes", patterns: ["Invoke"] }),
        node({ controlType: "Button", name: "No", patterns: ["Invoke"] }),
      ],
    });
    const { d, drives } = setup([MAIN, dlg], { 51: tree });
    const r = await runGui({ action: "dismiss", pid: 100 }, d);
    expect(r.ok && r.readback).toMatchObject({ pressed: "No" });
    expect(drives).toEqual([{ hwnd: "51", name: "No", path: "0/2" }]);
  });
});

describe("A211: a dismiss whose driver failed never invites a blind retry", () => {
  it("says the press may have happened and whether the dialog is still open", async () => {
    const dlg = win({ hwnd: 52, title: "Open", className: CLS, owned: true });
    const tree = node({
      controlType: "Window",
      name: "Open",
      children: [node({ controlType: "Button", name: "Cancel", patterns: ["Invoke"] })],
    });
    const { d, drives } = setup([MAIN, dlg], { 52: tree }, true);
    const r = await runGui({ action: "dismiss", pid: 100 }, d);
    expect(r).toMatchObject({ ok: false, code: "HANDLER_ERROR" });
    expect(drives).toHaveLength(1);
    expect(!r.ok && r.next).not.toMatch(/Retry once/);
    expect(!r.ok && r.next).toMatch(/may have happened/);
    expect(r.warnings.join(" ")).toMatch(/"Open" is still open/);
  });
  it("a driver 'error' answer points at modals and dialog, not a row readback", async () => {
    const dlg = win({ hwnd: 53, title: "Open", className: CLS, owned: true });
    const tree = node({
      controlType: "Window",
      name: "Open",
      children: [node({ controlType: "Button", name: "Cancel", patterns: ["Invoke"] })],
    });
    const { d, drives } = setup([MAIN, dlg], { 53: tree }, "error");
    const r = await runGui({ action: "dismiss", pid: 100 }, d);
    expect(r).toMatchObject({ ok: false, code: "HANDLER_ERROR" });
    expect(drives).toHaveLength(1);
    expect(!r.ok && r.next).not.toMatch(/wb_gui read|Retry once/);
    expect(!r.ok && r.next).toMatch(/check wb_gui modals, and pass dialog/);
  });
});
