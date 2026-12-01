/**
 * Audit group 43, A208: a provider error (COMError) raised by menus.py after a menu was
 * expanded, outside try_expand (a property read of a popup item, or the Collapse), used to
 * escape run_menus as a traceback: no unwind, no JSON document, so the caller saw no leftOpen.
 * It now unwinds and answers "stopped" with the Esc handoff and leftOpen.
 * Window classes, titles and trees are synthetic test data, not Workbench facts.
 */
import { describe, expect, it } from "vitest";
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { MENUS_SCRIPT } from "../../tools/uia/menus.js";

const PY = process.env.ENFUSION_PYTHON || "python";
const HAS_PYTHON = spawnSync(PY, ["--version"], { encoding: "utf-8" }).status === 0;
const PID = 4242;
const CLASS = "TestMainClass";
type Node = Record<string, unknown>;
type Call = { call: string; path: string[] };

const leaf = (name: string, extra: Node = {}): Node => ({
  controlType: "MenuItem",
  name,
  patterns: ["Invoke"],
  state: 3,
  ...extra,
});

function tree(file: Node, fileChildren: Node[]): Node {
  return {
    foreground: 999,
    windows: [
      {
        hwnd: 100,
        pid: PID,
        className: CLASS,
        title: "Workbench",
        owned: false,
        tree: {
          controlType: "Window",
          name: "Workbench",
          children: [
            {
              controlType: "MenuBar",
              name: "",
              children: [{ controlType: "MenuItem", name: "System", patterns: ["ExpandCollapse"], state: 0, children: [leaf("Close")] }],
            },
            {
              controlType: "MenuBar",
              name: "",
              children: [
                {
                  controlType: "MenuItem",
                  name: "File",
                  patterns: ["Invoke", "ExpandCollapse"],
                  state: 0,
                  children: fileChildren,
                  popup: { hwnd: 201, pid: PID, className: "Qt683QWindowPopupDropShadowSaveBits", title: "", owned: false },
                  ...file,
                },
              ],
            },
          ],
        },
      },
      { hwnd: 999, pid: 1, className: "Other", title: "Other app" },
    ],
  };
}

function runPy(t: Node): { code: number | null; doc: Record<string, unknown> | null; stderr: string } {
  const dir = mkdtempSync(join(tmpdir(), "g43-menus-"));
  try {
    const f = join(dir, "tree.json");
    writeFileSync(f, JSON.stringify(t));
    const r = spawnSync(
      PY,
      ["-B", MENUS_SCRIPT, "--provider", "fake", "--fake-tree", f, "--pid", String(PID), "--class", CLASS, "--title", "Workbench", "--menus", "File", "--really"],
      { encoding: "utf-8", timeout: 60_000, env: { ...process.env, PYTHONDONTWRITEBYTECODE: "1" } },
    );
    const line = (r.stdout ?? "").trim().split(/\r?\n/).pop() ?? "";
    let doc: Record<string, unknown> | null = null;
    try {
      doc = line ? (JSON.parse(line) as Record<string, unknown>) : null;
    } catch {
      doc = null;
    }
    return { code: r.status, doc, stderr: r.stderr ?? "" };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

describe.skipIf(!HAS_PYTHON)("menus.py provider error after Expand (A208)", () => {
  it("a read of a popup item that raises unwinds the open menu and still emits a stopped document", () => {
    const r = runPy(tree({}, [leaf("New World", { readRaises: "COMError -2147220991" }), leaf("Exit")]));
    expect(r.doc, r.stderr).not.toBeNull();
    expect(r.code).toBe(6);
    expect(r.doc!.result).toBe("stopped");
    expect(String(r.doc!.reason)).toContain("FakeProviderError: COMError -2147220991");
    const calls = (r.doc!.calls as Call[]).map((c) => `${c.call} ${c.path.join(">")}`);
    expect(calls).toEqual(["Expand File", "Collapse File"]);
    expect(r.doc!.leftOpen).toEqual([]);
    expect(String(r.doc!.handoff)).toContain("Esc");
  });

  it("a Collapse that raises leaves the menu in leftOpen with the Esc handoff instead of a traceback", () => {
    const r = runPy(tree({ collapseRaises: true }, [leaf("New World"), leaf("Exit")]));
    expect(r.doc, r.stderr).not.toBeNull();
    expect(r.code).toBe(6);
    expect(r.doc!.result).toBe("stopped");
    expect(String(r.doc!.reason)).toContain("FakeProviderError");
    expect(r.doc!.leftOpen).toEqual([["File"]]);
    expect(String(r.doc!.handoff)).toContain("Esc");
  });
});
