// F4 package C2: L06 on the Resource Manager sub-editors and other modules, L01 key adoption, and
// the popup-editor step. Offline: fakes and synthetic walks only, no Workbench.
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import type { WindowInfo } from "../../scripts/live/s-c-natives.js";
import { checkPlan } from "../../scripts/live/dry-run.js";
import { deniedLabels, loadPolicy, type CensusPolicy } from "../../scripts/live/policy.js";
import {
  EXIT,
  MODULE_TITLES,
  deriveId,
  obsFilePath,
  parseState,
  registeredKinds,
  runWalkerSteps,
  validateLine,
  walkerPlan,
  type LiveObservation,
  type ObservedState,
  type WalkerDeps,
} from "../../scripts/census/live/common.js";
import { snapshotLines } from "../../scripts/census/live/L01-snapshot.js";
import {
  BOUNDS,
  DROPPED_KIND_NOTE,
  ENTITY_GRID_ID,
  FLAT_CATEGORY_NOTE,
  POPUP_HOSTS,
  RM_CONTAINER_CAVEAT,
  SCRIPT,
  TITLE_PATTERN,
  WINDOW_CLASS,
  containerTarget,
  invokeAction,
  popupRoute,
  gridLines,
  l01KeysByRef,
  l01WalkPath,
  makeDef,
  popupLines,
  popupStepId,
  realKernels,
  editorLines,
  splitL06Flags,
  type L06Kernels,
  type PopupKernel,
  type WalkDoc,
} from "../../scripts/census/live/L06-grids.js";

const sha = (t: string): string => createHash("sha256").update(t).digest("hex");
const NONE = parseState("none") as ObservedState;
const ENTITY: ObservedState = { mode: "edit", selection: "entity" };

const GRID_ID = "Arma4WorkbenchApp.ResourceManagerMain.QStackedWidget.ConfigEditorMain.propGrid";
/** A Config tab as the RM walks read it (1.9.0.42 L01: the grid items share the grid's id). */
const RM_DOC: WalkDoc = {
  target: { className: "Qt683QWindowIcon", title: "Enfusion Workbench - EMCP2_sandbox" },
  tree: {
    controlType: "Window",
    name: "Enfusion Workbench - EMCP2_sandbox",
    automationId: "Arma4WorkbenchApp.ResourceManagerMain",
    className: "Qt683QWindowIcon",
    children: [
      {
        controlType: "Pane",
        automationId: "Arma4WorkbenchApp.ResourceManagerMain.QStackedWidget",
        className: "QStackedWidget",
        children: [
          {
            controlType: "Tree",
            automationId: GRID_ID,
            className: "PropertyGridBC",
            children: [
              {
                controlType: "TreeItem",
                name: "Actions",
                automationId: GRID_ID,
                patterns: ["ExpandCollapse"],
                children: [
                  { controlType: "TreeItem", name: "m_sName", automationId: GRID_ID },
                  { controlType: "TreeItem", name: "m_iOrder", automationId: GRID_ID },
                ],
              },
              {
                controlType: "TreeItem",
                name: "Contexts",
                automationId: GRID_ID,
                patterns: ["ExpandCollapse"],
              },
              { controlType: "ScrollBar", name: "Vertical" },
            ],
          },
        ],
      },
    ],
  },
};

function fakeDeps(files: Map<string, string>, windows: () => WindowInfo[] = () => []): WalkerDeps {
  return {
    windows: async () => windows(),
    sleep: async () => undefined,
    now: () => 1_760_000_000_000,
    recordedPid: () => 4242,
    processImage: () => "ArmaReforgerWorkbenchSteamDiag.exe",
    heartbeat: () => undefined,
    exists: (p) => files.has(p),
    writeFile: (p, t, exclusive) => {
      if (exclusive && files.has(p)) throw new Error("exists");
      files.set(p, t);
    },
    appendFile: (p, t) => files.set(p, (files.get(p) ?? "") + t),
    log: () => undefined,
  };
}

function kernels(
  files: Map<string, string>,
  calls: string[],
  popup?: PopupKernel,
  walkDoc: WalkDoc = RM_DOC,
): L06Kernels {
  return {
    walk: async () => {
      calls.push("walk");
      return { path: "<artifacts>/walk.json", sha256: "a".repeat(64), doc: walkDoc };
    },
    describe: async () => {
      calls.push("describe");
      return { path: "<artifacts>/describe.json", sha256: "b".repeat(64), ok: true, rows: [] };
    },
    readText: (p) => files.get(p) ?? null,
    writeArtifact: (p, t) => {
      files.set(p, t);
      return "c".repeat(64);
    },
    e15Attrs: () => ["m_sName"],
    e16: () => ({ lines: [], sha256: "d".repeat(64) }),
    ...(popup ? { popup: () => popup } : {}),
  };
}

const opts = (module: string, state: ObservedState, runDir: string) => ({
  enumerator: "L06",
  script: SCRIPT,
  session: "P4-1",
  runDir,
  module,
  state,
  allowOwned: false,
  evidenceDir: null,
  ph: { v2: "/nowhere" },
  build: "test",
});

const linesOf = (text: string | undefined): LiveObservation[] =>
  (text ?? "")
    .split("\n")
    .filter(Boolean)
    .map((l) => JSON.parse(l) as LiveObservation);

/** Every claimed children_count equals the child lines emitted (build-ledger.ts children block). */
function countsHold(lines: readonly LiveObservation[]): void {
  for (const x of lines.filter((y) => y.children_count !== undefined)) {
    const id = deriveId(x);
    const kids = lines.filter((y) => y.parent_key && deriveId(y.parent_key as never) === id);
    expect(kids.length, id).toBe(x.children_count);
  }
}

describe("C2 (a, d): the modules L06 plans for", () => {
  const def = makeDef(kernels(new Map(), []));
  const sel = (module: string) => ({ module, state: NONE, allowOwned: false });

  it("plans a non-empty walk plus a describe of open:ResourceManager for ResourceManager.Config", () => {
    const plan = walkerPlan(
      def.steps(sel("ResourceManager.Config")),
      sel("ResourceManager.Config"),
    );
    expect(plan.map((a) => a.kind)).toEqual(["uia-read", "net-call"]);
    const w = (plan[0].target as { window: { titlePattern: string } }).window;
    expect(w.titlePattern).toBe(MODULE_TITLES["ResourceManager.Config"].pattern);
    expect((plan[1].params as { target: string }).target).toBe("open:ResourceManager");
    expect(checkPlan(plan, loadPolicy(), { script: SCRIPT }).ok).toBe(true);
  });

  it("plans every sub-editor and the G7-W1 property modules; never ParticleEditor or a module with no title", () => {
    for (const m of Object.keys(MODULE_TITLES)) {
      const steps = def.steps(sel(m));
      expect(steps.length, m).toBeGreaterThan(0);
      expect(checkPlan(walkerPlan(steps, sel(m)), loadPolicy(), { script: SCRIPT }).ok, m).toBe(
        true,
      );
    }
    for (const m of ["ScriptEditor", "ProcAnimEditor", "BehaviorEditor"]) {
      expect(def.steps(sel(m)).map((s) => s.id)).toEqual(["p4-l06-grids-walk"]);
      expect(containerTarget(m)).toBeNull();
    }
    expect(def.steps(sel("ParticleEditor"))).toEqual([]);
    expect(def.steps(sel("DialogueEditor"))).toEqual([]);
  });

  it("keeps the World Editor plan as it was: walk, describe open:WorldEditor, deferred editors", () => {
    const we = { module: "WorldEditor", state: ENTITY, allowOwned: false };
    const s = def.steps(we);
    expect(s.map((x) => x.id)).toEqual([
      "p4-l06-grids-walk",
      "p4-l06-container-check",
      "p4-l06-editors-deferred",
    ]);
    // R-C2 finding 4: the actions too, as the pre-C2 readAction/describeAction built them.
    expect(walkerPlan(s, we)).toEqual([
      {
        kind: "uia-read",
        target: {
          pid: "lane-recorded",
          window: { className: WINDOW_CLASS, titlePattern: TITLE_PATTERN, allowOwned: false },
        },
        readOnly: true,
        view: "control",
        bounds: { ...BOUNDS },
      },
      {
        kind: "net-call",
        target: { apiFunc: "EMCP_WB_Container" },
        params: {
          action: "describe",
          target: "open:WorldEditor",
          mode: "page",
          fields: "path,name,type",
        },
      },
    ]);
    expect(TITLE_PATTERN).toBe(MODULE_TITLES.WorldEditor.pattern);
  });
});

describe("C2 (a, b): a sub-editor walk reads L01's walk file and takes L01's keys", () => {
  const module = "ResourceManager.Config";
  const runDir = "/rewalk/ResourceManager.Config";
  const walkText = JSON.stringify(RM_DOC);
  const walkSha = sha(walkText);
  const l01 = snapshotLines(RM_DOC as never, { module, state: NONE, sha256: walkSha }).lines;

  it("the synthetic walk gives L01 grid rows (the test is not vacuous)", () => {
    expect(l01.filter((l) => l.kind === "property-group").length).toBeGreaterThanOrEqual(2);
    expect(l01KeysByRef(l01, walkSha).size).toBeGreaterThanOrEqual(2);
    expect(l01KeysByRef(l01, "f".repeat(64)).size).toBe(0);
  });

  it("emits L01's ids for the nodes L01 emitted, counts only emitted rows, sends nothing for the walk", async () => {
    const files = new Map<string, string>();
    files.set(l01WalkPath(runDir, module, NONE), walkText);
    files.set(
      obsFilePath(runDir, "L01", module, NONE),
      l01.map((l) => JSON.stringify(l)).join("\n") + "\n",
    );
    const calls: string[] = [];
    const def = makeDef(kernels(files, calls));
    const o = opts(module, NONE, runDir);
    const r = await runWalkerSteps(def.steps(o), fakeDeps(files), o);
    expect(r.exit).toBe(EXIT.done);
    expect(calls).toEqual(["describe"]);
    expect(r.records[0].summary).toMatch(/L01's walk file, nothing sent; \d+ L01 key/);
    const lines = linesOf(files.get(obsFilePath(runDir, "L06", module, NONE)));
    for (const x of lines) expect(validateLine(x, "L06")).toEqual([]);
    const l06Ids = new Set(lines.map((l) => deriveId(l)));
    for (const x of l01.filter((l) => l.kind === "property-group"))
      expect(l06Ids.has(deriveId(x)), deriveId(x)).toBe(true);
    const grid = lines.find((l) => l.locator?.controlType === "Tree")!;
    expect(grid.children_count).toBe(2); // the two TreeItems; the ScrollBar is no row
    expect(lines.find((l) => l.label_raw === "m_sName")!.kind).toBe("property");
    expect(lines.find((l) => l.label_raw === "Contexts")!.children_count).toBeUndefined();
    countsHold(lines);
    expect(lines.every((l) => l.ref.startsWith(`artifact:${walkSha}#n/`))).toBe(true);
  });

  it("walks the module window itself when L01's walk is not in the run folder", async () => {
    const files = new Map<string, string>();
    const calls: string[] = [];
    const def = makeDef(kernels(files, calls));
    const o = opts(module, NONE, "/solo");
    const r = await runWalkerSteps(def.steps(o), fakeDeps(files), o);
    expect(r.exit).toBe(EXIT.done);
    expect(calls).toEqual(["walk", "describe"]);
    const lines = linesOf(files.get(obsFilePath("/solo", "L06", module, NONE)));
    expect(lines.length).toBe(5);
    countsHold(lines);
    // R-C2 finding 3: a sub-editor's cross-check says which container it may have described.
    const cc = [...files.entries()].find(([p]) => p.endsWith("crosscheck.json"))!;
    const doc = JSON.parse(cc[1]) as { caveat?: string; describe: { rootClass: unknown } };
    expect(doc.caveat).toBe(RM_CONTAINER_CAVEAT);
    expect(doc.describe.rootClass).toBeNull();
  });

  it("without adoption the same walk keys the grid by its own rule", () => {
    const own = gridLines(RM_DOC, walkSha, module, NONE, new Set());
    expect(deriveId(own[0])).toBe(`ui:${module}/property-group/#propGrid`);
    const adopted = gridLines(
      RM_DOC,
      walkSha,
      module,
      NONE,
      new Set(),
      40,
      l01KeysByRef(l01, walkSha),
    );
    const l01Grid = l01.find(
      (l) => l.kind === "property-group" && l.locator?.controlType === "Tree",
    )!;
    expect(deriveId(adopted[0])).toBe(deriveId(l01Grid));
  });

  it("R-C2 finding 1: a flat category (1.9.0.42 Font shape) claims no count and no 'rows not read'", () => {
    // The Font tab as the real walk has it: the category has no child items, its rows follow as
    // siblings (x 1910 vs 1923 in P4-9 2026-12-01), all under the grid.
    const id = "Arma4WorkbenchApp.ResourceManagerMain.FontGrid";
    const flat: WalkDoc = {
      target: { className: "Qt683QWindowIcon" },
      tree: {
        controlType: "Window",
        className: "Qt683QWindowIcon",
        children: [
          {
            controlType: "Tree",
            automationId: id,
            className: "PropertyGrid",
            children: [
              { controlType: "TreeItem", name: "Font properties", patterns: ["ExpandCollapse"] },
              { controlType: "TreeItem", name: "File size" },
              { controlType: "TreeItem", name: "Version" },
            ],
          },
        ],
      },
    };
    const lines = gridLines(flat, "f".repeat(64), "ResourceManager.Font", NONE, new Set());
    const cat = lines.find((l) => l.label_raw === "Font properties")!;
    expect(cat.kind).toBe("property-group");
    expect(cat.children_count).toBeUndefined();
    expect(cat.unverified).toContain(FLAT_CATEGORY_NOTE);
    expect(FLAT_CATEGORY_NOTE).not.toMatch(/were not read/);
    expect(lines[0].children_count).toBe(3); // the grid counts its three item rows
    countsHold(lines);
  });
});

// ── C2 (c): the popup editor ────────────────────────────────────────────────

const TITLE = "Edit Gradient";
/** A stand-in for the opener Button's name (the live name is read by hand first). */
const BUTTON = "Edit gradient";
const POPUP_DOC: WalkDoc = {
  target: { className: "Qt683QWindowIcon", title: TITLE },
  tree: {
    controlType: "Window",
    name: TITLE,
    automationId: "Arma4WorkbenchApp.GradientDialog",
    className: "Qt683QWindowIcon",
    children: [
      { controlType: "Button", name: "OK", automationId: "Arma4WorkbenchApp.GradientDialog.ok" },
      {
        controlType: "Button",
        name: "Cancel",
        automationId: "Arma4WorkbenchApp.GradientDialog.cancel",
      },
    ],
  },
};
const host = POPUP_HOSTS.GradientDialog;

describe("C2 (c): popup lines carry E16's ids", () => {
  it("settles the host: a non-Particle GradientDialog attribute on its own prefab", () => {
    expect(host.hostClass).toBe("SCR_ScenarioFrameworkLogicCounter");
    expect(host.prefab).not.toMatch(/particle/i);
    expect(host.evidence.join(" ")).toMatch(/E15 1\.9\.0\.42/);
  });

  it("without the control kind: editor and popup lines, button rows left out, no count claimed for them", () => {
    // L06's kinds before F4 APPLY-C2 appended "control" to universes.json; the drop path stays covered.
    const r = popupLines({
      doc: POPUP_DOC,
      sha256: "e".repeat(64),
      host,
      title: TITLE,
      kinds: ["property-group", "property", "property-editor", "dialog"],
    });
    const ids = r.lines.map((l) => deriveId(l));
    expect(ids.slice(0, 2)).toEqual([
      "ui:Shared/property-editor/UIWidgets/GradientDialog",
      "ui:Shared/dialog/UIWidgets/GradientDialog/popup",
    ]);
    expect(r.dropped).toBe(2);
    const dialog = r.lines[1];
    expect(dialog.children_count).toBeUndefined();
    expect(dialog.unverified).toContain(DROPPED_KIND_NOTE);
    expect(deriveId(dialog.parent_key as never)).toBe(ids[0]);
    for (const x of r.lines) expect(validateLine(x, "L06")).toEqual([]);
    countsHold(r.lines);
  });

  it("once L06 registers the control kind, the rows hang under the popup id and the count holds", () => {
    const r = popupLines({
      doc: POPUP_DOC,
      sha256: "e".repeat(64),
      host,
      title: TITLE,
      kinds: [...registeredKinds().L06, "control"],
    });
    expect(r.dropped).toBe(0);
    expect(r.lines[1].children_count).toBe(2);
    for (const l of r.lines.slice(2))
      expect(deriveId(l.parent_key as never)).toBe(
        "ui:Shared/dialog/UIWidgets/GradientDialog/popup",
      );
    countsHold(r.lines);
  });
});

const weMain: WindowInfo = {
  hwnd: 10,
  pid: 4242,
  className: "Qt683QWindowIcon",
  title: "World Editor - throwaway",
  owner: 0,
  enabled: true,
  rect: [0, 0, 1, 1],
  monitor: [0, 0, 1, 1],
  primary: true,
};
const popupWin: WindowInfo = { ...weMain, hwnd: 11, title: TITLE, owner: 10 };

function withL06Exceptions(): CensusPolicy {
  const p = structuredClone(loadPolicy());
  p.dry_run = p.dry_run ?? {};
  p.dry_run.exceptions = [
    ...(p.dry_run.exceptions ?? []),
    {
      id: "p4-l06-popup-invoke",
      script: SCRIPT,
      allows: "unresolved-target",
      target: { windowClassMatches: "Qt683QWindowIcon" },
    },
    {
      id: "p4-l06-popup-cancel",
      script: SCRIPT,
      allows: "uia-dialog-cancel-not-allow-listed",
      target: { windowClassMatches: "Qt683QWindowIcon", titleMatches: TITLE },
    },
  ];
  return p;
}

function popupKernel(log: string[]): PopupKernel {
  let up = false;
  let polls = 0;
  return {
    windows: async () => {
      polls++;
      if (log.includes("invoke") || polls > 2) up = up || !log.includes("cancel");
      return up ? [weMain, popupWin] : [weMain];
    },
    walkOwned: async (t) => {
      log.push(`walk ${t.hwnd} ${t.titlePattern}`);
      return { doc: POPUP_DOC, path: "<artifacts>/popup-walk.json", sha256: "e".repeat(64) };
    },
    cancel: async (t) => {
      log.push("cancel");
      up = false;
      return { invoked: t.hwnd === popupWin.hwnd, detail: "Invoke sent" };
    },
    invoke: async (t) => {
      log.push("invoke");
      expect(t.gridAutomationId).toBe(ENTITY_GRID_ID);
      expect(t.itemPath).toEqual(["Counter", "m_iCountTo"]);
      expect(t.button).toBe(BUTTON);
      expect(t.hwnd).toBe(weMain.hwnd);
      return { invoked: true, detail: "Invoke sent" };
    },
  };
}

describe("C2 (c): the popup step", () => {
  const sel = { module: "WorldEditor", state: ENTITY, allowOwned: false };

  it("is planned only with --popup-title", () => {
    const plain = makeDef(kernels(new Map(), []));
    expect(plain.steps(sel).some((s) => s.id === popupStepId("GradientDialog"))).toBe(false);
    for (const m of ["ResourceManager.Config", "ScriptEditor"]) {
      const d = makeDef(kernels(new Map(), []), {
        popup: { editor: "GradientDialog", title: TITLE },
      });
      expect(d.steps({ ...sel, module: m }).some((s) => s.id.startsWith("p4-l06-popup"))).toBe(
        false,
      );
    }
  });

  it("under today's policy: a read of the hand-opened popup only, no Invoke, no Cancel; plan passes", () => {
    const d = makeDef(kernels(new Map(), []), {
      popup: {
        editor: "GradientDialog",
        title: TITLE,
        itemPath: ["Counter", "m_iCountTo"],
        button: BUTTON,
      },
      policy: loadPolicy,
    });
    const step = d.steps(sel).at(-1)!;
    expect(step.id).toBe("p4-l06-popup-gradientdialog");
    expect(step.plan(sel).map((a) => a.kind)).toEqual(["uia-read"]);
    expect(checkPlan(walkerPlan(d.steps(sel), sel), loadPolicy(), { script: SCRIPT }).ok).toBe(
      true,
    );
  });

  it("with this script's two exceptions: Invoke, read, Cancel; the whole plan passes", () => {
    const p = withL06Exceptions();
    const d = makeDef(kernels(new Map(), []), {
      popup: {
        editor: "GradientDialog",
        title: TITLE,
        itemPath: ["Counter", "m_iCountTo"],
        button: BUTTON,
      },
      policy: () => p,
    });
    const plan = walkerPlan(d.steps(sel), sel);
    expect(plan.map((a) => a.kind)).toEqual([
      "uia-read",
      "net-call",
      "invoke",
      "uia-read",
      "uia-dialog-cancel",
    ]);
    const c = checkPlan(plan, p, { script: SCRIPT });
    expect(c.ok, JSON.stringify(c.violations)).toBe(true);
    expect(c.exceptionsUsed.map((e) => e.id).sort()).toEqual([
      "p4-l06-popup-cancel",
      "p4-l06-popup-invoke",
    ]);
    // R-C2 finding 2: the pressed button's name is on the planned path the deny check reads.
    expect((plan[2].target as { path: string[] }).path).toEqual(["Counter", "m_iCountTo", BUTTON]);
  });

  it("R-C2 finding 2: no scripted Invoke without a button name, or with a deny-listed one", () => {
    const p = withL06Exceptions();
    const base = { editor: "GradientDialog", title: TITLE, itemPath: ["Counter", "m_iCountTo"] };
    expect(popupRoute(p, { ...base, button: BUTTON }).invokeEx).toBe("p4-l06-popup-invoke");
    expect(popupRoute(p, base).invokeEx).toBeUndefined();
    expect(popupRoute(p, { ...base, button: "  " }).invokeEx).toBeUndefined();
    const denied = deniedLabels(p)[0];
    expect(denied).toBeTruthy();
    const c = checkPlan(
      [invokeAction("GradientDialog", base.itemPath, denied, "p4-l06-popup-invoke")],
      p,
      {
        script: SCRIPT,
      },
    );
    expect(c.violations.map((v) => v.rule)).toContain("deny-listed-path");
    expect(popupRoute(p, { ...base, button: denied }).invokeEx).toBeUndefined();
    // Without an Invoke route the step plans only the read: the main session opens it by hand.
    const d = makeDef(kernels(new Map(), []), {
      popup: { ...base, button: denied },
      policy: () => p,
    });
    const step = d.steps(sel).at(-1)!;
    expect(step.plan(sel).map((a) => a.kind)).toEqual(["uia-read", "uia-dialog-cancel"]);
  });

  it("hand-opened: walks the popup, keeps its lines and hands off for the main session's Cancel", async () => {
    const files = new Map<string, string>();
    const log: string[] = [];
    const d = makeDef(kernels(files, [], popupKernel(log)), {
      popup: { editor: "GradientDialog", title: TITLE },
      policy: loadPolicy,
    });
    const o = opts("WorldEditor", ENTITY, "/we-popup");
    const steps = d.steps(o).filter((s) => s.id.startsWith("p4-l06-popup"));
    const r = await runWalkerSteps(steps, fakeDeps(files), o);
    expect(r.exit).toBe(EXIT.handoff);
    expect(log).toEqual([`walk ${popupWin.hwnd} ^Edit Gradient$`]);
    const lines = linesOf(files.get(obsFilePath("/we-popup", "L06", "WorldEditor", ENTITY)));
    // universes.json registers "control" for L06 (F4 APPLY-C2), so the popup's OK and Cancel rows are kept.
    expect(registeredKinds().L06).toContain("control");
    expect(lines.map((l) => deriveId(l)).slice(0, 2)).toEqual([
      "ui:Shared/property-editor/UIWidgets/GradientDialog",
      "ui:Shared/dialog/UIWidgets/GradientDialog/popup",
    ]);
    expect(lines).toHaveLength(4);
    expect(lines[1].children_count).toBe(2);
    for (const l of lines.slice(2)) {
      expect(l.kind).toBe("control");
      expect(deriveId(l.parent_key as never)).toBe("ui:Shared/dialog/UIWidgets/GradientDialog/popup");
    }
    countsHold(lines);
  });

  it("scripted: Invoke on the host row, walk, Cancel, popup gone: pass", async () => {
    const files = new Map<string, string>();
    const log: string[] = [];
    const p = withL06Exceptions();
    const d = makeDef(kernels(files, [], popupKernel(log)), {
      popup: {
        editor: "GradientDialog",
        title: TITLE,
        itemPath: ["Counter", "m_iCountTo"],
        button: BUTTON,
      },
      policy: () => p,
    });
    const o = opts("WorldEditor", ENTITY, "/we-popup-2");
    const steps = d.steps(o).filter((s) => s.id.startsWith("p4-l06-popup"));
    const r = await runWalkerSteps(steps, fakeDeps(files), o);
    expect(r.exit).toBe(EXIT.done);
    expect(log).toEqual(["invoke", `walk ${popupWin.hwnd} ^Edit Gradient$`, "cancel"]);
    expect(r.records[0].status).toBe("pass");
  });
});

describe("C2: the CLI flags and the census build's static files", () => {
  it("splits the popup flags off and refuses half a popup", () => {
    expect(splitL06Flags(["--module", "WorldEditor"])).toEqual({
      rest: ["--module", "WorldEditor"],
    });
    expect(
      splitL06Flags([
        "--popup-title",
        TITLE,
        "--popup-item",
        "Counter > m_iCountTo",
        "--popup-button",
        BUTTON,
        "--really",
      ]),
    ).toEqual({
      rest: ["--really"],
      popup: {
        editor: "GradientDialog",
        title: TITLE,
        itemPath: ["Counter", "m_iCountTo"],
        button: BUTTON,
      },
    });
    expect(splitL06Flags(["--popup-item", "A>B"])).toMatch(/go with --popup-title/);
    expect(splitL06Flags(["--popup-title", TITLE, "--popup-item", "A>B"])).toMatch(/go together/);
    expect(splitL06Flags(["--popup-title", TITLE, "--popup-button", "X"])).toMatch(/go together/);
    expect(splitL06Flags(["--popup-title"])).toMatch(/needs a value/);
    expect(splitL06Flags(["--popup-title", "X", "--popup-editor", "Nope"])).toMatch(/not one of/);
  });

  it("the deferred editors come from the census build's E16 (GradientDialog is in 1.9.0.42)", () => {
    const e = realKernels().e16();
    const ids = editorLines(e.lines, e.sha256).map((l) => deriveId(l));
    expect(ids).toContain("ui:Shared/property-editor/UIWidgets/GradientDialog");
  });
});
