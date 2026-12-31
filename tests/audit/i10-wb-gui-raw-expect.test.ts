/**
 * Audit follow-up i10 (src/tools/wb-gui.ts, A205): dismiss sends the driver the unredacted
 * automation id of the chosen button, since the driver compares `expect` with the live element;
 * the answer itself still carries no home path.
 */
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { ModalWatchdog } from "../../src/gui/modal-watchdog.js";
import type { PowerShellRunner, WindowInfo } from "../../src/gui/uia.js";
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
const RAW_ID = "C:\\Users\\zedtester\\dlg.btnCancel";

const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

describe("A205: dismiss sends the raw automation id as the driver's expect", () => {
  it("expect.automationId is the live (unredacted) id; the answer stays redacted", async () => {
    const dir = mkdtempSync(join(tmpdir(), "i10-"));
    dirs.push(dir);
    const main = win({ hwnd: 11, title: "World Editor", className: CLS });
    const dlg = win({ hwnd: 60, title: "Info", className: CLS, owned: true });
    const tree = node({
      controlType: "Window",
      name: "Info",
      children: [
        node({ controlType: "Button", name: "Cancel", automationId: RAW_ID, patterns: ["Invoke"] }),
      ],
    });
    const base = fakeRunner({ windows: () => [main, dlg], trees: { 60: tree } });
    const sent: Array<{ automationId: string; name: string; path: string }> = [];
    const run: PowerShellRunner = async (script, opts) => {
      if (!script.includes("EmcpGuiDrive]::Run")) return base.run(script, opts);
      const req = JSON.parse(opts.env.EMCP_GUI_DRIVE) as {
        automationId: string;
        name: string;
        path: string;
      };
      sent.push({ automationId: req.automationId, name: req.name, path: req.path });
      const st = { name: req.name, controlType: "Button", automationId: req.automationId, enabled: true };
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
    const r = await runGui({ action: "dismiss", pid: 100 }, d);
    expect(r.ok, JSON.stringify(r)).toBe(true);
    expect(sent).toEqual([{ automationId: RAW_ID, name: "Cancel", path: "0/0" }]);
    expect(JSON.stringify(r)).not.toContain("zedtester");
  });
});
