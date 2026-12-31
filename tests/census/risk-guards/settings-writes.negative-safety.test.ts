/**
 * Negative-safety tests for wb_settings profile, set and unset (DEC-125 item 4). The real
 * runSettings runs against a temp artifacts folder with a fake `reg`/`tasklist`: without confirm
 * nothing is written, and while a Workbench process is listed a confirmed write refuses
 * WB_RUNNING and writes nothing. The registry is only ever exported, never written.
 */
import { existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { scratchDir } from "../../../src/settings/ini-edit.js";
import { runSettings, type SettingsDeps, type SettingsResponse } from "../../../src/tools/wb-settings.js";

const ROOT_KEY = "HKEY_CURRENT_USER\\Software\\Bohemia Interactive\\Arma Reforger Workbench";
const RUNNING = '"ArmaReforgerWorkbenchSteamDiag.exe","4242","Console","1","100,000 K"';
const REG = [
  "Windows Registry Editor Version 5.00",
  "",
  `[${ROOT_KEY}]`,
  '"Version"="1"',
  "",
  `[${ROOT_KEY}\\Workbench]`,
  '"NetAPI_Enabled"="1"',
  '"NetAPI_Port"=dword:0000167f',
  '"Theme"="Dark"',
  "",
  `[${ROOT_KEY}\\World Editor]`,
  '"ScriptDebugMode"="true"',
  "",
].join("\r\n");
const utf16 = (t: string) => Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(t, "utf16le")]);

const dirs: string[] = [];
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

function harness() {
  const root = mkdtempSync(join(tmpdir(), "neg-wbset-"));
  dirs.push(root);
  const calls: string[][] = [];
  const state = { tasklist: "" };
  let tick = 0;
  const deps: SettingsDeps = {
    artifactsDir: () => root,
    platform: "win32",
    env: { USERNAME: "tstuser", COMPUTERNAME: "TSTHOST" },
    now: () => new Date(Date.UTC(2026, 11, 18, 10, 0, 0, tick++)),
    exec: (file, args) => {
      calls.push([file, ...args]);
      if (file === "tasklist") return state.tasklist;
      if (file === "reg") {
        writeFileSync(args[2], utf16(REG));
        return "The operation completed successfully.";
      }
      throw new Error(`unexpected ${file}`);
    },
  };
  const run = (a: Record<string, unknown>): SettingsResponse => runSettings(a, deps);
  const scratchFiles = () => (existsSync(scratchDir(root)) ? readdirSync(scratchDir(root)) : []);
  /** Registry calls are only ever `reg export`. */
  const regWrites = () => calls.filter((c) => c[0] === "reg" && c[1] !== "export");
  return { root, state, run, scratchFiles, regWrites };
}

describe("negative-safety: wb_settings writes", () => {
  // census:mcp:action/wb_settings.profile
  it("profile without confirm writes no file", () => {
    const h = harness();
    const r = h.run({ action: "profile", name: "dev" });
    expect(r.ok, JSON.stringify(r)).toBe(true);
    expect(h.scratchFiles()).toEqual([]);
    expect(h.regWrites()).toEqual([]);
  });

  it("profile with confirm refuses WB_RUNNING while Workbench is listed, and writes nothing", () => {
    const h = harness();
    h.state.tasklist = RUNNING;
    const r = h.run({ action: "profile", name: "dev", confirm: true });
    expect(r.ok === false && r.code).toBe("WB_RUNNING");
    expect(h.scratchFiles()).toEqual([]);
  });

  // census:mcp:action/wb_settings.set
  // census:mcp:action/wb_settings.unset
  it.each([
    ["set", { section: "Workbench", key: "Theme", value: "Light" }],
    ["unset", { section: "Workbench", key: "Theme" }],
  ])("%s without confirm writes no new file; with Workbench listed a confirm refuses", (action, rest) => {
    const h = harness();
    const made = h.run({ action: "profile", name: "dev", confirm: true });
    expect(made.ok, JSON.stringify(made)).toBe(true);
    const before = h.scratchFiles().sort();
    const dry = h.run({ action, path: "dev", ...rest });
    expect(dry.ok, JSON.stringify(dry)).toBe(true);
    expect(h.scratchFiles().sort()).toEqual(before);
    h.state.tasklist = RUNNING;
    const blocked = h.run({ action, path: "dev", ...rest, confirm: true });
    expect(blocked.ok === false && blocked.code).toBe("WB_RUNNING");
    expect(h.scratchFiles().sort()).toEqual(before);
    expect(h.regWrites()).toEqual([]);
  });
});
