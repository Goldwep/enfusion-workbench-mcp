/**
 * L06, property grids (design `docs/v2/design/phase4-live-census.md` sections 1, 2, 3.1 step 5,
 * 4 row L06, D16c; F4 package C2). Steps, all read-only but the popup step:
 *
 *   p4-l06-grids-walk         one passive `uia-read` of the module's main window (row sample 40);
 *                             every PropertyGrid tree in it becomes a `property-group` line, each
 *                             expandable row a `property-group`, each leaf row a `property`. A grid
 *                             the walker sampled (or whose gridRowCount is above the row sample) gets
 *                             no `children_count` and an `unverified` "deferred: sampled" note. Each
 *                             row label is checked against the E15 attribute names (offline).
 *                             Outside the World Editor, L01's walk file of the same module and state in
 *                             the run folder is read instead when it is there (nothing is sent, as
 *                             L03 does), and the grid and group keys L01 gave the same nodes of that
 *                             walk are taken over (`l01KeysByRef`), so the ids match L01's rows.
 *   p4-l06-container-check    one `net-call` of EMCP_WB_Container `describe` on the module's
 *                             container target (`open:WorldEditor`; `open:ResourceManager` for a
 *                             `ResourceManager.<X>` sub-editor; no step for a module with none); its
 *                             row names are compared with the property lines of the walk step. Writes
 *                             a cross-check file (with the described rootClass and, for a
 *                             sub-editor, RM_CONTAINER_CAVEAT); emits no line.
 *   p4-l06-editors-deferred   World Editor only, no Workbench call: every E16 UIWidgets editor that
 *                             has a popup becomes a `property-editor` line (module Shared) with no
 *                             `children_count` and `unverified` "deferred: popup needs an Invoke;
 *                             W1". No popup is opened by this step.
 *   p4-l06-popup-<editor>     World Editor only, and only with `--popup-title` (the popup's window
 *                             title, read when the main session first opened it by hand, DEC-113
 *                             item 1). The host is a property of the selected entity whose
 *                             attribute's uiwidget is the editor (`POPUP_HOSTS`, from E15). Opener:
 *                             one UIA Invoke on the only Button of the host row (`--popup-item`),
 *                             and only if that Button is named exactly `--popup-button` (a name on
 *                             the plan's invoke path, so the deny lists see it); planned only with
 *                             both flags and policy.json's `unresolved-target` exception for this
 *                             script; otherwise the main session opens it by hand while the step
 *                             waits. The owned popup is walked; its lines carry E16's ids
 *                             (`UIWidgets/<editor>/popup`). Cancel: by script only with this
 *                             script's `uia-dialog-cancel-not-allow-listed` exception for that title,
 *                             else a HANDOFF for the main session's Cancel. Never anything else.
 *
 * Modules: every module of common.ts MODULE_TITLES (the World Editor, the Resource Manager and its
 * eight sub-editors, the Script, Animation, Procedural Animation, Behavior, Audio, String editors and
 * the Navmesh generator); ParticleEditor never (DEC-042), a module with no recorded title plans no
 * step. Kernels are injected (`makeDef(kernels, options)`): the real ones spawn tools/uia/walk.ts
 * with the lane id of `--id` and call EMCP_WB_Container through runContainer; the test passes fakes
 * built from tests/census/fixtures/live/L06-*.json.
 *
 *   npx --no tsx scripts/census/live/L06-grids.ts [--module <M>] [--popup-title <t>
 *       [--popup-item "Category>Row" --popup-button <name>]]
 */

import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import {
  EDITOR_WINDOW_CLASS,
  EXIT,
  MODULE_TITLES,
  ORDINAL_NOTE,
  StopBattery,
  chooseKey,
  isMainModule,
  isPropertyGrid,
  laneArgv,
  normalizeLabel,
  obsFilePath,
  registeredKinds,
  runWalker,
  stateFor,
  stateTag,
  windowVerdict,
  type LiveKey,
  type LiveObservation,
  type ObservedState,
  type WalkerDef,
  type WalkerLane,
  type WalkerStep,
  type WalkerStepContext,
} from "./common.js";
import { dialogLines, realKernel as l04RealKernel } from "./L04-dialogs.js";
import { LANE_RECORDED_PID, checkPlan, type PlanAction } from "../../live/dry-run.js";
import { REPO_ROOT } from "../../live/paths.js";
import { loadPolicy, type CensusPolicy } from "../../live/policy.js";
import { runPowerShell } from "../../live/powershell.js";
import type { WindowInfo } from "../../live/s-c-natives.js";
import { locatorOrdinals } from "../../../src/gui/locators.js";
import { DEFAULT_BOUNDS, type WalkBounds } from "../../../tools/uia/walk.js";

export const ENUMERATOR = "L06";
export const SCRIPT = "scripts/census/live/L06-grids.ts";
export const WINDOW_CLASS = EDITOR_WINDOW_CLASS;
export const TITLE_PATTERN = MODULE_TITLES.WorldEditor.pattern;
export const ROW_SAMPLE = 40;
export const CONTAINER_HANDLER = "EMCP_WB_Container";
export const DEFERRED_POPUP = "deferred: popup needs an Invoke; W1";
export const DEFERRED_SAMPLED = "deferred: sampled";
/**
 * A sub-editor's cross-check: the handler describes GetContainer(0) of the Resource Manager module
 * (EMCP_WB_Container.c, P-W2-14), and the rewalk leaves earlier tabs open (no File/Close row is
 * carried), so the described resource may be another tab's. Its rootClass is recorded to judge.
 */
export const RM_CONTAINER_CAVEAT =
  "[unverified] describes GetContainer(0) of the Resource Manager module; with other tabs open it may be another tab's resource (compare describe.rootClass with this sub-editor's resource type)";
export const NO_E15_MATCH = "no E15 attribute name matches this row label";
/**
 * A category row (ExpandCollapse) with no TreeItem/DataItem children. On the 1.9.0.42 L01 walks of
 * all eight sub-editors every category is like this, expanded or not: the Qt grid is flat in UIA and
 * a category's rows are its following sibling rows (R-C2 replay). The walk records no expand state,
 * so L06 cannot tell a collapsed category from an expanded one, and claims no count.
 */
export const FLAT_CATEGORY_NOTE =
  "category row with no child items in the UIA tree; its membership was not read (collapsed, or expanded with its rows listed as sibling rows of the grid), so no children_count";

/** The World Editor read's bounds (all within live_lane.uia_read). */
export const BOUNDS = {
  maxDepth: 60,
  maxNodes: 5000,
  budgetMs: 60_000,
  rowSample: ROW_SAMPLE,
  maxChildren: 1000,
  countCap: 2000,
  callTimeoutMs: 2000,
  slowCallMs: 250,
  maxConsecutiveErrors: 3,
} as const;

/**
 * Any other module's read: L01's node and time budget (L01_BOUNDS, P3-3 walked 358 nodes in 2.8 s;
 * the Resource Manager window with a sub-editor tab is larger than the World Editor's grids).
 */
export const MODULE_BOUNDS = { ...BOUNDS, maxNodes: 20_000, budgetMs: 180_000 } as const;

// ── Modules ──────────────────────────────────────────────────────────────────

/** The module window L06 reads, or null when it reads none (ParticleEditor, DEC-042; no title). */
export function windowOf(module: string): { className: string; titlePattern: string } | null {
  if (module === "ParticleEditor") return null;
  const t = MODULE_TITLES[module];
  return t ? { className: WINDOW_CLASS, titlePattern: t.pattern } : null;
}

/** The read bounds of a module. */
export function boundsOf(module: string): Readonly<Record<keyof typeof BOUNDS, number>> {
  return module === "WorldEditor" ? BOUNDS : MODULE_BOUNDS;
}

/**
 * The wb_container target that describes the document a module shows, or null: `open:WorldEditor`;
 * `open:ResourceManager` (GetContainer(0) of the Resource Manager module, which need not be the
 * sub-editor's own tab: RM_CONTAINER_CAVEAT) for a sub-editor. The editor
 * targets `open:AnimEditor|BehaviorEditor|ProcAnimEditor` are refused GATED by the handler until
 * P-W4-10 and P-W4-29 pass (src/manifest/vocabulary.ts), so those modules plan no describe.
 */
export function containerTarget(module: string): string | null {
  if (module === "WorldEditor") return "open:WorldEditor";
  if (module.startsWith("ResourceManager.")) return "open:ResourceManager";
  return null;
}

/** L01's walk file of a module and state in a run folder (L01-snapshot.ts writes it there). */
export function l01WalkPath(runDir: string, module: string, s: ObservedState): string {
  return join(runDir, `L01-${module}-${stateTag(s)}-walk.json`);
}

// ── Walk document shape (tools/uia/walker.py output, the fields L06 reads) ───

export interface UiaNode {
  controlType: string;
  name?: string;
  automationId?: string;
  className?: string;
  patterns?: string[];
  gridRowCount?: number;
  childCount?: number;
  /** walker.py marks a node whose children it sampled (L01's raw walks). */
  sampled?: unknown;
  children?: UiaNode[];
}
export interface WalkDoc {
  target?: { className?: string; title?: string };
  sampling?: { applied?: Array<{ path: string; kept?: number; childCount?: number }> };
  tree: UiaNode;
}
export interface DescribeRow {
  name?: string;
  path?: string;
  type?: string;
}
export interface Artifact {
  path: string;
  sha256: string;
}

/** The popup step's calls (real: L04's window list, owned walk and Cancel; an Invoke script). */
export interface PopupKernel {
  windows: () => Promise<WindowInfo[]>;
  /** walk.ts `--allow-owned --hwnd` on the popup. */
  walkOwned: (
    t: { pid: number; hwnd: number; className: string; titlePattern: string; lane?: WalkerLane },
    outPath: string,
  ) => Promise<{ doc: WalkDoc; path: string; sha256: string }>;
  /** One UIA Invoke on the only Button named exactly Cancel in that window. */
  cancel: (t: { pid: number; hwnd: number }) => Promise<{ invoked: boolean; detail: string }>;
  /** One UIA Invoke on the only Button inside the grid row named by `itemPath`, named exactly `button`. */
  invoke: (t: {
    pid: number;
    hwnd: number;
    gridAutomationId: string;
    itemPath: readonly string[];
    button: string;
  }) => Promise<{ invoked: boolean; detail: string }>;
}

export interface L06Kernels {
  /** The passive walk of the module window; the redacted document and where it lies. */
  walk: (ctx: WalkerStepContext) => Promise<Artifact & { doc: WalkDoc }>;
  /** wb_container describe on the module's container target, mode page; written to the run folder. */
  describe: (
    ctx: WalkerStepContext,
  ) => Promise<
    Artifact & { ok: boolean; rows: DescribeRow[]; message?: string; rootClass?: string }
  >;
  /** A file of this run (an obs file, L01's walk), or null. */
  readText: (path: string) => string | null;
  /** Write a run-folder file; returns its sha256. */
  writeArtifact: (path: string, text: string) => string;
  /** The E15 attribute names (`key.attr`). */
  e15Attrs: () => string[];
  /** The E16 lines and the file's sha256. */
  e16: () => { lines: Array<Record<string, unknown>>; sha256: string };
  /** The popup step's kernel on the run's handler port (only the popup step asks for it). */
  popup?: (port: number) => PopupKernel;
}

// ── Pure line building ───────────────────────────────────────────────────────

/** True for a property-grid tree: common.ts `isPropertyGrid` (a Tree or Table named *PropertyGrid*). */
export const isGrid = (n: UiaNode): boolean => isPropertyGrid(n);

/** A name for matching: no `m_`/`m` prefix, lower case, letters and digits only. */
export function matchName(s: string): string {
  return s
    .replace(/^m_?(?=[A-Z_])/, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");
}

function lastSeg(id: string | undefined): string {
  return (id ?? "").split(".").pop() ?? "";
}

const isItem = (n: UiaNode): boolean =>
  n.controlType === "TreeItem" || n.controlType === "DataItem";

/** The grid rows below a node: its TreeItem and DataItem children (a cell's Edit is no row). */
function itemKids(n: UiaNode): UiaNode[] {
  return (n.children ?? []).filter(isItem);
}

function isExpandable(n: UiaNode): boolean {
  return (n.patterns ?? []).includes("ExpandCollapse") || itemKids(n).length > 0;
}

/** A key L01 gave a node of the same walk, by its tree path (`l01KeysByRef`). */
export interface AdoptedKey {
  kind: string;
  key: LiveKey;
}

/**
 * The keys of L01's property-group and property lines on the walk artifact `sha`, by tree path
 * (the `#n/<path>` of their ref). L06 reading L01's walk file takes these keys for the same nodes,
 * so a grid or category row both emit is one id (G3-B: "L06's key paths must match L01's").
 */
export function l01KeysByRef(
  l01Lines: readonly LiveObservation[],
  sha: string,
): Map<string, AdoptedKey> {
  const out = new Map<string, AdoptedKey>();
  const prefix = `artifact:${sha}#n/`;
  for (const l of l01Lines) {
    if (l.kind !== "property-group" && l.kind !== "property") continue;
    if (typeof l.ref !== "string" || !l.ref.startsWith(prefix)) continue;
    out.set(l.ref.slice(prefix.length), { kind: l.kind, key: l.key });
  }
  return out;
}

/** The label segments a key gives its children: a path key's path, else the parent's plus the name. */
function chainOf(key: LiveKey, parentChain: readonly string[]): string[] {
  return "path" in key ? [...key.path] : [...parentChain, key.object_name];
}

const isOrdinalKey = (key: LiveKey): boolean => "path" in key && /^@/.test(key.path.at(-1) ?? "");

/**
 * The property-group and property lines of every grid in one walk. `sha` is the walk file's
 * sha256 (the ref), `attrs` the matchName set of E15 attribute names, `adopt` the keys L01 gave
 * nodes of the same walk (a node whose L01 kind agrees takes L01's key).
 */
export function gridLines(
  doc: WalkDoc,
  sha: string,
  module: string,
  state: ObservedState,
  attrs: ReadonlySet<string>,
  rowSample: number = ROW_SAMPLE,
  adopt?: ReadonlyMap<string, AdoptedKey>,
): LiveObservation[] {
  const out: LiveObservation[] = [];
  const windowClass = doc.target?.className;
  const sampled = new Set((doc.sampling?.applied ?? []).map((a) => a.path));
  const grids: Array<{ n: UiaNode; path: string; dock: UiaNode | null }> = [];
  const docks: UiaNode[] = [];
  (function visit(n: UiaNode, path: string, dock: UiaNode | null): void {
    const isDock = n.controlType === "Window" && n.className === "QDockWidget";
    if (isDock) docks.push(n);
    const d = isDock ? n : dock;
    if (isGrid(n)) grids.push({ n, path, dock: d });
    (n.children ?? []).forEach((c, i) => visit(c, `${path}/${i}`, d));
  })(doc.tree, "0", null);
  const count = (xs: UiaNode[], name: string): number =>
    xs.filter((x) => lastSeg(x.automationId) === name).length;
  const gridNodes = grids.map((g) => g.n);
  const ref = (p: string): string => `artifact:${sha}#n/${p}`;
  // DEC-078: an id and type more than one element of the walk carries gets its ordinal (document
  // order, from this walk); a grid item is named by the grid's id and its labels below the grid.
  const ordinals = locatorOrdinals(doc.tree);
  const loc = (n: UiaNode, path: string) => {
    const o = n.automationId ? ordinals.get(path) : undefined;
    return {
      ...(n.automationId ? { automationId: n.automationId } : {}),
      ...(o ? { ordinal: o.ordinal } : {}),
      controlType: n.controlType,
      ...(windowClass ? { windowClass } : {}),
    };
  };
  const itemLoc = (grid: UiaNode, item: UiaNode, labels: string[]) => ({
    automationId: grid.automationId!,
    itemPath: labels,
    controlType: item.controlType,
    ...(windowClass ? { windowClass } : {}),
  });
  const adopted = (path: string, kind: string): LiveKey | null => {
    const a = adopt?.get(path);
    return a && a.kind === kind ? a.key : null;
  };
  grids.forEach((g, gi) => {
    const dockKey: LiveKey | null = g.dock
      ? chooseKey(
          {
            automationId: g.dock.automationId,
            className: g.dock.className,
            ancestorLabels: [],
            name: g.dock.name ?? "",
          },
          (o) => count(docks, o) === 1,
        ).key
      : null;
    const dockLabel = g.dock?.name?.trim() ? [g.dock.name] : [];
    const unnamedGrids = gridNodes.slice(0, gi + 1).filter((x) => !x.name?.trim()).length;
    const gid = chooseKey(
      {
        automationId: g.n.automationId,
        className: g.n.className,
        ancestorLabels: dockLabel as string[],
        name: g.n.name ?? "",
        unnamedOrdinal: unnamedGrids,
      },
      (o) => count(gridNodes, o) === 1,
    );
    const fromL01 = adopted(g.path, "property-group");
    const gridKeyValue = fromL01 ?? gid.key;
    const gridSeg = "object_name" in gid.key ? gid.key.object_name : gid.key.path.at(-1)!;
    const rows = g.n.children ?? [];
    const isSampled =
      sampled.has(g.path) ||
      g.n.sampled !== undefined ||
      (g.n.gridRowCount ?? 0) > rowSample ||
      (g.n.childCount ?? rows.length) > rows.length;
    const gridKey = { dim: "ui", kind: "property-group" as const, module, key: gridKeyValue };
    const gridNotes = fromL01
      ? isOrdinalKey(fromL01)
        ? [ORDINAL_NOTE]
        : []
      : [...(gid.unverified ?? [])];
    if (isSampled)
      gridNotes.push(
        `${DEFERRED_SAMPLED} (kept ${rows.length} of ${g.n.childCount ?? "?"} rows; gridRowCount ${g.n.gridRowCount ?? "?"})`,
      );
    const gridLine: LiveObservation = {
      dim: "ui",
      kind: "property-group",
      module,
      key: gridKeyValue,
      parent_key: dockKey ? { dim: "ui", kind: "dock", module, key: dockKey } : null,
      origin: "vanilla",
      ...(g.n.name?.trim() ? { label: normalizeLabel(g.n.name), label_raw: g.n.name } : {}),
      locator: loc(g.n, g.path),
      observed_state: stateFor(module, "property-group", state),
      ...(isSampled ? {} : { children_count: itemKids(g.n).length }),
      ref: ref(g.path),
      confidence: fromL01 ? (isOrdinalKey(fromL01) ? "low" : "high") : (gid.confidence ?? "high"),
      ...(gridNotes.length ? { unverified: gridNotes } : {}),
    };
    out.push(gridLine);
    const rowsOf = (
      items: UiaNode[],
      basePath: string,
      prefix: string[],
      parent: LiveObservation["parent_key"],
      /** The labels from the grid to this level; null below an unnamed item (no label path). */
      labels: string[] | null,
    ): void => {
      let unnamed = 0;
      items.forEach((r, i) => {
        if (!isItem(r)) return;
        const p = `${basePath}/${i}`;
        const name = (r.name ?? "").trim();
        const seg = name ? r.name! : `@${r.className || "TreeItem"}.${++unnamed}`;
        const itemLabels = labels && name ? [...labels, r.name!] : null;
        const expandable = isExpandable(r);
        const kind = expandable ? "property-group" : "property";
        const key: LiveKey = adopted(p, kind) ?? { path: [...prefix, seg] };
        const kids = itemKids(r);
        const notes: string[] = [];
        if (!name) notes.push("no accessible name; ordinal identity");
        if (expandable && kids.length === 0) notes.push(FLAT_CATEGORY_NOTE);
        if (!expandable && name && !attrs.has(matchName(name))) notes.push(NO_E15_MATCH);
        const line: LiveObservation = {
          dim: "ui",
          kind,
          module,
          key,
          parent_key: parent,
          origin: "vanilla",
          ...(name ? { label: normalizeLabel(r.name!), label_raw: r.name! } : {}),
          locator: itemLabels && g.n.automationId ? itemLoc(g.n, r, itemLabels) : loc(r, p),
          observed_state: stateFor(module, kind, state),
          ...(expandable && kids.length > 0 && !isSampled ? { children_count: kids.length } : {}),
          ...(!expandable ? { children_count: 0 } : {}),
          ref: ref(p),
          confidence: name ? "high" : "low",
          ...(notes.length ? { unverified: notes } : {}),
        };
        out.push(line);
        if (r.children?.length)
          rowsOf(
            r.children,
            p,
            chainOf(key, prefix),
            {
              dim: "ui",
              kind: line.kind,
              module,
              key,
            },
            itemLabels,
          );
      });
    };
    const rowPrefix = fromL01 ? chainOf(fromL01, []) : [...(dockLabel as string[]), gridSeg];
    rowsOf(rows, g.path, rowPrefix, gridKey, []);
  });
  return out;
}

/** The property-editor lines of every E16 editor that has a popup (D16c). */
export function editorLines(
  e16: ReadonlyArray<Record<string, unknown>>,
  sha: string,
): LiveObservation[] {
  const popups = e16.filter((l) => l.kind === "dialog");
  const out: LiveObservation[] = [];
  for (const p of popups) {
    const parent = p.parent_key as { kind?: string; key?: { path?: string[] } } | null;
    const path = parent?.key?.path;
    if (parent?.kind !== "property-editor" || !path) continue;
    const label = path[path.length - 1];
    out.push({
      dim: "ui",
      kind: "property-editor",
      module: "Shared",
      key: { path: [...path] },
      parent_key: null,
      origin: "vanilla",
      label: normalizeLabel(label),
      label_raw: label,
      observed_state: {},
      modal: "opens",
      ref: `artifact:${sha}#e16/${path.join("/")}`,
      confidence: "medium",
      unverified: [DEFERRED_POPUP],
    });
  }
  return out;
}

/** Row names of the walk's property lines against the describe rows. */
export function crossCheck(
  props: readonly LiveObservation[],
  rows: readonly DescribeRow[],
): { gridOnly: string[]; describeOnly: string[]; both: string[] } {
  const g = new Map<string, string>();
  for (const l of props)
    if (l.kind === "property" && l.label_raw) g.set(matchName(l.label_raw), l.label_raw);
  const d = new Map<string, string>();
  for (const r of rows) {
    const n = r.name ?? r.path ?? "";
    if (n) d.set(matchName(n), n);
  }
  return {
    both: [...g.keys()]
      .filter((k) => d.has(k))
      .map((k) => g.get(k)!)
      .sort(),
    gridOnly: [...g.keys()]
      .filter((k) => !d.has(k))
      .map((k) => g.get(k)!)
      .sort(),
    describeOnly: [...d.keys()]
      .filter((k) => !g.has(k))
      .map((k) => d.get(k)!)
      .sort(),
  };
}

// ── Popup editors (C2 (c)) ───────────────────────────────────────────────────

/** Where a popup editor is reached: a property whose attribute names the editor as its uiwidget. */
export interface PopupHost {
  /** The E16 UIWidgets key of the editor (`UIWidgets/<editor>`). */
  editor: string;
  /** The vanilla prefab to place in the throwaway world and select. */
  prefab: string;
  hostClass: string;
  attribute: string;
  /** The attribute's `category:` (the grid category the row sits under), when it names one. */
  category?: string;
  /** The facts the host rests on. */
  evidence: string[];
  /** Other hosts the same files name, in case the first is not reachable. */
  alternatives: string[];
}

/**
 * The settle check of C2 (c) (DEC-042 rules the Particle Editor out): the 1.9.0.42 E15 file names
 * 13 attributes with `UIWidgets.GradientDialog`, all ScenarioFramework classes, none Particle. The
 * one on an entity class of its own prefab is SCR_ScenarioFrameworkLogicCounter.m_iCountTo
 * (category Counter); E10 1.9.0.42 reads that class as the root of LogicCounter.et.
 */
export const POPUP_HOSTS: Readonly<Record<string, PopupHost>> = {
  GradientDialog: {
    editor: "GradientDialog",
    prefab: "Prefabs/Systems/ScenarioFramework/Components/Logic/LogicCounter.et",
    hostClass: "SCR_ScenarioFrameworkLogicCounter",
    attribute: "m_iCountTo",
    category: "Counter",
    evidence: [
      "E15 1.9.0.42 api:SCR_ScenarioFrameworkLogicCounter/attribute m_iCountTo, pak:scripts/Game/ScenarioFramework/Components/SCR_ScenarioFrameworkLogic.c#L118 (UIWidgets.GradientDialog)",
      "E10 1.9.0.42 schema-class SCR_ScenarioFrameworkLogicCounter, pak:Prefabs/Systems/ScenarioFramework/Components/Logic/LogicCounter.et#L1",
    ],
    alternatives: [
      "SCR_ScenarioFrameworkLayerBase.m_iRandomPercent (category Children), a component of Prefabs/Systems/ScenarioFramework/Components/Layer.et (E10 1.9.0.42 Layer.et#L4; E15 SCR_ScenarioFrameworkLayerBase.c#L27)",
    ],
  },
};

/** The World Editor's Object Properties grid (L06 1.9.0.42 observation `#entityPropGrid`). */
export const ENTITY_GRID_ID =
  "Arma4WorkbenchApp.worldEditorMain.entityPropDock.entityPropDockContents.propsSplitter.layoutWidget1.entityPropGrid";
/** How long a scripted Invoke's popup may take to appear. */
export const POPUP_APPEAR_MS = 15_000;
/** How long the step waits for the main session's hand open. */
export const MAIN_OPEN_WAIT_MS = 600_000;
/** The popup must be gone this long after a scripted Cancel. */
export const POPUP_GONE_MS = 5_000;
export const POLL_MS = 1_000;
/** The popup walk's bounds (L04's dialog walk). */
export const POPUP_BOUNDS: WalkBounds = { ...DEFAULT_BOUNDS };

export interface PopupOptions {
  /** A key of POPUP_HOSTS. */
  editor: string;
  /** The popup's window title, exact (read when it was first opened by hand). */
  title: string;
  /** The host row's labels from the grid down (`--popup-item "Counter>m_iCountTo"`). */
  itemPath?: string[];
  /**
   * The exact accessible name of the row's editor-opening Button (`--popup-button`, read when the
   * editor was first opened by hand). A scripted Invoke needs it: it is the last segment of the
   * planned invoke path, so checkPlan's path deny check covers the button actually pressed, and
   * INVOKE_PS invokes only a button of exactly this name (R-C2 finding 2).
   */
  button?: string;
}

export function popupStepId(editor: string): string {
  return `p4-l06-popup-${editor.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;
}

const escapeRe = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * The scripted Invoke: the target path is the host row's labels plus the button's name, so the
 * plan's deny check (dry-run.ts, invoke: `deniedHit(path)`) sees the label that is pressed. The
 * resolved-node name check does not run under the `unresolved-target` exception.
 */
export function invokeAction(
  editor: string,
  itemPath: readonly string[],
  button: string,
  exception?: string,
) {
  return {
    ...(exception ? { exception } : {}),
    kind: "invoke",
    target: {
      automationId: ENTITY_GRID_ID,
      path: [...itemPath, button],
      window: { className: WINDOW_CLASS },
    },
    dialog: editor,
    role: "open",
  } as PlanAction;
}

export function popupReadAction(title: string): PlanAction {
  return {
    kind: "uia-read",
    target: {
      pid: LANE_RECORDED_PID,
      window: { className: WINDOW_CLASS, titlePattern: `^${escapeRe(title)}$`, allowOwned: true },
    } as unknown as PlanAction["target"],
    readOnly: true,
    view: "raw",
    bounds: { ...POPUP_BOUNDS },
  };
}

export function popupCancelAction(title: string, exception?: string): PlanAction {
  return {
    ...(exception ? { exception } : {}),
    kind: "uia-dialog-cancel",
    target: { pid: LANE_RECORDED_PID, window: { className: WINDOW_CLASS, title, owned: true } },
    button: "Cancel",
    calls: ["Invoke"],
  };
}

/** This script's dry_run exception lifting `rule` (and, for a Cancel, naming the title), or undefined. */
export function popupExceptionId(
  policy: CensusPolicy,
  rule: "unresolved-target" | "uia-dialog-cancel-not-allow-listed",
  title?: string,
): string | undefined {
  return (policy.dry_run?.exceptions ?? []).find(
    (e) =>
      e.script === SCRIPT &&
      e.allows === rule &&
      e.target?.windowClassMatches === WINDOW_CLASS &&
      (title === undefined || e.target?.titleMatches === title),
  )?.id;
}

/** How the popup is opened and closed under this policy: by script only where policy lets it. */
export function popupRoute(
  policy: CensusPolicy,
  o: PopupOptions,
): { invokeEx?: string; cancelEx?: string } {
  const inv =
    o.itemPath?.length && o.button?.trim()
      ? popupExceptionId(policy, "unresolved-target")
      : undefined;
  const invokeOk =
    inv !== undefined &&
    checkPlan([invokeAction(o.editor, o.itemPath!, o.button!, inv)], policy, { script: SCRIPT }).ok;
  const can = popupExceptionId(policy, "uia-dialog-cancel-not-allow-listed", o.title);
  const cancelOk =
    can !== undefined &&
    checkPlan([popupCancelAction(o.title, can)], policy, { script: SCRIPT }).ok;
  return { ...(invokeOk ? { invokeEx: inv } : {}), ...(cancelOk ? { cancelEx: can } : {}) };
}

export const DROPPED_KIND_NOTE =
  "children of kinds L06 does not register were read but not emitted";

/**
 * The lines of one popup walk: the property-editor `UIWidgets/<editor>` (children_count 1: the
 * popup), the popup dialog under E16's id `UIWidgets/<editor>/popup`, and its rows in the kinds L06
 * registers (`kinds`; L04's dialog table classifies them). A row whose kind L06 does not register is
 * left out with its subtree, and its parent then claims no children_count.
 */
export function popupLines(i: {
  doc: WalkDoc;
  sha256: string;
  host: PopupHost;
  title: string;
  windowClass?: string;
  kinds: readonly string[];
}): { lines: LiveObservation[]; dropped: number } {
  const raw = dialogLines({
    doc: i.doc as unknown as Parameters<typeof dialogLines>[0]["doc"],
    sha256: i.sha256,
    module: "Shared",
    title: i.title,
    windowClass: i.windowClass,
  });
  const base = ["UIWidgets", i.host.editor, "popup"];
  const editorKey: LiveKey = { path: ["UIWidgets", i.host.editor] };
  const idOf = (kind: string, key: LiveKey): string => `${kind}\u0000${JSON.stringify(key)}`;
  const rootId = raw.length ? idOf(raw[0].kind, raw[0].key) : "";
  const rekey = (key: LiveKey): LiveKey =>
    "path" in key && key.path[0] === i.title ? { path: [...base, ...key.path.slice(1)] } : key;
  const kept = new Set<string>();
  const droppedUnder = new Set<string>();
  let dropped = 0;
  const lines: LiveObservation[] = [];
  raw.forEach((l, idx) => {
    const id = idOf(l.kind, l.key);
    const pid = l.parent_key ? idOf(l.parent_key.kind, l.parent_key.key as LiveKey) : null;
    if (idx > 0 && (!i.kinds.includes(l.kind) || pid === null || !kept.has(pid))) {
      dropped++;
      if (pid) droppedUnder.add(pid);
      return;
    }
    kept.add(id);
    const key = idx === 0 ? { path: base } : rekey(l.key);
    const parent_key =
      idx === 0
        ? { dim: "ui", kind: "property-editor", module: "Shared", key: editorKey }
        : {
            ...l.parent_key!,
            key: pid === rootId ? { path: base } : rekey(l.parent_key!.key as LiveKey),
          };
    lines.push({ ...l, key, parent_key } as LiveObservation);
  });
  // A parent that lost a child line claims no count (the count must equal the emitted children).
  for (const l of raw) {
    if (!droppedUnder.has(idOf(l.kind, l.key))) continue;
    const line = lines.find((x) => x.ref === l.ref && x.kind === l.kind);
    if (!line) continue;
    delete line.children_count;
    line.unverified = [...(line.unverified ?? []), DROPPED_KIND_NOTE];
  }
  const editor: LiveObservation = {
    dim: "ui",
    kind: "property-editor",
    module: "Shared",
    key: editorKey,
    parent_key: null,
    origin: "vanilla",
    label: normalizeLabel(i.host.editor),
    label_raw: i.host.editor,
    observed_state: {},
    modal: "opens",
    children_count: 1,
    ref: `artifact:${i.sha256}#n/0`,
    confidence: "medium",
    unverified: [
      `opened from ${i.host.hostClass}.${i.host.attribute} (${i.host.prefab}), whose uiwidget is UIWidgets.${i.host.editor} (E15); the popup is the window that row opened`,
    ],
  };
  return { lines: [editor, ...lines], dropped };
}

// ── Plan ─────────────────────────────────────────────────────────────────────

export function readAction(module: string = "WorldEditor"): PlanAction {
  const w = windowOf(module) ?? { className: WINDOW_CLASS, titlePattern: TITLE_PATTERN };
  return {
    kind: "uia-read",
    target: {
      pid: "lane-recorded",
      window: { className: w.className, titlePattern: w.titlePattern, allowOwned: false },
    } as unknown as PlanAction["target"],
    readOnly: true,
    view: "control",
    bounds: { ...boundsOf(module) },
  };
}

export function describeAction(module: string = "WorldEditor"): PlanAction {
  return {
    kind: "net-call",
    target: { apiFunc: CONTAINER_HANDLER },
    params: {
      action: "describe",
      target: containerTarget(module) ?? "open:WorldEditor",
      mode: "page",
      fields: "path,name,type",
    },
  };
}

// ── Steps ────────────────────────────────────────────────────────────────────

function runFile(ctx: WalkerStepContext, suffix: string): string {
  return join(
    ctx.opts.runDir,
    `${ENUMERATOR}-${ctx.opts.module}-${stateTag(ctx.opts.state)}-${suffix}`,
  );
}

const sha256 = (t: string | Buffer): string => createHash("sha256").update(t).digest("hex");

function parseLines(text: string | null): LiveObservation[] {
  const out: LiveObservation[] = [];
  for (const l of (text ?? "").split(/\r?\n/)) {
    if (!l.trim()) continue;
    try {
      out.push(JSON.parse(l) as LiveObservation);
    } catch {
      /* a broken line is normalise's to reject */
    }
  }
  return out;
}

function gridsStep(k: L06Kernels, module: string): WalkerStep {
  const we = module === "WorldEditor";
  const bounds = boundsOf(module);
  return {
    id: "p4-l06-grids-walk",
    title: we
      ? "passive read of the World Editor window; grid rows to property-group and property lines"
      : `passive read of the ${module} window (or L01's walk file); grid rows to property-group and property lines`,
    risk: "read-only",
    timeout_ms: bounds.budgetMs + 30_000,
    expected: we
      ? "edit/none: the grids with 0 rows; edit/entity: the Object Properties rows [unverified: row shape]"
      : `the ${module} property grids and their visible rows; L01's keys for the nodes L01 emitted`,
    kill_criterion: "any new window (STOP), a dialog-like window (HANDOFF), the walker timing out",
    side_effects: [],
    rollback: "none needed (passive read)",
    plan: () => [readAction(module)],
    run: async (ctx) => {
      const l01Path = l01WalkPath(ctx.opts.runDir, module, ctx.opts.state);
      // The World Editor keeps its own control-view walk (its rows' ids are settled on it).
      const l01Text = we ? null : k.readText(l01Path);
      let w: Artifact & { doc: WalkDoc };
      let adopt: Map<string, AdoptedKey> | undefined;
      let source: string;
      if (l01Text) {
        w = { path: l01Path, sha256: sha256(l01Text), doc: JSON.parse(l01Text) as WalkDoc };
        const l01Obs = obsFilePath(ctx.opts.runDir, "L01", module, ctx.opts.state);
        adopt = l01KeysByRef(parseLines(k.readText(l01Obs)), w.sha256);
        source = `L01's walk file, nothing sent; ${adopt.size} L01 key(s) on it`;
      } else {
        w = await ctx.call("uia-read", () => k.walk(ctx));
        source = "own walk";
      }
      if (!w.doc?.tree) return { status: "fail", summary: `no walk tree (${source})` };
      const attrs = new Set(k.e15Attrs().map(matchName));
      const lines = gridLines(
        w.doc,
        w.sha256,
        module,
        ctx.opts.state,
        attrs,
        bounds.rowSample,
        adopt,
      );
      ctx.emit(lines);
      const grids = lines.filter((l) => l.parent_key?.kind === "dock" || l.parent_key === null);
      const sampled = lines.filter((l) =>
        l.unverified?.some((u) => u.startsWith(DEFERRED_SAMPLED)),
      );
      return {
        status: "observed",
        summary: `${grids.length} grid(s), ${lines.length} line(s), ${sampled.length} sampled; ${source}`,
        artifacts: [{ path: w.path, sha256: w.sha256 }],
      };
    },
  };
}

function containerStep(k: L06Kernels, module: string, target: string): WalkerStep {
  return {
    id: "p4-l06-container-check",
    title: `wb_container describe ${target}; compare its row names with the grid rows`,
    risk: "read-only",
    timeout_ms: 60_000,
    expected:
      module === "WorldEditor"
        ? "[unverified] which container open:WorldEditor describes while an entity is selected"
        : `[unverified] open:ResourceManager describes GetContainer(0) of the Resource Manager module, which may be another open tab's resource (only an editor that holds a container exposes one, P-W2-14; the rewalk leaves tabs open), not necessarily the ${module} tab's`,
    kill_criterion: "any new window (STOP); the NET call unanswered in 30 s (no retry)",
    side_effects: ["the handler's full dump written under <artifacts>/container/"],
    rollback: "none needed (read; the dump lies in the artifacts folder)",
    plan: () => [describeAction(module)],
    run: async (ctx) => {
      const d = await ctx.call(`net-call EMCP_WB_Container describe ${target}`, () =>
        k.describe(ctx),
      );
      const props = parseLines(k.readText(ctx.obsPath));
      const cc = d.ok ? crossCheck(props, d.rows) : null;
      const out = runFile(ctx, "crosscheck.json");
      const sha = k.writeArtifact(
        out,
        JSON.stringify(
          {
            describe: {
              target,
              path: d.path,
              sha256: d.sha256,
              ok: d.ok,
              message: d.message ?? null,
              rootClass: d.rootClass ?? null,
            },
            ...(module === "WorldEditor" ? {} : { caveat: RM_CONTAINER_CAVEAT }),
            crossCheck: cc,
          },
          null,
          1,
        ) + "\n",
      );
      return {
        status: d.ok ? "observed" : "fail",
        summary: cc
          ? `both ${cc.both.length}, grid only ${cc.gridOnly.length}, describe only ${cc.describeOnly.length}`
          : `describe failed: ${d.message ?? "no message"}`,
        artifacts: [
          { path: d.path, sha256: d.sha256 },
          { path: out, sha256: sha },
        ],
      };
    },
  };
}

function editorsStep(k: L06Kernels): WalkerStep {
  return {
    id: "p4-l06-editors-deferred",
    title: "E16 UIWidgets popups as deferred property-editor rows (no popup opened)",
    risk: "read-only",
    timeout_ms: 10_000,
    // The committed P4-1/P4-5 queues carry this text; the count now follows the census build's E16.
    expected: "one property-editor line per E16 popup (6 in 1.8.0.13)",
    kill_criterion: "any new window (STOP)",
    side_effects: [],
    rollback: "none needed (no Workbench call)",
    plan: () => [],
    run: async (ctx) => {
      const e = k.e16();
      const lines = editorLines(e.lines, e.sha256);
      ctx.emit(lines);
      return {
        status: "observed",
        summary: `${lines.length} property-editor line(s) deferred (${DEFERRED_POPUP})`,
      };
    },
  };
}

function findPopup(ws: readonly WindowInfo[], pid: number, title: string): WindowInfo | null {
  const t = title.toLowerCase();
  return ws.find((w) => w.pid === pid && w.owner !== 0 && w.title.toLowerCase() === t) ?? null;
}

async function waitFor<T>(
  ctx: WalkerStepContext,
  k: PopupKernel,
  ms: number,
  probe: (ws: WindowInfo[]) => T | null,
): Promise<T | null> {
  const end = Date.now() + ms;
  for (;;) {
    const ws = await ctx.call("windows", () => k.windows());
    const v = probe(ws);
    if (v !== null) return v;
    if (Date.now() >= end) return null;
    await ctx.sleep(POLL_MS);
  }
}

function popupStep(k: L06Kernels, o: PopupOptions, policy: CensusPolicy): WalkerStep {
  const host = POPUP_HOSTS[o.editor];
  const id = popupStepId(o.editor);
  if (!host)
    return {
      id,
      title: `popup ${o.editor} BLOCKED: no host in POPUP_HOSTS`,
      risk: "read-only",
      timeout_ms: 10_000,
      expected: "nothing: refused",
      kill_criterion: "any new window (STOP)",
      side_effects: [],
      rollback: "none needed",
      plan: () => [],
      run: async () => {
        throw new StopBattery("stopped", `${o.editor} has no host in POPUP_HOSTS: nothing sent`);
      },
    };
  const route = popupRoute(policy, o);
  const scriptedOpen = route.invokeEx !== undefined;
  const scriptedCancel = route.cancelEx !== undefined;
  const row = [host.category, host.attribute].filter(Boolean).join(" > ");
  return {
    id,
    title: `${scriptedOpen ? `Invoke the button "${o.button}" of ${o.itemPath!.join(" > ")}` : `wait for the main session to open the ${o.editor} editor of ${row} by hand`}, walk "${o.title}", ${scriptedCancel ? "scripted Cancel" : "HANDOFF for the main session's Cancel"}`,
    risk: "reversible",
    timeout_ms: (scriptedOpen ? POPUP_APPEAR_MS : MAIN_OPEN_WAIT_MS) + 120_000 + POPUP_GONE_MS,
    expected: `"${o.title}" opens owned and is walked; lines under ui:Shared/dialog/UIWidgets/${o.editor}/popup`,
    kill_criterion:
      "any other new window (STOP), any other dialog (HANDOFF), the popup not appearing (STOP), the popup up 5 s after Cancel (HANDOFF)",
    side_effects: [`the ${o.editor} popup opens and is cancelled; nothing is applied`],
    rollback: `the main session presses Cancel on "${o.title}"; nothing was committed`,
    expectsDialogs: [{ title: o.title, owned: true, className: WINDOW_CLASS }],
    plan: () => [
      ...(scriptedOpen ? [invokeAction(o.editor, o.itemPath!, o.button!, route.invokeEx)] : []),
      popupReadAction(o.title),
      ...(scriptedCancel ? [popupCancelAction(o.title, route.cancelEx)] : []),
    ],
    run: async (ctx) => {
      const pk = k.popup?.(ctx.port);
      if (!pk) throw new StopBattery("stopped", "no popup kernel: nothing sent");
      const ws0 = await ctx.call("windows", () => pk.windows());
      const baseline = new Set(ws0.filter((x) => x.pid === ctx.pid).map((x) => x.hwnd));
      let invoked: Promise<{ invoked: boolean; detail: string }> | null = null;
      if (scriptedOpen) {
        const we = new RegExp(TITLE_PATTERN);
        const main = ws0.find(
          (w) =>
            w.pid === ctx.pid && w.owner === 0 && w.className === WINDOW_CLASS && we.test(w.title),
        );
        if (!main)
          throw new StopBattery("stopped", "no World Editor window of the pid: nothing invoked");
        // Not awaited: the Invoke of a button that opens a modal may hold the call (L04's open).
        invoked = ctx.call("invoke", () =>
          pk.invoke({
            pid: ctx.pid,
            hwnd: main.hwnd,
            gridAutomationId: ENTITY_GRID_ID,
            itemPath: o.itemPath!,
            button: o.button!,
          }),
        );
        invoked.catch(() => undefined);
      } else
        ctx.log(
          `MAIN: select the ${host.hostClass} entity (${host.prefab}) and open the ${o.editor} editor of ${row} in Object Properties; the step waits up to ${MAIN_OPEN_WAIT_MS / 1000} s for "${o.title}"`,
        );
      const w = await waitFor(ctx, pk, scriptedOpen ? POPUP_APPEAR_MS : MAIN_OPEN_WAIT_MS, (ws) =>
        findPopup(ws, ctx.pid, o.title),
      );
      if (!w) {
        const r = invoked
          ? await Promise.race([invoked, ctx.sleep(1_000).then(() => null)]).catch(() => null)
          : null;
        throw new StopBattery(
          "stopped",
          `"${o.title}" did not appear${r ? ` (invoke: ${r.detail})` : ""}: nothing more sent`,
        );
      }
      const out = join(ctx.opts.runDir, `${id}-walk.json`);
      const titlePattern = `^${escapeRe(w.title)}$`;
      const r = await ctx.call("uia-read", () =>
        pk.walkOwned(
          { pid: ctx.pid, hwnd: w.hwnd, className: w.className, titlePattern, lane: ctx.lane },
          out,
        ),
      );
      const pl = popupLines({
        doc: r.doc,
        sha256: r.sha256,
        host,
        title: o.title,
        windowClass: w.className,
        kinds: registeredKinds()[ENUMERATOR] ?? [],
      });
      ctx.emit(pl.lines);
      const walked = `${pl.lines.length} line(s), ${pl.dropped} row(s) of kinds L06 does not register left out`;
      if (!scriptedCancel) {
        // The planned end is the main session's Cancel: the walk was good, so its lines are kept.
        ctx.commit();
        throw new StopBattery(
          "handoff",
          `walked "${o.title}" (${walked}, ${r.path}); MAIN: press Cancel on "${o.title}", then resume with --from the next step`,
        );
      }
      // Before the one Invoke on Cancel: a window that appeared since the open cuts the step.
      const now = await ctx.call("windows", () => pk.windows());
      const added = now.filter(
        (x) => x.pid === ctx.pid && !baseline.has(x.hwnd) && x.hwnd !== w.hwnd,
      );
      const v = windowVerdict(
        { added, disabled: now.filter((x) => x.pid === ctx.pid && x.enabled === false) },
        undefined,
      );
      if (v) throw new StopBattery(v.kind, `before Cancel: ${v.message}`);
      const c = await ctx.call("uia-dialog-cancel", () =>
        pk.cancel({ pid: ctx.pid, hwnd: w.hwnd }),
      );
      if (!c.invoked)
        throw new StopBattery(
          "handoff",
          `Cancel was not pressed on "${o.title}" (${c.detail}): MAIN closes it with Cancel by hand`,
        );
      const gone = await waitFor(ctx, pk, POPUP_GONE_MS, (ws) =>
        ws.some((x) => x.hwnd === w.hwnd) ? null : true,
      );
      if (!gone)
        throw new StopBattery(
          "handoff",
          `"${o.title}" is still up ${POPUP_GONE_MS} ms after Cancel: MAIN closes it by hand`,
        );
      return {
        status: "pass",
        summary: `${walked}; Cancel closed "${o.title}"`,
        artifacts: [{ path: r.path, sha256: r.sha256 }],
      };
    },
  };
}

export interface L06Options {
  /** The popup step (`--popup-title`); absent, no popup step is planned. */
  popup?: PopupOptions;
  /** The policy the popup route reads (default: data/census/policy.json). */
  policy?: () => CensusPolicy;
}

/** The steps of one module: none for a module L06 reads no window of. */
export function l06Steps(k: L06Kernels, module: string, o: L06Options = {}): WalkerStep[] {
  if (!windowOf(module)) return [];
  const steps = [gridsStep(k, module)];
  const target = containerTarget(module);
  if (target) steps.push(containerStep(k, module, target));
  if (module === "WorldEditor") {
    steps.push(editorsStep(k));
    if (o.popup) steps.push(popupStep(k, o.popup, (o.policy ?? loadPolicy)()));
  }
  return steps;
}

export function makeDef(k: L06Kernels, o: L06Options = {}): WalkerDef {
  return {
    enumerator: ENUMERATOR,
    script: SCRIPT,
    session: "P4-1",
    defaultModule: "WorldEditor",
    steps: ({ module }) => l06Steps(k, module, o),
  };
}

// ── Real kernels ─────────────────────────────────────────────────────────────

/** The census build's static file of an enumerator (data/census/current-build.json's tag). */
function censusFile(enumerator: string): string {
  const { tag } = JSON.parse(
    readFileSync(join(REPO_ROOT, "data", "census", "current-build.json"), "utf-8"),
  ) as { tag: string };
  return join(REPO_ROOT, "data", "census", "observations", enumerator, `${tag}.jsonl`);
}

function jsonl(path: string): Array<Record<string, unknown>> {
  return readFileSync(path, "utf-8")
    .split("\n")
    .filter(Boolean)
    .map((l) => JSON.parse(l) as Record<string, unknown>)
    .filter((l) => l.$header === undefined);
}

/**
 * One UIA Invoke on the only Button inside the grid row the label path names. Every level must
 * match exactly one TreeItem by its exact name; the grid must be the one Tree or Table with that
 * automation id (its items share the id, L01 1.9.0.42), and the row's one Button must be named
 * exactly L06_BUTTON (the `--popup-button` the plan's deny check saw). Anything else invokes nothing.
 */
const INVOKE_PS = String.raw`
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes
$A = [System.Windows.Automation.AutomationElement]
$S = [System.Windows.Automation.TreeScope]
$CT = [System.Windows.Automation.ControlType]
function Out($ok, $d) { @{ invoked = $ok; detail = $d } | ConvertTo-Json -Compress; exit 0 }
$el = $A::FromHandle([IntPtr][long]$env:L06_HWND)
if ($el.Current.ProcessId -ne [int]$env:L06_PID) { Out $false 'window of another process' }
$byId = New-Object System.Windows.Automation.PropertyCondition($A::AutomationIdProperty, $env:L06_GRID)
$grids = @($el.FindAll($S::Descendants, $byId) | Where-Object { $_.Current.ControlType -eq $CT::Tree -or $_.Current.ControlType -eq $CT::Table })
if ($grids.Count -ne 1) { Out $false ("" + $grids.Count + " grids with that automation id") }
$cur = $grids[0]
foreach ($label in @($env:L06_PATH | ConvertFrom-Json)) {
  $c = New-Object System.Windows.Automation.AndCondition(
    (New-Object System.Windows.Automation.PropertyCondition($A::ControlTypeProperty, $CT::TreeItem)),
    (New-Object System.Windows.Automation.PropertyCondition($A::NameProperty, [string]$label)))
  $hits = $cur.FindAll($S::Descendants, $c)
  if ($hits.Count -ne 1) { Out $false ("" + $hits.Count + " rows named '" + $label + "'") }
  $cur = $hits[0]
}
$bc = New-Object System.Windows.Automation.PropertyCondition($A::ControlTypeProperty, $CT::Button)
$b = $cur.FindAll($S::Descendants, $bc)
if ($b.Count -ne 1) { Out $false ("" + $b.Count + " buttons in the row") }
$name = $b[0].Current.Name
if (-not $env:L06_BUTTON -or $name -cne $env:L06_BUTTON) { Out $false ("the row's button is '" + $name + "', not '" + $env:L06_BUTTON + "': nothing invoked") }
$p =$b[0].GetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern)
$p.Invoke()
Out $true ("Invoke sent to the row's button '" + $name + "'")
`;

/** The popup kernel: L04's window list, owned walk and Cancel, and the row Invoke above. */
export function realPopupKernel(port: number): PopupKernel {
  const l04 = l04RealKernel(port);
  return {
    windows: () => l04.windows(),
    walkOwned: async (t, out) => {
      const r = await l04.walk(t, out);
      return { doc: r.doc as unknown as WalkDoc, path: r.path, sha256: r.sha256 };
    },
    cancel: (t) => l04.cancel(t),
    invoke: async (t) => {
      const r = await runPowerShell(INVOKE_PS, {
        timeoutMs: 15_000,
        env: {
          L06_HWND: String(t.hwnd),
          L06_PID: String(t.pid),
          L06_GRID: t.gridAutomationId,
          L06_PATH: JSON.stringify(t.itemPath),
          L06_BUTTON: t.button,
        },
      });
      if (!r.ok) return { invoked: false, detail: `invoke script failed: ${r.error}` };
      const last = r.stdout.trim().split(/\r?\n/).pop() ?? "";
      try {
        return JSON.parse(last) as { invoked: boolean; detail: string };
      } catch {
        return { invoked: false, detail: "invoke script gave no JSON" };
      }
    },
  };
}

/** The live kernels; walk.ts takes the step's lane (`ctx.lane`). */
export function realKernels(): L06Kernels {
  const writeArtifact = (p: string, t: string): string => {
    mkdirSync(dirname(p), { recursive: true });
    writeFileSync(p, t, { encoding: "utf-8", flag: "wx" });
    return sha256(t);
  };
  return {
    walk: async (ctx) => {
      if (!ctx.lane.id) throw new Error("the walk needs the lane id (--id)");
      const win = windowOf(ctx.opts.module);
      if (!win) throw new Error(`L06 reads no window of ${ctx.opts.module}`);
      const out = runFile(ctx, "walk.json");
      const tsx = pathToFileURL(createRequire(import.meta.url).resolve("tsx")).href;
      const flags = Object.entries(boundsOf(ctx.opts.module)).flatMap(([key, v]) => [
        `--${key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`,
        String(v),
      ]);
      const args = [
        "--import",
        tsx,
        join(REPO_ROOT, "tools", "uia", "walk.ts"),
        "--pid",
        String(ctx.pid),
        "--class",
        win.className,
        "--title-pattern",
        win.titlePattern,
        "--view",
        "control",
        "--label",
        "l06-grids",
        "--out",
        out,
        ...laneArgv(ctx.lane),
        ...flags,
        "--really",
      ];
      const stdout = await new Promise<string>((res, rej) => {
        const c = spawn(process.execPath, args, { cwd: REPO_ROOT, windowsHide: true });
        let buf = "";
        c.stdout.on("data", (b) => (buf += String(b)));
        const kill = () => c.kill();
        ctx.signal.addEventListener("abort", kill);
        c.on("error", rej);
        c.on("close", (code) => {
          ctx.signal.removeEventListener("abort", kill);
          if (code === 0) res(buf);
          else rej(new Error(`walk.ts exited ${code}`));
        });
      });
      const last = stdout.trim().split(/\r?\n/).pop() ?? "";
      const s = JSON.parse(last) as { sha256: string | null };
      if (!existsSync(out) || !s.sha256) throw new Error("walk.ts wrote no document");
      return {
        path: out,
        sha256: s.sha256,
        doc: JSON.parse(readFileSync(out, "utf-8")) as WalkDoc,
      };
    },
    describe: async (ctx) => {
      const target = containerTarget(ctx.opts.module);
      if (!target) throw new Error(`${ctx.opts.module} has no container target`);
      const [{ loadConfig }, { WorkbenchClient }, { runContainer }] = await Promise.all([
        import("../../../src/config.js"),
        import("../../../src/workbench/client.js"),
        import("../../../src/tools/wb-container.js"),
      ]);
      const client = new WorkbenchClient("127.0.0.1", loadConfig().workbenchPort);
      const r = await runContainer(client, {
        action: "describe",
        target,
        mode: "page",
        fields: "path,name,type",
      });
      const out = runFile(ctx, "describe.json");
      const sha = writeArtifact(out, JSON.stringify(r, null, 1) + "\n");
      const rb = r.ok ? (r.readback as { rows?: DescribeRow[]; rootClass?: string }) : {};
      const rows = (rb.rows ?? []) as DescribeRow[];
      return {
        path: out,
        sha256: sha,
        ok: r.ok,
        rows,
        ...(rb.rootClass ? { rootClass: rb.rootClass } : {}),
        ...(r.ok ? {} : { message: r.message }),
      };
    },
    readText: (p) => (existsSync(p) ? readFileSync(p, "utf-8") : null),
    writeArtifact,
    // The census build's E15 and E16 (DEC-113 item 7: nothing carried from an older build).
    e15Attrs: () =>
      jsonl(censusFile("E15"))
        .map((l) => (l.key as { attr?: string } | undefined)?.attr)
        .filter((a): a is string => typeof a === "string"),
    e16: () => {
      const f = censusFile("E16");
      return { lines: jsonl(f), sha256: sha256(readFileSync(f)) };
    },
    popup: (port) => realPopupKernel(port),
  };
}

// ── CLI ──────────────────────────────────────────────────────────────────────

/**
 * L06's own flags, taken out before common.ts parses the rest (its flag list is fixed):
 * `--popup-title <t>` adds the popup step, `--popup-item "A>B"` names the host row for a scripted
 * Invoke and `--popup-button <name>` the exact name of the row's opener Button (both or neither),
 * `--popup-editor <E>` a POPUP_HOSTS key (default GradientDialog). A string is the problem.
 */
export function splitL06Flags(
  argv: readonly string[],
): { rest: string[]; popup?: PopupOptions } | string {
  const rest: string[] = [];
  const v: Record<string, string> = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (
      a === "--popup-title" ||
      a === "--popup-item" ||
      a === "--popup-editor" ||
      a === "--popup-button"
    ) {
      const val = argv[i + 1];
      if (val === undefined || val.startsWith("--")) return `${a} needs a value`;
      v[a] = val;
      i++;
    } else rest.push(a);
  }
  if (!v["--popup-title"]) {
    if (v["--popup-item"] || v["--popup-editor"] || v["--popup-button"])
      return "--popup-item, --popup-button and --popup-editor go with --popup-title";
    return { rest };
  }
  if (!v["--popup-item"] !== !v["--popup-button"])
    return "--popup-item and --popup-button go together (the scripted Invoke needs both)";
  const editor = v["--popup-editor"] ?? "GradientDialog";
  if (!POPUP_HOSTS[editor])
    return `--popup-editor ${editor} is not one of ${Object.keys(POPUP_HOSTS).join(", ")}`;
  const itemPath = v["--popup-item"]
    ?.split(">")
    .map((s) => s.trim())
    .filter(Boolean);
  return {
    rest,
    popup: {
      editor,
      title: v["--popup-title"],
      ...(itemPath?.length ? { itemPath } : {}),
      ...(v["--popup-button"] ? { button: v["--popup-button"] } : {}),
    },
  };
}

if (isMainModule(import.meta.url)) {
  const s = splitL06Flags(process.argv.slice(2));
  if (typeof s === "string") {
    console.log(s);
    process.exit(EXIT.usage);
  }
  runWalker(makeDef(realKernels(), { popup: s.popup }), s.rest).then((c) => process.exit(c));
}
