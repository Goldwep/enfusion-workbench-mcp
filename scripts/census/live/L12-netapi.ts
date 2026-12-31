/**
 * L12: NET payload capture (EXECUTION.md package C6, F2 item; universes.json `L12`). Calls each
 * Bohemia NetApi handler of the G2 K5 set once over the NET API and records what answered: the
 * handler row and one `#resp:` row per top-level key of the answer. Request fields sent in a call
 * answered `Ok` ("request fields as accepted") go to the readback artifact; they become `#req:`
 * rows only if `EMIT_REQ_ROWS` is turned on (a main-session decision: such a row is E04's field
 * name plus a wire `Ok`, so it cannot fail). An error-branch call lists only the fields the source
 * reads before its error return. A failure the handler reports inside an `Ok` answer is noted on
 * every line and in the step summary.
 *
 * The set is the 9 handlers new in 1.9.0.37 plus the two older ones whose fields changed
 * (ExportFBXResource `validationMode`, ExportTXAResource's 8 request fields): 45 E04-only rows
 * under 11 handler prefixes (f4-triage g2.md K5). Request fields are the E04 declaration of the
 * current build; module of every line is E04's module of the handler (a different module is a G1
 * clash). Read from the 1.9 source (`scripts/WorkbenchGameCommon/ResourceInfo.c`):
 *   - World Editor handlers dereference `WorldEditor.GetApi()`; GetSelectedEntities does so with
 *     no null check, so every World Editor step first asks `IsWorldEditorRunning` and calls
 *     nothing when it is not running.
 *   - GetTileHeightmap opens and closes a terrain action (BeginTerrainAction/EndTerrainAction):
 *     reversible, and called only when the GetTerrainInfo readback of the same run folder shows
 *     at least one tile.
 *   - ExportSurfaceMasks writes mask files into `exportDirectory`: the run's scratch folder. It
 *     and GetSurfaceMaterials, like GetTileHeightmap, wait for a GetTerrainInfo readback showing a
 *     tile (what they do on a world with no terrain is not shown).
 *   - ExportFBXResource and ExportTXAResource are sent paths under `<run>/L12-scratch/absent/`,
 *     which does not exist: the FBX handler's GetMetaFile and RegisterResourceFile find nothing
 *     and it answers ERROR before any MetaFile.Save or rebuild; the TXA handler's LoadProfiles
 *     finds no profile and it answers ERROR before TrackExport. Their success branches are not
 *     exercised (recorded in each line's `unverified`).
 *   - GetAnimationExporProfileChannelsInfo is sent the first `.apr` the
 *     GetAnimationExportProfileInfosInProject readback of the same run folder lists (DEC-113 item
 *     8: a vanilla `.apr` copied into the sandbox), else an absent path (answers "Requested
 *     profile does not exist").
 *
 * Never sends RunCommandline, Workbench.Exit or any deny-listed API (dry-run checks the plan).
 * Nothing is typed, no key, no invoke; the window watcher stops a step on any new window.
 *
 *   npx --no tsx scripts/census/live/L12-netapi.ts [--out <plan.json>] [--outline <file>]
 *   npx --no tsx scripts/census/live/L12-netapi.ts --really --id <lane> --sandbox <dir> --run-dir <dir>
 *       --build <tag> --module <ModuleId> (--only <step> | --from <step>)
 * `--module` only names the record; each step writes its own module's obs file (E04's module).
 */

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { REPO_ROOT, toPlaceholders, type PlaceholderContext } from "../../live/paths.js";
import type { PlanAction } from "../../live/dry-run.js";
import type { RawCallResult } from "../../live/s-c-natives.js";
import {
  StopBattery,
  isMainModule,
  obsFilePath,
  runWalker,
  type LiveObservation,
  type WalkerDef,
  type WalkerStep,
  type WalkerStepContext,
} from "./common.js";

export const ENUMERATOR = "L12";
export const SCRIPT = "scripts/census/live/L12-netapi.ts";
/** Folder under the run folder that export requests name. */
export const SCRATCH = "L12-scratch";
/** The handlers new in 1.9.0.37 (universes.json `kind:net-handler` expected note, DEC-024). */
export const NEW_IN_1_9: readonly string[] = [
  "ExportSurfaceMasks",
  "GetAnimationExporProfileChannelsInfo",
  "GetAnimationExportProfileInfosInProject",
  "GetMaterialsByClass",
  "GetResourceValidity",
  "GetSelectedEntities",
  "GetSurfaceMaterials",
  "GetTerrainInfo",
  "GetTileHeightmap",
];
/** Native that reports whether the World Editor is open (E04 `net:native/IsWorldEditorRunning`). */
export const WE_PROBE = "IsWorldEditorRunning";
export const TIMEOUTS = { probe: 10_000, read: 140_000, heavy: 300_000 } as const;
/** Arrays longer than this are summarised in the readback artifact (length and head). */
export const ARRAY_HEAD = 16;

export type NetKind = "net-handler" | "net-field";
export type NetKey = { handler: string } | { handler: string; req: string } | { handler: string; resp: string };

/** One L12 line: the observation schema's net row (E04's shape), with the live fields. */
export interface NetObservation {
  dim: "net";
  kind: NetKind;
  module: string;
  key: NetKey;
  parent_key: { dim: "net"; kind: "net-handler"; module: string; key: { handler: string } } | null;
  origin: "vanilla";
  label?: string;
  class_name?: string;
  observed_state: Record<string, never>;
  children_count?: number;
  ref: string;
  confidence: "high" | "medium" | "low";
  unverified?: string[];
}

/**
 * The key rule a net line must meet, as proposed for `validateLine` (docs/v2/inbox/f4-triage/
 * proposed/C6.md): a net-handler key is exactly `{ handler }`, a net-field key exactly
 * `{ handler, req }` or `{ handler, resp }`, a net-function key exactly `{ native }`. Null when
 * the key fits.
 */
export function netKeyProblem(kind: string, key: unknown): string | null {
  if (!key || typeof key !== "object" || Array.isArray(key)) return "key must be an object";
  const fields = Object.keys(key).sort().join(",");
  const ok: Record<string, string[]> = {
    "net-handler": ["handler"],
    "net-field": ["handler,req", "handler,resp"],
    "net-function": ["native"],
  };
  const want = ok[kind];
  if (!want) return `kind ${kind} is not a net kind`;
  return want.includes(fields) ? null : `a ${kind} row's key must be exactly {${want.join("} or {")}}`;
}

export type StepRisk = WalkerStep["risk"];

/** What the request builders see: the run folder in engine form (forward slashes). */
export interface RequestCtx {
  /** `<run>` with forward slashes. */
  run: string;
  /** The first `.apr` path GetAnimationExportProfileInfosInProject answered in this run, or null. */
  firstProfile: string | null;
}

export interface NetSpec {
  handler: string;
  risk: StepRisk;
  /** Step asks IsWorldEditorRunning first and calls nothing when it is not running. */
  needsWorldEditor: boolean;
  timeoutMs: number;
  request: (c: RequestCtx) => Record<string, unknown>;
  /** What the 1.9 source shows the call does (ResourceInfo.c). */
  why: string;
  sideEffects: string[];
  rollback: string;
  /** Calls whose success branch the request is built to avoid: noted in each line. */
  errorBranchOnly?: string;
  /**
   * With `errorBranchOnly`: the request fields the 1.9 source reads before the error return.
   * Only these may carry a `#req:` row; a field read only after the return gets none.
   */
  readBeforeError?: readonly string[];
  /** How the handler reports failure inside an `Ok` answer (read from the 1.9 source). */
  failure?: (response: Record<string, unknown> | null) => string | null;
  /** Precondition read from the run folder; a reason not to call, or null. */
  skipUnless?: (runDir: string, ph: PlaceholderContext) => string | null;
}

const absent = (c: RequestCtx, name: string): string => `${c.run}/${SCRATCH}/absent/${name}`;

/** The step id of a handler. */
export const stepId = (handler: string): string => `p4-l12-${handler}`;

export function readbackPath(runDir: string, handler: string): string {
  return join(runDir, `${stepId(handler)}.readback.json`);
}

/** Reverse `toPlaceholders` for the placeholders whose value is known (paths read back from a readback). */
export function fromPlaceholders(text: string, ph: PlaceholderContext): string {
  const table: Array<[string, string | undefined]> = [
    ["<sandbox>", ph.sandbox],
    ["<game>", ph.game],
    ["<tools>", ph.tools],
    ["<v2>", ph.v2],
    ["<repo>", ph.repo],
    ["%LOCALAPPDATA%", ph.localAppData],
    ["%USERPROFILE%", ph.userProfile],
  ];
  let out = text;
  for (const [p, v] of table) if (v) out = out.split(p).join(v.replace(/\\/g, "/"));
  return out;
}

function readbackResponse(runDir: string, handler: string): Record<string, unknown> | null {
  const p = readbackPath(runDir, handler);
  if (!existsSync(p)) return null;
  try {
    const o = JSON.parse(readFileSync(p, "utf-8")) as { response?: unknown };
    return o.response && typeof o.response === "object" && !Array.isArray(o.response)
      ? (o.response as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

/** The first `.apr` path an earlier GetAnimationExportProfileInfosInProject step of this run read. */
export function firstProfileIn(runDir: string, ph: PlaceholderContext): string | null {
  const r = readbackResponse(runDir, "GetAnimationExportProfileInfosInProject");
  const list = r?.animationExportProfiles;
  // A summarised array keeps its head (summariseResponse).
  const items = Array.isArray(list)
    ? list
    : list && typeof list === "object" && Array.isArray((list as { head?: unknown }).head)
      ? (list as { head: unknown[] }).head
      : [];
  const first = items.find((x) => typeof x === "string" && /\.apr$/i.test(x));
  return typeof first === "string" ? fromPlaceholders(first, ph) : null;
}

/** Null when the GetTerrainInfo readback of this run shows a tile; else why GetTileHeightmap waits. */
export function terrainTileReason(runDir: string): string | null {
  const r = readbackResponse(runDir, "GetTerrainInfo");
  if (!r) return "no GetTerrainInfo readback in this run folder: run that step first";
  const x = Number(r.tilesX);
  const y = Number(r.tilesY);
  return x >= 1 && y >= 1 ? null : `GetTerrainInfo answered tilesX=${String(r.tilesX)} tilesY=${String(r.tilesY)}: no tile to read`;
}

const NO_SIDE = ["none (reads)"];

/**
 * `#req:` rows go to the merged obs file only when this is true. They are off: the field name is
 * E04's declaration and the only observation is a wire `Ok`, so a `#req:` line could not fail and
 * is not independent of E04 (C6-review finding 1). Whether they count toward G2's closure is the
 * main session's call (proposed/C6-fixes.md); until then they are kept in the readback artifact.
 */
export const EMIT_REQ_ROWS = false;

/**
 * ExportFBXResource / ExportTXAResource answer an `ExportResult` (ResourceInfo.c `enum ExportStatus
 * { OK, ERROR }`). Its fields are declared `private`; whether they reach the wire is not shown, so
 * a missing `status` is not read as success or failure.
 */
export function exportResultFailure(r: Record<string, unknown> | null): string | null {
  const s = r?.status;
  if (s === undefined || s === null) return null;
  if (s === 0 || (typeof s === "string" && /^ok$/i.test(s))) return null;
  return `the answer's status is ${JSON.stringify(s)} (not ExportStatus.OK)${typeof r?.message === "string" && r.message ? `: ${r.message}` : ""}`;
}

/** GetAnimationExporProfileChannelsInfo answers `("error", "Requested profile does not exist", null)` (ResourceInfo.c). */
export function channelsInfoFailure(r: Record<string, unknown> | null): string | null {
  const s = r?.status;
  if (!(typeof s === "string" && /^error$/i.test(s))) return null;
  return `the answer's status is "error"${typeof r?.message === "string" && r.message ? `: ${r.message}` : ""}`;
}

/** ExportSurfaceMasks answers `{ success: api.ExportSurfaceMasks(...) }` (ResourceInfo.c). */
export function surfaceMasksFailure(r: Record<string, unknown> | null): string | null {
  return r?.success === false ? "the answer's success is false (WorldEditorAPI.ExportSurfaceMasks returned false)" : null;
}

/**
 * The call table, in run order: read-only, reversible, mutating (validateQueue's order).
 * Request values: terrain index 0 and tile 0,0 on the sitting's throwaway terrain world; a real
 * material class; one invalid resource name (LoadContainer answers null: validity false).
 */
export const SPECS: readonly NetSpec[] = [
  {
    handler: "GetTerrainInfo",
    risk: "read-only",
    needsWorldEditor: true,
    timeoutMs: TIMEOUTS.read,
    request: () => ({ terrainIndex: 0 }),
    why: "WorldEditorAPI terrain getters, module and API null-checked; no write (ResourceInfo.c GetTerrainInfo)",
    sideEffects: NO_SIDE,
    rollback: "none (reads)",
  },
  {
    handler: "GetSurfaceMaterials",
    risk: "read-only",
    needsWorldEditor: true,
    timeoutMs: TIMEOUTS.read,
    request: () => ({ terrainIndex: 0 }),
    why: "WorldEditorAPI.GetSurfaceMaterials; returns null with no World Editor; no write",
    sideEffects: NO_SIDE,
    rollback: "none (reads)",
    // What the engine does for terrainIndex 0 on a world with no terrain is not shown: wait for a tile.
    skipUnless: (runDir) => terrainTileReason(runDir),
  },
  {
    handler: "GetSelectedEntities",
    risk: "read-only",
    needsWorldEditor: true,
    timeoutMs: TIMEOUTS.read,
    request: () => ({}),
    why: "reads the World Editor selection; GetApi() is not null-checked, hence the IsWorldEditorRunning guard",
    sideEffects: NO_SIDE,
    rollback: "none (reads)",
  },
  {
    handler: "GetResourceValidity",
    risk: "read-only",
    needsWorldEditor: false,
    timeoutMs: TIMEOUTS.read,
    request: () => ({ resources: ["{0000000000000000}L12/absent.et"] }),
    why: "BaseContainerTools.LoadContainer per requested name; no write",
    sideEffects: ["an engine log line for the unresolved resource name"],
    rollback: "none (reads)",
  },
  {
    handler: "GetMaterialsByClass",
    risk: "read-only",
    needsWorldEditor: false,
    timeoutMs: TIMEOUTS.heavy,
    request: () => ({ matClass: "MatPBRBasic" }),
    why: "SearchResources and Resource.Load on every .emat of every loaded addon in one call (heavy); no write",
    sideEffects: ["loads every .emat of the loaded addons (minutes, memory)"],
    rollback: "none (reads)",
  },
  {
    handler: "GetAnimationExportProfileInfosInProject",
    risk: "read-only",
    needsWorldEditor: false,
    timeoutMs: TIMEOUTS.heavy,
    request: () => ({}),
    why: "SearchResources over every .apr; GetRequest returns null; no write",
    sideEffects: NO_SIDE,
    rollback: "none (reads)",
  },
  {
    handler: "GetAnimationExporProfileChannelsInfo",
    risk: "read-only",
    needsWorldEditor: false,
    timeoutMs: TIMEOUTS.read,
    request: (c) => ({ animationExportProfile: c.firstProfile ?? absent(c, "l12-probe.apr") }),
    why: "TxaExporter.LoadProfiles on the profile's folder and channel reads; no write",
    sideEffects: NO_SIDE,
    rollback: "none (reads)",
    failure: channelsInfoFailure,
  },
  {
    handler: "GetTileHeightmap",
    risk: "reversible",
    needsWorldEditor: true,
    timeoutMs: TIMEOUTS.read,
    request: () => ({ terrainIndex: 0, tileX: 0, tileY: 0 }),
    why: "GetTerrainSurfaceTile inside BeginTerrainAction/EndTerrainAction (opens and closes a terrain action)",
    sideEffects: ["a terrain action is opened and closed on the open world (an undo entry may appear)"],
    rollback: "close the throwaway world without saving",
    skipUnless: (runDir) => terrainTileReason(runDir),
  },
  {
    handler: "ExportSurfaceMasks",
    risk: "mutating",
    needsWorldEditor: true,
    timeoutMs: TIMEOUTS.heavy,
    request: (c) => ({ terrainIndex: 0, exportDirectory: `${c.run}/${SCRATCH}/surface-masks` }),
    why: "WorldEditorAPI.ExportSurfaceMasks writes mask files into exportDirectory (the run's scratch folder)",
    sideEffects: ["mask files written under <run>/L12-scratch/surface-masks"],
    rollback: "delete <run>/L12-scratch/surface-masks",
    // Mutating: not called unless the GetTerrainInfo readback of this run shows a tile.
    skipUnless: (runDir) => terrainTileReason(runDir),
    failure: surfaceMasksFailure,
  },
  {
    handler: "ExportFBXResource",
    risk: "mutating",
    needsWorldEditor: false,
    timeoutMs: TIMEOUTS.read,
    request: (c) => ({
      resourcePath: absent(c, "l12-probe.fbx"),
      exportMorphs: false,
      exportSceneHierarchy: false,
      exportSkinning: false,
      validationMode: "Normal",
      materialOverrides: [],
    }),
    why: "GetMetaFile, else RegisterResourceFile, then MetaFile.Save and RebuildResourceFile; an absent path answers ERROR before any save",
    sideEffects: ["RegisterResourceFile is tried on an absent path outside every addon"],
    rollback: "none expected (error branch); check the Resource Browser shows no new entry",
    errorBranchOnly:
      "the request names an absent .fbx so the handler answers ERROR before MetaFile.Save; the success branch is not exercised",
    // ResourceInfo.c ExportFBXResource.GetResponse: only resourcePath is read before the ERROR return.
    readBeforeError: ["resourcePath"],
    failure: exportResultFailure,
  },
  {
    handler: "ExportTXAResource",
    risk: "mutating",
    needsWorldEditor: false,
    timeoutMs: TIMEOUTS.read,
    request: (c) => ({
      sourceFile: absent(c, "l12-probe.fbx"),
      targetFile: absent(c, "l12-probe.txa"),
      profile: absent(c, "l12-probe.apr"),
      numberOfChannels: 0,
      numberOfKeyframes: 0,
      fps: 30,
      keyData: [],
      diffData: [],
    }),
    why: "LoadProfiles, TrackReset/TrackExport, RegisterResourceFile, RebuildResourceFile; an absent profile answers ERROR before TrackExport",
    sideEffects: ["LoadProfiles reads an absent folder"],
    rollback: "none expected (error branch)",
    errorBranchOnly:
      "the request names an absent profile so the handler answers ERROR before TrackExport; the success branch is not exercised",
    // ResourceInfo.c ExportTXAResource.GetResponse: targetFile and profile are read before the
    // ERROR returns (LoadProfiles / GetProfileIndex); the other six only after them (TrackReset,
    // TrackSetChannels).
    readBeforeError: ["profile", "targetFile"],
    failure: exportResultFailure,
  },
];

// ── E04: the declared surface of the current build ───────────────────────────

export interface E04Row {
  kind: string;
  module: string;
  key: { handler?: string; req?: string; resp?: string; native?: string };
}

export function loadE04(): { tag: string; rows: E04Row[] } {
  const tag = (
    JSON.parse(readFileSync(join(REPO_ROOT, "data", "census", "current-build.json"), "utf-8")) as {
      tag: string;
    }
  ).tag;
  const text = readFileSync(
    join(REPO_ROOT, "data", "census", "observations", "E04", `${tag}.jsonl`),
    "utf-8",
  );
  const rows = text
    .split(/\r?\n/)
    .filter((l) => l.trim() && !l.includes('"$header"'))
    .map((l) => JSON.parse(l) as E04Row);
  return { tag, rows };
}

export interface Declared {
  module: string;
  req: string[];
  resp: string[];
}

/** E04's module and declared request and response fields of each handler. */
export function declaredSurface(rows: readonly E04Row[]): Map<string, Declared> {
  const out = new Map<string, Declared>();
  for (const r of rows)
    if (r.kind === "net-handler" && r.key.handler)
      out.set(r.key.handler, { module: r.module, req: [], resp: [] });
  for (const r of rows) {
    if (r.kind !== "net-field" || !r.key.handler) continue;
    const d = out.get(r.key.handler);
    if (!d) continue;
    if (r.key.req !== undefined) d.req.push(r.key.req);
    if (r.key.resp !== undefined) d.resp.push(r.key.resp);
  }
  return out;
}

/** The specs E04 declares, with each one's module; the rest dropped with a reason. */
export function plannedSpecs(
  specs: readonly NetSpec[],
  declared: ReadonlyMap<string, Declared>,
): { planned: Array<{ spec: NetSpec; decl: Declared }>; dropped: Array<{ handler: string; why: string }> } {
  const planned: Array<{ spec: NetSpec; decl: Declared }> = [];
  const dropped: Array<{ handler: string; why: string }> = [];
  for (const spec of specs) {
    const decl = declared.get(spec.handler);
    if (!decl) {
      dropped.push({ handler: spec.handler, why: "no E04 net-handler row on the current build" });
      continue;
    }
    const keys = Object.keys(spec.request({ run: "<run>", firstProfile: null })).sort();
    const want = [...decl.req].sort();
    if (keys.join(",") !== want.join(","))
      dropped.push({
        handler: spec.handler,
        why: `request keys {${keys.join(", ")}} differ from E04's declared {${want.join(", ")}}`,
      });
    else planned.push({ spec, decl });
  }
  return { planned, dropped };
}

// ── Lines ─────────────────────────────────────────────────────────────────────

/** The answer's keys and values with long arrays cut to their head (the readback artifact). */
export function summariseResponse(v: unknown): unknown {
  if (Array.isArray(v))
    return v.length > ARRAY_HEAD
      ? { length: v.length, head: v.slice(0, ARRAY_HEAD).map(summariseResponse) }
      : v.map(summariseResponse);
  if (v && typeof v === "object")
    return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, summariseResponse(x)]));
  return v;
}

const fragment = (s: string): string => encodeURIComponent(s);

export interface LineOpts {
  /** The spec's `errorBranchOnly` note. */
  errorBranchOnly?: string;
  /** With `errorBranchOnly`: the only request fields that may carry a `#req:` row. */
  readBeforeError?: readonly string[];
  /** Write `#req:` lines (default `EMIT_REQ_ROWS`). */
  includeReq?: boolean;
  /** An application-level failure read from the answer (`NetSpec.failure`), or null. */
  failure?: string | null;
}

/**
 * The request fields a `#req:` row may be written for: every field sent, except that for an
 * error-branch-only call only the fields the source reads before the error return.
 */
export function reqFieldsFor(sent: Record<string, unknown>, o: LineOpts): string[] {
  const keys = Object.keys(sent).sort();
  return o.errorBranchOnly ? keys.filter((k) => (o.readBeforeError ?? []).includes(k)) : keys;
}

/**
 * The lines of one answered call: the handler, each top-level key of the answer (`#resp:`), and,
 * only when `includeReq`, each request field `reqFieldsFor` allows (`#req:`). Only for a call
 * whose wire status was `Ok`.
 */
export function buildLines(
  handler: string,
  decl: Declared,
  sha: string,
  sent: Record<string, unknown>,
  r: RawCallResult,
  tag: string,
  o: LineOpts = {},
): NetObservation[] {
  const errorBranchOnly = o.errorBranchOnly;
  const base = `artifact:${sha}#net/${handler}`;
  const parent = { dim: "net" as const, kind: "net-handler" as const, module: decl.module, key: { handler } };
  const response =
    r.response && typeof r.response === "object" && !Array.isArray(r.response)
      ? (r.response as Record<string, unknown>)
      : null;
  const extra = [
    ...(errorBranchOnly ? [errorBranchOnly] : []),
    ...(o.failure ? [`the handler reported a failure inside the Ok answer: ${o.failure}`] : []),
  ];
  const children: NetObservation[] = [];
  for (const k of Object.keys(response ?? {}).sort()) {
    const un = [...extra];
    if (!decl.resp.includes(k)) un.push(`not among E04's declared response fields at ${tag}`);
    if (response![k] === null) un.push("the answer holds this key with the value null");
    children.push({
      dim: "net",
      kind: "net-field",
      module: decl.module,
      key: { handler, resp: k },
      parent_key: parent,
      origin: "vanilla",
      label: k,
      observed_state: {},
      ref: `${base}/resp/${fragment(k)}`,
      confidence: "high",
      ...(un.length ? { unverified: un } : {}),
    });
  }
  for (const k of (o.includeReq ?? EMIT_REQ_ROWS) ? reqFieldsFor(sent, o) : [])
    children.push({
      dim: "net",
      kind: "net-field",
      module: decl.module,
      key: { handler, req: k },
      parent_key: parent,
      origin: "vanilla",
      label: k,
      observed_state: {},
      ref: `${base}/req/${fragment(k)}`,
      confidence: "medium",
      unverified: [
        "accepted: sent in a request the handler answered Ok; whether the NET API would refuse a request key the handler does not declare is not shown, so this does not prove the handler reads the field",
        `the field name was taken from E04's declaration at ${tag}, not read from the answer`,
        ...extra,
      ],
    });
  const handlerUn = [...extra];
  if (!response)
    handlerUn.push(
      `answered Ok with ${r.wire?.payload === "present" ? "a non-object payload" : "no payload"}: no response field read`,
    );
  const head: NetObservation = {
    dim: "net",
    kind: "net-handler",
    module: decl.module,
    key: { handler },
    parent_key: null,
    origin: "vanilla",
    label: handler,
    class_name: handler,
    observed_state: {},
    children_count: children.length,
    ref: base,
    confidence: "high",
    ...(handlerUn.length ? { unverified: handlerUn } : {}),
  };
  return [head, ...children];
}

// ── Steps ─────────────────────────────────────────────────────────────────────

function netAction(target: string, params: Record<string, unknown>, note: string): PlanAction {
  return { kind: "net-call", target, params, note } as PlanAction;
}

export function engineRun(runDir: string): string {
  return runDir.replace(/\\/g, "/").replace(/\/+$/, "");
}

export function buildSteps(
  planned: ReadonlyArray<{ spec: NetSpec; decl: Declared }>,
  tag: string,
): WalkerStep[] {
  return planned.map(({ spec, decl }) => ({
    id: stepId(spec.handler),
    title: `${spec.handler} (${decl.module}): one NET call, record the answer's fields`,
    risk: spec.risk,
    timeout_ms: spec.timeoutMs + (spec.needsWorldEditor ? TIMEOUTS.probe : 0) + 30_000,
    expected: `wire status Ok; the answer's top-level keys (E04 declares ${decl.resp.join(", ") || "none"})`,
    kill_criterion: "any new window, any dialog, a timeout (no retry)",
    side_effects: spec.sideEffects,
    rollback: spec.rollback,
    plan: () => [
      ...(spec.needsWorldEditor
        ? [netAction(WE_PROBE, {}, "read-only: is the World Editor open (guard before the call)")]
        : []),
      netAction(spec.handler, spec.request({ run: "<run>", firstProfile: null }), `${spec.risk}: ${spec.why}`),
    ],
    run: (ctx) => runSpec(ctx, spec, decl, tag),
  }));
}

async function runSpec(
  ctx: WalkerStepContext,
  spec: NetSpec,
  decl: Declared,
  tag: string,
): Promise<{ status: "pass" | "observed"; summary: string; artifacts?: Array<{ path: string; sha256: string }> }> {
  const runDir = ctx.opts.runDir;
  if (spec.needsWorldEditor) {
    const we = await ctx.net(WE_PROBE, {}, TIMEOUTS.probe);
    if (we.timedOut) throw new StopBattery("stopped", `${WE_PROBE}: ${we.error ?? "timed out"}`);
    const running =
      we.ok && we.response && typeof we.response === "object"
        ? (we.response as Record<string, unknown>).IsRunning === true
        : false;
    if (!running)
      return {
        status: "observed",
        summary: `${spec.handler}: World Editor not running (${WE_PROBE} ${we.ok ? "IsRunning not true" : (we.error ?? "failed")}); not called, no row`,
      };
  }
  const wait = spec.skipUnless?.(runDir, ctx.opts.ph) ?? null;
  if (wait) return { status: "observed", summary: `${spec.handler}: ${wait}; not called, no row` };
  if (spec.risk === "mutating") mkdirSync(join(runDir, SCRATCH), { recursive: true });
  const request = spec.request({ run: engineRun(runDir), firstProfile: firstProfileIn(runDir, ctx.opts.ph) });
  if (spec.handler === "ExportSurfaceMasks")
    mkdirSync(String(request.exportDirectory), { recursive: true });
  const r = await ctx.net(spec.handler, request, spec.timeoutMs);
  const art = readbackPath(runDir, spec.handler);
  const respObj =
    r.ok && r.response && typeof r.response === "object" && !Array.isArray(r.response)
      ? (r.response as Record<string, unknown>)
      : null;
  const failure = r.ok ? (spec.failure?.(respObj) ?? null) : null;
  const opts: LineOpts = {
    errorBranchOnly: spec.errorBranchOnly,
    readBeforeError: spec.readBeforeError,
    failure,
  };
  const reqAccepted = reqFieldsFor(request, opts);
  const record = {
    handler: spec.handler,
    module: decl.module,
    build: tag,
    request,
    ok: r.ok,
    timedOut: r.timedOut,
    ...(r.error ? { error: r.error } : {}),
    wire: r.wire ?? null,
    durationMs: r.durationMs,
    response: summariseResponse(r.response ?? null),
    ...(failure ? { failure } : {}),
    // Request fields sent in a call answered Ok; kept here, not as obs rows, while EMIT_REQ_ROWS is off.
    ...(r.ok
      ? {
          reqAccepted,
          ...(spec.errorBranchOnly
            ? { reqNotReadBeforeError: Object.keys(request).sort().filter((k) => !reqAccepted.includes(k)) }
            : {}),
        }
      : {}),
  };
  mkdirSync(dirname(art), { recursive: true });
  writeFileSync(art, toPlaceholders(JSON.stringify(record, null, 2) + "\n", ctx.opts.ph), "utf-8");
  const sha = createHash("sha256").update(readFileSync(art)).digest("hex");
  const artifacts = [{ path: art, sha256: sha }];
  if (r.timedOut)
    throw new StopBattery("stopped", `${spec.handler}: ${r.error ?? "timed out"} (a modal may block the queue)`);
  if (!r.ok)
    return {
      status: "observed",
      summary: `${spec.handler}: ${r.error ?? "not ok"} (wire ${r.wire?.status ?? "none"}); no row`,
      artifacts,
    };
  const lines = buildLines(spec.handler, decl, sha, request, r, tag, opts);
  ctx.emit(lines as unknown as LiveObservation[], obsFilePath(runDir, ENUMERATOR, decl.module, {}));
  const resp = lines.filter((l) => "resp" in l.key).length;
  const req = lines.filter((l) => "req" in l.key).length;
  const counts = `${resp} response field(s), ${req} #req: row(s) (${reqAccepted.length} accepted field(s) in the readback)`;
  if (spec.errorBranchOnly && !failure)
    // The request was built to fail; an answer that does not show the error may mean the success
    // branch (a save, a rebuild) ran, or only that ExportResult's private fields are not on the wire.
    return {
      status: "observed",
      summary: `${spec.handler}: Ok, but the answer does not show the expected ERROR status: check the rollback; ${counts}`,
      artifacts,
    };
  if (failure && !spec.errorBranchOnly)
    return { status: "observed", summary: `${spec.handler}: Ok on the wire, handler failure: ${failure}; ${counts}`, artifacts };
  return {
    status: "pass",
    summary: `${spec.handler}: Ok${failure ? ` (expected error branch: ${failure})` : ""}, ${counts}`,
    artifacts,
  };
}

export function realSteps(): WalkerStep[] {
  const { tag, rows } = loadE04();
  return buildSteps(plannedSpecs(SPECS, declaredSurface(rows)).planned, tag);
}

export const def: WalkerDef = {
  enumerator: ENUMERATOR,
  script: SCRIPT,
  session: "F4-L1",
  defaultModule: "WorldEditor",
  steps: () => realSteps(),
};

if (isMainModule(import.meta.url))
  runWalker(def, process.argv.slice(2)).then((c) => process.exit(c));
