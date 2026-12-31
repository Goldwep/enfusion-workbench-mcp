/**
 * Mechanism sweep runner (PROOF-RULES.md sections 3 and 4; FINISH-PLAN.md 10 step 5). One mode
 * per proposed mechanism rule in `data/census/pointers/mechanisms.json`:
 *
 *   1. Enumerates the rule's population: open rows (no terminal disposition, not recon-only,
 *      target T5 and below it) whose effective path is the rule's `path`, that match its
 *      `selector` and are not on the per-row list (4.4) or in `per_row_excluded`.
 *   2. Splits them: mutating rows (risk not `safe`; the switch rule uses L13's own gates
 *      instead) are skipped and listed; rows with no V row pointer of a `row_claims` claim are
 *      listed; rows whose pointer gives no read-only call are listed with the reason.
 *   3. Chooses the runs: the whole runnable population for a native body (2.8, 4.2), else a
 *      mulberry32 draw of 59 per stratum (stratum = pointer kind x state dependence, 4.3), the
 *      whole stratum when it has fewer.
 *
 * Modes:
 *   --dry-run (default)  print the plan and the counts; touches no Workbench and writes nothing
 *                        unless `--out <file>` is given.
 *   --really --id <lane> handler rules only: Ping first (its buildStamp must be the bundle digest of
 *                        this tree's handlers, else nothing runs), then one read-only NET call per planned row on the live
 *                        Workbench (port 5775 unless `--port`), one evidence record per run with
 *                        the branch keys the answer shows (scripts/live/branches.ts), then the
 *                        rule's check record. Writes `<run>/promote-batch.jsonl` (live results
 *                        for `promote.ts --batch`) and prints the `check` block; never edits the
 *                        rule file (main declares, 3.2).
 *   collect --l13-run <d> the switch rule: reads the L13 walker records of a run folder (L13 runs
 *                        each planned switch, see the printed command), looks for each pointer's
 *                        predicted log line in that launch's session log, and writes one evidence
 *                        record per switch with its `sightings`, then the check record.
 *
 *   npx tsx scripts/census/pointers/sweep.ts <rule id> [--dry-run] [--seed <int>] [--out <file>]
 *   npx tsx scripts/census/pointers/sweep.ts <rule id> --really --id <lane> --run <dir>
 *       [--port 5775] [--params-file <json>] [--session <evidence session>]
 *   npx tsx scripts/census/pointers/sweep.ts <rule id> collect --l13-run <dir> [--session <id>]
 *   npx tsx scripts/census/pointers/sweep.ts --all --dry-run [--verbose] [--out <plans.json>]
 *   npx tsx scripts/census/pointers/sweep.ts --handlers --dry-run   (every per-handler rule)
 * `--verbose` lists the skipped mutating rows and each row with no call; `--out` writes every list.
 *
 * A rule id is a proposed rule's, or a per-handler rule `data/census/mechanisms.json` declares
 * (`M-net-api-<handler>-1`, its `what` naming `<Class>.GetResponse`; DEC-124 item 24): the latter
 * takes the path and the mutating policy of the proposed handler rule it was split from, and its
 * population is the rows with a row pointer whose chain starts at that handler's GetResponse.
 * `--handlers` plans every declared per-handler rule; `--all` the proposed rules.
 *
 * `--sandbox <addons folder>` (the folder holding `EMCP2_sandbox`): a mutating member is not skipped
 * when its row and its parent action are risk `mutating` (never destructive, credential or external)
 * and a live battery already runs that parent action against throwaway fixtures (`batteryCoverage`:
 * FINAL-editors' sandbox-only and reversible steps, P4-5's NET steps in the `_throwaway/P4` world).
 * Such members form their own `|fixture` stratum and the plan lists the battery steps covering each.
 * A `--really` run refuses them unless `<sandbox>/EMCP2_sandbox/EMCP2_sandbox.gproj` exists and each
 * has request fields (a P4-5 NET step's, or `--params-file`); the launch must have the sandbox open
 * with `editor-fixtures.ts --layout sandbox` planted (the Ping answer does not name the project).
 *
 * A rule run also writes `<run>/sweep-run.json` (rule, build, handler stamp, check evidence, the
 * outcome per row), which `record-check.ts` reads. `--readback-file <json>` (`{ "<row id or mcp
 * action>": { "field": "<dotted path>", "equals"?: <json> } }`) names the answer field each call
 * reads back: the row fails when the field is missing or differs from `equals`, and its evidence
 * record says which field was compared (`detail.readback`), the oracle `record-check.ts` names.
 *
 * `--branches` (PROOF-RULES.md 2.5, DEC-124 item 23): branch evidence for guarded repo row pointers,
 * outside any rule. The population is the open rows (no disposition, below their target tier) that
 * hold a V repo `calls` or `dispatches` pointer whose chain proves "runs"; a row with an unguarded
 * such pointer needs no run. Rows labelled not `safe` under a safe parent action are held (listed,
 * never run); a mutating parent action runs only with `--sandbox`, on battery fixtures as above.
 *   --branches --dry-run [--out <plan.json>]   the plan: per row the tool action, handler, the
 *       branch keys expected and the request, or "params needed" when the request leaves a
 *       request-decided guard on the other side (give the fields in `--params-file`, keyed by row
 *       id or mcp action). A guard neither the request nor a handler trace mark can show is listed.
 *   --branches --really --id <lane> --run <dir> --oracle <label> [--params-file <json>] [--port n]
 *       Ping first: its buildStamp must be the bundle digest of this tree's handlers. A plan with a
 *       mutating-parent fixture row runs only when the lane's lease records the sandbox's .gproj
 *       (the walkers' identity read, DEC-032). Then one
 *       handler call per runnable row through `netCall`, each exchange read by the branch capture
 *       (scripts/live/branch-capture.ts) under that stamp, one evidence record per row with its keys
 *       and `handler_stamp`. A row whose expected key is not in its record fails and is never
 *       promoted. `<run>/promote-batch.jsonl` holds the passing rows only, as live results naming
 *       the parent action, with no `confirm_risk`; `<run>/branches-run.json` every outcome. A
 *       closing Ping must answer the same stamp, else every outcome fails and nothing is promoted. The
 *       oracle label is the caller's (a main ruling, PROOF-RULES 2.5): never the weak one. A run
 *       whose proof is the handler's trace reply only takes `--oracle log-line` (DEC-126 item 2).
 *   `--only <row id>` (repeatable) narrows the population.
 *
 * Exit: 0 ok; 1 refused or a failed run; 2 usage.
 */

import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { effectivePath } from "../../../src/census/coverage.js";
import { loadPolicy as loadCensusPolicy } from "../../../src/census/census-config.js";
import { censusPaths, loadLedger, type CensusPaths } from "../../../src/census/ledger-io.js";
import { HANDLER_DIR, perRowReason, readPointerFiles, selectorMatches } from "../../../src/census/pointers.js";
import type { MechanismRule, MechanismSelector, PointerRecord, Row } from "../../../src/census/schemas.js";
import { ORACLES } from "../../../src/census/vocab.js";
import { branchKeys } from "../../../src/census/pointers.js";
import { bundleDigest } from "../../../src/workbench/client.js";
import { mulberry32 } from "../blind.js";
import { leaseProjectRefusal } from "../live/common.js";
import { BranchCapture, branchesFor } from "../../live/branch-capture.js";
import { answerRefusal, branchesFromHandlerRun, guardSide, requestDecidable } from "../../live/branches.js";
import { isMainModule, liveGateReason, optionValues, parseArgs, type ParsedArgs } from "../../live/cli.js";
import { writeEvidence, DEFAULT_EVIDENCE_DIR } from "../../live/evidence.js";
import { Lane } from "../../live/lane.js";
import { netCall, DEFAULT_PORT, type NetCallResult } from "../../live/netcall.js";
import { REPO_ROOT, defaultPlaceholderContext, insideGitWorkTree } from "../../live/paths.js";
import { deniedApi, deniedApiNames, loadPolicy } from "../../live/policy.js";
import { buildEditors, SESSION as FINAL_EDITORS } from "../../live/final-editors.js";
import { buildSequence, SESSION as P4_5 } from "../../live/p4-5.js";
import { SANDBOX_NAME } from "../../live/paths.js";

export const SAMPLE_N = 59;
export const DEFAULT_SEED = 20261218;
export const PROPOSALS_FILE = join("pointers", "mechanisms.json");

// ── Proposal file ────────────────────────────────────────────────────────────

/**
 * A proposed rule: the fields of `mechanismRuleSchema` (anchors may be empty until the
 * `mech:<id>` mechanism pointer is generated) plus the population's path and its basis pointers.
 */
export type ProposedRule = Omit<MechanismRule, "anchors"> & {
  anchors: string[];
  status: "proposed";
  /** The effective path of the rule's population (rows rarely carry `chosen_path`). */
  path: string;
  /** Existing pointer ids that show the shared code path (the basis the rule rests on). */
  basis_pointers: string[];
  /** Whether risk `mutating` rows are skipped (false only where another gate governs, L13). */
  skip_mutating: boolean;
  owed: string[];
  /** A per-handler rule: the handler class whose GetResponse is the dispatcher. */
  dispatcher?: string;
};

export interface ProposalFile {
  note: string;
  build: string;
  rules: ProposedRule[];
  withheld: Array<{ name: string; path: string; rows: number; reason: string }>;
}

export function readProposals(paths: CensusPaths): ProposalFile {
  return JSON.parse(readFileSync(join(paths.root, PROPOSALS_FILE), "utf-8")) as ProposalFile;
}

/** The path whose proposed rule the per-handler rules were split from (scratch declare-rules.ts). */
export const HANDLER_PATH = "net-api-handler";

/**
 * The per-handler rules of `data/census/mechanisms.json` as sweep rules: each declared rule whose
 * `what` begins `<Class>.GetResponse dispatches`, with the path and `skip_mutating` of the proposed
 * rule on the handler path.
 */
export function declaredHandlerRules(declared: readonly Record<string, unknown>[], proposals: ProposalFile): ProposedRule[] {
  const base = proposals.rules.find((r) => r.path === HANDLER_PATH);
  const out: ProposedRule[] = [];
  for (const d of declared) {
    const cls = typeof d.what === "string" ? /^(\w+)\.GetResponse dispatches\b/.exec(d.what)?.[1] : undefined;
    if (cls === undefined || typeof d.id !== "string") continue;
    out.push({
      ...(d as unknown as MechanismRule),
      anchors: (d.anchors as string[] | undefined) ?? [],
      status: "proposed",
      path: base?.path ?? HANDLER_PATH,
      basis_pointers: (d.basis_pointers as string[] | undefined) ?? [],
      skip_mutating: base?.skip_mutating ?? true,
      owed: [],
      dispatcher: cls,
    });
  }
  return out.sort((a, b) => (a.id < b.id ? -1 : 1));
}

/** `data/census/mechanisms.json`, or an empty list when it is absent. */
export function readDeclared(paths: CensusPaths): Record<string, unknown>[] {
  const file = join(paths.root, "mechanisms.json");
  if (!existsSync(file)) return [];
  const v = JSON.parse(readFileSync(file, "utf-8")) as unknown;
  return Array.isArray(v) ? (v as Record<string, unknown>[]) : [];
}

// ── Planning (pure) ──────────────────────────────────────────────────────────

const TIERS = ["T0", "T1", "T2", "T3", "T4", "T5"];
const ROW_CLAIM_SET = new Set(["calls", "dispatches", "reads-switch"]);

/**
 * One step of a live battery that already runs a parent action against throwaway fixtures: the
 * FINAL-editors pass (`scripts/live/final-editors.ts`, fixtures of `editor-fixtures.ts`, mutating
 * steps only where the 2.0 guard confines them to `EMCP2_sandbox`) and P4-5 (`scripts/live/p4-5.ts`,
 * raw NET calls inside the unsaved `_throwaway/P4` tiny world).
 */
export interface BatteryStep {
  battery: string;
  step: string;
  /** The parent action the step runs: `mcp:action/<tool>.<action>` or `mcp:handler-action/<Class>.<action>`. */
  action: string;
  risk: "reversible" | "mutating";
  /** Handler request fields, for a step that is itself a NET call (P4-5); null for an MCP tool step. */
  params: Record<string, unknown> | null;
}

/** Parent action id to the battery steps that run it against throwaway fixtures. */
export type BatteryCoverage = ReadonlyMap<string, readonly BatteryStep[]>;

/** The coverage of the live batteries' step tables (non-read-only steps only). */
export function batteryCoverage(
  editors: ReturnType<typeof buildEditors> = buildEditors(),
  p45: ReturnType<typeof buildSequence> = buildSequence(),
): Map<string, BatteryStep[]> {
  const out = new Map<string, BatteryStep[]>();
  const add = (s: BatteryStep): void => {
    const l = out.get(s.action);
    if (l) l.push(s);
    else out.set(s.action, [s]);
  };
  for (const e of editors)
    for (const s of e.steps) {
      if (s.hand || s.offline || s.tool === "owner" || s.risk === "read-only") continue;
      if (s.risk === "mutating" && !s.sandboxOnly) continue;
      const action = typeof s.args.action === "string" ? s.args.action : "run";
      add({ battery: FINAL_EDITORS, step: s.id, action: `mcp:action/${s.tool}.${action}`, risk: s.risk, params: null });
    }
  for (const e of p45) {
    if (e.kind !== "net" || e.risk === "read-only" || !e.apiFunc.startsWith("EMCP_WB_")) continue;
    const action = typeof e.params.action === "string" ? e.params.action : "run";
    add({ battery: P4_5, step: e.id, action: `mcp:handler-action/${e.apiFunc}.${action}`, risk: e.risk, params: e.params });
  }
  return out;
}

export type Call =
  | {
      kind: "net";
      apiFunc: string;
      params: Record<string, unknown>;
      parent: string;
      /** Set for a mutating member run in the sandbox: the battery steps that already run its parent action. */
      fixture?: { covered_by: string[]; needs_params: boolean };
    }
  | { kind: "l13"; switch: string; observable: string };

export interface PlannedRow {
  row: string;
  pointer: string;
  pointerKind: string;
  stratum: string;
  call: Call;
  /** Branch keys the chain needs (2.5); empty when unguarded. */
  needs: string[];
}

export interface SweepPlan {
  rule: string;
  path: string;
  mode: "sweep" | "sample";
  build: string;
  population: number;
  perRow: string[];
  mutating: string[];
  /** Mutating members kept because `--sandbox` is given and a battery already runs their parent action. */
  fixture: Array<{ row: string; parent: string; covered_by: string[] }>;
  noPointer: string[];
  noCall: Array<{ row: string; why: string }>;
  runnable: PlannedRow[];
  strata: Array<{ name: string; size: number; n: number }>;
  seed: number | null;
  runs: PlannedRow[];
}

export interface PlanInput {
  rule: ProposedRule;
  rows: readonly Row[];
  pointers: readonly PointerRecord[];
  build: string;
  seed?: number;
  /** Extra request fields per MCP action id (`--params-file`). */
  params?: Record<string, Record<string, unknown>>;
  /** Policy deny list (API names). */
  denied?: string[];
  /**
   * The addons folder holding `EMCP2_sandbox` (`--sandbox`). With it, a mutating member is run, not
   * skipped, when its row and parent action are risk `mutating` (never destructive, credential or
   * external) and a battery of `coverage` already runs that parent action against throwaway fixtures.
   */
  sandbox?: string;
  coverage?: BatteryCoverage;
}

/** The parent action ids of a repo pointer: its MCP action and the handler action it selects. */
function parentIds(p: PointerRecord): string[] {
  if (p.kind !== "repo") return [];
  const cls = handlerClass(p);
  const action = p.mcp_action.slice(p.mcp_action.lastIndexOf(".") + 1);
  return cls ? [p.mcp_action, `mcp:handler-action/${cls}.${action}`] : [p.mcp_action];
}

/** The battery steps covering a pointer's parent action, when `--sandbox` lets a mutating member run. */
function fixtureSteps(p: PointerRecord, input: Pick<PlanInput, "sandbox" | "coverage">): BatteryStep[] {
  if (!input.sandbox || !input.coverage || p.kind !== "repo") return [];
  return parentIds(p).flatMap((id) => input.coverage!.get(id) ?? []);
}

/** The selector without its claim part (the population filter; the claim is the pointer's). */
function rowSelector(sel: MechanismSelector): MechanismSelector | null {
  const { claim: _claim, ...rest } = sel;
  return Object.keys(rest).length > 0 ? (rest as MechanismSelector) : null;
}

/** Open, target T5, below T5, not recon-only, not aggregate, on the rule's path and selector. */
export function populationOf(rule: ProposedRule, rows: readonly Row[]): Row[] {
  const sel = rowSelector(rule.selector);
  return rows.filter(
    (r) =>
      !r.aggregate &&
      !r.disposition &&
      !r.provisional &&
      r.target_tier === "T5" &&
      TIERS.indexOf(r.tier) < 5 &&
      effectivePath(r) === rule.path &&
      (sel === null || selectorMatches(sel, r, null)),
  );
}

/** A chain whose guards are not all decided by the request (its own stratum, 4.3). */
export function stateDependent(p: PointerRecord): boolean {
  return p.chain.some((h) => h.guards.some((g) => !requestDecidable(g.cond))) || (p.kind === "script" && p.ifdef.length > 0);
}

/**
 * Whether an exe `observable` reads as log text the walker can search for, not a described
 * effect: described effects are written as lower-case prose ("process exits with code 0 ...").
 */
export function isLogLine(observable: string): boolean {
  return /^[^a-z]/.test(observable.trim());
}

function handlerClass(p: PointerRecord): string | null {
  if (p.kind !== "repo") return null;
  if (p.handler) return p.handler.class;
  const m = /@([A-Za-z_]\w*)\.[A-Za-z_]\w*$/.exec(p.chain[0]?.at ?? "");
  return m ? m[1] : null;
}

/** The read-only call a row's pointer gives, or the reason there is none. */
export function callFor(
  rule: ProposedRule,
  row: Row,
  p: PointerRecord,
  byId: ReadonlyMap<string, Row>,
  input: Pick<PlanInput, "params" | "denied" | "sandbox" | "coverage">,
): Call | string {
  if (rule.path === "cli") {
    if (p.kind !== "exe") return "not an exe parser pointer";
    if (p.value !== "presence") return "a value switch: L13 passes bare switches only";
    if (p.observable === null) return "the pointer predicts no observable";
    if (!isLogLine(p.observable)) return "the observable is a described effect, not a log line";
    const name = (row.id.startsWith("cli:") ? row.id.slice(4) : (row.label ?? row.id)).replace(/^-+/, "");
    return { kind: "l13", switch: name, observable: p.observable };
  }
  if (p.kind === "script") return "the chain starts at a plugin: it runs under the plugin-run rule";
  if (p.kind !== "repo") return `a ${p.kind} pointer gives no handler call`;
  const cls = handlerClass(p);
  if (!cls) return "no handler class on the chain";
  const action = p.mcp_action.slice(p.mcp_action.lastIndexOf(".") + 1);
  const steps = fixtureSteps(p, input);
  const fixtureOk = steps.length > 0 && (row.risk === "safe" || row.risk === "mutating");
  let mutatingParent = false;
  for (const id of parentIds(p)) {
    const parent = byId.get(id);
    if (!parent || parent.risk === "safe") continue;
    if (parent.risk === "mutating" && fixtureOk) mutatingParent = true;
    else return `the parent action is ${parent.risk}${parent.risk === "mutating" && input.sandbox ? " and no battery runs it against fixtures" : ""}`;
  }
  const denied = input.denied ? deniedApi(cls, input.denied) : null;
  if (denied) return `${cls} is on the policy deny list (${denied})`;
  if (row.risk !== "safe" || mutatingParent) {
    if (!fixtureOk) return `the row is ${row.risk}`;
    const net = steps.find((s) => s.params !== null)?.params ?? {};
    const own = input.params?.[p.mcp_action];
    return {
      kind: "net",
      apiFunc: cls,
      params: { ...net, ...(own ?? {}), action },
      parent: p.mcp_action,
      fixture: { covered_by: steps.map((s) => `${s.battery} ${s.step}`), needs_params: own === undefined && steps.every((s) => s.params === null) },
    };
  }
  return { kind: "net", apiFunc: cls, params: { action, ...(input.params?.[p.mcp_action] ?? {}) }, parent: p.mcp_action };
}

/** Seeded draw of `n` from `ids` (sorted first), without replacement: partial Fisher-Yates. */
export function drawRows(ids: readonly string[], n: number, seed: number): string[] {
  const a = [...ids].sort();
  const rnd = mulberry32(seed);
  const k = Math.min(n, a.length);
  for (let i = 0; i < k; i++) {
    const j = i + Math.floor(rnd() * (a.length - i));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, k).sort();
}

export function planSweep(input: PlanInput): SweepPlan {
  const { rule, rows, pointers, build } = input;
  const byId = new Map(rows.map((r) => [r.id, r]));
  const own = new Map<string, PointerRecord[]>();
  for (const p of pointers) {
    if (p.confidence !== "V" || !ROW_CLAIM_SET.has(p.claim) || !(rule.row_claims as string[]).includes(p.claim)) continue;
    if (rule.path === "cli" && (p.kind !== "exe" || p.parser !== "engine")) continue;
    // A per-handler rule: only chains that start at its handler's GetResponse.
    if (rule.dispatcher !== undefined && (handlerClass(p) !== rule.dispatcher || !(p.chain[0]?.at ?? "").endsWith(`@${rule.dispatcher}.GetResponse`)))
      continue;
    const list = own.get(p.row);
    if (list) list.push(p);
    else own.set(p.row, [p]);
  }
  const plan: SweepPlan = {
    rule: rule.id,
    path: rule.path,
    mode: rule.native_body ? "sweep" : "sample",
    build,
    population: 0,
    perRow: [],
    mutating: [],
    fixture: [],
    noPointer: [],
    noCall: [],
    runnable: [],
    strata: [],
    seed: null,
    runs: [],
  };
  for (const row of populationOf(rule, rows)) {
    if (rule.dispatcher !== undefined && !own.has(row.id)) continue;
    plan.population++;
    if (rule.per_row_excluded.includes(row.id) || perRowReason(row, false)) {
      plan.perRow.push(row.id);
      continue;
    }
    const ps = (own.get(row.id) ?? []).sort((a, b) => (a.id < b.id ? -1 : 1));
    if (rule.skip_mutating && row.risk !== "safe" && !(row.risk === "mutating" && ps.some((p) => fixtureSteps(p, input).length > 0))) {
      plan.mutating.push(row.id);
      continue;
    }
    if (ps.length === 0) {
      plan.noPointer.push(row.id);
      continue;
    }
    let why = "";
    let chosen: PlannedRow | null = null;
    // A read-only call is preferred; a fixture call is chosen only when no pointer gives one.
    const calls = ps.map((p) => [p, callFor(rule, row, p, byId, input)] as const);
    const ordered = [
      ...calls.filter(([, c]) => typeof c === "string" || !(c.kind === "net" && c.fixture)),
      ...calls.filter(([, c]) => typeof c !== "string" && c.kind === "net" && c.fixture),
    ];
    for (const [p, c] of ordered) {
      if (typeof c === "string") {
        why ||= c;
        continue;
      }
      chosen = {
        row: row.id,
        pointer: p.id,
        pointerKind: p.kind,
        stratum: `${p.kind}|${stateDependent(p) ? "state" : "plain"}${c.kind === "net" && c.fixture ? "|fixture" : ""}`,
        call: c,
        needs: branchKeys(p),
      };
      break;
    }
    if (chosen) {
      plan.runnable.push(chosen);
      if (chosen.call.kind === "net" && chosen.call.fixture)
        plan.fixture.push({ row: row.id, parent: chosen.call.parent, covered_by: chosen.call.fixture.covered_by });
    } else plan.noCall.push({ row: row.id, why });
  }
  const strata = new Map<string, PlannedRow[]>();
  for (const r of plan.runnable) {
    const l = strata.get(r.stratum);
    if (l) l.push(r);
    else strata.set(r.stratum, [r]);
  }
  if (plan.mode === "sweep") {
    plan.runs = [...plan.runnable];
    plan.strata = [...strata].map(([name, l]) => ({ name, size: l.length, n: l.length }));
  } else {
    plan.seed = input.seed ?? DEFAULT_SEED;
    for (const [name, l] of [...strata].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
      const drawn = new Set(drawRows(l.map((r) => r.row), SAMPLE_N, plan.seed));
      plan.strata.push({ name, size: l.length, n: drawn.size });
      plan.runs.push(...l.filter((r) => drawn.has(r.row)));
    }
  }
  plan.runs.sort((a, b) => (a.row < b.row ? -1 : 1));
  return plan;
}

/** The L13 walker command for a switch plan (bare switches, one launch each). */
export function l13Command(plan: SweepPlan): string {
  const sw = plan.runs.flatMap((r) => (r.call.kind === "l13" ? ["--switch", `-${r.call.switch}`] : []));
  return `npx --no tsx scripts/census/live/L13-cli.ts ${sw.join(" ")} --really --id <lane> --run <run dir>`;
}

export function planText(plan: SweepPlan, verbose = false): string {
  const out = [
    `rule ${plan.rule} (path ${plan.path}, ${plan.mode}${plan.seed !== null ? `, seed ${plan.seed}` : ""}, build ${plan.build})`,
    `  population ${plan.population}: per-row list ${plan.perRow.length}, mutating skipped ${plan.mutating.length}, ` +
      `no row pointer ${plan.noPointer.length}, no read-only call ${plan.noCall.length}, runnable ${plan.runnable.length}` +
      `${plan.fixture.length > 0 ? ` (${plan.fixture.length} mutating on sandbox fixtures)` : ""}, runs ${plan.runs.length}`,
  ];
  if (plan.fixture.length > 0) {
    const byBattery = new Map<string, Set<string>>();
    for (const f of plan.fixture)
      for (const c of f.covered_by) {
        const b = c.slice(0, c.indexOf(" "));
        const s = byBattery.get(b) ?? new Set<string>();
        s.add(f.row);
        byBattery.set(b, s);
      }
    for (const [b, s] of byBattery) out.push(`  battery ${b} covers ${s.size} member(s)`);
    if (verbose) for (const f of plan.fixture) out.push(`  fixture ${f.row} via ${f.parent}: ${f.covered_by.join("; ")}`);
  }
  for (const s of plan.strata) out.push(`  stratum ${s.name}: ${s.size} runnable, ${s.n} to run`);
  const why = new Map<string, number>();
  for (const x of plan.noCall) why.set(x.why, (why.get(x.why) ?? 0) + 1);
  for (const [w, n] of why) out.push(`  no call: ${n} x ${w}`);
  if (verbose && plan.mutating.length > 0) out.push(`  mutating (skipped): ${plan.mutating.join(", ")}`);
  if (verbose) for (const x of plan.noCall) out.push(`  no call ${x.row}: ${x.why}`);
  if (plan.path === "cli" && plan.runs.length > 0) out.push(`  L13: ${l13Command(plan)}`);
  return out.join("\n");
}

// ── Live and collect ─────────────────────────────────────────────────────────

interface Outcome {
  row: string;
  verdict: "pass" | "fail";
  cause?: string;
  evidence: string;
  parent: string;
}

/** The answer field a call reads back (`--readback-file`), keyed by row id or mcp action. */
export interface ReadbackSpec {
  field: string;
  equals?: unknown;
}

/** The run summary `record-check.ts` reads: `<run>/sweep-run.json`. */
export interface SweepRunSummary {
  rule: string;
  build: string;
  /** The Ping buildStamp of the run (null for the switch rule, which calls no handler). */
  handler_stamp: string | null;
  session: string;
  mode: "sweep" | "sample";
  seed: number | null;
  check_evidence: string;
  outcomes: Array<{ row: string; verdict: "pass" | "fail"; cause?: string; evidence: string; parent: string }>;
}

export const RUN_SUMMARY = "sweep-run.json";

function writeRunSummary(runDir: string, s: SweepRunSummary): void {
  mkdirSync(runDir, { recursive: true });
  writeFileSync(join(runDir, RUN_SUMMARY), JSON.stringify(s, null, 2) + "\n", { encoding: "utf-8", flag: "wx" });
}

/** The value at a dotted path (`a.b.0`) of an answer, or undefined. */
export function fieldAt(value: unknown, path: string): unknown {
  let cur: unknown = value;
  for (const part of path.split(".")) {
    if (cur === null || typeof cur !== "object") return undefined;
    cur = (cur as Record<string, unknown>)[part];
  }
  return cur;
}

/** Why a read-back fails (`field` missing, or not `equals`), or null when it holds. */
export function readbackProblem(response: unknown, spec: ReadbackSpec): string | null {
  const got = fieldAt(response, spec.field);
  if (got === undefined) return `read-back field ${spec.field} is not in the answer`;
  if ("equals" in spec && JSON.stringify(got) !== JSON.stringify(spec.equals))
    return `read-back field ${spec.field} is ${JSON.stringify(got)}, not ${JSON.stringify(spec.equals)}`;
  return null;
}

function checkRecord(plan: SweepPlan, outcomes: Outcome[], session: string, dir: string): string {
  const failures = outcomes.filter((o) => o.verdict === "fail").map((o) => ({ row: o.row, cause: o.cause ?? "failed" }));
  const { record } = writeEvidence(dir, session, {
    kind: plan.mode === "sample" ? "pointer-sample" : "pointer-sweep",
    ran: `sweep.ts ${plan.rule}`,
    build: plan.build,
    result_summary: `${plan.rule} ${plan.mode}: ${outcomes.length} run, ${failures.length} failure(s)`,
    detail: {
      rule: plan.rule,
      mode: plan.mode,
      seed: plan.seed,
      n: outcomes.length,
      strata: plan.strata,
      rows: outcomes.map((o) => ({ row: o.row, verdict: o.verdict, evidence: o.evidence })),
      failures,
      skipped_mutating: plan.mutating,
    },
  });
  console.log(
    `check block for ${plan.rule}: ` +
      JSON.stringify({ mode: plan.mode, evidence: record.id, build: plan.build, n: outcomes.length, seed: plan.seed, failures }),
  );
  return record.id;
}

function writeBatch(runDir: string, plan: SweepPlan, outcomes: Outcome[], oracle: string): void {
  mkdirSync(runDir, { recursive: true });
  const lines = outcomes.map((o) =>
    JSON.stringify({
      live_result: { test: `sweep:${plan.rule}:${o.row}`, rows: [o.parent], verdict: o.verdict, oracle, evidence: o.evidence },
    }),
  );
  writeFileSync(join(runDir, "promote-batch.jsonl"), lines.join("\n") + "\n", { encoding: "utf-8", flag: "wx" });
}

export interface RuleRunOptions {
  client: NetClient;
  /** The bundle digest of this tree's handlers (`bundleDigest`): the Ping buildStamp must equal it. */
  digest: string | null;
  session: string;
  runDir: string;
  evidenceDir: string;
  readback?: Record<string, ReadbackSpec>;
}

/** The refusal when the Ping answer's buildStamp is not `digest`, or null when it is. */
export function stampRefusal(response: unknown, digest: string): string | null {
  const stamp = (response as { buildStamp?: unknown } | undefined)?.buildStamp;
  if (stamp === digest) return null;
  return (
    `the Workbench answers handler stamp ${typeof stamp === "string" && stamp ? stamp : "(none)"}, not this tree's bundle digest ${digest}: ` +
    "install the current handlers and reload scripts first (trace keys hold only under the stamp that marked them)"
  );
}

/**
 * A handler rule's run: Ping (its buildStamp must be this tree's bundle digest, as `runBranches`),
 * then one NET call per planned row, one evidence record per row under that stamp, the promote
 * batch, the check record and `<run>/sweep-run.json`.
 */
export async function runLive(plan: SweepPlan, pointers: ReadonlyMap<string, PointerRecord>, opts: RuleRunOptions): Promise<number> {
  if (opts.digest === null) {
    console.error("no bundle digest for this tree's handlers: nothing to check the Workbench's handler stamp against");
    return 1;
  }
  const outcomes: Outcome[] = [];
  const ping = await opts.client.call("EMCP_WB_Ping", {});
  if (!ping.ok) {
    console.error(`EMCP_WB_Ping failed: ${ping.error}`);
    return 1;
  }
  const refusal = stampRefusal(ping.response, opts.digest);
  if (refusal) {
    console.error(refusal);
    return 1;
  }
  const stamp = opts.digest;
  for (const r of plan.runs) {
    if (r.call.kind !== "net") continue;
    const p = pointers.get(r.pointer)!;
    const res = await opts.client.call(r.call.apiFunc, r.call.params);
    const reading = branchesFromHandlerRun(p, { request: r.call.params, response: res.ok ? res.response : undefined });
    const missing = r.needs.filter((k) => !reading.taken.includes(k));
    const spec = opts.readback?.[r.row] ?? opts.readback?.[r.call.parent];
    const readback = spec && res.ok && !reading.refused ? readbackProblem(res.response, spec) : null;
    const cause = !res.ok
      ? res.error
      : reading.refused ?? (missing.length > 0 ? `branch not shown: ${missing.join(", ")}` : readback ?? undefined);
    const { record } = writeEvidence(opts.evidenceDir, opts.session, {
      ran: `sweep.ts ${plan.rule} ${r.row}: ${r.call.apiFunc} ${JSON.stringify(r.call.params)}`,
      build: plan.build,
      handler_stamp: stamp,
      result_summary: `${r.row} via ${r.call.parent}: ${cause ?? "answered; every guard of the chain shown on its side"}`,
      branches: reading.taken,
      ...(spec
        ? { detail: { readback: { field: spec.field, got: res.ok ? fieldAt(res.response, spec.field) ?? null : null, ...("equals" in spec ? { expected: spec.equals } : {}) } } }
        : {}),
    });
    outcomes.push({ row: r.row, verdict: cause ? "fail" : "pass", cause, evidence: record.id, parent: r.call.parent });
  }
  writeBatch(opts.runDir, plan, outcomes, "state-readback");
  const check = checkRecord(plan, outcomes, opts.session, opts.evidenceDir);
  writeRunSummary(opts.runDir, {
    rule: plan.rule,
    build: plan.build,
    handler_stamp: stamp,
    session: opts.session,
    mode: plan.mode,
    seed: plan.seed,
    check_evidence: check,
    outcomes,
  });
  return outcomes.some((o) => o.verdict === "fail") ? 1 : 0;
}

/** Expands the placeholders the walker wrote back to this machine's paths. */
function fromPlaceholders(text: string): string {
  const ctx = defaultPlaceholderContext();
  const map: Array<[string, string | undefined]> = [
    ["%LOCALAPPDATA%", ctx.localAppData],
    ["%USERPROFILE%", ctx.userProfile],
    ["<repo>", ctx.repo],
  ];
  for (const [ph, v] of map) if (v && text.startsWith(ph)) return v + text.slice(ph.length);
  return text;
}

/** Whether `observable` appears in `log`: exact substring, or its prefix when it ends in "...". */
export function sighted(log: string, observable: string): boolean {
  const o = observable.trim();
  const needle = o.endsWith("...") ? o.slice(0, -3) : o;
  return needle.length > 0 && log.includes(needle);
}

function collectL13(plan: SweepPlan, l13Run: string, session: string, runDir: string): number {
  const byRow = new Map(plan.runs.map((r) => [r.row, r]));
  const outcomes: Outcome[] = [];
  const files = existsSync(l13Run) ? readdirSync(l13Run).filter((f) => /^L13-\d+\.json$/.test(f)).sort() : [];
  for (const f of files) {
    const rec = JSON.parse(readFileSync(join(l13Run, f), "utf-8")) as { session_log?: string | null; l13?: { id?: string } };
    const r = rec.l13?.id ? byRow.get(rec.l13.id) : undefined;
    if (!r || r.call.kind !== "l13") continue;
    const logPath = rec.session_log ? fromPlaceholders(rec.session_log) : null;
    const log = logPath && existsSync(logPath) ? readFileSync(logPath, "utf-8") : null;
    const seen = log !== null && sighted(log, r.call.observable);
    const cause = log === null ? "session log not found" : seen ? undefined : "predicted line not in the session log";
    const { record } = writeEvidence(DEFAULT_EVIDENCE_DIR, session, {
      ran: `sweep.ts ${plan.rule} collect ${r.row} from ${f}`,
      build: plan.build,
      result_summary: `${r.row}: ${cause ?? "predicted line seen"}`,
      artifacts: [join(l13Run, f)],
      sightings: seen ? [{ row: r.row, line: r.call.observable, build: plan.build }] : [],
    });
    outcomes.push({ row: r.row, verdict: seen ? "pass" : "fail", cause, evidence: record.id, parent: r.row });
    byRow.delete(r.row);
  }
  for (const r of byRow.values()) console.log(`not launched in ${l13Run}: ${r.row}`);
  writeBatch(runDir, plan, outcomes, "log-line");
  const check = checkRecord(plan, outcomes, session, DEFAULT_EVIDENCE_DIR);
  writeRunSummary(runDir, { rule: plan.rule, build: plan.build, handler_stamp: null, session, mode: plan.mode, seed: plan.seed, check_evidence: check, outcomes });
  return outcomes.some((o) => o.verdict === "fail") || byRow.size > 0 ? 1 : 0;
}

// ── Branch-evidence runs (--branches) ────────────────────────────────────────

/** A trace mark as a handler writes it in source: `EMCP_WB_Trace.Mark("<Class>.<Method>#<8 hex>|<side>")`. */
const TRACE_MARK = /EMCP_WB_Trace\.Mark\(\s*"([A-Za-z_]\w*\.[A-Za-z_]\w*#[0-9a-f]{8}\|(?:then|else))"\s*\)/g;

/** The trace marks of the handler set in `repo` (`<Class>.<Method>#<8 hex>|<side>`). */
export function traceMarks(repo: string = REPO_ROOT): Set<string> {
  const dir = join(repo, HANDLER_DIR);
  const out = new Set<string>();
  if (!existsSync(dir)) return out;
  for (const f of readdirSync(dir).filter((n) => n.endsWith(".c")))
    for (const m of readFileSync(join(dir, f), "utf-8").matchAll(TRACE_MARK)) out.add(m[1]);
  return out;
}

const GUARD_AT = /#([0-9a-f]{64})@([A-Za-z_]\w*\.[A-Za-z_]\w*)$/;

/**
 * How a run can show guard `g` on the side its chain needs: by the request (`request`), by a
 * handler trace mark for that side (`trace`), or not with this request (`params`: the request puts
 * a request-decided guard on the other side), or not at all (`none`).
 */
export function guardShownBy(
  g: { cond: string; at: string; side: "then" | "else" },
  request: Record<string, unknown>,
  marks: ReadonlySet<string>,
): "request" | "trace" | "params" | "none" {
  if (requestDecidable(g.cond)) return guardSide(g.cond, request) === g.side ? "request" : "params";
  const m = GUARD_AT.exec(g.at);
  return m && marks.has(`${m[2]}#${m[1].slice(0, 8)}|${g.side}`) ? "trace" : "none";
}

type NetCall = Extract<Call, { kind: "net" }>;

export interface BranchRow {
  row: string;
  pointer: string;
  /** The parent tool action (the pointer's `mcp_action`). */
  action: string;
  handler: string;
  /** The branch keys the chain needs shown (2.5, `branchKeys`). */
  keys: string[];
  /** The request, or "params needed" when it leaves a guard on the other side or a fixture has no fields. */
  params: Record<string, unknown> | "params needed";
  /** Request-decided guards the request puts on the other side: `<cond> -> <side needed>`. */
  owed: string[];
  call: NetCall;
}

export interface BranchPlan {
  build: string;
  /** Open rows holding a V repo calls/dispatches pointer whose chain proves "runs". */
  population: number;
  /** Rows with an unguarded such pointer: the drive link needs no branch evidence. */
  unguarded: string[];
  runnable: BranchRow[];
  paramsNeeded: BranchRow[];
  /**
   * Rows under a safe parent tool action that carry a mutating label (their own, or the handler
   * action's the chain selects): the label is in question; never run.
   */
  held: Array<{ row: string; pointer: string; action: string; risk: string; why: string }>;
  /** Rows whose parent action is mutating, without `--sandbox` (or with no battery covering it). */
  mutatingParent: Array<{ row: string; action: string; why: string }>;
  /** Rows on the per-row list (4.4). */
  perRow: Array<{ row: string; why: string }>;
  noCall: Array<{ row: string; why: string }>;
}

export interface BranchInput extends Omit<PlanInput, "rule" | "seed" | "params"> {
  /** Request fields keyed by row id or mcp action (`--params-file`); a row's own entry wins. */
  params?: Record<string, Record<string, unknown>>;
  /** Trace marks of this tree's handlers (`traceMarks`). */
  marks: ReadonlySet<string>;
  /** Only these rows (`--only`). */
  only?: ReadonlySet<string>;
}

/** Open and not yet at its target tier (no disposition, not aggregate, not recon-only). */
function openBelowTarget(r: Row): boolean {
  const t = TIERS.indexOf(r.target_tier);
  return !r.aggregate && !r.disposition && !r.provisional && t > 0 && TIERS.indexOf(r.tier) < t;
}

/** A chain that proves "runs" once its guards hold: every hop V, direct or table (1.5). */
function chainRuns(p: PointerRecord): boolean {
  return p.chain.length > 0 && p.chain.every((h) => h.confidence === "V" && (h.via === "direct" || h.via === "table"));
}

const BRANCH_RULE = { path: HANDLER_PATH } as ProposedRule;

export function planBranches(input: BranchInput): BranchPlan {
  const byId = new Map(input.rows.map((r) => [r.id, r]));
  const own = new Map<string, PointerRecord[]>();
  for (const p of input.pointers) {
    if (p.kind !== "repo" || (p.claim !== "calls" && p.claim !== "dispatches") || p.confidence !== "V") continue;
    if (p.row.startsWith("mech:") || !chainRuns(p) || handlerClass(p) === null) continue;
    const l = own.get(p.row);
    if (l) l.push(p);
    else own.set(p.row, [p]);
  }
  const plan: BranchPlan = {
    build: input.build,
    population: 0,
    unguarded: [],
    runnable: [],
    paramsNeeded: [],
    held: [],
    mutatingParent: [],
    perRow: [],
    noCall: [],
  };
  for (const rowId of [...own.keys()].sort()) {
    const row = byId.get(rowId);
    if (!row || !openBelowTarget(row) || (input.only && !input.only.has(rowId))) continue;
    plan.population++;
    const ps = own.get(rowId)!.sort((a, b) => (a.id < b.id ? -1 : 1));
    if (ps.some((p) => branchKeys(p).length === 0)) {
      plan.unguarded.push(rowId);
      continue;
    }
    const per = perRowReason(row, false);
    if (per) {
      plan.perRow.push({ row: rowId, why: per });
      continue;
    }
    // The best pointer of the row: runnable, then params needed, held, mutating parent, no call.
    let best: { rank: number; put: () => void } | null = null;
    const offer = (rank: number, put: () => void): void => {
      if (best === null || rank < best.rank) best = { rank, put };
    };
    for (const p of ps) {
      if (p.kind !== "repo") continue;
      const parents = parentIds(p).flatMap((id) => (byId.has(id) ? [byId.get(id)!] : []));
      const hard = parents.find((x) => x.risk !== "safe" && x.risk !== "mutating");
      if (hard) {
        offer(4, () => plan.noCall.push({ row: rowId, why: `the parent action ${hard.id} is ${hard.risk}` }));
        continue;
      }
      // The parent is the tool action; a mutating label under a safe one (the row's, or the handler
      // action's it sends) contradicts it, so the row is held until the label is resolved.
      const tool = byId.get(p.mcp_action);
      const mutParent = tool?.risk === "mutating" ? tool : undefined;
      const conflict = parents.find((x) => x !== tool && x.risk === "mutating");
      if (!mutParent && (row.risk !== "safe" || conflict)) {
        const why = row.risk !== "safe" ? `row labelled ${row.risk ?? "unset"} under the safe ${p.mcp_action}` : `${conflict!.id} is mutating under the safe ${p.mcp_action}`;
        offer(2, () => plan.held.push({ row: rowId, pointer: p.id, action: p.mcp_action, risk: row.risk ?? "unset", why }));
        continue;
      }
      if (mutParent && !input.sandbox) {
        offer(3, () => plan.mutatingParent.push({ row: rowId, action: p.mcp_action, why: `the parent action ${mutParent.id} is mutating: runs only with --sandbox` }));
        continue;
      }
      const given = input.params?.[p.mcp_action] !== undefined || input.params?.[rowId] !== undefined;
      const merged = { ...(input.params?.[p.mcp_action] ?? {}), ...(input.params?.[rowId] ?? {}) };
      const c = callFor(BRANCH_RULE, row, p, byId, { ...input, params: given ? { [p.mcp_action]: merged } : undefined });
      if (typeof c === "string") {
        offer(mutParent ? 3 : 4, () => (mutParent ? plan.mutatingParent.push({ row: rowId, action: p.mcp_action, why: c }) : plan.noCall.push({ row: rowId, why: c })));
        continue;
      }
      if (c.kind !== "net") continue;
      const guards = p.chain.flatMap((h) => h.guards);
      const shown = guards.map((g) => [g, guardShownBy(g, c.params, input.marks)] as const);
      const none = shown.filter(([, s]) => s === "none").map(([g]) => `${g.cond} (${g.side})`);
      if (none.length > 0) {
        offer(4, () => plan.noCall.push({ row: rowId, why: `no request field or trace mark shows: ${none.join("; ")}` }));
        continue;
      }
      const owed = shown.filter(([, s]) => s === "params").map(([g]) => `${g.cond} -> ${g.side}`);
      const needs = owed.length > 0 || c.fixture?.needs_params === true;
      const entry: BranchRow = {
        row: rowId,
        pointer: p.id,
        action: p.mcp_action,
        handler: c.apiFunc,
        keys: branchKeys(p),
        params: needs ? "params needed" : c.params,
        owed,
        call: c,
      };
      offer(needs ? 1 : 0, () => (needs ? plan.paramsNeeded : plan.runnable).push(entry));
    }
    if (best !== null) (best as { put: () => void }).put();
  }
  return plan;
}

/** The plan as written by `--out`: counts, then one entry per row. */
export function branchPlanFile(plan: BranchPlan): Record<string, unknown> {
  const entry = (r: BranchRow): Record<string, unknown> => ({
    row: r.row,
    tool_action: r.action,
    handler: r.handler,
    pointer: r.pointer,
    branch_keys: r.keys,
    params: r.params,
    ...(r.owed.length > 0 ? { owed: r.owed } : {}),
    ...(r.call.fixture ? { fixture: r.call.fixture.covered_by } : {}),
  });
  return {
    build: plan.build,
    counts: {
      population: plan.population,
      runnable: plan.runnable.length,
      params_needed: plan.paramsNeeded.length,
      held: plan.held.length,
      mutating_parent: plan.mutatingParent.length,
      per_row: plan.perRow.length,
      no_call: plan.noCall.length,
      unguarded: plan.unguarded.length,
    },
    runnable: plan.runnable.map(entry),
    params_needed: plan.paramsNeeded.map(entry),
    held: plan.held,
    mutating_parent: plan.mutatingParent,
    per_row: plan.perRow,
    no_call: plan.noCall,
    unguarded: plan.unguarded,
  };
}

export function branchPlanText(plan: BranchPlan, verbose = false): string {
  const out = [
    `branches (build ${plan.build}): population ${plan.population}: runnable ${plan.runnable.length}, params needed ${plan.paramsNeeded.length}, ` +
      `held ${plan.held.length}, mutating parent ${plan.mutatingParent.length}, per-row list ${plan.perRow.length}, ` +
      `no call ${plan.noCall.length}, unguarded (no run needed) ${plan.unguarded.length}`,
  ];
  const fixture = plan.runnable.filter((r) => r.call.fixture).length;
  if (fixture > 0) out.push(`  ${fixture} runnable row(s) on sandbox fixtures`);
  const why = new Map<string, number>();
  for (const x of [...plan.noCall, ...plan.mutatingParent]) {
    const k = x.why.replace(/ \S+ is /, " <action> is ").replace(/shows: .*/, "shows: <guard>");
    why.set(k, (why.get(k) ?? 0) + 1);
  }
  for (const [w, n] of why) out.push(`  ${n} x ${w}`);
  if (plan.held.length > 0) out.push(`  held (${plan.held.length}): ${plan.held.map((h) => `${h.row} [${h.risk}]`).join(", ")}`);
  if (verbose) {
    for (const r of plan.paramsNeeded) out.push(`  params needed ${r.row} (${r.action}): ${r.owed.join("; ") || "fixture request fields"}`);
    for (const x of plan.noCall) out.push(`  no call ${x.row}: ${x.why}`);
  }
  return out.join("\n");
}

/** A NET client: `netCall` on the live port, a fake in tests. */
export interface NetClient {
  call(apiFunc: string, params: Record<string, unknown>): Promise<NetCallResult>;
}

export interface BranchRunOptions {
  client: NetClient;
  /** The bundle digest of this tree's handlers (`bundleDigest`): the only stamp whose trace is read. */
  digest: string | null;
  session: string;
  runDir: string;
  evidenceDir: string;
  /** The live results' oracle (a main ruling; never the weak one). */
  oracle: string;
  /**
   * Why the project the Workbench has open is not the sandbox, or null when it is (`mainBranches`:
   * the project the lane's lease records, `leaseProjectRefusal`, as the walkers read it). Asked
   * before any call when the plan holds a mutating-parent fixture row; absent, such a plan is refused.
   */
  projectRefusal?: () => string | null;
}

export interface BranchOutcome {
  row: string;
  pointer: string;
  action: string;
  verdict: "pass" | "fail";
  cause?: string;
  evidence: string;
  keys: string[];
}

/**
 * One handler call per runnable row with the branch capture reading each exchange under the
 * current handler stamp; one evidence record per row; the passing rows' live results in
 * `<run>/promote-batch.jsonl` (no confirm_risk) and every outcome in `<run>/branches-run.json`.
 */
export async function runBranches(plan: BranchPlan, pointers: ReadonlyMap<string, PointerRecord>, opts: BranchRunOptions): Promise<number> {
  if (opts.digest === null) {
    console.error("no bundle digest for this tree's handlers: nothing to check the Workbench's handler stamp against");
    return 1;
  }
  const used = ["promote-batch.jsonl", "branches-run.json"].filter((f) => existsSync(join(opts.runDir, f)));
  if (used.length > 0) {
    console.error(`${opts.runDir} already holds ${used.join(" and ")}: give a fresh --run folder`);
    return 1;
  }
  const ping = await opts.client.call("EMCP_WB_Ping", {});
  if (!ping.ok) {
    console.error(`EMCP_WB_Ping failed: ${ping.error}`);
    return 1;
  }
  const refusal = stampRefusal(ping.response, opts.digest);
  if (refusal) {
    console.error(refusal);
    return 1;
  }
  // A mutating parent runs only against the sandbox's fixtures: the open project must be the sandbox.
  const fixtures = plan.runnable.filter((r) => r.call.fixture);
  if (fixtures.length > 0) {
    const why = opts.projectRefusal
      ? opts.projectRefusal()
      : "no read of the project the Workbench has open: mutating parents are refused";
    if (why) {
      console.error(`${fixtures.length} mutating-parent fixture row(s) refused, nothing run: ${why}`);
      return 1;
    }
  }
  const capture = new BranchCapture();
  capture.record("EMCP_WB_Ping", {}, ping.response);
  capture.drain();
  const outcomes: BranchOutcome[] = [];
  for (const r of plan.runnable) {
    const p = pointers.get(r.pointer);
    if (!p) throw new Error(`pointer ${r.pointer} of ${r.row} is not loaded`);
    const res = await opts.client.call(r.call.apiFunc, r.call.params);
    capture.record(r.call.apiFunc, r.call.params, res.ok ? res.response : undefined);
    const shown = branchesFor(capture.drain(), [p], { trustedStamp: opts.digest });
    const refused = res.ok ? answerRefusal(res.response) : (res.error ?? "no answer");
    // The keys the capture writes come whole or not at all; name the ones the answer itself lacks.
    const taken = branchesFromHandlerRun(p, { request: r.call.params, response: res.ok ? res.response : undefined }).taken;
    const missing = r.keys.filter((k) => !shown.branches.includes(k));
    const lacking = missing.filter((k) => !taken.includes(k));
    let cause = refused ?? (missing.length > 0 ? `branch not shown: ${(lacking.length > 0 ? lacking : missing).join(", ")}` : undefined);
    const { record } = writeEvidence(opts.evidenceDir, opts.session, {
      ran: `sweep.ts --branches ${r.row}: ${r.call.apiFunc} ${JSON.stringify(r.call.params)}`,
      build: plan.build,
      handler_stamp: opts.digest,
      result_summary: `${r.row} via ${r.action}: ${cause ?? "every guard of the chain shown on its side"}`,
      branches: shown.branches,
      detail: { row: r.row, pointer: r.pointer, action: r.action, expected: r.keys, missing },
    });
    // The record as written decides: a key it does not hold is not shown.
    const written = record.branches ?? [];
    if (!cause && (record.handler_stamp !== opts.digest || r.keys.some((k) => !written.includes(k))))
      cause = "the written record lacks a key or the current handler stamp";
    outcomes.push({ row: r.row, pointer: r.pointer, action: r.action, verdict: cause ? "fail" : "pass", cause, evidence: record.id, keys: r.keys });
  }
  // The stamp must still hold after the last call: a script reload mid-run voids every outcome.
  const after = await opts.client.call("EMCP_WB_Ping", {});
  const changed = !after.ok ? `the closing EMCP_WB_Ping failed: ${after.error}` : stampRefusal(after.response, opts.digest);
  if (changed) {
    console.error(`handler stamp not confirmed after the run: ${changed}`);
    for (const o of outcomes) {
      o.verdict = "fail";
      o.cause = `handler stamp not confirmed after the run${o.cause ? ` (and: ${o.cause})` : ""}`;
    }
  }
  mkdirSync(opts.runDir, { recursive: true });
  const passed = outcomes.filter((o) => o.verdict === "pass");
  if (passed.length > 0)
    writeFileSync(
      join(opts.runDir, "promote-batch.jsonl"),
      passed
        .map((o) => JSON.stringify({ live_result: { test: `branches:${o.row}`, rows: [o.action], verdict: "pass", oracle: opts.oracle, evidence: o.evidence } }))
        .join("\n") + "\n",
      { encoding: "utf-8", flag: "wx" },
    );
  writeFileSync(
    join(opts.runDir, "branches-run.json"),
    JSON.stringify({ build: plan.build, handler_stamp: opts.digest, session: opts.session, oracle: opts.oracle, outcomes }, null, 2) + "\n",
    { encoding: "utf-8", flag: "wx" },
  );
  console.log(`branches: ${outcomes.length} run, ${passed.length} passed, ${outcomes.length - passed.length} failed (not promoted)`);
  for (const o of outcomes) if (o.verdict === "fail") console.log(`  fail ${o.row}: ${o.cause}`);
  return outcomes.some((o) => o.verdict === "fail") ? 1 : 0;
}

async function mainBranches(args: ParsedArgs, argv: string[], paths: CensusPaths, build: string): Promise<number> {
  const sandbox = args.options.sandbox;
  const { rows } = loadLedger(paths);
  const pointers = readPointerFiles(paths, build).pointers.map((x) => x.p);
  const params = args.options["params-file"]
    ? (JSON.parse(readFileSync(args.options["params-file"], "utf-8")) as Record<string, Record<string, unknown>>)
    : undefined;
  const only = optionValues(argv, "only");
  const plan = planBranches({
    rows,
    pointers,
    build,
    params,
    denied: deniedApiNames(loadPolicy()),
    sandbox,
    coverage: sandbox ? batteryCoverage() : undefined,
    marks: traceMarks(),
    only: only.length > 0 ? new Set(only) : undefined,
  });
  console.log(branchPlanText(plan, args.flags.has("verbose")));
  if (args.options.out) writeFileSync(args.options.out, JSON.stringify(branchPlanFile(plan), null, 2) + "\n", "utf-8");
  const really = args.flags.has("really") && !args.flags.has("dry-run");
  if (!really) return 0;
  const oracle = args.options.oracle;
  const weak = loadCensusPolicy(paths).weak_oracle;
  if (!oracle || !(ORACLES as readonly string[]).includes(oracle) || oracle === weak) {
    console.error(`--oracle <label> is required: one of ${ORACLES.filter((o) => o !== weak).join(", ")} (the weak ${weak} shows no branch)`);
    return 2;
  }
  const runDir = args.options.run;
  if (!runDir || insideGitWorkTree(runDir)) {
    console.error("--run <dir> outside the repository is required for a run");
    return 2;
  }
  if (plan.runnable.some((r) => r.call.fixture)) {
    const gproj = join(sandbox!, SANDBOX_NAME, `${SANDBOX_NAME}.gproj`);
    if (!existsSync(gproj)) {
      console.error(`--sandbox: ${gproj} not found; mutating parents run only against the sandbox's throwaway fixtures`);
      return 1;
    }
  }
  const lane = args.options.id
    ? new Lane({ id: args.options.id, leasePath: args.options["lease-path"], markerPath: args.options["marker-path"] })
    : null;
  const reason = liveGateReason({ really, platform: process.platform, leaseHeld: lane ? lane.holdsLease() : false });
  if (reason) {
    console.error(reason);
    return 1;
  }
  lane!.heartbeat();
  const port = args.options.port ? Number(args.options.port) : DEFAULT_PORT;
  return runBranches(plan, new Map(pointers.map((p) => [p.id, p])), {
    client: { call: (f, p) => netCall(f, p, { port }) },
    digest: bundleDigest(),
    session: args.options.session ?? "BRANCHES",
    runDir,
    evidenceDir: DEFAULT_EVIDENCE_DIR,
    oracle,
    // The walkers' identity read (DEC-032, A278): the project the lane's lease records.
    projectRefusal: sandbox
      ? () => leaseProjectRefusal("WorldEditor", lane!.recordedProject(), join(sandbox, SANDBOX_NAME, `${SANDBOX_NAME}.gproj`))
      : undefined,
  });
}

// ── CLI ──────────────────────────────────────────────────────────────────────

export async function main(argv: string[]): Promise<number> {
  const args = parseArgs(argv, [
    "seed", "out", "id", "run", "port", "params-file", "session", "l13-run", "data", "lease-path", "marker-path", "sandbox",
    "oracle", "only", "readback-file",
  ]);
  const sandbox = args.options.sandbox;
  const paths = censusPaths(args.options.data);
  const proposals = readProposals(paths);
  if (args.flags.has("branches")) return mainBranches(args, argv, paths, proposals.build);
  const coverage = sandbox ? batteryCoverage() : undefined;
  const handlerRules = declaredHandlerRules(readDeclared(paths), proposals);
  const known = [...proposals.rules, ...handlerRules.filter((h) => !proposals.rules.some((r) => r.id === h.id))];
  const want = [
    ...(args.flags.has("all") ? proposals.rules.map((r) => r.id) : []),
    ...(args.flags.has("handlers") ? handlerRules.map((r) => r.id) : []),
    ...args.positional.filter((a) => a.startsWith("M-")),
  ];
  if (want.length === 0) {
    console.error(
      "Usage: sweep.ts <rule id> [--dry-run] | --all --dry-run | --handlers --dry-run (rules: " + known.map((r) => r.id).join(", ") + ")",
    );
    return 2;
  }
  const { rows } = loadLedger(paths);
  const intake = readPointerFiles(paths, proposals.build);
  const pointers = intake.pointers.map((x) => x.p);
  const params = args.options["params-file"]
    ? (JSON.parse(readFileSync(args.options["params-file"], "utf-8")) as Record<string, Record<string, unknown>>)
    : undefined;
  const denied = deniedApiNames(loadPolicy());
  const seed = args.options.seed !== undefined ? Number(args.options.seed) : undefined;
  const plans: SweepPlan[] = [];
  for (const id of want) {
    const rule = known.find((r) => r.id === id);
    if (!rule) {
      console.error(`${id} is not a proposed rule or a per-handler rule of mechanisms.json`);
      return 2;
    }
    const plan = planSweep({ rule, rows, pointers, build: proposals.build, seed, params, denied, sandbox, coverage });
    plans.push(plan);
    console.log(planText(plan, args.flags.has("verbose")));
  }
  for (const w of proposals.withheld) console.log(`withheld ${w.name} (path ${w.path}, ${w.rows} rows): ${w.reason}`);
  if (args.options.out) writeFileSync(args.options.out, JSON.stringify(plans, null, 2) + "\n", "utf-8");
  const collect = args.positional.includes("collect");
  const really = args.flags.has("really") && !args.flags.has("dry-run");
  if (!collect && !really) return 0;
  if (plans.length !== 1) {
    console.error("a run or collect names one rule");
    return 2;
  }
  const plan = plans[0];
  const session = args.options.session ?? `SWEEP-${plan.rule.slice(2)}`;
  const runDir = args.options.run;
  if (!runDir) {
    console.error("--run <dir> (outside the repository) is required for a run or collect");
    return 2;
  }
  if (collect) {
    if (plan.path !== "cli" || !args.options["l13-run"]) {
      console.error("collect is for the switch rule and needs --l13-run <L13 run folder>");
      return 2;
    }
    return collectL13(plan, args.options["l13-run"], session, runDir);
  }
  if (plan.runs.some((r) => r.call.kind !== "net")) {
    console.error(`${plan.rule} is not run over the NET API: run L13 (command above), then collect`);
    return 1;
  }
  const fixtureRuns = plan.runs.flatMap((r) => (r.call.kind === "net" && r.call.fixture ? [r] : []));
  if (fixtureRuns.length > 0) {
    const gproj = join(sandbox!, SANDBOX_NAME, `${SANDBOX_NAME}.gproj`);
    if (!existsSync(gproj)) {
      console.error(`--sandbox: ${gproj} not found; mutating members run only against the sandbox's throwaway fixtures`);
      return 1;
    }
    const bare = fixtureRuns.filter((r) => r.call.kind === "net" && r.call.fixture?.needs_params).map((r) => r.row);
    if (bare.length > 0) {
      console.error(`no fixture request fields for ${bare.length} mutating member(s) (give them in --params-file): ${bare.join(", ")}`);
      return 1;
    }
  }
  const lane = args.options.id
    ? new Lane({ id: args.options.id, leasePath: args.options["lease-path"], markerPath: args.options["marker-path"] })
    : null;
  const reason = liveGateReason({ really, platform: process.platform, leaseHeld: lane ? lane.holdsLease() : false });
  if (reason) {
    console.error(reason);
    return 1;
  }
  lane!.heartbeat();
  const byId = new Map(pointers.map((p) => [p.id, p]));
  const readback = args.options["readback-file"]
    ? (JSON.parse(readFileSync(args.options["readback-file"], "utf-8")) as Record<string, ReadbackSpec>)
    : undefined;
  const port = args.options.port ? Number(args.options.port) : DEFAULT_PORT;
  return runLive(plan, byId, {
    client: { call: (f, p) => netCall(f, p, { port }) },
    digest: bundleDigest(),
    session,
    runDir,
    evidenceDir: DEFAULT_EVIDENCE_DIR,
    readback,
  });
}

if (isMainModule(import.meta.url)) {
  void main(process.argv.slice(2)).then((code) => {
    process.exitCode = code;
  });
}
