/**
 * Audit group 14 regressions (src/gui): A203 stdout encoding, A204 modals open at the first
 * look, A205 unredacted tree kept for the driver's identity check, A213 owned window by hwnd,
 * A214 driver name/id normalisation of control characters.
 */
import { describe, expect, it } from "vitest";
import { DRIVER_CSHARP } from "../../src/gui/driver.js";
import { DEFAULT_POLICY, ModalWatchdog, detectModals } from "../../src/gui/modal-watchdog.js";
import { runPowerShell, selectWindow, snapshot } from "../../src/gui/uia.js";
import { fakeRunner, node, win } from "../gui/fake-runner.js";

const isWin = process.platform === "win32";
const MAIN = win({ hwnd: 11, title: "World Editor" });
const DIALOG = win({ hwnd: 20, title: "Unsaved changes", owned: true });
const dialogTree = node({
  controlType: "Window",
  name: "Unsaved changes",
  children: [node({ controlType: "Button", name: "Cancel" })],
});

describe("A204: a dialog open at the first look is reported", () => {
  it("detectModals reports a dialog-like window with no baseline and when in the baseline", () => {
    expect(detectModals(null, [MAIN, DIALOG], 100).map((m) => [m.window.hwnd, m.basis])).toEqual([
      [20, "dialog-like"],
    ]);
    expect(
      detectModals([MAIN, DIALOG], [MAIN, DIALOG], 100).map((m) => [m.window.hwnd, m.basis]),
    ).toEqual([[20, "dialog-like"]]);
  });
  it("watch reports it on the first call, on later calls and after a rebaseline", async () => {
    const f = fakeRunner({ windows: () => [MAIN, DIALOG], trees: { 20: dialogTree } });
    const wd = new ModalWatchdog({ run: f.run }, () => DEFAULT_POLICY);
    const first = await wd.watch(100);
    expect(first.baselineTaken).toBe(true);
    expect(first.modals.map((m) => [m.hwnd, m.basis, m.buttons])).toEqual([
      [20, "dialog-like", ["Cancel"]],
    ]);
    expect((await wd.watch(100)).modals.map((m) => m.hwnd)).toEqual([20]);
    expect((await wd.watch(100, { rebaseline: true })).modals.map((m) => m.hwnd)).toEqual([20]);
  });
  it("a module window open at the first look is still not reported", async () => {
    const f = fakeRunner({ windows: () => [MAIN, win({ hwnd: 42, title: "Script Editor" })] });
    const r = await new ModalWatchdog({ run: f.run }, () => DEFAULT_POLICY).watch(100);
    expect(r.modals).toEqual([]);
    expect(r.newWindows).toEqual([]);
  });
});

describe("A213: an owned window named by hwnd can be read", () => {
  it("selectWindow takes an owned window named by hwnd, still refuses it by title", () => {
    expect(selectWindow([MAIN, DIALOG], { pid: 100, hwnd: 20 }).window?.hwnd).toBe(20);
    const byTitle = selectWindow([MAIN, DIALOG], {
      pid: 100,
      className: "QtWindow",
      titlePattern: "Unsaved changes",
    });
    expect(byTitle.window).toBeNull();
    expect(byTitle.reason).toMatch(/owned windows excluded/);
  });
});

describe("A205: the unredacted tree is kept for the identity check", () => {
  it("snapshot returns rawTree with the live strings and tree redacted", async () => {
    const saved = process.env.USERNAME;
    process.env.USERNAME = "Art";
    try {
      const f = fakeRunner({
        windows: () => [MAIN],
        trees: {
          11: node({
            controlType: "Window",
            name: "World Editor",
            children: [node({ controlType: "Button", name: "Particle Editor" })],
          }),
        },
      });
      const r = await snapshot({ pid: 100, hwnd: 11 }, {}, { run: f.run });
      expect(r.ok).toBe(true);
      expect(r.tree?.children?.[0].name).toBe("P<user>icle Editor");
      expect(r.rawTree?.children?.[0].name).toBe("Particle Editor");
    } finally {
      if (saved === undefined) delete process.env.USERNAME;
      else process.env.USERNAME = saved;
    }
  });
});

describe.skipIf(!isWin)("real PowerShell (offline, no Workbench)", () => {
  it("A203: non-ASCII stdout survives the runner", async () => {
    const r = await runPowerShell(
      "Write-Output ('Save As' + [char]0x2026 + ' ' + [char]0xE9 + ' ' + [char]0x416 + ' ' + [char]0xB0)",
      { timeoutMs: 30_000, env: {} },
    );
    expect(r.error).toBeNull();
    expect(r.stdout.trim()).toBe("Save As… é Ж °");
  }, 40_000);

  it("A214: the driver's Norm maps control characters as the snapshot's J does", async () => {
    const script = [
      "$ErrorActionPreference = 'Stop'",
      "Add-Type -ReferencedAssemblies UIAutomationClient,UIAutomationTypes,WindowsBase -TypeDefinition @'",
      DRIVER_CSHARP,
      "'@",
      "$f = [Reflection.BindingFlags]'NonPublic,Static'",
      "$n = [EmcpGuiDrive].GetMethod('Norm', $f)",
      "$c = [EmcpGuiDrive].GetMethod('Ctl', $f)",
      "$live = 'Two' + [char]10 + 'Line' + [char]9 + 'Button'",
      "Write-Output ($n.Invoke($null, @($live)) -eq $n.Invoke($null, @('Two Line Button')))",
      "Write-Output ($c.Invoke($null, @('id' + [char]13 + 'x')) -eq 'id x')",
    ].join("\n");
    const r = await runPowerShell(script, { timeoutMs: 60_000, env: {} });
    expect(r.error).toBeNull();
    expect(r.stdout.trim().split(/\r?\n/)).toEqual(["True", "True"]);
  }, 70_000);
});
