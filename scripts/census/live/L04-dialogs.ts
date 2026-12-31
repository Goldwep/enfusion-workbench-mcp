/**
 * L04, the dialog census (design `docs/v2/design/phase4-live-census.md` sections 2.2, 2.4, D9, D14,
 * 3.1 step 4; owner rulings 1 and 2 of 2026-10-10). One step per dialog:
 *
 *   p4-l04-d14-options   the first step of a sitting: opens Options by its allow-listed opener
 *                        (`execute-action` with `opensDialog: true`, on `live_lane.dialog_openers`),
 *                        walks it with `--allow-owned`, presses its Cancel (`uia-dialog-cancel`, the
 *                        policy exception `p4-d14-options-cancel`) and passes when the window is gone
 *                        within 5 s. The registry comparison of D14 is the owner's and main's.
 *   p4-l04-open-<slug>   one per further path on `live_lane.dialog_openers.paths`: open, walk, then
 *                        Cancel by script only when D14 passed in this run folder and the policy has a
 *                        cancel exception for that dialog; otherwise (and always with `--owner-closes`)
 *                        a HANDOFF after the walk: the owner presses Cancel.
 *   p4-l04-l1-<slug>     Appendix B list 1 (Create World, Create Terrain, Save World As, Pack Project,
 *                        Publish, Login): owner-opened. Runs only with `--owner-done` (the owner's one
 *                        go for the block, ruling 2); the step waits for the owner's click, walks the
 *                        dialog, then hands off for the owner's Cancel. No opener is ever planned.
 *   p4-l04-hand-*        F4 C1, the main session's hand (DEC-113 item 1; runs only with `--main-hand`;
 *                        the script sends nothing, every line carries MAIN_HAND_NOTE):
 *     -options-<page>    one per Options page (File > Options... is off the handler allow list,
 *                        MODAL_HAZARD): main opens Options, clicks the page, creates the step's ready
 *                        marker `<run>/<step>.ready`; the walk's option fields hang off that page's
 *                        tab; main presses Cancel (the step waits CLOSE_WAIT_MS for the window to go);
 *                        on the Shortcuts page a field is a `shortcut` line in E06's key form
 *                        (`[<category>, <action>]`, the category's module; F4-R5);
 *     -dialog-<slug>     `--hand-title <exact title>`: any dialog main opens by hand (e.g. a terrain
 *                        dialog whose opener no row names), walked as above without a page;
 *     -tool-<slug>       WorldEditor: main selects a tool on the throwaway world and creates the ready
 *                        marker; the main window is walked and the tool panel's fields
 *                        (`currentToolPanel`) become option lines under the L01 region;
 *     -rb-<slug>         ResourceManager: main clicks a Resource Browser drop-down; L05's passive
 *                        popup read takes its items as option lines; main presses Esc.
 *   `--module` picks the module of the lines (any census module, the RM sub-editors included).
 *
 * Nothing is typed, no key is sent, no menu leaf is invoked through UIA, no prompt is answered;
 * credential fields are recorded passively (`risk_hint: "credential"`). Observation lines follow
 * design 1.2 and 1.3 through common.ts (`kindOf`, `chooseKey`, `validateLine` via `ctx.emit`).
 *
 *   npx --no tsx scripts/census/live/L04-dialogs.ts [--out <plan.json>] [--outline <file>]
 *       [--owner-closes] [--owner-done]
 *   npx --no tsx scripts/census/live/L04-dialogs.ts --really --id <lane> --sandbox <dir>
 *       --run-dir <dir> --module WorldEditor --allow-owned (--from|--only <step>)
 *       [--owner-closes] [--owner-done] [--main-hand] [--hand-title <exact dialog title>]
 */

import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { checkPlan, LANE_RECORDED_PID, type PlanAction } from "../../live/dry-run.js";
import { DEFAULT_PORT } from "../../live/netcall.js";
import { REPO_ROOT } from "../../live/paths.js";
import { loadPolicy, type CensusPolicy } from "../../live/policy.js";
import { runPowerShell } from "../../live/powershell.js";
import { WINDOWS_SCRIPT, parseWindows, type WindowInfo } from "../../live/s-c-natives.js";
import { DIALOG_COMMIT_BUTTONS } from "../../../src/tools/wb-gui.js";
import { runModule } from "../../../src/tools/wb-module.js";
import { WorkbenchClient } from "../../../src/workbench/client.js";
import { DEFAULT_BOUNDS, type WalkBounds } from "../../../tools/uia/walk.js";
import {
  EDITOR_WINDOW_CLASS,
  EXIT,
  POPUP_WINDOW_CLASS,
  StopBattery,
  chooseKey,
  isMainModule,
  isOptionHost,
  isPropertyGrid,
  kindOf,
  moduleTitle,
  laneArgv,
  normalizeLabel,
  objectNameOf,
  runWalker,
  selectWalkerSteps,
  walkerRecordPath,
  windowVerdict,
  type LiveKind,
  type LiveKey,
  type LiveObservation,
  type RunWalkerOverrides,
  type WalkerDef,
  type WalkerStep,
  type WalkerLane,
  type WalkerStepContext,
} from "./common.js";
import { handPlan, makeRealKernel, moduleTitlePattern } from "./L05-context.js";
import { categoryModule } from "../enumerators/e06-settings-store.js";

export const SCRIPT = "scripts/census/live/L04-dialogs.ts";
export const ENUMERATOR = "L04";
export const D14_STEP = "p4-l04-d14-options";

/** The Options opener (S-F file-menu-owner-2 walk: File > Options...); its WE path is [unverified]. */
export const OPTIONS_OPENER: readonly string[] = ["File", "Options..."];
export const OPTIONS_TITLE = "Options";
/** D14: the window must be gone this long after the Cancel. */
export const D14_GONE_MS = 5_000;
/** How long an opened dialog may take to appear. */
export const DIALOG_APPEAR_MS = 15_000;
/** How long a list 1 step waits for the owner's click. */
export const OWNER_WAIT_MS = 600_000;
/** The window poll inside a step. */
export const POLL_MS = 1_000;
/** The walk's bounds: walk.ts defaults (rowSample 40), allowOwned set. */
export const WALK_BOUNDS: WalkBounds = { ...DEFAULT_BOUNDS };

/**
 * Appendix B list 1 (policy `deny_lists.openers_main_never_invokes`), owner ruling 2. `opener` is
 * the deny-listed label the owner clicks; `title` the expected window title [unverified until the
 * first live run: a different title is a HANDOFF, and main corrects it here].
 */
export const LIST1: ReadonlyArray<{
  slug: string;
  opener: string;
  title: string;
  credential?: boolean;
}> = [
  { slug: "create-world", opener: "New World", title: "Create World" },
  { slug: "create-terrain", opener: "Create Terrain", title: "Create Terrain" },
  { slug: "save-world-as", opener: "Save World As", title: "Save World As" },
  { slug: "pack-project", opener: "Pack Project", title: "Pack Project" },
  { slug: "publish", opener: "Publish Project", title: "Publish", credential: true },
  { slug: "login", opener: "Login", title: "Login", credential: true },
];

// ── F4 C1: main-hand steps (DEC-113 item 1) ──────────────────────────────────

/** Step id prefix of the steps whose surface the main session prepares by hand. */
export const HAND_PREFIX = "p4-l04-hand";
/** How long a hand step waits for the main session's Cancel or Esc after its read. */
export const CLOSE_WAIT_MS = 120_000;
/** Carried in `unverified` by every line of a hand step (the observation schema has no opened_by). */
export const MAIN_HAND_NOTE =
  "opened_by: hand (the main session, DEC-113 item 1); read passively, nothing sent by L04";
/**
 * The Options page list as walked (sf-26 Options walk, `MainOptionsDialog.QListWidget`, 7 items).
 * UIA shows only the page in front (`QStackedWidget`, one child), so one step per page.
 */
export const OPTIONS_PAGES: readonly string[] = [
  "General",
  "World Editor",
  "Animation Editor",
  "Script Editor",
  "Audio Editor",
  "Behavior Editor",
  "Shortcuts",
];
/**
 * World Editor tools whose panel fields are E07 option rows (F4 triage g2 K4). `tool` is the E07
 * name the step asks the main session to select; the lines take the tool dock's live title.
 */
export const WE_TOOLS: ReadonlyArray<{ slug: string; tool: string }> = [
  { slug: "object-brush", tool: "Object Brush Tool" },
  { slug: "shape-area", tool: "Shape Area Tool" },
  { slug: "parallel-shape", tool: "Parallel Shape Tool" },
  { slug: "ground-manipulation", tool: "Ground Manipulation Tool" },
  { slug: "rotate", tool: "Rotate Tool" },
  { slug: "vector", tool: "Vector Tool" },
  { slug: "prefab-management", tool: "Prefab Management Tool" },
  { slug: "coords", tool: "Coords Tool" },
  { slug: "terrain-creation", tool: "Terrain Creation Tool" },
];
/**
 * Resource Browser drop-downs (Resource Manager). `path` is the E07 name of the drop-down (the
 * lines' leading key segments, [unverified]: not read live); `parent` the L01 1.9.0.42 row the
 * items hang under; `click` what the main session clicks.
 */
export const RB_DROPDOWNS: ReadonlyArray<{
  slug: string;
  path: string[];
  parent: { kind: LiveKind; key: LiveKey };
  click: string;
}> = [
  {
    slug: "filters",
    path: ["Resource Browser", "Filters"],
    parent: { kind: "control", key: { object_name: "filterButton" } },
    click: "the Resource Browser filter button (L01 ui:ResourceManager/control/#filterButton)",
  },
  {
    slug: "options",
    path: ["Resource Browser", "Options"],
    parent: { kind: "panel", key: { object_name: "resourceBrowserDockContents" } },
    click:
      "the Resource Browser options drop-down button (L01 names it only as one of @QPushButton.1-3: which one is [unverified])",
  },
];

// ── Walk document (tools/uia/walk.ts, schema emcp-uia-walk/1) ────────────────

export interface WalkNode {
  controlType: string;
  name?: string;
  automationId?: string;
  className?: string;
  childCount?: number;
  gridRowCount?: number;
  legacyDescription?: string;
  /** The UIA patterns walk.ts read (a grid category row offers ExpandCollapse). */
  patterns?: string[];
  children?: WalkNode[];
}

export interface WalkDoc {
  completed?: boolean | null;
  partial?: boolean | null;
  sampling?: { applied?: Array<{ path?: string } | string> };
  target?: { className?: string };
  tree: WalkNode;
}

// ── Kernels (injected by the test; real ones below) ──────────────────────────

export interface L04Kernel {
  /** Every top-level window (s-c-natives WINDOWS_SCRIPT). */
  windows: () => Promise<WindowInfo[]>;
  /** The allow-listed opener through `wb_module action` (an ExecuteAction). */
  open: (module: string, menuPath: readonly string[]) => Promise<unknown>;
  /** walk.ts `--allow-owned --hwnd` on one window of the recorded pid. */
  walk: (
    t: { pid: number; hwnd: number; className: string; titlePattern: string; lane?: WalkerLane },
    outPath: string,
  ) => Promise<{ doc: WalkDoc; path: string; sha256: string }>;
  /** One UIA Invoke on the only Button named exactly "Cancel" in that window. */
  cancel: (t: { pid: number; hwnd: number }) => Promise<{ invoked: boolean; detail: string }>;
  /** A step record of this run folder, or null. */
  readText: (path: string) => string | null;
  /**
   * F4 C1: wait up to `timeoutMs` for the popup the main session's click opened and read it
   * passively (L05's context.py `--passive`; nothing sent). `tree` null: no popup came.
   */
  readPopup?: (
    pid: number,
    module: string,
    path: string[],
    timeoutMs: number,
  ) => Promise<{
    tree: WalkNode | null;
    artifact: { path: string; sha256: string } | null;
    detail: string;
  }>;
}

export interface L04Config {
  policy: CensusPolicy;
  ownerCloses: boolean;
  ownerDone: boolean;
  /** `--main-hand`: the main session prepares the hand steps' surfaces (DEC-113 item 1). */
  mainHand?: boolean;
  /** `--hand-title <title>`: plan one hand step for a dialog of that exact title. */
  handTitle?: string;
  /** The run's kernel, on the handler port of the run (`ctx.port`). */
  kernel: (port?: number) => L04Kernel;
}

// ── Pure helpers ─────────────────────────────────────────────────────────────

const pathKey = (p: readonly string[]): string => p.map(normalizeLabel).join("/");

/** The dialog title an opener is expected to show: its last segment without "..." or "&". */
export function titleOfOpener(path: readonly string[]): string {
  return (path[path.length - 1] ?? "")
    .replace(/&/g, "")
    .replace(/(\.\.\.|…)\s*$/, "")
    .trim();
}

export function slugOf(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "dialog"
  );
}

/** The allow-listed openers of the policy, as label arrays. */
export function dialogOpeners(policy: CensusPolicy): string[][] {
  const raw = (policy.live_lane?.dialog_openers as { paths?: unknown } | undefined)?.paths;
  if (!Array.isArray(raw)) return [];
  return raw.map((p) => (Array.isArray(p) ? p.map(String) : String(p).split(/\s*>\s*/)));
}

/** The Appendix B list 1 labels of the policy. */
export function list1Labels(policy: CensusPolicy): string[] {
  const d = (policy as unknown as Record<string, unknown>).deny_lists as
    | Record<string, { labels?: string[] }>
    | undefined;
  return d?.openers_main_never_invokes?.labels ?? [];
}

/**
 * F4 C1 fix: true when `title` names an Appendix B list 1 dialog (a LIST1 title or opener, or a
 * policy list 1 label; case, "&" and a trailing "..." ignored). Main never opens one by hand.
 */
export function isList1Title(policy: CensusPolicy, title: string): boolean {
  const norm = (s: string) => titleOfOpener([s]).toLowerCase();
  const t = norm(title);
  return (
    LIST1.some((d) => norm(d.title) === t || norm(d.opener) === t) ||
    list1Labels(policy).some((l) => norm(l) === t)
  );
}

/**
 * F4 C1 fix: the class an Options page's host is expected to carry. Shortcuts is
 * `ShortcutsOptionsPanel` (sf-26 fixture, 1.8.0.13; and the F4-L1 walk, 1.9.0.42). Every other page
 * walks as `MainOptionsPanel` (F4-L1 2026-12-01, 1.9.0.42: General, World Editor, Animation
 * Editor, Script Editor, Audio Editor and Behavior Editor, each confirmed in front by a main-session
 * screenshot), so the class tells Shortcuts from the rest and no more: OPTIONS_PAGE_ANCHORS tells
 * the rest apart. A mismatch is a HANDOFF, and main corrects the rule here.
 */
export function expectedPageHostClass(page: string): string {
  if (page !== "Shortcuts") return "MainOptionsPanel";
  return SHORTCUTS_HOST_CLASS;
}

/** The Options dialog's Shortcuts page host (sf-26 fixture, 1.8.0.13; F4-L1 walk A1d, 1.9.0.42). */
export const SHORTCUTS_HOST_CLASS = "ShortcutsOptionsPanel";

/**
 * F4 C1: the page-identity anchor of each Options page: the first row of the page's property grid
 * (Shortcuts: its first category). The walk shows neither which page-list item is selected (walk.ts
 * reads no SelectionItem state) nor a page title (every MainOptionsPanel page opens with a
 * "General" category), but each page's rows differ. Read live on 1.9.0.42 (F4-L1 2026-12-01, walks
 * A1c-l04-rm/A1d-l04-rm, each page confirmed by screenshot; fixture
 * L04-options-pages-1.9.0.42.json); each anchor occurs on its own page only. Build-dependent: a
 * renamed row is a HANDOFF, and main corrects the anchor here.
 */
export const OPTIONS_PAGE_ANCHORS: Readonly<Record<string, string>> = {
  General: "Use SVN Integration",
  "World Editor": "Undo Steps",
  "Animation Editor": "Export Profile Directory",
  "Script Editor": "Tab Size",
  "Audio Editor": "Default Final Mix",
  "Behavior Editor": "Restore Session On Startup",
  Shortcuts: "Camera",
};

/**
 * F4 C1: why the walk does not show Options page `page` in front, or null when it does: the option
 * host must carry expectedPageHostClass(page), and of the OPTIONS_PAGE_ANCHORS exactly the page's
 * own must be a node name inside the option host(s).
 */
export function optionsPageMismatch(tree: WalkNode, page: string): string | null {
  const want = expectedPageHostClass(page);
  const hosts: WalkNode[] = [];
  const find = (n: WalkNode): void => {
    if (isOptionHost(n)) hosts.push(n);
    (n.children ?? []).forEach(find);
  };
  find(tree);
  const seen = hosts.map((h) => h.className ?? "");
  if (!seen.includes(want)) return `option host [${seen.join(", ") || "none"}], not ${want}`;
  const anchor = OPTIONS_PAGE_ANCHORS[page];
  if (!anchor) return `no page anchor is known for "${page}"`;
  const names = new Set<string>();
  const collect = (n: WalkNode): void => {
    if (n.name) names.add(normalizeLabel(n.name));
    (n.children ?? []).forEach(collect);
  };
  hosts.forEach(collect);
  const found = Object.keys(OPTIONS_PAGE_ANCHORS).filter((p) =>
    names.has(normalizeLabel(OPTIONS_PAGE_ANCHORS[p])),
  );
  if (found.length === 1 && found[0] === page) return null;
  return `option host rows of page [${found.join(", ") || "none"}], not "${page}" (anchor "${anchor}")`;
}

/** The class names of the option hosts in a walk tree (depth first). */
export function optionHostClasses(tree: WalkNode): string[] {
  const out: string[] = [];
  const go = (n: WalkNode): void => {
    if (isOptionHost(n)) out.push(n.className ?? "");
    (n.children ?? []).forEach(go);
  };
  go(tree);
  return out;
}

function readAction(title: string, titlePattern?: string): PlanAction {
  return {
    kind: "uia-read",
    target: {
      pid: LANE_RECORDED_PID,
      window: {
        className: EDITOR_WINDOW_CLASS,
        titlePattern: titlePattern ?? `^${title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
        allowOwned: true,
      },
    } as unknown as PlanAction["target"],
    readOnly: true,
    view: "raw",
    bounds: { ...WALK_BOUNDS },
  };
}

function openAction(module: string, path: readonly string[]): PlanAction {
  return { kind: "execute-action", target: { path: [...path], module }, opensDialog: true };
}

/** The id of this script's dry_run exception for a scripted Cancel on `title`, or undefined. */
export function cancelExceptionId(policy: CensusPolicy, title: string): string | undefined {
  return (policy.dry_run?.exceptions ?? []).find(
    (e) =>
      e.script === SCRIPT &&
      e.allows === "uia-dialog-cancel-not-allow-listed" &&
      e.target?.titleMatches === title &&
      e.target?.windowClassMatches === EDITOR_WINDOW_CLASS,
  )?.id;
}

function cancelAction(title: string, exception?: string): PlanAction {
  return {
    ...(exception ? { exception } : {}),
    kind: "uia-dialog-cancel",
    target: {
      pid: LANE_RECORDED_PID,
      window: { className: EDITOR_WINDOW_CLASS, title, owned: true },
    },
    button: "Cancel",
    calls: ["Invoke"],
  };
}

/** True when the policy lets this script press Cancel on `title` (its dry_run exception). */
export function cancelAllowed(policy: CensusPolicy, title: string): boolean {
  const ex = cancelExceptionId(policy, title);
  return ex !== undefined && checkPlan([cancelAction(title, ex)], policy, { script: SCRIPT }).ok;
}

/**
 * True when the handler would send `path`: EMCP_WB_ActionAllowList.c is generated from
 * execute_action.allow_list only (gen-action-allowlist.ts), and EMCP_WB_Module.c matches the
 * newline-joined path exactly; anything else answers NOT_ALLOWLISTED.
 */
export function handlerAllowed(policy: CensusPolicy, path: readonly string[]): boolean {
  const want = path.join("\n");
  return (policy.execute_action?.allow_list ?? []).some((e) => {
    const p = Array.isArray(e) ? e : e.split(">").map((x) => x.trim());
    return p.join("\n") === want;
  });
}

/**
 * True when the policy lists `path` as a dialog opener, it holds no deny-listed label (the dry
 * run, which checks live_lane.dialog_openers only) and the handler-side allow list has it too.
 */
export function openerAllowed(policy: CensusPolicy, module: string, path: readonly string[]) {
  return (
    checkPlan([openAction(module, path)], policy, { script: SCRIPT }).ok &&
    handlerAllowed(policy, path)
  );
}

// ── Node-to-row mapping (design 1.2, 1.3) ───────────────────────────────────

interface Draft {
  node: WalkNode;
  treePath: string;
  kind: LiveKind;
  parent: number | null;
  /** Label used in children's key paths. */
  name: string;
  labelRaw?: string;
  incomplete: boolean;
  sampledNote?: string;
  /** A row of an option-scope property grid (a category or an option): keyed by label path only. */
  gridRow?: boolean;
  /** Further `unverified` notes of the line. */
  notes?: string[];
  /**
   * F4-R5: a Shortcuts-page field's category row label (the grid category before it); the line is
   * keyed `[<category>, <action>]` under the category's module, E06's form, so it merges by id.
   */
  shortcutCategory?: string;
}

const EDITABLE = new Set(["Edit", "ComboBox", "CheckBox"]);

/**
 * F4-R4 CI-3: a field is unnamed for labelling when it has no name or carries its parent's name.
 * Qt names a value field inside a `QGroupBox` or `PointToPointSnappingPanel` after the box title
 * (1.9.0.42 Ground Manipulation and Rotate walks: `DragElementCombo` is "Point to Point snapping").
 */
function unnamedField(f: WalkNode, parent: WalkNode): boolean {
  const own = f.name?.trim();
  return !own || own === parent.name?.trim();
}

/** The object-name stem of a buddy label or a field (`DragElementLabel` / `DragElementCombo`). */
function stemOf(n: WalkNode, suffix: RegExp): string | null {
  const seg = objectNameOf(n.automationId, n.className);
  if (!seg || !suffix.test(seg)) return null;
  return seg.replace(suffix, "").toLowerCase() || null;
}
const LABEL_SUFFIX = /label$/i;
const FIELD_SUFFIX = /(Edit|ComboBox|Combo|SpinBox)$/i;

/**
 * F4-R4 CI-3: the folded labels of an option scope's fields under `n` (child index -> label).
 * Pass 1 pairs a named Text with the field of the same object-name stem, case-insensitive
 * (`RotSnapModelabel` / `RotSnapModeCombo`): Qt can list the label after its field (`ExtraRotXEdit`
 * at index 8, `ExtraRotXLabel` at 9). Pass 2 is the adjacency rule over what pass 1 left: the next
 * field after the Text (the nearest Text before a field wins), else the one before it when that
 * field has no label yet. Only an unnamed field (`unnamedField`) takes a label.
 */
export function optionFieldLabels(n: WalkNode): Map<number, string> {
  const kids = n.children ?? [];
  const labels = new Map<number, string>();
  if (!kids.some((k) => EDITABLE.has(k.controlType))) return labels;
  const texts = kids.flatMap((k, j) => (k.controlType === "Text" && k.name?.trim() ? [j] : []));
  const fields = new Set(kids.flatMap((k, j) => (EDITABLE.has(k.controlType) ? [j] : [])));
  const put = (field: number, text: number): void => {
    if (unnamedField(kids[field], n)) labels.set(field, kids[text].name ?? "");
  };
  const rest: number[] = [];
  for (const t of texts) {
    const s = stemOf(kids[t], LABEL_SUFFIX);
    const f = s === null ? undefined : [...fields].find((j) => stemOf(kids[j], FIELD_SUFFIX) === s);
    if (f === undefined) {
      rest.push(t);
      continue;
    }
    fields.delete(f);
    put(f, t);
  }
  for (const t of rest) {
    const left = [...fields];
    const after = left.find((j) => j > t);
    if (after !== undefined) {
      put(after, t); // the nearest Text before a field wins, as the old fold did
      continue;
    }
    const before = left.reverse().find((j) => j < t);
    if (before !== undefined && !labels.has(before)) put(before, t); // a trailing Text never overrides
  }
  return labels;
}

const CHROME = new Set(["TitleBar", "ScrollBar", "Thumb", "Header", "MenuBar"]);

/** A grid, list or tree whose rows were not all read: its items are not rows (design 1.2). */
function sampledContainer(n: WalkNode, sampledPaths: Set<string>, treePath: string): boolean {
  if (!["Tree", "Table", "List", "DataGrid"].includes(n.controlType)) return false;
  const kids = n.children?.length ?? 0;
  const grid = n.gridRowCount ?? 0;
  return (
    sampledPaths.has(treePath) ||
    grid > WALK_BOUNDS.rowSample ||
    (grid > 0 && grid > kids) ||
    (n.childCount !== undefined && n.childCount > kids)
  );
}

/**
 * F4-L1 fix: a container whose children the walker itself did not all read (walk.ts sampled it,
 * or UIA reported more children than the walk holds). A property grid whose `gridRowCount` alone
 * exceeds its children is not this: Qt exposes only the rows inside the viewport, and walk.ts read
 * every child UIA offered.
 */
function walkerSampled(n: WalkNode, sampledPaths: Set<string>, treePath: string): boolean {
  const kids = n.children?.length ?? 0;
  return sampledPaths.has(treePath) || (n.childCount !== undefined && n.childCount > kids);
}

export interface DialogLinesInput {
  doc: WalkDoc;
  sha256: string;
  module: string;
  title: string;
  credential?: boolean;
  /** The walk's target window class (locator.windowClass). */
  windowClass?: string;
  /**
   * F4 C1, Options: the page the main session put in front. An option host's subtree then hangs off
   * that page's tab (key path `[title, page, ...]`), as the E07 Options rows do.
   */
  page?: string;
  /**
   * F4 C1, tool panel: `doc.tree` is a subtree (the tool panel), not a dialog. No root line; the
   * root's children hang off `parentKey` and their key paths start with `segs`.
   */
  anchor?: { parentKey: NonNullable<LiveObservation["parent_key"]>; segs: string[] };
  /** The tree path of `doc.tree` in the walk (refs); default "0". */
  rootPath?: string;
  /** Carried in every line's `unverified` (hand steps). */
  note?: string;
}

/**
 * The L04 lines of one dialog walk: the dialog row, its tabs (page list beside a QStackedWidget,
 * D9), controls and property groups. Chrome (title bar, system menu, scroll bars) gives no row;
 * a sampled data container gets a row without `children_count`; `observed_state` is `{}` (the state
 * matrix declares no axis for dialogs, D8).
 */
export function dialogLines(i: DialogLinesInput): LiveObservation[] {
  const sampledPaths = new Set(
    (i.doc.sampling?.applied ?? []).map((a) => (typeof a === "string" ? a : String(a.path ?? ""))),
  );
  const complete = i.doc.completed !== false && i.doc.partial !== true;
  const drafts: Draft[] = [];
  const root = i.doc.tree;
  const rootPath = i.rootPath ?? "0";
  drafts.push({
    node: root,
    treePath: rootPath,
    kind: "dialog",
    parent: null,
    name: i.title,
    labelRaw: root.name || i.title,
    incomplete: !complete,
  });
  /** The page tab an option host's subtree hangs off (F4 C1, `i.page`), else -1. */
  let pageTab = -1;
  /** Drafts inside the shown page (they carry the page note). */
  const paged = new Set<number>();
  /** F4-R5: inside the Shortcuts page's option host (`SHORTCUTS_HOST_CLASS`). */
  let inShortcuts = false;
  /**
   * F4-R5: a shortcut field's category, the label of the category row it hangs off (a grid
   * TreeItem kinded property-group); undefined when no category row is known.
   */
  const shortcutCategoryOf = (parent: number): string | undefined => {
    const p = drafts[parent];
    if (p?.kind !== "property-group" || p.node.controlType !== "TreeItem") return undefined;
    return p.labelRaw?.trim() || undefined;
  };
  const NO_CATEGORY_NOTE =
    "Shortcuts-page field with no category row before it in the walk: not keyed in E06's [<category>, <action>] form";
  // F4 C1 fix: the option scope opens only for a hand step that asks for it (a named page or a
  // tool-panel anchor). D14 and list 1 walks map as before C1.
  const scope = Boolean(i.page || i.anchor);
  const labelCache = new Map<WalkNode, Map<number, string>>();
  const optionLabels = (n: WalkNode): Map<number, string> => {
    let m = labelCache.get(n);
    if (!m) labelCache.set(n, (m = optionFieldLabels(n)));
    return m;
  };

  const visit = (n: WalkNode, tp: string, parent: number, inOptions: boolean): void => {
    (n.children ?? []).forEach((c, idx) => one(n, c, idx, tp, parent, inOptions));
  };

  /**
   * F4-L1 fix: an option-scope property grid the walker did not sample is a frame. Qt lists a
   * PropertyGridBC (and the Shortcuts PropertyGrid) flat in UIA: a category is a TreeItem offering
   * ExpandCollapse with no child items, and its fields are the TreeItems after it up to the next
   * category (1.9.0.42 Options pages and tool panels, F4-L1 walks A1c/A1d/A2b; L06's
   * FLAT_CATEGORY_NOTE). So a category row is a property-group under the grid's parent and each
   * field an option under the category before it: key `[..., <category>, <label>]`, as E07's
   * `Options/World Editor/Compass/Show axis`. Qt exposes only the rows inside the grid's viewport:
   * when `gridRowCount` exceeds the rows held, the rows held still give lines, and the grid's
   * parent and its last category claim no `children_count`.
   */
  const visitGrid = (g: WalkNode, gp: string, parent: number): void => {
    const rows = g.children ?? [];
    const held = rows.filter((r) => r.controlType === "TreeItem").length;
    const partial = (g.gridRowCount ?? 0) > held;
    const gridNote = partial
      ? `property grid reports ${g.gridRowCount} rows and the walk holds ${held}: rows outside its viewport are not in the UIA tree and give no line`
      : undefined;
    if (gridNote) {
      drafts[parent].incomplete = true;
      drafts[parent].notes = [...(drafts[parent].notes ?? []), gridNote];
    }
    let group = -1;
    let groupRows = 0;
    const close = (whole: boolean): void => {
      if (group < 0) return;
      if (groupRows === 0) {
        drafts[group].incomplete = true;
        drafts[group].notes = [
          ...(drafts[group].notes ?? []),
          "category row with no field row after it in the walk (collapsed, empty or cut by the viewport): no children_count",
        ];
      } else if (!whole) drafts[group].incomplete = true;
    };
    rows.forEach((r, j) => {
      if (r.controlType !== "TreeItem") {
        one(g, r, j, gp, parent, true);
        return;
      }
      const header = (r.patterns ?? []).includes("ExpandCollapse") || (r.children?.length ?? 0) > 0;
      const v = kindOf(
        {
          controlType: r.controlType,
          className: r.className,
          name: r.name,
          underDockOrDialog: true,
          inPropertyGrid: true,
          expandable: header,
          optionField: true,
          shortcutField: inShortcuts,
        },
        ENUMERATOR,
      );
      if (!("kind" in v)) {
        drafts[parent].incomplete = true;
        return;
      }
      if (header) close(true);
      // The partial-grid note rides on the grid's parent and on its category rows (not on every
      // field), plus a field with no category row before it, whose category is unknown.
      const leading = !header && group < 0;
      const notes: string[] = gridNote && (header || leading) ? [gridNote] : [];
      if (leading && partial)
        notes.push(
          "no category row before this row in the walk: its category, if any, is outside the viewport",
        );
      const shortcutCategory =
        v.kind === "shortcut" && group >= 0 ? shortcutCategoryOf(group) : undefined;
      if (v.kind === "shortcut" && !shortcutCategory) notes.push(NO_CATEGORY_NOTE);
      drafts.push({
        node: r,
        treePath: `${gp}/${j}`,
        kind: v.kind,
        parent: header || group < 0 ? parent : group,
        name: r.name ?? "",
        labelRaw: r.name?.trim() || undefined,
        incomplete: false,
        gridRow: true,
        notes,
        shortcutCategory,
      });
      const idx = drafts.length - 1;
      if (pageTab >= 0) paged.add(idx);
      if (header) {
        group = idx;
        groupRows = 0;
        if (r.children?.length) visit(r, `${gp}/${j}`, idx, true);
      } else if (group >= 0) groupRows++;
    });
    close(!partial);
  };

  const one = (
    n: WalkNode,
    c: WalkNode,
    idx: number,
    tp: string,
    parent: number,
    inOptions: boolean,
  ): void => {
    const kids = n.children ?? [];
    const pageList = kids.some((k) => k.className === "QStackedWidget");
    const path = `${tp}/${idx}`;
    if (CHROME.has(c.controlType)) return;
    // F4-R4 CI-3: an option scope's labels are paired once per parent (optionFieldLabels).
    if (c.controlType === "Text" && inOptions) return;
    if (c.controlType === "Text") {
      const v = kindOf(
        {
          controlType: "Text",
          name: c.name,
          labelsEditable: kids.some((k) => EDITABLE.has(k.controlType)),
        },
        ENUMERATOR,
      );
      if ("foldLabel" in v && c.name?.trim()) {
        const after = kids.slice(idx + 1).find((k) => EDITABLE.has(k.controlType));
        const target =
          after ?? [...kids.slice(0, idx)].reverse().find((k) => EDITABLE.has(k.controlType));
        if (target && !target.name?.trim())
          (target as WalkNode & { _label?: string })._label = c.name;
      }
      return;
    }
    if (pageList && c.controlType === "List" && c.className === "QListWidget") {
      // D9: the page list is not a row; its items are the dialog's tabs.
      (c.children ?? []).forEach((item, j) => {
        const v = kindOf({ controlType: item.controlType, pageListItem: true }, ENUMERATOR);
        if ("kind" in v)
          drafts.push({
            node: item,
            treePath: `${path}/${j}`,
            kind: v.kind,
            parent,
            name: item.name ?? "",
            labelRaw: item.name,
            incomplete: false,
          });
      });
      return;
    }
    // F4 C1: an option host (an Options page, a tool panel) opens the option scope. It is a
    // frame, not a row; with a named page its subtree hangs off that page's tab.
    if (scope && isOptionHost(c)) {
      if (i.page && pageTab < 0)
        pageTab = drafts.findIndex(
          (d) => d.kind === "tab" && normalizeLabel(d.name) === normalizeLabel(i.page ?? ""),
        );
      const outer = inShortcuts;
      inShortcuts = c.className === SHORTCUTS_HOST_CLASS;
      visit(c, path, pageTab >= 0 ? pageTab : parent, true);
      inShortcuts = outer;
      return;
    }
    const v = kindOf(
      {
        controlType: c.controlType,
        className: c.className,
        name: c.name,
        underDockOrDialog: true,
        inPropertyGrid: n.className === "PropertyGrid" || (inOptions && isPropertyGrid(n)),
        expandable: (c.children?.length ?? 0) > 0,
        childCount: c.childCount ?? c.children?.length,
        optionField: inOptions,
        shortcutField: inOptions && inShortcuts,
      },
      ENUMERATOR,
    );
    if ("kind" in v) {
      // Inside an option host a property grid the walker did not sample is a frame: its rows hang
      // off the page (visitGrid), also when Qt exposed only the rows in its viewport.
      if (
        inOptions &&
        v.kind === "property-group" &&
        isPropertyGrid(c) &&
        !walkerSampled(c, sampledPaths, path)
      ) {
        visitGrid(c, path, parent);
        return;
      }
      const sampled = sampledContainer(c, sampledPaths, path);
      // F4-R4 CI-3: in an option scope a field named after its parent takes its paired label; with
      // none (a group box's only field) it keeps that name.
      const own = c.name?.trim();
      const label = inOptions
        ? (unnamedField(c, n) ? optionLabels(n).get(idx)?.trim() : undefined) || own || undefined
        : own || (c as WalkNode & { _label?: string })._label?.trim() || undefined;
      const shortcutCategory = v.kind === "shortcut" ? shortcutCategoryOf(parent) : undefined;
      drafts.push({
        node: c,
        treePath: path,
        kind: v.kind,
        parent,
        name: c.name ?? "",
        labelRaw: label,
        incomplete: sampled,
        sampledNote: sampled
          ? `sampled data container (${c.gridRowCount ?? c.childCount ?? "?"} rows); items not emitted`
          : undefined,
        shortcutCategory,
        notes: v.kind === "shortcut" && !shortcutCategory ? [NO_CATEGORY_NOTE] : undefined,
      });
      if (inOptions && pageTab >= 0) paged.add(drafts.length - 1);
      if (!sampled) visit(c, path, drafts.length - 1, inOptions);
      return;
    }
    if (
      ("outOfScope" in v && v.outOfScope === "property") ||
      ("deferred" in v && v.deferred.startsWith("sampled"))
    ) {
      drafts[parent].incomplete = true;
      return;
    }
    // Transparent: an unkinded wrapper (QStackedWidget) or a panel outside L04's kinds.
    visit(c, path, parent, inOptions);
  };
  visit(root, rootPath, 0, scope && isOptionHost(root));

  // Keys (D7): object name when unique among this walk's nodes of that kind, else the label path.
  const candCount = new Map<string, number>();
  for (const d of drafts) {
    const cand = objectNameOf(d.node.automationId, d.node.className);
    if (cand)
      candCount.set(`${d.kind}\u0000${cand}`, (candCount.get(`${d.kind}\u0000${cand}`) ?? 0) + 1);
  }
  const keys: LiveKey[] = [];
  const segs: string[][] = [];
  const extra: Array<{ low?: boolean; unverified: string[] }> = [];
  const used = new Set<string>();
  const unnamedSeen = new Map<string, number>();
  /** F4-R5: shortcut drafts keyed in E06's form (they take the category's module). */
  const e06Keyed = new Set<number>();
  drafts.forEach((d, idx) => {
    if (d.parent === null && i.anchor) {
      // The subtree root gives no row: its children's paths start with the anchor's segments.
      keys[idx] = { path: [...i.anchor.segs] };
      segs[idx] = [...i.anchor.segs];
      extra[idx] = { unverified: [] };
      return;
    }
    const ancestors = d.parent === null ? [] : segs[d.parent];
    const label = d.parent === null ? i.title : (d.labelRaw ?? "");
    if (d.kind === "shortcut" && d.shortcutCategory && label.trim()) {
      // F4-R5: E06's key form, `[<category>, <action>]` (its `<Category>><Action>` value name), so the
      // line merges by id with the E05/E06 shortcut row; the parent key still names the category row.
      const key = { path: [d.shortcutCategory, label.trim()] };
      const seen = `${d.kind}\u0000${JSON.stringify(key)}`;
      if (!used.has(seen)) {
        used.add(seen);
        keys[idx] = key;
        segs[idx] = key.path;
        extra[idx] = { unverified: [] };
        e06Keyed.add(idx);
        return;
      }
    }
    let ord: number | undefined;
    if (!label.trim()) {
      const k = `${d.parent}\u0000${d.node.className ?? ""}`;
      ord = (unnamedSeen.get(k) ?? 0) + 1;
      unnamedSeen.set(k, ord);
    }
    const id = chooseKey(
      {
        automationId: d.node.automationId,
        className: d.node.className,
        ancestorLabels: ancestors,
        name: label,
        unnamedOrdinal: ord,
      },
      // F4 C1 fix: an option is keyed by its label path (E07's `<Tool>/<label>`,
      // `Options/<page>/<label>`), never by object name; the object name stays in the locator.
      // F4-L1 fix: a grid row of an option scope (a category too) shares the grid's automationId,
      // so its object name is the grid's; it is keyed by its label path as well.
      (cand) => d.kind !== "option" && !d.gridRow && candCount.get(`${d.kind}\u0000${cand}`) === 1,
    );
    const ex: { low?: boolean; unverified: string[] } = {
      low: id.confidence === "low",
      unverified: [...(id.unverified ?? [])],
    };
    let key = id.key;
    const seen = `${d.kind}\u0000${JSON.stringify(key)}`;
    if (used.has(seen) && "path" in key) {
      // Two siblings with one label: the second gets an ordinal segment, never an invented name.
      let n = 2;
      const base = key.path.slice(0, -1);
      const last = key.path[key.path.length - 1];
      while (used.has(`${d.kind}\u0000${JSON.stringify({ path: [...base, `${last}@${n}`] })}`)) n++;
      key = { path: [...base, `${last}@${n}`] };
      ex.low = true;
      ex.unverified.push("duplicate label under one parent; ordinal identity");
    }
    used.add(`${d.kind}\u0000${JSON.stringify(key)}`);
    keys[idx] = key;
    segs[idx] = "path" in key ? key.path : [...ancestors, label || key.object_name];
    extra[idx] = ex;
  });

  const childCount = new Map<number, number>();
  for (const d of drafts)
    if (d.parent !== null) childCount.set(d.parent, (childCount.get(d.parent) ?? 0) + 1);

  const commit = new Set(DIALOG_COMMIT_BUTTONS.map((b) => normalizeLabel(b).toLowerCase()));
  const all = drafts.map((d, idx) => {
    const parentDraft = d.parent === null ? null : drafts[d.parent];
    const raw = d.parent === null ? d.labelRaw : d.labelRaw;
    const line: LiveObservation = {
      dim: "ui",
      kind: d.kind,
      // F4-R5: a keyed shortcut takes its category's module, E06's rule (`categoryModule`).
      module: e06Keyed.has(idx) ? categoryModule(d.shortcutCategory ?? "") : i.module,
      key: keys[idx],
      parent_key:
        parentDraft === null || d.parent === null
          ? null
          : d.parent === 0 && i.anchor
            ? i.anchor.parentKey
            : { dim: "ui", kind: parentDraft.kind, module: i.module, key: keys[d.parent] },
      origin: "vanilla",
      locator: {
        ...(d.node.automationId ? { automationId: d.node.automationId } : {}),
        controlType: d.node.controlType,
        windowClass: i.windowClass ?? i.doc.target?.className ?? EDITOR_WINDOW_CLASS,
      },
      observed_state: {},
      ref: `artifact:${i.sha256}#n/${d.treePath}`,
      confidence: extra[idx].low ? "low" : "high",
    };
    if (raw && raw.trim()) {
      line.label_raw = raw;
      line.label = normalizeLabel(raw);
    }
    if (d.kind === "dialog") line.modal = "blocks";
    const lbl = (raw ?? "").trim().toLowerCase();
    if (d.node.controlType === "Button") {
      if (lbl === "cancel") line.risk_hint = "safe";
      else if (commit.has(normalizeLabel(raw ?? "").toLowerCase()))
        line.risk_commit_hint = "mutating";
    }
    if (i.credential && d.node.controlType === "Edit") line.risk_hint = "credential";
    if (d.node.legacyDescription && d.kind !== "dialog") line.quote = d.node.legacyDescription;
    const un = [...extra[idx].unverified];
    if (d.sampledNote) un.push(d.sampledNote);
    if (d.notes) un.push(...d.notes);
    if (
      d.parent !== null &&
      parentDraft?.kind === "dialog" &&
      drafts[0].node.children?.some((c) => c.className === "QStackedWidget") &&
      d.kind !== "tab"
    )
      un.push("shown on the page selected at walk time");
    if (paged.has(idx))
      un.push(
        `page "${i.page}" put in front by the main session's hand (its ready marker), not read from the walk`,
      );
    if (i.note) un.push(i.note);
    if (un.length) line.unverified = un;
    // A page-list tab never gets children (the shown page's controls hang off the dialog), so a
    // count would read as "enumerated, empty" and take the page off the G3 frontier. The one
    // exception is the named page of a hand step (F4 C1): its fields hang off that tab.
    if (!d.incomplete && complete && (d.kind !== "tab" || idx === pageTab))
      line.children_count = childCount.get(idx) ?? 0;
    return line;
  });
  return i.anchor ? all.slice(1) : all;
}

/**
 * F4 C1: the lines of one options/filter drop-down the main session opened (L05's passive popup
 * read: the popup root, its items as children). A leaf MenuItem is an `option` keyed
 * `[...path, label]` under the drop-down's L01 row; a sub-menu, a separator and an unnamed item
 * give no line (counted in `skipped`).
 */
export function dropdownLines(
  tree: WalkNode,
  dd: { path: readonly string[]; parent: { kind: LiveKind; key: LiveKey } },
  module: string,
  sha256: string,
): { lines: LiveObservation[]; skipped: number } {
  const lines: LiveObservation[] = [];
  const used = new Set<string>();
  let skipped = 0;
  (tree.children ?? []).forEach((c, j) => {
    const v = kindOf(
      {
        controlType: c.controlType,
        className: c.className,
        name: c.name,
        inMenuPopup: true,
        hasSubPopup: (c.children?.length ?? 0) > 0,
        optionField: true,
      },
      ENUMERATOR,
    );
    const raw = c.name?.trim();
    if (!("kind" in v) || !raw) {
      skipped++;
      return;
    }
    let path = [...dd.path, raw];
    const unverified = [
      MAIN_HAND_NOTE,
      `drop-down segments "${dd.path.join(" / ")}" are the step's (E07 names), not read live`,
    ];
    for (let n = 2; used.has(JSON.stringify(path)); n++) {
      path = [...dd.path, `${raw}@${n}`];
      if (n === 2) unverified.push("duplicate label in one drop-down; ordinal identity");
    }
    used.add(JSON.stringify(path));
    lines.push({
      dim: "ui",
      kind: v.kind,
      module,
      key: { path },
      parent_key: { dim: "ui", kind: dd.parent.kind, module, key: dd.parent.key },
      origin: "vanilla",
      locator: {
        ...(c.automationId ? { automationId: c.automationId } : {}),
        controlType: c.controlType,
        windowClass: POPUP_WINDOW_CLASS,
      },
      observed_state: {},
      ref: `artifact:${sha256}#n/0/${j}`,
      confidence: "low",
      label_raw: c.name,
      label: normalizeLabel(c.name ?? ""),
      unverified,
    });
  });
  return { lines, skipped };
}

/** The World Editor tool dock and its tool panel in a main-window walk, with their tree paths. */
export function findToolPanel(
  tree: WalkNode,
): { dock: WalkNode; panel: WalkNode; panelPath: string } | null {
  const find = (
    n: WalkNode,
    tp: string,
    test: (x: WalkNode) => boolean,
  ): { node: WalkNode; path: string } | null => {
    if (test(n)) return { node: n, path: tp };
    for (const [j, c] of (n.children ?? []).entries()) {
      const r = find(c, `${tp}/${j}`, test);
      if (r) return r;
    }
    return null;
  };
  const dock = find(tree, "0", (x) => /(^|\.)currentToolDock$/.test(x.automationId ?? ""));
  if (!dock) return null;
  const panel = find(dock.node, dock.path, (x) => isOptionHost(x) && x !== dock.node);
  return panel ? { dock: dock.node, panel: panel.node, panelPath: panel.path } : null;
}

// ── Step runtime ─────────────────────────────────────────────────────────────

/** The owned window of `pid` titled `title` (case-insensitive: "Create world" live), or null. */
function findDialog(ws: readonly WindowInfo[], pid: number, title: string): WindowInfo | null {
  const t = title.toLowerCase();
  return ws.find((w) => w.pid === pid && w.title.toLowerCase() === t && w.owner !== 0) ?? null;
}

async function waitFor<T>(
  ctx: WalkerStepContext,
  k: L04Kernel,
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

/** Did D14 pass in this run folder (its record says pass)? */
export function d14Passed(k: Pick<L04Kernel, "readText">, runDir: string): boolean {
  const t = k.readText(walkerRecordPath(runDir, D14_STEP));
  if (!t) return false;
  try {
    return (JSON.parse(t) as { status?: string }).status === "pass";
  } catch {
    return false;
  }
}

async function walkAndEmit(
  ctx: WalkerStepContext,
  k: L04Kernel,
  w: WindowInfo,
  step: string,
  module: string,
  title: string,
  credential: boolean,
  hand: { page?: string; note?: string } = {},
): Promise<{ lines: number; artifact: { path: string; sha256: string } }> {
  const out = join(ctx.opts.runDir, `${step}-walk.json`);
  const r = await ctx.call("uia-read", () =>
    k.walk(
      {
        pid: ctx.pid,
        hwnd: w.hwnd,
        className: w.className,
        titlePattern: `^${title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`,
        lane: ctx.lane,
      },
      out,
    ),
  );
  const lines = dialogWalkLines(r.doc, r.sha256, {
    module,
    title,
    credential,
    windowClass: w.className,
    ...hand,
  });
  ctx.emit(lines);
  return { lines: lines.length, artifact: { path: r.path, sha256: r.sha256 } };
}

/**
 * The lines one dialog walk keeps (walkAndEmit; `L04-rederive.ts` over a run folder's walk
 * documents). Throws the step's HANDOFF when a named page is not the one walked.
 */
export function dialogWalkLines(
  doc: WalkDoc,
  sha256: string,
  o: {
    module: string;
    title: string;
    credential: boolean;
    windowClass: string;
    page?: string;
    note?: string;
  },
): LiveObservation[] {
  const { title, page } = o;
  // F4 C1 fix: the page list always lists every page, so the tab line alone cannot show which page
  // is in front. The walked option host must be the named page's (optionsPageMismatch: its host
  // class and its anchor row).
  if (page) {
    const why = optionsPageMismatch(doc.tree, page);
    if (why)
      throw new StopBattery(
        "handoff",
        `the walk of "${title}" shows ${why} (page "${page}"): no line kept; MAIN checks the page in front, closes "${title}" with Cancel by hand`,
      );
  }
  const lines = dialogLines({ doc, sha256, ...o });
  // F4 C1: a named page must be in the walked page list, or its fields would land on a guess.
  if (
    page &&
    !lines.some(
      (l) => l.kind === "tab" && normalizeLabel(l.label_raw ?? "") === normalizeLabel(page),
    )
  )
    throw new StopBattery(
      "handoff",
      `the walk of "${title}" has no page "${page}": no line kept; MAIN closes it with Cancel by hand`,
    );
  return lines;
}

/**
 * The lines of one tool-panel walk (toolPanelStep; `L04-rederive.ts`): the panel's subtree under
 * the L01 `currentToolPanel` region, key paths from the dock title. Null: no tool panel.
 */
export function toolPanelLines(
  doc: WalkDoc,
  sha256: string,
  o: { module: string; tool: string; windowClass: string },
): { lines: LiveObservation[]; dockTitle: string } | null {
  const found = findToolPanel(doc.tree);
  if (!found) return null;
  const dockTitle = found.dock.name?.trim() || o.tool;
  const lines = dialogLines({
    doc: { ...doc, tree: found.panel },
    sha256,
    module: o.module,
    title: dockTitle,
    windowClass: o.windowClass,
    rootPath: found.panelPath,
    anchor: {
      parentKey: {
        dim: "ui",
        kind: "region",
        module: o.module,
        key: { object_name: "currentToolPanel" },
      },
      segs: [dockTitle],
    },
    note: `tool selected by the main session's hand (asked for: ${o.tool}; dock title read live: ${dockTitle})`,
  });
  return { lines, dockTitle };
}

/** Open (not awaited: a modal may hold the call), wait for the dialog, walk it. */
async function openAndWalk(
  ctx: WalkerStepContext,
  k: L04Kernel,
  step: string,
  module: string,
  linesModule: string,
  opener: readonly string[],
  title: string,
): Promise<{
  w: WindowInfo;
  lines: number;
  artifact: { path: string; sha256: string };
  opened: Promise<unknown>;
  baseline: Set<number>;
}> {
  const baseline = new Set(
    (await ctx.call("windows", () => k.windows()))
      .filter((x) => x.pid === ctx.pid)
      .map((x) => x.hwnd),
  );
  const opened = ctx.call("execute-action", () => k.open(module, opener));
  opened.catch(() => undefined);
  const w = await waitFor(ctx, k, DIALOG_APPEAR_MS, (ws) => findDialog(ws, ctx.pid, title));
  if (!w)
    throw new StopBattery(
      "stopped",
      `"${title}" did not appear within ${DIALOG_APPEAR_MS} ms after ${opener.join(" > ")}: nothing more sent`,
    );
  const r = await walkAndEmit(ctx, k, w, step, linesModule, title, false);
  return { w, ...r, opened, baseline };
}

/** Cancel by script and check the window is gone within D14_GONE_MS. */
async function scriptedCancel(
  ctx: WalkerStepContext,
  k: L04Kernel,
  w: WindowInfo,
  title: string,
  baseline: ReadonlySet<number>,
): Promise<number> {
  // The window poller runs every 2 s: before the one Invoke, check the list here too, so a
  // window that appeared since the open cuts the step before anything is pressed.
  const now = await ctx.call("windows", () => k.windows());
  const added = now.filter((x) => x.pid === ctx.pid && !baseline.has(x.hwnd) && x.hwnd !== w.hwnd);
  const v = windowVerdict(
    { added, disabled: now.filter((x) => x.pid === ctx.pid && x.enabled === false) },
    undefined,
  );
  if (v) throw new StopBattery(v.kind, `before Cancel: ${v.message}`);
  const t0 = Date.now();
  const c = await ctx.call("uia-dialog-cancel", () => k.cancel({ pid: ctx.pid, hwnd: w.hwnd }));
  if (!c.invoked)
    throw new StopBattery(
      "handoff",
      `Cancel was not pressed on "${title}" (${c.detail}): OWNER closes it with Cancel by hand`,
    );
  const gone = await waitFor(ctx, k, D14_GONE_MS, (ws) =>
    ws.some((x) => x.hwnd === w.hwnd) ? null : true,
  );
  if (!gone)
    throw new StopBattery(
      "handoff",
      `"${title}" is still up ${D14_GONE_MS} ms after Cancel: OWNER closes it by hand`,
    );
  return Date.now() - t0;
}

// ── Steps ────────────────────────────────────────────────────────────────────

const ROLLBACK_OWNER = "the owner presses Cancel on the dialog; nothing was committed";
const ROLLBACK_MAIN = "the main session presses Cancel (or Esc) by hand; nothing was committed";

/** The ready marker a hand step waits for: the main session creates it once the surface is set. */
export function readyMarkerPath(runDir: string, step: string): string {
  return join(runDir, `${step}.ready`);
}

const noHand = (id: string) =>
  new StopBattery("stopped", `${id} is a main-hand step: it runs only with --main-hand`);

/**
 * F4 C1 fix: a ready marker present before the step asked for it was not made for this step's
 * surface (the step waits for one only after its MAIN instruction): nothing is read.
 */
function refuseEarlyReady(ctx: WalkerStepContext, k: L04Kernel, step: string): void {
  const p = readyMarkerPath(ctx.opts.runDir, step);
  if (k.readText(p) !== null)
    throw new StopBattery(
      "stopped",
      `a ready marker ${p} is already there before the step asked for it: nothing read; MAIN removes it, then relaunch in a new run folder`,
    );
}

/** Wait (file reads only) for the step's ready marker. */
async function waitReady(
  ctx: WalkerStepContext,
  k: L04Kernel,
  step: string,
  ms: number,
): Promise<boolean> {
  const p = readyMarkerPath(ctx.opts.runDir, step);
  const end = Date.now() + ms;
  for (;;) {
    if (k.readText(p) !== null) return true;
    if (Date.now() >= end) return false;
    await ctx.sleep(POLL_MS);
  }
}

/** A dialog the main session opens by hand: wait, (page and ready marker), walk, wait for its Cancel. */
function handDialogStep(
  cfg: L04Config,
  module: string,
  d: { id: string; title: string; prepare: string; page?: string },
): WalkerStep {
  return {
    id: d.id,
    title: `main hand: ${d.prepare}${d.page ? `, page "${d.page}"` : ""}; walk "${d.title}"; the main session's Cancel`,
    risk: "read-only",
    timeout_ms: OWNER_WAIT_MS * (d.page ? 2 : 1) + 120_000 + CLOSE_WAIT_MS,
    expected: `the main session opens "${d.title}"${d.page ? ` and puts page "${d.page}" in front` : ""}; the walk reads it; the main session's Cancel closes it`,
    kill_criterion:
      "any other new window (STOP), any other dialog (HANDOFF), no dialog or no ready marker within the wait (STOP or HANDOFF), the page not in the walk (HANDOFF), still open after the close wait (HANDOFF)",
    side_effects: [],
    rollback: ROLLBACK_MAIN,
    expectsDialogs: [{ title: d.title, owned: true, className: EDITOR_WINDOW_CLASS }],
    // The main session reaches the opener through a menu: the popup pair is benign (list 1 rule).
    popups: true,
    plan: () => [readAction(d.title)],
    run: async (ctx) => {
      if (!cfg.mainHand) throw noHand(d.id);
      const k = cfg.kernel(ctx.port);
      if (d.page) refuseEarlyReady(ctx, k, d.id);
      ctx.log(
        `MAIN: ${d.prepare} now (DEC-113 item 1); the step waits up to ${OWNER_WAIT_MS / 1000} s for "${d.title}"`,
      );
      const w = await waitFor(ctx, k, OWNER_WAIT_MS, (ws) => findDialog(ws, ctx.pid, d.title));
      if (!w) throw new StopBattery("stopped", `"${d.title}" did not appear within the wait`);
      if (d.page) {
        ctx.log(
          `MAIN: click page "${d.page}" in the page list (that click only), then create ${readyMarkerPath(ctx.opts.runDir, d.id)}`,
        );
        if (!(await waitReady(ctx, k, d.id, OWNER_WAIT_MS)))
          throw new StopBattery(
            "handoff",
            `no ready marker for page "${d.page}" within the wait: nothing read; MAIN closes "${d.title}" with Cancel by hand`,
          );
      }
      const r = await walkAndEmit(ctx, k, w, d.id, module, d.title, false, {
        page: d.page,
        note: MAIN_HAND_NOTE,
      });
      // The read is whole: keep the lines even if the Cancel does not come (the HANDOFF below).
      ctx.commit();
      ctx.log(`MAIN: press Cancel on "${d.title}" now (never OK, Apply or any other button)`);
      const gone = await waitFor(ctx, k, CLOSE_WAIT_MS, (ws) =>
        ws.some((x) => x.hwnd === w.hwnd) ? null : true,
      );
      if (!gone)
        throw new StopBattery(
          "handoff",
          `walked "${d.title}" (${r.lines} lines, ${r.artifact.path}); still open ${CLOSE_WAIT_MS / 1000} s later: MAIN presses Cancel by hand, then resume with --from the next step`,
        );
      return {
        status: "pass",
        summary: `${r.lines} lines${d.page ? ` (page "${d.page}")` : ""}; opened and closed by the main session's hand`,
        artifacts: [r.artifact],
      };
    },
  };
}

/** A World Editor tool the main session selects by hand: walk the main window, keep the tool panel. */
function toolPanelStep(
  cfg: L04Config,
  module: string,
  t: { slug: string; tool: string },
): WalkerStep {
  const id = `${HAND_PREFIX}-tool-${t.slug}`;
  const pattern = moduleTitlePattern(module) ?? "^$";
  return {
    id,
    title: `main hand: select the ${t.tool} on the throwaway world; walk the World Editor window, keep its tool panel`,
    risk: "read-only",
    timeout_ms: OWNER_WAIT_MS + WALK_BOUNDS.budgetMs + 120_000,
    expected: `the main session selects the ${t.tool} (no stroke) and creates the ready marker; the tool panel's fields are option lines`,
    kill_criterion:
      "any new window (STOP), any dialog (HANDOFF), no ready marker within the wait (STOP), no tool panel in the walk (STOP)",
    side_effects: [`the ${t.tool} is the selected tool (the main session's click)`],
    rollback: "the main session selects the previous tool by hand; nothing was committed",
    plan: () => [readAction("World Editor", pattern)],
    run: async (ctx) => {
      if (!cfg.mainHand) throw noHand(id);
      const k = cfg.kernel(ctx.port);
      refuseEarlyReady(ctx, k, id);
      const re = moduleTitle(module);
      if (!re) throw new StopBattery("stopped", `no window title for ${module}: nothing read`);
      ctx.log(
        `MAIN: on the throwaway world select the ${t.tool} (one click on its toolbar button; no stroke, no click in the viewport), then create ${readyMarkerPath(ctx.opts.runDir, id)}`,
      );
      if (!(await waitReady(ctx, k, id, OWNER_WAIT_MS)))
        throw new StopBattery("stopped", "no ready marker within the wait: nothing read");
      const ws = await ctx.call("windows", () => k.windows());
      const main = ws.find((w) => w.pid === ctx.pid && w.owner === 0 && re.test(w.title));
      if (!main) throw new StopBattery("stopped", `no ${module} window of the pid: nothing read`);
      const r = await ctx.call("uia-read", () =>
        k.walk(
          {
            pid: ctx.pid,
            hwnd: main.hwnd,
            className: main.className,
            titlePattern: pattern,
            lane: ctx.lane,
          },
          join(ctx.opts.runDir, `${id}-walk.json`),
        ),
      );
      const got = toolPanelLines(r.doc, r.sha256, {
        module,
        tool: t.tool,
        windowClass: main.className,
      });
      if (!got)
        throw new StopBattery("stopped", "no tool panel (currentToolDock) in the walk: no line");
      const { lines, dockTitle } = got;
      ctx.emit(lines);
      return {
        status: "pass",
        summary: `${t.tool}: dock "${dockTitle}", ${lines.length} lines (${lines.filter((l) => l.kind === "option").length} option)`,
        artifacts: [{ path: r.path, sha256: r.sha256 }],
      };
    },
  };
}

/** A Resource Browser drop-down the main session opens by one click: read the popup passively. */
function dropdownStep(
  cfg: L04Config,
  module: string,
  dd: (typeof RB_DROPDOWNS)[number],
): WalkerStep {
  const id = `${HAND_PREFIX}-rb-${dd.slug}`;
  return {
    id,
    title: `main hand: click ${dd.click}; read the drop-down passively; the main session's Esc`,
    risk: "read-only",
    timeout_ms: OWNER_WAIT_MS + CLOSE_WAIT_MS + 60_000,
    expected:
      "one popup appears, is read passively (nothing sent) and the main session's Esc closes it; option lines",
    kill_criterion:
      "no popup within the wait (STOP), a new window other than the popup pair (STOP), a dialog-like window (HANDOFF), the popup still open after the close wait (HANDOFF)",
    side_effects: [],
    rollback: "the main session presses Esc once; no item is chosen",
    popups: true,
    plan: () => handPlan(),
    run: async (ctx) => {
      if (!cfg.mainHand) throw noHand(id);
      const k = cfg.kernel(ctx.port);
      if (!k.readPopup)
        throw new StopBattery("stopped", "this kernel has no popup read: nothing sent");
      ctx.log(
        `MAIN: click ${dd.click} once now (it opens the drop-down; choose no item); the step waits up to ${OWNER_WAIT_MS / 1000} s`,
      );
      const r = await ctx.call("uia-read popup (hand-opened)", () =>
        k.readPopup!(ctx.pid, module, [...dd.path], OWNER_WAIT_MS),
      );
      if (!r.tree || !r.artifact)
        throw new StopBattery("stopped", `no drop-down was read (${r.detail}): nothing sent`);
      const out = dropdownLines(r.tree, dd, module, r.artifact.sha256);
      ctx.emit(out.lines);
      ctx.commit();
      ctx.log("MAIN: press Esc once now to close the drop-down (never an item)");
      const closed = await waitFor(ctx, k, CLOSE_WAIT_MS, (ws) =>
        ws.some((w) => w.pid === ctx.pid && w.owner === 0 && w.className.includes("QWindowPopup"))
          ? null
          : true,
      );
      if (!closed)
        throw new StopBattery(
          "handoff",
          `read ${out.lines.length} item(s), but the drop-down is still open: MAIN presses Esc once, by hand`,
        );
      return {
        status: "pass",
        summary: `${dd.path.join(" / ")}: ${out.lines.length} option line(s), ${out.skipped} skipped; opened by the main session's hand`,
        artifacts: [r.artifact],
      };
    },
  };
}

/** The F4 C1 hand steps of a module (all refuse without --main-hand). */
export function handSteps(cfg: L04Config, module: string): WalkerStep[] {
  const steps: WalkerStep[] = OPTIONS_PAGES.map((page) =>
    handDialogStep(cfg, module, {
      id: `${HAND_PREFIX}-options-${slugOf(page)}`,
      title: OPTIONS_TITLE,
      prepare: `open ${OPTIONS_OPENER.join(" > ")} by hand`,
      page,
    }),
  );
  // F4 C1 fix: a list 1 dialog is never a hand step (owner ruling 2; main() refuses the flag).
  if (cfg.handTitle && !isList1Title(cfg.policy, cfg.handTitle))
    steps.push(
      handDialogStep(cfg, module, {
        id: `${HAND_PREFIX}-dialog-${slugOf(cfg.handTitle)}`,
        title: cfg.handTitle,
        prepare: `open the "${cfg.handTitle}" dialog by hand (its opener as the sitting names it)`,
      }),
    );
  if (module === "WorldEditor") for (const t of WE_TOOLS) steps.push(toolPanelStep(cfg, module, t));
  if (module === "ResourceManager")
    for (const dd of RB_DROPDOWNS) steps.push(dropdownStep(cfg, module, dd));
  return steps;
}

/** The L04 steps for a module, from the policy's openers and the flags. */
export function l04Steps(cfg: L04Config, sel: { module: string }): WalkerStep[] {
  const steps: WalkerStep[] = [];
  const module = sel.module;
  const optionsListed = checkPlan([openAction(module, OPTIONS_OPENER)], cfg.policy, {
    script: SCRIPT,
  }).ok;
  const optionsHandler = handlerAllowed(cfg.policy, OPTIONS_OPENER);
  const optionsCancel = cancelAllowed(cfg.policy, OPTIONS_TITLE);
  const d14Ready = optionsListed && optionsHandler && optionsCancel;

  steps.push({
    id: D14_STEP,
    title: d14Ready
      ? `D14: open Options (${OPTIONS_OPENER.join(" > ")}), walk it, scripted Cancel, gone within ${D14_GONE_MS} ms`
      : `D14 BLOCKED: ${!optionsListed ? `${OPTIONS_OPENER.join(" > ")} is not on live_lane.dialog_openers.paths` : !optionsHandler ? `${OPTIONS_OPENER.join(" > ")} is not on execute_action.allow_list, so the handler answers NOT_ALLOWLISTED (main adds it and regenerates EMCP_WB_ActionAllowList.c with gen-action-allowlist.ts)` : "no p4-d14-options-cancel exception"} (main)`,
    risk: "reversible",
    timeout_ms: DIALOG_APPEAR_MS + 120_000 + D14_GONE_MS,
    expected:
      "Options opens owned; the walk reads 7 pages; Cancel closes it within 5 s; the owner's registry export shows no Options change",
    kill_criterion:
      "any other new window (STOP), any other dialog (HANDOFF), Options not gone 5 s after Cancel (HANDOFF)",
    side_effects: ["the Options dialog opens and is cancelled"],
    rollback: ROLLBACK_OWNER,
    expectsDialogs: [{ title: OPTIONS_TITLE, owned: true, className: EDITOR_WINDOW_CLASS }],
    plan: () =>
      d14Ready
        ? [
            openAction(module, OPTIONS_OPENER),
            readAction(OPTIONS_TITLE),
            cancelAction(OPTIONS_TITLE, cancelExceptionId(cfg.policy, OPTIONS_TITLE)),
          ]
        : [],
    run: async (ctx) => {
      if (!d14Ready)
        throw new StopBattery(
          "stopped",
          optionsHandler
            ? "D14 is blocked on main (policy)"
            : "D14 is blocked on main: File > Options... is not on execute_action.allow_list (NOT_ALLOWLISTED); nothing was sent",
        );
      const k = cfg.kernel(ctx.port);
      const r = await openAndWalk(
        ctx,
        k,
        D14_STEP,
        module,
        "Shared",
        OPTIONS_OPENER,
        OPTIONS_TITLE,
      );
      const ms = await scriptedCancel(ctx, k, r.w, OPTIONS_TITLE, r.baseline);
      return {
        status: "pass",
        summary: `D14: ${r.lines} lines; Cancel closed Options in ${ms} ms; registry comparison pending (owner and main)`,
        artifacts: [r.artifact],
      };
    },
  });

  for (const opener of dialogOpeners(cfg.policy)) {
    if (pathKey(opener) === pathKey(OPTIONS_OPENER)) continue;
    if (!openerAllowed(cfg.policy, module, opener)) continue; // a deny-listed label never plans
    const title = titleOfOpener(opener);
    const id = `p4-l04-open-${slugOf(opener.join("-"))}`;
    const scripted = !cfg.ownerCloses && cancelAllowed(cfg.policy, title);
    steps.push({
      id,
      title: `open ${opener.join(" > ")}, walk "${title}", ${scripted ? "scripted Cancel (needs D14 pass)" : "HANDOFF for the owner's Cancel"}`,
      risk: "reversible",
      timeout_ms: DIALOG_APPEAR_MS + 120_000 + D14_GONE_MS,
      expected: `"${title}" opens owned and is walked`,
      kill_criterion: "any other new window (STOP), any other dialog (HANDOFF)",
      side_effects: [`the "${title}" dialog opens and is cancelled`],
      rollback: ROLLBACK_OWNER,
      expectsDialogs: [{ title, owned: true, className: EDITOR_WINDOW_CLASS }],
      plan: () => [
        openAction(module, opener),
        readAction(title),
        ...(scripted ? [cancelAction(title, cancelExceptionId(cfg.policy, title))] : []),
      ],
      run: async (ctx) => {
        const k = cfg.kernel(ctx.port);
        if (scripted && !d14Passed(k, ctx.opts.runDir))
          throw new StopBattery(
            "stopped",
            "D14 has not passed in this run folder: nothing opened; run with --owner-closes",
          );
        const r = await openAndWalk(ctx, k, id, module, module, opener, title);
        if (!scripted) {
          // The planned end is the owner's Cancel: the walk was good, so its lines are kept.
          ctx.commit();
          throw new StopBattery(
            "handoff",
            `walked "${title}" (${r.lines} lines, ${r.artifact.path}); OWNER: press Cancel on "${title}", then resume with --from the next step`,
          );
        }
        const ms = await scriptedCancel(ctx, k, r.w, title, r.baseline);
        return {
          status: "pass",
          summary: `${r.lines} lines; Cancel closed "${title}" in ${ms} ms`,
          artifacts: [r.artifact],
        };
      },
    });
  }

  // List 1 is read-only (the script presses nothing; the owner opens and Cancels) and runs after the
  // reversible D14 on purpose (D14 is the sitting's first dialog). The sitting queue (p4-1.ts)
  // opens a new launch block where the rank drops; a standalone --emit-queue of L04 alone is
  // refused by validateQueue for that order, before launch.
  for (const d of LIST1) {
    const id = `p4-l04-l1-${d.slug}`;
    steps.push({
      id,
      title: `list 1 (owner-opened): wait for the owner's "${d.opener}", walk "${d.title}", HANDOFF for the owner's Cancel`,
      risk: "read-only",
      timeout_ms: OWNER_WAIT_MS + 120_000,
      expected: `the owner opens "${d.title}"; the walk reads it; credential fields recorded passively`,
      kill_criterion:
        "any other new window (STOP), any other dialog (HANDOFF), no dialog within the wait (STOP)",
      side_effects: [],
      rollback: ROLLBACK_OWNER,
      expectsDialogs: [{ title: d.title, owned: true, className: EDITOR_WINDOW_CLASS }],
      // The owner reaches the opener through a menu: the menu popup pair is benign while the
      // step waits (P4-1 remainder, 2026-10-12: the File menu popup stopped the first attempt).
      popups: true,
      plan: () => [readAction(d.title)],
      run: async (ctx) => {
        if (!cfg.ownerDone)
          throw new StopBattery("stopped", "a list 1 step runs only with --owner-done");
        const k = cfg.kernel(ctx.port);
        ctx.log(
          `OWNER: click "${d.opener}" now; the step waits up to ${OWNER_WAIT_MS / 1000} s for "${d.title}"`,
        );
        const w = await waitFor(ctx, k, OWNER_WAIT_MS, (ws) => findDialog(ws, ctx.pid, d.title));
        if (!w)
          throw new StopBattery("stopped", `"${d.title}" did not appear within the owner wait`);
        const r = await walkAndEmit(ctx, k, w, id, module, d.title, d.credential === true);
        // The planned end is the owner's Cancel: the walk was good, so its lines are kept.
        ctx.commit();
        throw new StopBattery(
          "handoff",
          `walked "${d.title}" (${r.lines} lines, ${r.artifact.path}); OWNER: press Cancel on "${d.title}", then resume with --from the next step`,
        );
      },
    });
  }
  // F4 C1: the surfaces the main session prepares by hand (DEC-113 item 1), after list 1.
  steps.push(...handSteps(cfg, module));
  return steps;
}

export function l04Def(cfg: L04Config): WalkerDef {
  return {
    enumerator: ENUMERATOR,
    session: "P4-1",
    script: SCRIPT,
    defaultModule: "WorldEditor",
    steps: (sel) => l04Steps(cfg, sel),
  };
}

// ── Real kernel ──────────────────────────────────────────────────────────────

const CANCEL_PS = String.raw`
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes
$hwnd = [IntPtr][long]$env:L04_HWND
$pid0 = [int]$env:L04_PID
$el = [System.Windows.Automation.AutomationElement]::FromHandle($hwnd)
if ($el.Current.ProcessId -ne $pid0) { '{"invoked":false,"detail":"window of another process"}'; exit 0 }
$c = New-Object System.Windows.Automation.AndCondition(
  (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::ControlTypeProperty, [System.Windows.Automation.ControlType]::Button)),
  (New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::NameProperty, 'Cancel')))
$all = $el.FindAll([System.Windows.Automation.TreeScope]::Descendants, $c)
if ($all.Count -ne 1) { '{"invoked":false,"detail":"' + $all.Count + ' buttons named Cancel"}'; exit 0 }
$p = $all[0].GetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern)
$p.Invoke()
'{"invoked":true,"detail":"Invoke sent"}'
`;

/**
 * The longest single passive wait the context kernel takes: tools/uia/context.py and
 * tools/uia/context.ts validateContextOptions both refuse `--timeout-ms` above 60000 (one kernel
 * process, bounded since the kernel landed in 38c7348). The cap is kept, not raised.
 */
export const PASSIVE_CHUNK_MS = 60_000;

/**
 * F4-L1 fix (2026-12-01): wait up to `timeoutMs` (the hand wait, OWNER_WAIT_MS = 600 s) for the
 * hand-opened popup in consecutive passive kernel reads of at most `chunkMs` each, instead of one
 * read with a `--timeout-ms` the kernel refuses. Stops at the first read with a popup; a read that
 * throws (a stray window, several popups, a refusal) ends the wait with that error. Each read sends
 * nothing; a popup opened between two reads is read by the next one (`popupPresentAtStart`).
 */
export async function readPassiveInChunks<
  T extends { tree: WalkNode | null; artifact: unknown; detail: string },
>(
  read: (timeoutMs: number) => Promise<T>,
  timeoutMs: number,
  chunkMs: number = PASSIVE_CHUNK_MS,
  now: () => number = Date.now,
): Promise<T> {
  const deadline = now() + timeoutMs;
  let reads = 0;
  for (;;) {
    const slice = Math.max(1, Math.min(chunkMs, deadline - now()));
    const r = await read(slice);
    reads++;
    if (r.tree || now() >= deadline)
      return r.tree
        ? r
        : {
            ...r,
            detail: `${r.detail}; ${reads} passive read(s) over ${Math.round(timeoutMs / 1000)} s`,
          };
  }
}

/** The live kernel; walk.ts takes the step's lane (`ctx.lane`, passed in each walk request). */
export function realKernel(port: number = DEFAULT_PORT): L04Kernel {
  const client = new WorkbenchClient("127.0.0.1", port);
  return {
    windows: async () => {
      const r = await runPowerShell(WINDOWS_SCRIPT, { timeoutMs: 30_000 });
      if (!r.ok) throw new Error(`the window list script failed: ${r.error}`);
      return parseWindows(r.stdout);
    },
    open: (module, menuPath) =>
      runModule(client, { action: "action", module, menuPath: [...menuPath] } as Parameters<
        typeof runModule
      >[1]),
    walk: (t, out) =>
      new Promise((done, fail) => {
        const args = [
          "--import",
          "tsx",
          join(REPO_ROOT, "tools", "uia", "walk.ts"),
          "--pid",
          String(t.pid),
          "--hwnd",
          String(t.hwnd),
          "--class",
          t.className,
          "--title-pattern",
          t.titlePattern,
          "--allow-owned",
          "--label",
          "l04",
          "--out",
          out,
          ...(t.lane?.id ? laneArgv(t.lane) : []),
          "--really",
        ];
        const child = spawn(process.execPath, args, { cwd: REPO_ROOT, windowsHide: true });
        const timer = setTimeout(() => child.kill(), WALK_BOUNDS.budgetMs + 30_000);
        child.on("close", (code) => {
          clearTimeout(timer);
          try {
            const buf = readFileSync(out);
            const doc = JSON.parse(buf.toString("utf-8")) as WalkDoc;
            if (code !== 0 || !doc.tree) throw new Error(`walk.ts exit ${code}`);
            done({ doc, path: out, sha256: createHash("sha256").update(buf).digest("hex") });
          } catch (e) {
            fail(e instanceof Error ? e : new Error(String(e)));
          }
        });
        child.on("error", (e) => {
          clearTimeout(timer);
          fail(e);
        });
      }),
    cancel: async (t) => {
      const r = await runPowerShell(CANCEL_PS, {
        timeoutMs: 15_000,
        env: { L04_HWND: String(t.hwnd), L04_PID: String(t.pid) },
      });
      if (!r.ok) return { invoked: false, detail: `cancel script failed: ${r.error}` };
      const last = r.stdout.trim().split(/\r?\n/).pop() ?? "";
      try {
        return JSON.parse(last) as { invoked: boolean; detail: string };
      } catch {
        return { invoked: false, detail: "cancel script gave no JSON" };
      }
    },
    readText: (p) => (existsSync(p) ? readFileSync(p, "utf-8") : null),
    // F4 C1: L05's passive popup read (context.py --passive): waits for the popup, sends nothing.
    readPopup: async (pid, module, path, timeoutMs) => {
      const read = makeRealKernel({ provider: "uia" }).readPassive;
      if (!read) throw new Error("the L05 kernel has no passive read");
      const window = {
        className: EDITOR_WINDOW_CLASS,
        titlePattern: moduleTitlePattern(module) ?? "^$",
      };
      // The kernel takes at most PASSIVE_CHUNK_MS per read; the hand wait is longer.
      return readPassiveInChunks(async (slice) => {
        const r = await read(pid, window, path, slice);
        return { tree: r.tree as WalkNode | null, artifact: r.artifact, detail: r.detail };
      }, timeoutMs);
    },
  };
}

// ── CLI ──────────────────────────────────────────────────────────────────────

/** L04's own flags, taken out before common.ts parses the rest (its flag list is fixed). */
export function splitL04Flags(argv: readonly string[]): {
  rest: string[];
  ownerCloses: boolean;
  ownerDone: boolean;
  mainHand: boolean;
  handTitle?: string;
} {
  const own = new Set(["--owner-closes", "--owner-done", "--main-hand"]);
  const rest: string[] = [];
  let handTitle: string | undefined;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--hand-title") {
      handTitle = argv[++i];
      continue;
    }
    if (!own.has(argv[i])) rest.push(argv[i]);
  }
  return {
    rest,
    ownerCloses: argv.includes("--owner-closes"),
    ownerDone: argv.includes("--owner-done"),
    mainHand: argv.includes("--main-hand"),
    ...(handTitle?.trim() ? { handTitle: handTitle.trim() } : {}),
  };
}

function valueOf(argv: readonly string[], flag: string): string | undefined {
  const i = argv.indexOf(flag);
  return i >= 0 ? argv[i + 1] : undefined;
}

/**
 * The L04 entry: its own flags, then the refusals that must come before any marker (a blocked D14,
 * a list 1 step without `--owner-done`, a scripted Cancel before D14 passed, `--really` without
 * `--allow-owned`), then common.ts `runWalker`.
 */
export async function main(
  argv: readonly string[],
  over: RunWalkerOverrides & { kernel?: L04Kernel } = {},
): Promise<number> {
  const say = over.out ?? ((l: string) => console.log(l));
  const f = splitL04Flags(argv);
  const policy = over.policy ?? loadPolicy();
  let kernel: L04Kernel | null = over.kernel ?? null;
  const cfg: L04Config = {
    policy,
    ownerCloses: f.ownerCloses,
    ownerDone: f.ownerDone,
    mainHand: f.mainHand,
    handTitle: f.handTitle,
    kernel: (port) => {
      if (!kernel) kernel = realKernel(port);
      return kernel;
    },
  };
  const def = l04Def(cfg);
  if (f.handTitle && isList1Title(policy, f.handTitle)) {
    say(
      `REFUSED: --hand-title "${f.handTitle}" is an Appendix B list 1 dialog: main never opens it; its p4-l04-l1- step runs with --owner-done`,
    );
    return EXIT.refused;
  }
  if (f.rest.includes("--really")) {
    if (!f.rest.includes("--allow-owned")) {
      say("L04 --really needs --allow-owned (every dialog is an owned window)");
      return EXIT.usage;
    }
    const steps = def.steps({
      module: valueOf(f.rest, "--module") ?? def.defaultModule,
      state: {},
      allowOwned: true,
    });
    const sel = selectWalkerSteps(steps, {
      from: valueOf(f.rest, "--from"),
      only: valueOf(f.rest, "--only"),
    });
    if (typeof sel !== "string") {
      const runDir = valueOf(f.rest, "--run-dir");
      for (const s of sel) {
        if (s.id === D14_STEP && s.plan({ module: "", state: {}, allowOwned: true }).length === 0) {
          say(`REFUSED: ${s.title}`);
          return EXIT.refused;
        }
        if (s.id.startsWith("p4-l04-l1-") && !f.ownerDone) {
          say(`REFUSED: ${s.id} is an Appendix B list 1 dialog: it runs only with --owner-done`);
          return EXIT.refused;
        }
        if (s.id.startsWith(`${HAND_PREFIX}-`) && !f.mainHand) {
          say(
            `REFUSED: ${s.id} is a main-hand step (DEC-113 item 1): it runs only with --main-hand`,
          );
          return EXIT.refused;
        }
        const scripted = s
          .plan({ module: "", state: {}, allowOwned: true })
          .some((a) => a.kind === "uia-dialog-cancel");
        if (s.id.startsWith("p4-l04-open-") && scripted && !sel.some((x) => x.id === D14_STEP)) {
          const k = over.kernel ?? {
            readText: (p: string) => (existsSync(p) ? readFileSync(p, "utf-8") : null),
          };
          if (!runDir || !d14Passed(k, runDir)) {
            say(
              `REFUSED: ${s.id} cancels by script and D14 has not passed in this run folder: use --owner-closes`,
            );
            return EXIT.refused;
          }
        }
      }
    }
  }
  return runWalker(def, f.rest, over);
}

if (isMainModule(import.meta.url)) main(process.argv.slice(2)).then((c) => process.exit(c));
