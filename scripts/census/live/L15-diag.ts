/**
 * L15, the Diag Menu and debug-panel walk (PLAN 4.5 L15; design `docs/v2/design/phase4-live-census.md`
 * section 4, row L15; universes.json L15: kinds diag-menu, diag-option, debug-panel).
 *
 * Two steps per mode, both read-only:
 *
 *   p4-l15-<mode>-walk   one passive `uia-read` (tools/uia/walk.ts) of the World Editor window. The
 *                        Diag Menu and DbgUI panels are drawn by the engine inside the render window
 *                        (P3-3 walk: `WorldRenderWindowQt` is a childless Group), so UIA is expected to
 *                        expose none of them. Any node whose name or automation id says "diag" or
 *                        "debug" becomes a `debug-panel` line; the render window's child count is
 *                        recorded as the evidence for "not exposed".
 *   p4-l15-<mode>-diag   the probe pack's `diagRead` (U34, DEC-042: answered in edit mode) once per
 *                        SCR_DebugMenuID option the E14 rows name, by enum name only. Never `diagSet`
 *                        (that is the mutating pack's), never `diagMenu` (it calls SelectMenuByName,
 *                        which changes the shown menu), never an engine id (the compiled engine list is
 *                        empty). An answered read becomes a `diag-option` line with E14's key, so the
 *                        build reconciles it against the E14 row; a reconcile file lists what E14 has
 *                        and this step could or could not read.
 *
 * Edit mode is the default (`--state` absent: mode=edit, selection=none) and is what the P4-1 queue
 * holds. Play mode is a separate block: `--state mode=play` gives the `p4-l15-play-*` steps only, run
 * in a later sitting with `--session` naming it.
 *
 * Usage (design 2.1):
 *   npx --no tsx scripts/census/live/L15-diag.ts [--out plan.json] [--outline file] [--emit-queue q.json]
 *   npx --no tsx scripts/census/live/L15-diag.ts --really --id <lane> --sandbox <dir> --run-dir <dir>
 *       --module WorldEditor [--state mode=play] --from|--only <step>
 *   ... --net-inflight [--state mode=play]   the C25 block alone: `p4-l15-<mode>-net-inflight`, one
 *       ValidateScripts call sent first and passive walks back to back while it is in flight
 *       (P-E01-gui-census-feasibility-L699)
 */

import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { LANE_RECORDED_PID, type PlanAction } from "../../live/dry-run.js";
import { netCall, DEFAULT_PORT } from "../../live/netcall.js";
import { REPO_ROOT, toPlaceholders } from "../../live/paths.js";
import { DEFAULT_BOUNDS as WALK_DEFAULT_BOUNDS } from "../../../tools/uia/walk.js";
import {
  EDITOR_WINDOW_CLASS,
  MODULE_TITLES,
  chooseKey,
  isMainModule,
  laneArgv,
  normalizeLabel,
  runWalker,
  stateTag,
  StopBattery,
  type LiveObservation,
  type ObservedState,
  type WalkerDef,
  type WalkerOptions,
  type WalkerStep,
  type WalkerStepContext,
} from "./common.js";
import type { WindowInfo } from "../../live/s-c-natives.js";

// ── Constants ────────────────────────────────────────────────────────────────

export const SCRIPT = "scripts/census/live/L15-diag.ts";
export const ENUMERATOR = "L15";
/** The probe pack's one NET function (s-d-train1 PROBE_API). */
export const PROBE_API = "ECEN_Probe";
/**
 * The E14 file of the census build (`current-build.json`). P4-5 2026-11-13: the path was pinned to
 * 1.8.0.13 and the 1.9.0.37 play block planned 201 options from it; the 1.9.0.37 E14 file names
 * 204 (DEBUGUI_CHARACTER_HYDRATION_STAMINA_BOOST, DEBUGUI_VEHICLES_SOUNDIMPACT_DIAG and
 * DEBUGUI_AMBIENT_VEHICLE_SPAWNER are new), so those three were never read.
 */
export function e14PathFor(dataDir: string = join(REPO_ROOT, "data", "census")): string {
  const { tag } = JSON.parse(readFileSync(join(dataDir, "current-build.json"), "utf-8")) as {
    tag: string;
  };
  return join(dataDir, "observations", "E14", `${tag}.jsonl`);
}
/** The E14 rows this walk reconciles against: the census build's file. */
export const E14_PATH = e14PathFor();
/** World Editor main window (P3-3 walk: class Qt683QWindowIcon, title "World Editor - <world>"). */
export const WE_WINDOW = {
  className: EDITOR_WINDOW_CLASS,
  titlePattern: MODULE_TITLES.WorldEditor.pattern,
};
/** The module window's object name, the parent of every debug-panel line. */
export const WE_OBJECT_NAME = "worldEditorMain";
/** The engine-drawn viewport (P3-3 walk node 0/15/0/0/0). */
export const RENDER_WINDOW_CLASS = "WorldRenderWindowQt";
/** Per-call timeout of one diagRead (S-D sd-05 answered in 5 to 15 ms). */
export const PROBE_TIMEOUT_MS = 10_000;
/** A node naming a diag or debug surface. */
export const DEBUG_NAME = /diag|debug/i;
/** The only probe parameters a plan may carry: action diagRead and a diagEnum. */
export const ALLOWED_PARAMS: readonly string[] = ["action", "diagEnum"];
/**
 * E14 script options the diag step never reads. DEBUGUI_TASKS_CREATE: P4-1 2026-10-12, the first
 * hand-free run's diag step stopped on a `#32770 "Enfusion engine"` message box after
 * DEBUGUI_DATA_COLLECTION_ENABLE_DIAG answered; DEBUGUI_TASKS_CREATE is the next option in E14
 * order, so the read in flight when the box came up (suspected, not proven: the 2 s window poll
 * cannot pin the read; the per-read window check below can). The pack itself does not refuse it yet.
 */
export const DIAG_READ_HAZARDS: readonly string[] = ["DEBUGUI_TASKS_CREATE"];

/** A message box or a disabled window of the pid that was not in `before` (a modal is up). */
export function modalAfter(
  before: readonly WindowInfo[],
  now: readonly WindowInfo[],
  pid: number,
): WindowInfo | null {
  const had = new Set(
    before.filter((w) => w.className === "#32770" || !w.enabled).map((w) => w.hwnd),
  );
  return (
    now.find(
      (w) => w.pid === pid && (w.className === "#32770" || w.enabled === false) && !had.has(w.hwnd),
    ) ?? null
  );
}

// ── E14 ──────────────────────────────────────────────────────────────────────

export interface E14Option {
  enumName: string;
  path: string[];
  parentPath: string[];
}

export interface E14Index {
  /** Script options with a SCR_DebugMenuID id, in file order. */
  script: E14Option[];
  /** Options whose id is an engine id (`ns::NAME`): not readable while the engine list is empty. */
  engine: number;
  /** Diag menus (no read names a menu without SelectMenuByName). */
  menus: number;
  options: number;
}

/** The E14 rows' SCR_DebugMenuID options (from the `what` text "Id SCR_DebugMenuID.<NAME>"). */
export function indexE14(text: string): E14Index {
  const out: E14Index = { script: [], engine: 0, menus: 0, options: 0 };
  const seen = new Set<string>();
  for (const raw of text.split("\n")) {
    if (!raw.trim()) continue;
    const l = JSON.parse(raw) as Record<string, unknown>;
    if (l.$header) continue;
    if (l.kind === "diag-menu") out.menus++;
    if (l.kind !== "diag-option") continue;
    out.options++;
    const what = typeof l.what === "string" ? l.what : "";
    const m = /\bSCR_DebugMenuID\.([A-Z0-9_]+)\b/.exec(what);
    const key = l.key as { path?: string[] };
    const parent = l.parent_key as { key?: { path?: string[] } } | null;
    if (m && key?.path && parent?.key?.path && !seen.has(m[1])) {
      seen.add(m[1]);
      out.script.push({ enumName: m[1], path: key.path, parentPath: parent.key.path });
    } else if (/ Id \w+::\w+/.test(what)) out.engine++;
  }
  return out;
}

// ── Kernel (injected; the test passes a fake) ───────────────────────────────

export interface WalkNode {
  controlType: string;
  name?: string;
  automationId?: string;
  className?: string;
  childCount?: number;
  children?: WalkNode[];
}

export interface WalkResult {
  doc: {
    tree: WalkNode;
    completed?: boolean | null;
    partial?: boolean | null;
    /** walker.py's own clock: attach plus walk (tools/uia/walk.ts WalkSummary). */
    elapsed_ms?: number | null;
    attach_ms?: number | null;
    /**
     * walker.py's wall clock (epoch ms, the clock of Date.now()) just before attach and just after
     * the walk: the span of its UIA work. Absent from walks taken before 2026-12-19.
     */
    uia_started_epoch_ms?: number | null;
    uia_ended_epoch_ms?: number | null;
    uia_calls?: { count?: number; max_ms?: number; timeouts?: number; errors?: number } | null;
    hung?: { samples?: number; true?: number } | null;
  };
  path: string;
  sha256: string;
}

export interface ProbeAnswer {
  ok: boolean;
  response?: unknown;
  error?: string;
  timedOut?: boolean;
}

export interface L15Kernel {
  e14Text: () => string;
  /** The passive walk of the World Editor window into `outPath` (tools/uia/walk.ts). */
  walk: (ctx: WalkerStepContext, outPath: string) => Promise<WalkResult>;
  /** One probe-pack call; params are only ALLOWED_PARAMS. */
  probe: (params: Record<string, string>, timeoutMs: number) => Promise<ProbeAnswer>;
  /** Write a run-folder artifact (already redacted) and return its sha256. */
  writeArtifact: (path: string, text: string) => string;
}

export function sha256(text: string): string {
  return createHash("sha256").update(text, "utf-8").digest("hex");
}

/**
 * The walk result from walk.ts's exit code and stdout. Its last line's `out` is placeholdered
 * (`%LOCALAPPDATA%\...`, walk.ts toPlaceholders), so the file is read at `outPath`, the path the
 * step passed (P4-1 2026-10-12: reading `summary.out` threw ENOENT inside the child's close
 * handler, an uncaught exception that crashed L15). Throws; the caller rejects.
 */
export function walkResultFrom(
  code: number | null,
  stdout: string,
  outPath: string,
  read: (p: string) => string = (p) => readFileSync(p, "utf-8"),
): WalkResult {
  const last = stdout.trim().split(/\r?\n/).pop() ?? "";
  let summary: { out?: string | null; sha256?: string | null } = {};
  try {
    summary = JSON.parse(last) as typeof summary;
  } catch {
    throw new Error(`walk.ts exit ${code}: its last line is not JSON`);
  }
  if (code !== 0 || !summary.out || !summary.sha256)
    throw new Error(`walk.ts exit ${code}: no walk file`);
  let doc: WalkResult["doc"];
  try {
    doc = JSON.parse(read(outPath)) as WalkResult["doc"];
  } catch (e) {
    throw new Error(
      `walk.ts exit ${code}: the walk file does not read back (${(e as Error).message})`,
    );
  }
  return { doc, path: outPath, sha256: summary.sha256 };
}

/** The real kernel: walk.ts in a child process (the step's `ctx.lane`), netcall.ts for the probe. */
export function realKernel(): L15Kernel {
  return {
    e14Text: () => readFileSync(E14_PATH, "utf-8"),
    walk: (ctx, outPath) =>
      new Promise((resolveWalk, reject) => {
        if (!ctx.lane.id) {
          reject(new StopBattery("stopped", "no --id: walk.ts needs this lane's id"));
          return;
        }
        const args = [
          "--import",
          "tsx",
          join(REPO_ROOT, "tools", "uia", "walk.ts"),
          "--pid",
          String(ctx.pid),
          "--class",
          WE_WINDOW.className,
          "--title-pattern",
          WE_WINDOW.titlePattern,
          "--view",
          "raw",
          "--label",
          "l15-we",
          "--out",
          outPath,
          ...laneArgv(ctx.lane),
          "--really",
        ];
        const child = spawn(process.execPath, args, { cwd: REPO_ROOT, windowsHide: true });
        let out = "";
        child.stdout.on("data", (b: Buffer) => (out += b.toString("utf-8")));
        child.stderr.on("data", () => undefined);
        const kill = (): void => {
          child.kill();
        };
        ctx.signal.addEventListener("abort", kill, { once: true });
        child.on("close", (code) => {
          ctx.signal.removeEventListener("abort", kill);
          try {
            resolveWalk(walkResultFrom(code, out, outPath));
          } catch (e) {
            reject(e);
          }
        });
      }),
    probe: async (params, timeoutMs) => {
      const r = await netCall(PROBE_API, params, { timeoutMs, port: DEFAULT_PORT });
      return { ok: r.ok, response: r.response, error: r.error, timedOut: r.timedOut };
    },
    writeArtifact: (path, text) => {
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, text, { encoding: "utf-8", flag: "wx" });
      return sha256(text);
    },
  };
}

// ── Pure helpers ─────────────────────────────────────────────────────────────

/** The probe pack's facts as a record (s-d-train1 probeFacts). */
export function factsOf(response: unknown): Record<string, string> {
  const r = response as { factKeys?: unknown; factValues?: unknown } | undefined;
  const keys = Array.isArray(r?.factKeys) ? (r!.factKeys as unknown[]) : [];
  const values = Array.isArray(r?.factValues) ? (r!.factValues as unknown[]) : [];
  const out: Record<string, string> = {};
  keys.forEach((k, i) => (out[String(k)] = String(values[i] ?? "")));
  return out;
}

export function statusOf(response: unknown): string | null {
  const s = (response as { status?: unknown } | undefined)?.status;
  return typeof s === "string" ? s : null;
}

/** The line state: only the mode axis (state-matrix: diag-menu and debug-panel declare mode). */
export function lineState(s: ObservedState): ObservedState {
  return { mode: s.mode === "play" ? "play" : "edit" };
}

export function modeOf(s: Pick<WalkerOptions, "state">["state"]): "edit" | "play" {
  return s.mode === "play" ? "play" : "edit";
}

interface Found {
  node: WalkNode;
  path: string;
}

/** Every node of the walk, with its tree path (`0/15/0`), System menu subtree excluded. */
export function nodesOf(root: WalkNode): Found[] {
  const out: Found[] = [];
  const visit = (n: WalkNode, p: string): void => {
    if (n.controlType === "MenuBar" && n.name === "System") return;
    out.push({ node: n, path: p });
    (n.children ?? []).forEach((c, i) => visit(c, `${p}/${i}`));
  };
  visit(root, "0");
  return out;
}

/** debug-panel lines for walk nodes naming a diag or debug surface; the render window's facts. */
export function debugPanelLines(
  w: WalkResult,
  state: ObservedState,
): { lines: LiveObservation[]; render: Found | null; matches: number } {
  const all = nodesOf(w.doc.tree).filter((f) => f.path !== "0");
  const render = all.find((f) => f.node.className === RENDER_WINDOW_CLASS) ?? null;
  const hits = all.filter(
    (f) => DEBUG_NAME.test(f.node.name ?? "") || DEBUG_NAME.test(f.node.automationId ?? ""),
  );
  const names = hits.map((f) => (f.node.automationId ?? "").split(".").pop() ?? "");
  const unnamed = new Map<string, number>();
  const lines = hits.map((f): LiveObservation => {
    const cls = f.node.className ?? "unknown";
    const name = f.node.name ?? "";
    const ord = name.trim() ? undefined : (unnamed.get(cls) ?? 0) + 1;
    if (ord) unnamed.set(cls, ord);
    const id = chooseKey(
      {
        automationId: f.node.automationId,
        className: f.node.className,
        ancestorLabels: [],
        name,
        unnamedOrdinal: ord,
      },
      (o) => names.filter((x) => x === o).length === 1,
    );
    return {
      dim: "ui",
      kind: "debug-panel",
      module: "WorldEditor",
      key: id.key,
      parent_key: {
        dim: "ui",
        kind: "window",
        module: "WorldEditor",
        key: { object_name: WE_OBJECT_NAME },
      },
      origin: "vanilla",
      ...(name ? { label: normalizeLabel(name), label_raw: name } : {}),
      locator: {
        ...(f.node.automationId ? { automationId: f.node.automationId } : {}),
        controlType: f.node.controlType,
        windowClass: WE_WINDOW.className,
      },
      observed_state: lineState(state),
      risk_open_hint: "safe",
      ref: `artifact:${w.sha256}#n/${f.path}`,
      confidence: id.confidence ?? "medium",
      unverified: [
        ...(id.unverified ?? []),
        "named diag or debug by its UIA name or automation id only; not opened",
      ],
    };
  });
  return { lines, render, matches: hits.length };
}

export interface DiagRead {
  enumName: string;
  ok: boolean;
  status: string | null;
  facts: Record<string, string>;
  error?: string;
}

/** A diag-option line for one answered read, keyed as its E14 row. */
export function diagOptionLine(
  opt: E14Option,
  read: DiagRead,
  sha: string,
  state: ObservedState,
): LiveObservation | null {
  if (!read.ok || read.status !== "ok" || read.facts.diagEnum !== opt.enumName) return null;
  return {
    dim: "diag",
    kind: "diag-option",
    module: "Shared",
    key: { path: [...opt.path] },
    parent_key: {
      dim: "diag",
      kind: "diag-menu",
      module: "Shared",
      key: { path: [...opt.parentPath] },
    },
    origin: "vanilla",
    observed_state: lineState(state),
    risk_hint: "safe",
    ref: `artifact:${sha}#d/${opt.enumName}`,
    confidence: "medium",
    unverified: [
      `SCR_DebugMenuID.${opt.enumName} resolved and DiagMenu.GetValue answered (id ${read.facts.diagId ?? "?"}); whether the option is registered in this mode is not shown by a read`,
      "menu path and label taken from the E14 row; the Diag Menu itself is engine-drawn and was not read",
    ],
  };
}

// ── Plan actions ─────────────────────────────────────────────────────────────

function walkAction(step: string, note = "tools/uia/walk.ts; passive"): PlanAction {
  return {
    kind: "uia-read",
    step,
    target: {
      pid: LANE_RECORDED_PID,
      window: { ...WE_WINDOW, allowOwned: false },
    } as unknown as PlanAction["target"],
    readOnly: true,
    view: "raw",
    bounds: { ...WALK_DEFAULT_BOUNDS },
    note,
  };
}

function diagAction(step: string, enumName: string): PlanAction {
  return {
    kind: "net-call",
    target: PROBE_API,
    params: { action: "diagRead", diagEnum: enumName },
    step,
    probes: ["P-U34"],
    timeout_ms: PROBE_TIMEOUT_MS,
    note: enumName,
  };
}

// ── Steps ────────────────────────────────────────────────────────────────────

function artifactPath(ctx: WalkerStepContext, name: string): string {
  return join(ctx.opts.runDir, `L15-${name}-${stateTag(ctx.opts.state)}.json`);
}

export function buildSteps(
  sel: Pick<WalkerOptions, "module" | "state" | "allowOwned">,
  kernel: L15Kernel,
): WalkerStep[] {
  const mode = modeOf(sel.state);
  const walkId = `p4-l15-${mode}-walk`;
  const diagId = `p4-l15-${mode}-diag`;
  let e14: E14Index | null = null;
  const index = (): E14Index => (e14 ??= indexE14(kernel.e14Text()));
  const playNote =
    mode === "play" ? "; play mode entered by the sitting's own step before this block" : "";

  const walk: WalkerStep = {
    id: walkId,
    title: `passive UIA read of the World Editor window for diag and debug surfaces (${mode} mode)`,
    risk: "read-only",
    timeout_ms: WALK_DEFAULT_BOUNDS.budgetMs + 30_000,
    expected: `a walk file; no Diag Menu node (engine-drawn, ${RENDER_WINDOW_CLASS} childless in P3-3)${playNote}`,
    kill_criterion: "any new window: stop; a dialog-like window: handoff; walk.ts non-zero: stop",
    side_effects: [],
    rollback: "none needed",
    plan: () => [walkAction(walkId)],
    run: async (ctx) => {
      const w = await ctx.call("uia-read", () => kernel.walk(ctx, artifactPath(ctx, "we-walk")));
      const r = debugPanelLines(w, ctx.opts.state);
      if (r.lines.length) ctx.emit(r.lines);
      const rc = r.render?.node.childCount ?? r.render?.node.children?.length;
      return {
        status: "observed",
        summary:
          `${r.matches} diag/debug node(s) in UIA; ` +
          (r.render
            ? `${RENDER_WINDOW_CLASS} at n/${r.render.path} has ${rc ?? 0} child(ren)`
            : `no ${RENDER_WINDOW_CLASS} node`) +
          (w.doc.partial ? "; walk partial" : ""),
        artifacts: [{ path: w.path, sha256: w.sha256 }],
      };
    },
  };

  const diag: WalkerStep = {
    id: diagId,
    title: `probe-pack diagRead of each E14 SCR_DebugMenuID option by name (${mode} mode)`,
    risk: "read-only",
    timeout_ms: Math.max(1, index().script.length) * (PROBE_TIMEOUT_MS + 2_000),
    expected: "one answer per option (S-D sd-05: 3 of 3 ok, value 0); a reconcile file",
    kill_criterion:
      "a call unanswered within its timeout: stop, no retry; any new window: stop; an authorization prompt: handoff",
    side_effects: [],
    rollback: "none needed (reads only; no diagSet, no diagMenu)",
    plan: () =>
      index()
        .script.filter((o) => !DIAG_READ_HAZARDS.includes(o.enumName))
        .map((o) => diagAction(diagId, o.enumName)),
    run: async (ctx) => {
      const ix = index();
      const reads: DiagRead[] = [];
      const before = await ctx.windows();
      for (const o of ix.script) {
        if (DIAG_READ_HAZARDS.includes(o.enumName)) continue;
        const params = { action: "diagRead", diagEnum: o.enumName };
        const a = await ctx.call(`diagRead ${o.enumName}`, () =>
          kernel.probe(params, PROBE_TIMEOUT_MS),
        );
        if (a.timedOut)
          throw new StopBattery(
            "stopped",
            `diagRead ${o.enumName} timed out; no retry (D13 rule 5)`,
          );
        reads.push({
          enumName: o.enumName,
          ok: a.ok,
          status: statusOf(a.response),
          facts: factsOf(a.response),
          ...(a.error ? { error: a.error } : {}),
        });
        // P4-1 2026-10-12: the 2 s poll saw the modal only after ~100 more reads could have gone
        // out. Check after every read and send nothing more once a box or a disabled window is up.
        const box = modalAfter(before, await ctx.windows(), ctx.pid);
        if (box)
          throw new StopBattery(
            "handoff",
            `${box.className} "${box.title}" (enabled ${box.enabled}) is up after diagRead ${o.enumName}: no further read sent; owner hand`,
            { diagReadInFlight: o.enumName },
          );
      }
      const readsText =
        toPlaceholders(
          JSON.stringify({ mode, api: PROBE_API, action: "diagRead", reads }, null, 2),
          ctx.opts.ph,
        ) + "\n";
      const readsPath = artifactPath(ctx, "diag-reads");
      const sha = kernel.writeArtifact(readsPath, readsText);
      const byName = new Map(reads.map((r) => [r.enumName, r]));
      const lines = ix.script
        .map((o) => {
          const r = byName.get(o.enumName);
          return r ? diagOptionLine(o, r, sha, ctx.opts.state) : null;
        })
        .filter((l): l is LiveObservation => l !== null);
      if (lines.length) ctx.emit(lines);
      const answered = new Set(lines.map((l) => l.ref.split("#d/")[1] ?? ""));
      const reconcile = {
        mode,
        e14: { menus: ix.menus, options: ix.options, script: ix.script.length, engine: ix.engine },
        read_ok: lines.length,
        not_answered: ix.script
          .filter((o) => !answered.has(o.enumName) && !DIAG_READ_HAZARDS.includes(o.enumName))
          .map((o) => o.enumName),
        hazard_not_read: ix.script
          .filter((o) => DIAG_READ_HAZARDS.includes(o.enumName))
          .map((o) => o.enumName),
        engine_not_read: `${ix.engine} engine option(s): probe.diag_read_engine_ids is empty`,
        other_not_read: ix.options - ix.script.length - ix.engine,
        menus_not_read: `${ix.menus} menu(s): no read names a menu without SelectMenuByName`,
        reads_sha256: sha,
      };
      const recText = JSON.stringify(reconcile, null, 2) + "\n";
      const recPath = artifactPath(ctx, "reconcile");
      const recSha = kernel.writeArtifact(recPath, recText);
      return {
        status: "observed",
        summary: `${lines.length} of ${ix.script.length} E14 script options answered; ${ix.engine} engine and ${ix.menus} menus not readable`,
        artifacts: [
          { path: readsPath, sha256: sha },
          { path: recPath, sha256: recSha },
        ],
      };
    },
  };
  return [walk, diag];
}

export function makeDef(kernel: L15Kernel): WalkerDef {
  return {
    enumerator: ENUMERATOR,
    script: SCRIPT,
    session: "P4-1",
    defaultModule: "WorldEditor",
    steps: (sel) => buildSteps(sel, kernel),
  };
}

// ── NET-in-flight UIA read (C25, runbook G-8) ────────────────────────────────
//
// P-E01-gui-census-feasibility-L699 asks: "While a NET API call is in flight, or in play mode, does
// the UI still answer UIA queries?" The play half was answered on 1.9.0.37 (EV-P4-5-046); the
// NET half never was, because S-C and S-F allow one call at a time (DEC-029). This step is the
// planned exception, in its own block (`--net-inflight`, never in the default queue): one
// ValidateScripts call (S-C U3: read-only, Ok for WORKBENCH in 2,166 ms, EV-S-C-052) is sent first,
// and passive World Editor walks are spawned back to back right after it is sent until it answers.
// Each walk records its own wall-clock span of UIA work (walker.py `uia_started_epoch_ms` /
// `uia_ended_epoch_ms`, the clock of Date.now()), so its overlap with the call is read on one clock.
// `--state mode=play` gives the same step in play mode, which re-proves the play half on the build.
//
// F4 2026-12-19: the first design spawned one walk, waited INFLIGHT_LEAD_MS (1,500 ms) and sent the
// call. walk.ts took 1,450 ms end to end with elapsed_ms 668 (about 780 ms of interpreter start-up
// first), the call went out 1,513 ms after the spawn and took 2,247 ms: the walk had finished
// before the call was sent, and the proven overlap came out negative. Inconclusive by construction.

/** The long read-only NET call the walks overlap (Bohemia's native handler, S-C sc-14). */
export const INFLIGHT_API = "ValidateScripts";
export const INFLIGHT_PARAMS: Readonly<Record<string, string>> = { Configuration: "WORKBENCH" };
/** S-C measured about 2 s; a call without an answer in 60 s stops the step (no retry). */
export const INFLIGHT_TIMEOUT_MS = 60_000;
/** The most walks spawned while the call is out (a walk takes about 1.5 s with start-up). */
export const INFLIGHT_MAX_WALKS = 40;
/** The least proven overlap between walking and the call for any verdict. */
export const MIN_OVERLAP_MS = 500;
export const INFLIGHT_PROBE = "P-E01-gui-census-feasibility-L699";

export interface InflightKernel extends Pick<L15Kernel, "walk" | "writeArtifact"> {
  /** One raw handler call on `port`. */
  net: (
    apiFunc: string,
    params: Record<string, string>,
    timeoutMs: number,
    port: number,
  ) => Promise<ProbeAnswer>;
  /** The harness clock: epoch ms, the clock walker.py's `*_epoch_ms` fields use. */
  now: () => number;
}

export function realInflightKernel(): InflightKernel {
  const k = realKernel();
  return {
    walk: k.walk,
    writeArtifact: k.writeArtifact,
    net: async (apiFunc, params, timeoutMs, port) => {
      const r = await netCall(apiFunc, params, { timeoutMs, port });
      return { ok: r.ok, response: r.response, error: r.error, timedOut: r.timedOut };
    },
    now: () => Date.now(),
  };
}

/** The call's window on the harness clock. */
export interface InflightCall {
  /** Just before the NET call was sent. */
  sendAt: number;
  /** When its answer resolved. */
  answerAt: number;
}

/** One walk: the harness's bracket around walk.ts and walker.py's own document. */
export interface InflightWalk {
  /** Before walk.ts was spawned. */
  spawnAt: number;
  /** When walk.ts had exited. */
  walkEndAt: number;
  doc: WalkResult["doc"];
}

/** The single-walk times of the first design (kept for `inflightVerdict`). */
export interface InflightTimes extends InflightCall {
  spawnAt: number;
  walkEndAt: number;
}

export interface WalkOverlap {
  /** 1-based, in spawn order. */
  walk: number;
  /**
   * Where the walk's span of UIA work came from: walker.py's own clock (`walker-clock`), else the
   * harness bracket with elapsed_ms (`harness-bracket`: surely walking during [walkEndAt - elapsed,
   * spawnAt + elapsed]), else none.
   */
  source: "walker-clock" | "harness-bracket" | "none";
  /** The part of the call window the walk was surely walking in (ms; 0 when none). */
  overlapMs: number;
  /** The slowest UIA call of the walk, attach included (ms), or null. */
  slowestMs: number | null;
  judged: "answered" | "blocked" | "unclear" | "outside";
}

export interface InflightVerdict {
  verdict: "answered" | "blocked" | "inconclusive";
  /** The time walkers were surely walking while the call was surely in flight, summed (ms). */
  overlapMs: number | null;
  reason: string;
  /** Per walk, in spawn order. */
  walks?: WalkOverlap[];
}

/** The span a walk was surely doing UIA work, by the best clock its document allows. */
function walkSpan(
  w: InflightWalk,
): { from: number; to: number; source: WalkOverlap["source"] } | null {
  const s = w.doc.uia_started_epoch_ms;
  const e = w.doc.uia_ended_epoch_ms;
  if (typeof s === "number" && typeof e === "number" && e >= s)
    return { from: s, to: e, source: "walker-clock" };
  const elapsed = w.doc.elapsed_ms;
  if (typeof elapsed === "number" && elapsed > 0)
    return { from: w.walkEndAt - elapsed, to: w.spawnAt + elapsed, source: "harness-bracket" };
  return null;
}

/**
 * The verdict from the call's window and the walks' figures. Pure.
 *
 * Each walk's span of UIA work (walkSpan) intersected with [sendAt, answerAt] is its proven
 * overlap; walks whose overlap is empty are `outside` and judge nothing. The walk sends UIA calls
 * back to back, so if the call holds the UI thread, a UIA call sent inside the overlap waits for
 * the rest of it (or times out at walker.py's 2 s call timeout). Per walk:
 *   - blocked: a UIA timeout or a hung sample, or (overlap at least MIN_OVERLAP_MS) a slowest
 *     call (attach included) of 80 % of the overlap or more;
 *   - answered: no timeout, no hung sample, a slowest call under half the overlap, the walk
 *     completed whole;
 *   - unclear: anything else.
 * The verdict: `inconclusive` when the overlaps sum to under MIN_OVERLAP_MS; `blocked` when any
 * walk is; `answered` when the answered walks' overlaps sum to MIN_OVERLAP_MS or more (a single
 * short walk inside the call proves nothing alone; repeated walks may cover it together);
 * otherwise `inconclusive`.
 */
export function inflightVerdictOf(
  call: InflightCall,
  walks: readonly InflightWalk[],
): InflightVerdict {
  const per: WalkOverlap[] = walks.map((w, i) => {
    const span = walkSpan(w);
    const overlapMs = span
      ? Math.max(0, Math.min(call.answerAt, span.to) - Math.max(call.sendAt, span.from))
      : 0;
    const maxMs = w.doc.uia_calls?.max_ms;
    const attach = w.doc.attach_ms;
    const slowestMs =
      typeof maxMs === "number" ? Math.max(maxMs, typeof attach === "number" ? attach : 0) : null;
    const timeouts = w.doc.uia_calls?.timeouts ?? 0;
    const hung = w.doc.hung?.true ?? 0;
    let judged: WalkOverlap["judged"];
    if (overlapMs <= 0) judged = "outside";
    else if (
      timeouts > 0 ||
      hung > 0 ||
      (overlapMs >= MIN_OVERLAP_MS && slowestMs !== null && slowestMs >= 0.8 * overlapMs)
    )
      judged = "blocked";
    else if (
      slowestMs !== null &&
      slowestMs < 0.5 * overlapMs &&
      w.doc.completed === true &&
      w.doc.partial !== true
    )
      judged = "answered";
    else judged = "unclear";
    return { walk: i + 1, source: span?.source ?? "none", overlapMs, slowestMs, judged };
  });
  const callMs = call.answerAt - call.sendAt;
  const covered = per.reduce((n, p) => n + p.overlapMs, 0);
  const shape = `call ${callMs} ms, ${walks.length} walk(s)`;
  if (walks.length > 0 && per.every((p) => p.source === "none"))
    return {
      verdict: "inconclusive",
      overlapMs: null,
      reason: "the walk files have no elapsed_ms and no walker clock",
      walks: per,
    };
  if (covered < MIN_OVERLAP_MS)
    return {
      verdict: "inconclusive",
      overlapMs: covered,
      reason: `proven overlap ${covered} ms is under ${MIN_OVERLAP_MS} ms (${shape})`,
      walks: per,
    };
  const blocked = per.filter((p) => p.judged === "blocked");
  if (blocked.length > 0) {
    const b = walks[blocked[0].walk - 1].doc;
    return {
      verdict: "blocked",
      overlapMs: covered,
      reason: `UIA held while the call was in flight: walk ${blocked[0].walk} had ${b.uia_calls?.timeouts ?? 0} UIA timeout(s), ${b.hung?.true ?? 0} hung sample(s), slowest UIA call ${blocked[0].slowestMs ?? "?"} ms against ${blocked[0].overlapMs} ms overlap (${shape})`,
      walks: per,
    };
  }
  const answered = per.filter((p) => p.judged === "answered");
  const answeredMs = answered.reduce((n, p) => n + p.overlapMs, 0);
  if (answeredMs >= MIN_OVERLAP_MS)
    return {
      verdict: "answered",
      overlapMs: covered,
      reason: `UIA answered throughout ${answeredMs} ms of the call in flight over ${answered.length} walk(s): slowest UIA call ${Math.max(...answered.map((p) => p.slowestMs ?? 0))} ms, no timeout, walks complete (${shape})`,
      walks: per,
    };
  return {
    verdict: "inconclusive",
    overlapMs: covered,
    reason: `answered walks cover ${answeredMs} ms of the call, under ${MIN_OVERLAP_MS} ms; per walk: ${per
      .filter((p) => p.judged !== "outside")
      .map(
        (p) =>
          `${p.walk} ${p.judged} (slowest ${p.slowestMs ?? "?"} ms, overlap ${p.overlapMs} ms)`,
      )
      .join("; ")} (${shape})`,
    walks: per,
  };
}

/** The verdict for one walk bracketed by the four harness times (the first design's shape). */
export function inflightVerdict(t: InflightTimes, doc: WalkResult["doc"]): InflightVerdict {
  return inflightVerdictOf(t, [{ spawnAt: t.spawnAt, walkEndAt: t.walkEndAt, doc }]);
}

export function buildInflightSteps(
  sel: Pick<WalkerOptions, "module" | "state" | "allowOwned">,
  kernel: InflightKernel,
): WalkerStep[] {
  const mode = modeOf(sel.state);
  const id = `p4-l15-${mode}-net-inflight`;
  const step: WalkerStep = {
    id,
    title: `passive UIA reads of the World Editor window with one ${INFLIGHT_API} call in flight (${mode} mode)`,
    risk: "read-only",
    timeout_ms: INFLIGHT_TIMEOUT_MS + WALK_DEFAULT_BOUNDS.budgetMs + 30_000,
    expected: `walk files and a timing file; verdict answered or blocked for ${INFLIGHT_PROBE}${
      mode === "play" ? "; play mode entered by the sitting's own step before this block" : ""
    }`,
    kill_criterion:
      "the call unanswered within its timeout: stop, no retry; a message box or disabled window after the call: handoff; any new window: stop; walk.ts non-zero: stop" +
      (mode === "play"
        ? `; the ${INFLIGHT_API} call itself (its play-mode side effects are unmeasured) returning an error, leaving play mode or writing any file: stop`
        : ""),
    // S-C U3 measured ValidateScripts in edit mode only; it is no evidence for play mode.
    side_effects: [
      mode === "play"
        ? `Workbench compiles the ${INFLIGHT_PARAMS.Configuration} script configuration during play mode (unmeasured: S-C U3 covers edit mode only)`
        : `Workbench compiles the ${INFLIGHT_PARAMS.Configuration} script configuration in memory (S-C U3: nothing written)`,
    ],
    rollback: "none needed",
    plan: () => [
      {
        kind: "net-call",
        target: INFLIGHT_API,
        params: { ...INFLIGHT_PARAMS },
        step: id,
        probes: [INFLIGHT_PROBE],
        timeout_ms: INFLIGHT_TIMEOUT_MS,
        note: "sent first; the walks run while it is out (the one planned second call in flight)",
      },
      walkAction(
        id,
        `tools/uia/walk.ts; passive; spawned right after the call is sent and again back to back until it answers (at most ${INFLIGHT_MAX_WALKS})`,
      ),
    ],
    run: async (ctx) => {
      const before = await ctx.windows();
      const sendAt = kernel.now();
      let answerAt: number | null = null;
      // The answer time is taken when the answer resolves, not when the walk in progress ends.
      const callP = ctx.call(`net:${INFLIGHT_API}`, () =>
        kernel.net(INFLIGHT_API, { ...INFLIGHT_PARAMS }, INFLIGHT_TIMEOUT_MS, ctx.port).then(
          (a) => ((answerAt = kernel.now()), a),
          (e: unknown) => {
            answerAt = kernel.now();
            throw e;
          },
        ),
      );
      // Read below; this only keeps a call that fails during a walk from being unhandled.
      callP.catch(() => undefined);
      const walks: Array<InflightWalk & { path: string; sha256: string }> = [];
      while (answerAt === null && walks.length < INFLIGHT_MAX_WALKS) {
        const spawnAt = kernel.now();
        const w = await ctx.call("uia-read", () =>
          kernel.walk(ctx, artifactPath(ctx, `net-inflight-walk-${walks.length + 1}`)),
        );
        walks.push({
          spawnAt,
          walkEndAt: kernel.now(),
          doc: w.doc,
          path: w.path,
          sha256: w.sha256,
        });
      }
      const a = await callP;
      const answered = answerAt ?? kernel.now();
      if (a.timedOut)
        throw new StopBattery(
          "stopped",
          `${INFLIGHT_API} unanswered in ${INFLIGHT_TIMEOUT_MS} ms; no retry (D13 rule 5)`,
        );
      const box = modalAfter(before, await ctx.windows(), ctx.pid);
      if (box)
        throw new StopBattery(
          "handoff",
          `${box.className} "${box.title}" (enabled ${box.enabled}) is up after ${INFLIGHT_API}: owner hand`,
        );
      const v = inflightVerdictOf({ sendAt, answerAt: answered }, walks);
      const rel = (x: number | null | undefined): number | null =>
        typeof x === "number" ? Math.round((x - sendAt) * 1000) / 1000 : null;
      const record = {
        probe: INFLIGHT_PROBE,
        mode,
        call: {
          api: INFLIGHT_API,
          params: INFLIGHT_PARAMS,
          ok: a.ok,
          status: statusOf(a.response),
          ...(a.error ? { error: a.error } : {}),
          durationMs: answered - sendAt,
        },
        // Every time is ms after the call was sent, on the harness clock (walker.py's epoch clock).
        walks: walks.map((w, i) => ({
          sha256: w.sha256,
          spawnAfterSendMs: rel(w.spawnAt),
          uiaStartAfterSendMs: rel(w.doc.uia_started_epoch_ms),
          uiaEndAfterSendMs: rel(w.doc.uia_ended_epoch_ms),
          exitAfterSendMs: rel(w.walkEndAt),
          elapsed_ms: w.doc.elapsed_ms ?? null,
          attach_ms: w.doc.attach_ms ?? null,
          uia_calls: w.doc.uia_calls ?? null,
          hung: w.doc.hung ?? null,
          completed: w.doc.completed ?? null,
          partial: w.doc.partial ?? null,
          overlap: v.walks?.[i] ?? null,
        })),
        verdict: { verdict: v.verdict, overlapMs: v.overlapMs, reason: v.reason },
      };
      const recPath = artifactPath(ctx, "net-inflight");
      const recSha = kernel.writeArtifact(recPath, JSON.stringify(record, null, 2) + "\n");
      return {
        // An unproven overlap answers nothing: the step fails and a rerun takes a new run folder.
        status: v.verdict === "inconclusive" ? "fail" : "observed",
        summary: `${v.verdict}: ${v.reason}; ${INFLIGHT_API} ${a.ok ? "answered" : "errored"} in ${answered - sendAt} ms`,
        artifacts: [
          ...walks.map((w) => ({ path: w.path, sha256: w.sha256 })),
          { path: recPath, sha256: recSha },
        ],
      };
    },
  };
  return [step];
}

/** The `--net-inflight` block: only the in-flight step, never the default P4-1 queue. */
export function makeInflightDef(kernel: InflightKernel): WalkerDef {
  return {
    enumerator: ENUMERATOR,
    script: SCRIPT,
    session: "F4-L1",
    defaultModule: "WorldEditor",
    steps: (sel) => buildInflightSteps(sel, kernel),
  };
}

/** `--net-inflight` picks the in-flight block; the flag is not passed on to runWalker. */
export function selectDef(
  argv: readonly string[],
  make: { plain: () => WalkerDef; inflight: () => WalkerDef },
): { def: WalkerDef; argv: string[] } {
  const inflight = argv.includes("--net-inflight");
  return {
    def: inflight ? make.inflight() : make.plain(),
    argv: argv.filter((a) => a !== "--net-inflight"),
  };
}

if (isMainModule(import.meta.url)) {
  const { def, argv } = selectDef(process.argv.slice(2), {
    plain: () => makeDef(realKernel()),
    inflight: () => makeInflightDef(realInflightKernel()),
  });
  runWalker(def, argv).then((c) => process.exit(c));
}
