/**
 * F4 C3: the tab claimer (DEC-115 draft S1(a)), L03's toolbar value controls, the volatile-name
 * key rules and the `--tabs` loop of rewalk-subeditors. Every tree is a synthetic fixture shaped
 * like the 1.9.0.42 sub-editor walks (EV-P4-9-057 Imageset; the Font and Texture toolbars).
 */
import { describe, expect, it } from "vitest";
import { tmpdir } from "node:os";
import { join, sep } from "node:path";
import {
  EXIT,
  deriveId,
  rawKindOf,
  stableKeyName,
  stateKey,
  validateLine,
  type LiveObservation,
} from "../../scripts/census/live/common.js";
import {
  TAB_PAGE_NOTE,
  snapshotLines,
  stepId,
  tabPageLines,
  tabSlug,
  type WalkDoc,
  type WalkNode,
} from "../../scripts/census/live/L01-snapshot.js";
import { chromeLines, l01LinesByPath } from "../../scripts/census/live/L03-chrome.js";
import {
  SUB_EDITORS,
  main,
  selectedOf,
  tabRunDir,
  tabStrips,
  walkArgv,
  type RewalkDeps,
} from "../../scripts/census/live/rewalk-subeditors.js";
import { VIEWER_EXTENSIONS, type ToolResponse } from "../../tests/live/w8.live.js";
import type { LocatorRecord } from "../../src/gui/locators.js";

const SHA = "d".repeat(64);
const MOD = "ResourceManager.Imageset";
const W = "A.ResourceManagerMain";

const n = (over: Partial<WalkNode>): WalkNode => ({ controlType: "Group", ...over });
const doc = (...children: WalkNode[]): WalkDoc => ({
  tree: n({
    controlType: "Window",
    name: "Resource Manager",
    automationId: W,
    className: "ResourceManagerMain",
    children,
  }),
});

/** A QTabWidget: the page stack (one visible page) and the strip, as the walk shows them. */
function tabWidget(
  at: string,
  strip: { name: string; tabs: string[]; aidTail?: string },
  pageKids: WalkNode[],
  pageOver: Partial<WalkNode> = {},
): WalkNode {
  const tabBar = `${at}.${strip.aidTail ?? "qt_tabwidget_tabbar"}`;
  return n({
    className: "QTabWidget",
    automationId: at,
    childCount: 2,
    children: [
      n({
        controlType: "Custom",
        className: "QStackedWidget",
        automationId: `${at}.qt_tabwidget_stackedwidget`,
        childCount: 1,
        children: [
          n({
            className: "QWidget",
            automationId: `${at}.qt_tabwidget_stackedwidget.QWidget`,
            childCount: pageKids.length,
            children: pageKids,
            ...pageOver,
          }),
        ],
      }),
      n({
        controlType: "Tab",
        className: "QTabBar",
        name: strip.name,
        automationId: tabBar,
        childCount: strip.tabs.length,
        children: strip.tabs.map((t) =>
          n({ controlType: "TabItem", name: t, automationId: tabBar, className: "" }),
        ),
      }),
    ],
  });
}

const btn = (aid: string, name = ""): WalkNode =>
  n({ controlType: "Button", className: "QPushButton", automationId: aid, name });
const combo = (aid: string): WalkNode =>
  n({ controlType: "ComboBox", className: "QComboBox", automationId: aid });

/** The build-ledger check (build-ledger.ts:683-699) on one file's lines. */
function countProblems(lines: readonly LiveObservation[]): string[] {
  const kids = new Map<string, number>();
  for (const l of lines) {
    if (!l.parent_key) continue;
    const k = `${stateKey(l.observed_state)}\u0000${deriveId(l.parent_key as LiveObservation)}`;
    kids.set(k, (kids.get(k) ?? 0) + 1);
  }
  const out: string[] = [];
  for (const l of lines) {
    if (l.children_count === undefined) continue;
    const e = kids.get(`${stateKey(l.observed_state)}\u0000${deriveId(l)}`) ?? 0;
    if (e !== l.children_count) out.push(`${deriveId(l)} claims ${l.children_count}, emits ${e}`);
  }
  return out;
}

const snap = (d: WalkDoc) => snapshotLines(d, { module: MOD, state: {}, sha256: SHA });
const byId = (lines: readonly LiveObservation[], id: string) =>
  lines.find((l) => deriveId(l) === id);

describe("L01 tab claimer (DEC-115 draft S1(a))", () => {
  const TW = `${W}.details.QTabWidget`;
  const page = [
    btn(`${TW}.qt_tabwidget_stackedwidget.QWidget.addTextureButton`, "Add"),
    combo(`${TW}.qt_tabwidget_stackedwidget.QWidget.variantCombo`),
  ];

  it("the tab the strip names claims its page's rows; the other tab keeps no count", () => {
    const { lines, stats } = snap(
      doc(tabWidget(TW, { name: "Details", tabs: ["Details", "Import Settings"] }, page)),
    );
    const details = byId(lines, `ui:${MOD}/tab/qt_tabwidget_tabbar/Details`)!;
    const other = byId(lines, `ui:${MOD}/tab/qt_tabwidget_tabbar/Import Settings`)!;
    expect(details.children_count).toBe(2);
    expect(details.unverified).toContain(TAB_PAGE_NOTE);
    expect(other.children_count).toBeUndefined();
    for (const id of [`ui:${MOD}/control/#addTextureButton`, `ui:${MOD}/control/#variantCombo`])
      expect(deriveId(byId(lines, id)!.parent_key as LiveObservation)).toBe(deriveId(details));
    expect(stats.tabsClaimed).toHaveLength(1);
    expect(countProblems(lines)).toEqual([]);
    for (const l of lines) expect(validateLine(l, "L01")).toEqual([]);
  });

  it("keys do not move: only the parent link of the page rows changes", () => {
    const withTab = snap(
      doc(tabWidget(TW, { name: "Details", tabs: ["Details", "Import Settings"] }, page)),
    ).lines;
    const noName = snap(
      doc(tabWidget(TW, { name: "", tabs: ["Details", "Import Settings"] }, page)),
    ).lines;
    expect(withTab.map((l) => deriveId(l)).sort()).toEqual(noName.map((l) => deriveId(l)).sort());
    // no strip name: no selected tab is known, nothing is claimed or moved
    expect(
      byId(noName, `ui:${MOD}/tab/qt_tabwidget_tabbar/Details`)!.children_count,
    ).toBeUndefined();
    expect(byId(noName, `ui:${MOD}/control/#addTextureButton`)!.parent_key?.kind).not.toBe("tab");
  });

  it("a gap inside the page (a cut child list) keeps the tab's count back", () => {
    const { lines } = snap(
      doc(
        tabWidget(TW, { name: "Details", tabs: ["Details", "Import Settings"] }, page, {
          truncated: "budget",
        }),
      ),
    );
    expect(
      byId(lines, `ui:${MOD}/tab/qt_tabwidget_tabbar/Details`)!.children_count,
    ).toBeUndefined();
    expect(countProblems(lines)).toEqual([]);
  });

  it("nested tab widgets: the inner strip is a child of the outer tab, the inner tab claims its own page", () => {
    const inner = tabWidget(
      `${TW}.qt_tabwidget_stackedwidget.QWidget.tabWidget`,
      { name: "ImageSet", tabs: ["ImageSet", "Quads"], aidTail: "QTabBar" },
      [btn(`${TW}.inner.addFromFilesButton`, "Add From Images")],
    );
    const outer = tabWidget(TW, { name: "Details", tabs: ["Details", "Import Settings"] }, [
      page[1],
      inner,
    ]);
    const { lines } = snap(doc(outer));
    const outerTab = byId(lines, `ui:${MOD}/tab/qt_tabwidget_tabbar/Details`)!;
    const innerStrip = lines.find((l) => l.kind === "panel" && l.label === "ImageSet")!;
    const innerTab = lines.find((l) => l.kind === "tab" && l.label === "ImageSet")!;
    const quads = lines.find((l) => l.kind === "tab" && l.label === "Quads")!;
    expect(deriveId(innerStrip.parent_key as LiveObservation)).toBe(deriveId(outerTab));
    expect(innerTab.children_count).toBe(1);
    expect(quads.children_count).toBeUndefined();
    expect(outerTab.children_count).toBe(2); // the combo and the inner strip
    expect(countProblems(lines)).toEqual([]);
  });

  it("C3-fix: strip keys do not depend on which tab is selected (an outer tab's page holds a strip)", () => {
    // 1.9.0.42 Imageset shape: the outer Details/Import Settings widget under the document stack,
    // the inner ImageSet/Quads widget inside the outer Details page.
    const OUT = `${W}.QStackedWidget.TabbedWindow.DockingTabWidget.qt_tabwidget_stackedwidget.QSplitter.QWidget.QTabWidget`;
    const IN = `${OUT}.qt_tabwidget_stackedwidget.QWidget.ImageSetEditorDetails.tabWidget`;
    const inner = (sel: string) =>
      tabWidget(IN, { name: sel, tabs: ["ImageSet", "Quads"] }, [
        btn(`${IN}.qt_tabwidget_stackedwidget.QWidget.${sel}Button`, sel),
      ]);
    const outerTabs = ["Details", "Import Settings"];
    const details = (innerSel: string) =>
      snap(doc(tabWidget(OUT, { name: "Details", tabs: outerTabs }, [inner(innerSel)]))).lines;
    const importSettings = snap(
      doc(
        tabWidget(OUT, { name: "Import Settings", tabs: outerTabs }, [
          combo(`${OUT}.qt_tabwidget_stackedwidget.QWidget.formatCombo`),
        ]),
      ),
    ).lines;
    const tabIds = (ls: readonly LiveObservation[]) =>
      ls.filter((l) => l.kind === "tab").map((l) => deriveId(l)).sort();
    const OT = (t: string) => `ui:${MOD}/tab/qt_tabwidget_tabbar/${t}`;
    const IT = (t: string) => `ui:${MOD}/tab/ImageSetEditorDetails.tabWidget.qt_tabwidget_tabbar/${t}`;
    // both strips shown: no window-wide ordinal, the inner one is qualified by its owner
    expect(tabIds(details("ImageSet"))).toEqual(
      [OT("Details"), OT("Import Settings"), IT("ImageSet"), IT("Quads")].sort(),
    );
    // the inner tab selected: the same ids
    expect(tabIds(details("Quads"))).toEqual(tabIds(details("ImageSet")));
    // the outer Import Settings selected: the inner strip is gone, the outer ids are unchanged
    expect(tabIds(importSettings)).toEqual([OT("Details"), OT("Import Settings")]);
    // so --tab-page finds the base walk's id in the walk taken with that tab selected
    const t = tabPageLines(importSettings, OT("Import Settings"));
    if ("why" in t) throw new Error(t.why);
    expect(t.lines[0].children_count).toBeGreaterThan(0);
    expect(t.lines.map((l) => deriveId(l))).toEqual(
      expect.arrayContaining([OT("Import Settings"), `ui:${MOD}/control/#formatCombo`]),
    );
    const q = tabPageLines(details("Quads"), IT("Quads"));
    expect("lines" in q).toBe(true);
    for (const ls of [details("ImageSet"), importSettings]) {
      expect(countProblems(ls)).toEqual([]);
      for (const l of ls) expect(validateLine(l, "L01")).toEqual([]);
    }
  });

  it("a dock tab strip (QMainWindowTabBar) is never claimed", () => {
    const strip = n({
      controlType: "Tab",
      className: "QMainWindowTabBar",
      name: "Console",
      automationId: `${W}.QMainWindowTabBar`,
      children: [
        n({ controlType: "TabItem", name: "Console", automationId: `${W}.QMainWindowTabBar` }),
      ],
    });
    const { lines, stats } = snap(doc(strip));
    expect(stats.tabsClaimed).toEqual([]);
    expect(lines.filter((l) => l.kind === "tab").every((l) => l.children_count === undefined)).toBe(
      true,
    );
  });

  it("--tab-page emits the tab and its page only, and refuses a tab that is not selected", () => {
    const { lines } = snap(
      doc(tabWidget(TW, { name: "Details", tabs: ["Details", "Import Settings"] }, page)),
    );
    const id = `ui:${MOD}/tab/qt_tabwidget_tabbar/Details`;
    const t = tabPageLines(lines, id);
    if ("why" in t) throw new Error(t.why);
    expect(t.lines.map((l) => deriveId(l)).sort()).toEqual(
      [id, `ui:${MOD}/control/#addTextureButton`, `ui:${MOD}/control/#variantCombo`].sort(),
    );
    expect(t.lines.some((l) => l.kind === "window")).toBe(false);
    const un = tabPageLines(lines, `ui:${MOD}/tab/qt_tabwidget_tabbar/Import Settings`);
    expect("why" in un && un.why).toMatch(/no children_count/);
    expect(stepId(MOD, {}, id)).toBe(
      "p4-l01-snapshot-ResourceManager.Imageset-none-tab-qt-tabwidget-tabbar-details",
    );
    expect(tabSlug(MOD, `ui:${MOD}/tab/@QTabBar.1/Quads`)).toBe("qtabbar-1-quads");
  });
});

describe("volatile names (C3(c))", () => {
  it("each rule keys the stable part; other names pass through", () => {
    expect(stableKeyName("Version 1.9.0.42 (production)")).toEqual({
      name: "Version (production)",
      rule: "build-version",
    });
    expect(stableKeyName("13639 items").name).toBe("N items");
    expect(stableKeyName("0.00 400.00 0.00 [dir: 0.000 0.000 1.000 = north]").rule).toBe(
      "coordinates",
    );
    const mru = "EMCP2_sandbox/_throwaway/W12/worlds/EMCP_W12_Tiny.ent";
    expect(stableKeyName(mru).rule).toBeUndefined(); // opt-in: a path in a list is data
    expect(stableKeyName(mru, { recentFile: true }).name).toBe("recent file");
    expect(stableKeyName("Reload Image")).toEqual({ name: "Reload Image" });
  });

  it("L01 and L03 key one status item the same across builds", () => {
    const status = (v: string) =>
      doc(
        n({
          controlType: "StatusBar",
          automationId: `${W}.statusbar`,
          className: "QStatusBar",
          children: [n({ controlType: "Text", name: v, automationId: `${W}.statusbar.QLabel` })],
        }),
      );
    const ids = (v: string) => {
      const d = status(v);
      const l01 = snap(d).lines.filter((l) => l.kind === "status-item");
      const l03 = chromeLines(d.tree as never, {
        module: MOD,
        state: {},
        ref: (p) => `artifact:${SHA}#n/${p}`,
      }).lines.filter((l) => l.kind === "status-item");
      return {
        l01: l01.map((l) => deriveId(l)),
        l03: l03.map((l) => deriveId(l)),
        label: l01[0].label,
      };
    };
    const a = ids("Version 1.9.0.37 (production)");
    const b = ids("Version 1.9.0.42 (production)");
    expect(a.l01).toEqual(b.l01);
    expect(a.l01).toEqual(a.l03);
    expect(b.label).toBe("Version 1.9.0.42 (production)");
  });
});

describe("L03 toolbar value controls (C3(b)) and QTabBar keys", () => {
  const TB = `${W}.QStackedWidget.QToolBar`;
  const toolbar = n({
    controlType: "ToolBar",
    className: "QToolBar",
    automationId: TB,
    childCount: 7,
    children: [
      n({
        controlType: "Button",
        className: "QToolButton",
        name: "Reload",
        automationId: `${TB}.QToolButton`,
      }),
      n({
        controlType: "Group",
        className: "QToolBarSeparator",
        automationId: `${TB}.QToolBarSeparator`,
        childCount: 0,
      }),
      n({
        controlType: "Text",
        name: "Size: ",
        className: "QLabel",
        automationId: `${TB}.sizeLabel`,
      }),
      n({ controlType: "Edit", className: "QLineEdit", automationId: `${TB}.sizeEdit` }),
      n({ controlType: "ComboBox", className: "QComboBox", automationId: `${TB}.QComboBox` }),
      n({ controlType: "Spinner", className: "QSpinBox", automationId: `${TB}.QSpinBox` }),
      n({ controlType: "Slider", className: "QSlider", automationId: `${TB}.QSlider` }),
    ],
  });
  const d = doc(toolbar);
  const ref = (p: string) => `artifact:${SHA}#n/${p}`;
  const l01 = l01LinesByPath(d as never, { module: MOD, state: {}, sha256: SHA });

  it("a slider or spin box on a toolbar is a control (it was deferred)", () => {
    expect(rawKindOf({ controlType: "Slider", underToolBar: true })).toEqual({ kind: "control" });
    expect(rawKindOf({ controlType: "Spinner", underToolBar: true })).toEqual({ kind: "control" });
    expect("deferred" in rawKindOf({ controlType: "Slider" })).toBe(true);
  });

  it("with control registered, L03 emits L01's lines for combo, spin, edit and slider and counts them", () => {
    const kinds = [
      "toolbar",
      "toolbar-button",
      "dock",
      "tab",
      "status-item",
      "panel",
      "region",
      "window",
      "tool",
      "control",
    ];
    const r = chromeLines(d.tree as never, { module: MOD, state: {}, ref, l01, kinds });
    const tb = r.lines.find((l) => l.kind === "toolbar")!;
    expect(tb.children_count).toBe(5); // Reload + edit, combo, spin, slider; the label folds, the separator is chrome
    expect(countProblems(r.lines)).toEqual([]);
    const l01Ids = new Set([...l01!.values()].map((l) => deriveId(l)));
    for (const l of r.lines.filter((x) => x.kind === "control")) {
      expect(l01Ids.has(deriveId(l))).toBe(true); // the same id as L01: no L03-only row
      expect(l.ref.startsWith(`artifact:${SHA}#n/`)).toBe(true);
      expect(validateLine(l, "L03").filter((p) => !/kind/.test(p))).toEqual([]);
    }
    expect(r.lines.find((l) => l.locator?.controlType === "Edit")?.label).toBe("Size:");
  });

  it("with the registered L03 kinds (no control) the toolbar claims nothing, as before", () => {
    const r = chromeLines(d.tree as never, {
      module: MOD,
      state: {},
      ref,
      l01,
      kinds: ["toolbar", "toolbar-button", "window"],
    });
    expect(r.lines.find((l) => l.kind === "toolbar")!.children_count).toBeUndefined();
    expect(r.lines.some((l) => l.kind === "control")).toBe(false);
  });

  it("a QTabBar strip without an object name takes L01's ordinal key, not its selected tab's label", () => {
    const tw = tabWidget(
      `${W}.QTabWidget`,
      { name: "ImageSet", tabs: ["ImageSet", "Quads"], aidTail: "QTabBar" },
      [],
    );
    const dd = doc(tw);
    const m = l01LinesByPath(dd as never, { module: MOD, state: {}, sha256: SHA })!;
    const r = chromeLines(dd.tree as never, { module: MOD, state: {}, ref, l01: m });
    const l03Ids = r.lines
      .filter((l) => l.kind === "panel" || l.kind === "tab")
      .map((l) => deriveId(l))
      .sort();
    expect(l03Ids).toEqual([
      `ui:${MOD}/panel/@QTabBar.1`,
      `ui:${MOD}/tab/@QTabBar.1/ImageSet`,
      `ui:${MOD}/tab/@QTabBar.1/Quads`,
    ]);
    const before = chromeLines(dd.tree as never, { module: MOD, state: {}, ref });
    expect(before.lines.map((l) => deriveId(l))).toContain(`ui:${MOD}/panel/ImageSet`);
  });
});

// ── rewalk-subeditors --tabs ────────────────────────────────────────────────

const ART = join(tmpdir(), "emcp-c3-tabs", "artifacts");
const ROOT = join(ART, "sessions", "W8", "rewalk-tabs");
const SB = join(tmpdir(), "emcp-c3-tabs", "addons", "EMCP2_sandbox");
const ARGV = [
  "--really",
  "--id",
  "w8",
  "--sandbox",
  SB,
  "--run-root",
  ROOT,
  "--build",
  "1.9.0.42",
  "--only",
  "Imageset",
  "--tabs",
];
const T = (s: string) => `ui:${MOD}/tab/${s}`;

function fakeTabs(
  o: { selectBackFails?: boolean; tabWalkExit?: number; unreadTab?: boolean } = {},
) {
  const files = new Map<string, string>();
  const tools: Array<{ name: string; args: Record<string, unknown> }> = [];
  const walks: Array<{ script: string; argv: string[] }> = [];
  const locs = new Map<string, LocatorRecord>();
  for (const id of [
    `ui:${MOD}/menu-item/File/Close`,
    T("@QTabBar.1/ImageSet"),
    T("@QTabBar.1/Quads"),
    ...(o.unreadTab ? [T("@QTabBar.1/Unread")] : []),
    T("#DockingTabBar"),
    T("@QMainWindowTabBar/Console"),
  ])
    locs.set(id, { rowId: id } as unknown as LocatorRecord);
  const selected = new Set([T("@QTabBar.1/ImageSet")]);
  const deps: RewalkDeps = {
    windows: async () => [],
    sleep: () => new Promise((r) => setImmediate(r)),
    now: () => 0,
    recordedPid: () => 4242,
    processImage: () => "ArmaReforgerWorkbenchSteamDiag.exe",
    heartbeat: () => undefined,
    exists: (p) => files.has(p) || [...files.keys()].some((k) => k.startsWith(p + sep)),
    writeFile: (p, t) => void files.set(p, t),
    log: () => undefined,
    tool: async (name, args): Promise<ToolResponse> => {
      tools.push({ name, args });
      if (name === "wb_resources") {
        const ext = (args.extensions as string[])[0];
        return { ok: true, readback: { items: [`{0123456789ABCDEF}Data/x.${ext}`] } };
      }
      if (name === "wb_gui" && args.action === "modals")
        return { ok: true, readback: { modals: [] } };
      if (name === "wb_gui" && args.action === "read") {
        if (String(args.rowId) === T("@QTabBar.1/Unread"))
          return { ok: false, code: "NOT_FOUND", message: "stale locator" };
        return { ok: true, readback: { selected: selected.has(String(args.rowId)) } };
      }
      if (name === "wb_gui" && args.action === "select") {
        const id = String(args.rowId);
        if (o.selectBackFails && id === T("@QTabBar.1/ImageSet"))
          return { ok: false, code: "REFUSED", message: "no" };
        for (const s of [...selected]) if (s.startsWith(T("@QTabBar.1/"))) selected.delete(s);
        selected.add(id);
        return { ok: true, readback: {} };
      }
      return { ok: true, readback: {} };
    },
    info: async () => ({ projectFound: true, projectName: "EMCP2_sandbox" }),
    ping: async () => ({ buildStamp: "abc" }),
    bundleDigest: () => "abc",
    locators: () => locs,
    walk: async (script, argv) => {
      walks.push({ script, argv });
      return argv.includes("--tab-page") ? (o.tabWalkExit ?? 0) : 0;
    },
  };
  return { deps, files, tools, walks, selected };
}

const runTabs = (f: ReturnType<typeof fakeTabs>, argv = ARGV, out: string[] = []) =>
  main(argv, {
    deps: f.deps,
    platform: "win32",
    leaseHeld: true,
    artifactsRoot: ART,
    out: (l) => out.push(l),
  });

describe("rewalk-subeditors --tabs (F4 C3)", () => {
  it("lists only QTabBar strips: dock and document tabs are left out", () => {
    const f = fakeTabs();
    const s = tabStrips(f.deps.locators("1.9.0.42"), MOD);
    expect([...s.keys()]).toEqual(["@QTabBar.1"]);
    expect(s.get("@QTabBar.1")!.map((r) => r.rowId)).toEqual([
      T("@QTabBar.1/ImageSet"),
      T("@QTabBar.1/Quads"),
    ]);
    expect(selectedOf({ ok: true, readback: { selected: false } })).toBe(false);
    expect(selectedOf({ ok: false })).toBeNull();
  });

  it("selects each unselected tab, walks L01 --tab-page into its own folder, selects the first tab back", async () => {
    const f = fakeTabs();
    const out: string[] = [];
    expect(await runTabs(f, ARGV, out)).toBe(EXIT.done);
    const tabWalk = f.walks.find((w) => w.argv.includes("--tab-page"))!;
    expect(tabWalk.script).toBe("scripts/census/live/L01-snapshot.ts");
    expect(tabWalk.argv[tabWalk.argv.indexOf("--tab-page") + 1]).toBe(T("@QTabBar.1/Quads"));
    const runDir = join(ROOT, MOD);
    expect(tabWalk.argv[tabWalk.argv.indexOf("--run-dir") + 1]).toBe(
      tabRunDir(runDir, MOD, T("@QTabBar.1/Quads")),
    );
    expect(tabWalk.argv[tabWalk.argv.indexOf("--from") + 1]).toBe(
      "p4-l01-snapshot-ResourceManager.Imageset-none-tab-qtabbar-1-quads",
    );
    const selects = f.tools
      .filter((t) => t.name === "wb_gui" && t.args.action === "select")
      .map((t) => t.args.rowId);
    expect(selects).toEqual([T("@QTabBar.1/Quads"), T("@QTabBar.1/ImageSet")]);
    for (const t of f.tools.filter((x) => x.name === "wb_gui" && x.args.action === "select"))
      expect(t.args.confirm).toBe(true);
    expect([...f.selected]).toEqual([T("@QTabBar.1/ImageSet")]);
    // the base walks run first and once each; the tab walk comes after them
    expect(f.walks.filter((w) => !w.argv.includes("--tab-page")).map((w) => w.script)).toHaveLength(
      3,
    );
    expect(f.walks.indexOf(tabWalk)).toBe(3);
    const res = JSON.parse(f.files.get(join(runDir, "rewalk-result.json"))!);
    expect(res.status).toBe("pass");
    expect(res.tabs.filter((t: { done: boolean }) => t.done)).toHaveLength(1);
  });

  it("a select back that fails is a per-editor failure and names the tab left up", async () => {
    const f = fakeTabs({ selectBackFails: true });
    expect(await runTabs(f)).toBe(EXIT.stopped);
    const res = JSON.parse(f.files.get(join(ROOT, MOD, "rewalk-result.json"))!);
    expect(res.status).toBe("fail");
    expect(res.failures.join(" ")).toMatch(/not selected back/);
    expect(res.tabs[0].leftUp).toBe(T("@QTabBar.1/Quads"));
  });

  it("C3-fix: a tab walk that exits fail fails the editor", async () => {
    const f = fakeTabs({ tabWalkExit: EXIT.refused });
    expect(await runTabs(f)).toBe(EXIT.stopped);
    const res = JSON.parse(f.files.get(join(ROOT, MOD, "rewalk-result.json"))!);
    expect(res.status).toBe("fail");
    expect(res.failures.join(" ")).toMatch(/tabs: .*Quads not done \(L01 exit/);
    expect([...f.selected]).toEqual([T("@QTabBar.1/ImageSet")]); // still selected back
  });

  it("C3-fix: a tab whose read gives no selected state is recorded and fails the editor", async () => {
    const f = fakeTabs({ unreadTab: true });
    expect(await runTabs(f)).toBe(EXIT.stopped);
    const res = JSON.parse(f.files.get(join(ROOT, MOD, "rewalk-result.json"))!);
    const rec = res.tabs.find((t: { rowId?: string }) => t.rowId === T("@QTabBar.1/Unread"));
    expect(rec).toMatchObject({ done: false, why: "read gave no selected state" });
    expect(rec.read).toBeTruthy();
    expect(res.status).toBe("fail");
    // the readable unselected tab is still walked
    expect(res.tabs.filter((t: { done: boolean }) => t.done)).toHaveLength(1);
  });

  it("without --tabs nothing is selected and no tab walk runs", async () => {
    const f = fakeTabs();
    expect(
      await runTabs(
        f,
        ARGV.filter((a) => a !== "--tabs"),
      ),
    ).toBe(EXIT.done);
    expect(f.tools.some((t) => t.args.action === "select")).toBe(false);
    expect(f.walks.some((w) => w.argv.includes("--tab-page"))).toBe(false);
  });

  it("--tab-page is L01's only", () => {
    const o = {
      lane: { id: "w8" },
      sandbox: SB,
      runDir: ROOT,
      build: "1.9.0.42",
      port: 5775,
      tabPage: T("@QTabBar.1/Quads"),
    };
    expect(walkArgv("L03", MOD, o)).toHaveProperty("refusal");
    expect(SUB_EDITORS).toContain(MOD);
    expect(VIEWER_EXTENSIONS[MOD]).toBeTruthy();
  });
});
