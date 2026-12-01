/**
 * Cluster 22 follow-ups: script_lint root + size guard (A148), workshop_check_deps .gproj and
 * size guard (A270), the pid's executable in listWindows (A206) and the running-build
 * comparison (A207).
 */
import { describe, it, expect, afterAll } from "vitest";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { captureTool, textOf, makeConfig } from "../tools/_tool-harness.js";
import { registerScriptLint } from "../../src/tools/script-lint.js";
import { registerWorkshopCheckDeps } from "../../src/tools/workshop-check-deps.js";
import {
  listWindows,
  isWorkbenchProcess,
  redactWindow,
  type WindowInfo,
} from "../../src/gui/uia.js";
import { buildFromExeVersion, compareRunningBuild } from "../../src/gui/locators.js";

const base = mkdtempSync(join(tmpdir(), "i22-"));
const proj = join(base, "proj");
const outside = join(base, "outside");
mkdirSync(proj, { recursive: true });
mkdirSync(outside, { recursive: true });
writeFileSync(join(proj, "A.c"), "class A\n{\n}\n");
writeFileSync(join(outside, "B.c"), "class B\n{\n}\n");
afterAll(() => rmSync(base, { recursive: true, force: true }));

const cfg = makeConfig({
  projectPath: proj,
  gamePath: join(base, "nogame"),
  corePath: join(base, "nocore"),
});

describe("A148 script_lint stays inside the configured roots", () => {
  const tool = captureTool((s) => registerScriptLint(s, cfg));
  it("lints a script under the project root", async () => {
    const r = await tool({ script_path: join(proj, "A.c") });
    expect(r.isError).toBeFalsy();
  });
  it("refuses a script outside every root", async () => {
    const r = await tool({ script_path: join(outside, "B.c") });
    expect(r.isError).toBe(true);
    expect(textOf(r)).toMatch(/outside every configured root/);
  });
});

describe("A270 workshop_check_deps reads only a .gproj", () => {
  const tool = captureTool((s) => registerWorkshopCheckDeps(s, {} as never, cfg));
  it("refuses a path that is not a .gproj, before reading it", async () => {
    const r = await tool({ gproj_path: join(proj, "A.c") });
    expect(r.isError).toBe(true);
    expect(textOf(r)).toMatch(/must name a \.gproj file/);
  });
});

const win = (p: Partial<WindowInfo>): WindowInfo => ({
  hwnd: 1,
  pid: 100,
  className: "Qt683QWindowIcon",
  title: "Resource Manager",
  visible: true,
  owned: false,
  hung: false,
  ...p,
});

describe("A206 listWindows carries the pid's executable", () => {
  it("passes image and fileVersion through from the script's JSON", async () => {
    const row = win({
      image: "D:\\Tools\\Workbench\\ArmaReforgerWorkbenchSteamDiag.exe",
      fileVersion: "1.9.0.42",
    });
    const r = await listWindows(100, {
      run: async () => ({ ok: true, stdout: JSON.stringify([row]), stderr: "", error: null }),
    });
    expect(r.ok).toBe(true);
    expect(r.windows[0]).toMatchObject({ image: row.image, fileVersion: "1.9.0.42" });
    expect(isWorkbenchProcess(r.windows)).toBe(true);
  });
  it("is not the Workbench for another program, an unknown image, or no windows", () => {
    expect(isWorkbenchProcess([win({ image: "C:\\Program Files\\Browser\\browser.exe" })])).toBe(false);
    expect(isWorkbenchProcess([win({ image: null })])).toBe(false);
    expect(isWorkbenchProcess([win({})])).toBe(false);
    expect(isWorkbenchProcess([])).toBe(false);
  });
  it("redacts a home path in the image", () => {
    const w = redactWindow(win({ image: "C:\\Users\\someone\\Tools\\ArmaReforgerWorkbench.exe" }), {});
    expect(w.image).toBe("<home-path>\\Tools\\ArmaReforgerWorkbench.exe");
  });
});

describe("A207 the running build against the census tag", () => {
  it("takes the leading dotted number run", () => {
    expect(buildFromExeVersion("1.9.0.42")).toBe("1.9.0.42");
    expect(buildFromExeVersion("1.9.0.42 (stable)")).toBe("1.9.0.42");
    expect(buildFromExeVersion("")).toBeNull();
    expect(buildFromExeVersion(null)).toBeNull();
  });
  it("matches only on an equal, known build", () => {
    expect(compareRunningBuild("1.9.0.37", "1.9.0.42")).toEqual({
      census: "1.9.0.37",
      running: "1.9.0.42",
      matches: false,
    });
    expect(compareRunningBuild("1.9.0.42", "1.9.0.42").matches).toBe(true);
    expect(compareRunningBuild("1.9.0.42", null).matches).toBe(false);
    expect(compareRunningBuild(null, "1.9.0.42").matches).toBe(false);
  });
});
