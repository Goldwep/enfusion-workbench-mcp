/**
 * L13: CLI verification (plan 4.5 "L13 | CLI verification | With no Workbench open"; plan 5.3
 * pre-flight variant Headless CLI; F4 EXECUTION package C7, sitting L4). For each named startup
 * switch, one headless launch of the 2.0 sandbox with the read-only verb and the switch:
 *
 *   <exe> -gproj <sandbox gproj> [-addonsDir <d>] -exitAfterInit -<switch>
 *
 * then a check of that launch's own session log: does the `CLI Params:` echo carry the switch
 * (it reached the process), does any other line name it (a trace of its own), and does a line
 * naming it say it was unknown, invalid or ignored (rejected). This is P-W6-09's question ("Do
 * the launch switches the ledger lists reach the process and leave a log trace?") for the
 * switches L13 is given, and the live half of G6 class C10 (f4-triage/g6.md: a bare switch the
 * 1.9.0.42 executable strings hold is observed by L13; one they do not hold is `absent-in-build`
 * and never launched here).
 *
 * The launch itself is S-A's (`scripts/live/s-a-headless.ts` runStep): the same process gates (no
 * Workbench, CrashReporter or NET-port holder running), started marker, spawn, opened-project
 * assertion from the matched session log, launcher-hold and Missing-Addon-Dependencies kill
 * criteria, timeout and idle capture with no retry, and the checked kill. L13 adds only the step
 * table, the candidate gates, the log check, the observation line and the observation file.
 *
 * Candidate gates, all before any launch (a refused candidate is listed with its reason):
 *   - the label is one bare switch (`-name`), not prose or a list (those are G6 C11 recon rows);
 *   - the switch is on no policy deny list and does not change the project or settings file;
 *   - its signature (ledger `signature`) takes no value: L13 passes bare switches only;
 *   - the build's E05 static index (`<artifacts>/census/<build>/E05/cli-candidates.tsv`, and
 *     `ascii.tsv` when it exists) holds the name. Not found with both files present: the row's
 *     route is `absent-in-build` (g6.md C10). Not found while `ascii.tsv` is missing: unknown, wait
 *     for the E05 rerun (package C8).
 *
 * Which switches launch: only those the main session names with `--switch` (repeatable). With
 * no `--switch` the dry run prints the ledger's proposal (cli-switch rows whose every source is
 * the recon import E01) through the same gates, and a real run refuses.
 *
 * What a launch yields (`verdictOf`):
 *   observed       the launch passed (sandbox opened, self-exit, echo matched, no foreign project),
 *                  the echo carries the switch, at least one other log line names it (a trace of
 *                  its own) and no line rejects it -> one `cli-switch` observation line,
 *                  confidence high;
 *   echo-only      the launch passed and the echo carries the switch, but no other line names it.
 *                  No observation line: the `CLI Params:` line is an argv dump and S-A's matcher
 *                  (echoMatches) already requires every passed switch in it, so the echo alone
 *                  says only that the launch did not fail, which an unknown name would also get.
 *                  The row stays open for the main session's ruling;
 *   not-reached    the launch passed but the echo does not carry the switch (defensive: S-A's
 *                  log matcher already requires every passed switch in the echo, so such a log
 *                  is `echo-mismatch` and the launch reads as launch-failed);
 *   rejected       a line naming the switch says unknown, unrecognised, invalid, unsupported or
 *                  ignored;
 *   launch-failed  the launch did not pass; S-A's outcome is in the record.
 * Only `observed` writes an observation line; every launch writes its result and evidence record.
 *
 * Files, all inside the run folder (which must lie in the artifacts folder, outside every git
 * tree): `baseline.json` (post-flight's inputs), `L13-nn.json` (the step result plus the `l13`
 * block), `L13-cli.obs.jsonl` (raw observation lines), evidence `EV-L13-<seq>.json`.
 * The committed file `data/census/observations/L13/<build>.jsonl` is written by the
 * `observations` subcommand from raw files, after universes.json registers this script as L13's
 * generator (the build rejects a header whose generator differs).
 *
 * Usage:
 *   npx --no tsx scripts/census/live/L13-cli.ts [--switch -noPause ...] [--out <plan.json>]
 *       [--emit-queue <file>] [--id <lane id>] [--really] [--launcher-knows-sandbox]
 *       [--run <run dir>] [--sandbox <dir>] [--queue <file>] [--evidence-dir <dir>]
 *       [--addons-dir <dir>] [--registry-key <key>] [--workbench-path <tools>]
 *       [--game-path <game>] [--logs-path <dir>] [--ledger-meta <path>] [--data <dir>]
 *       [--lease-path <p>] [--marker-path <p>]
 *   npx --no tsx scripts/census/live/L13-cli.ts observations --build <tag> [--data <dir>]
 *       [--fresh] [--check] <raw file or run folder>...
 *
 * Everything defaults to a DRY RUN. A real run needs `--really`, a win32 host, the lease held by
 * `--id` (lane.ts start), `--launcher-knows-sandbox` (OA-3) and at least one `--switch`.
 */

import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve, sep } from "node:path";
import { loadConfig } from "../../../src/config.js";
import { compareCodeUnits, jsonlLine, splitLines } from "../../../src/census/canon.js";
import { allStrings, containsMachinePath } from "../../../src/census/hygiene.js";
import { deriveId as deriveRowId, idPrefix } from "../../../src/census/ids.js";
import { allShardFiles, censusPaths, writeFileAtomic } from "../../../src/census/ledger-io.js";
import { observationSchema } from "../../../src/census/schemas.js";
import {
  OPENED_PROJECT_PATTERN,
  parseCliEcho,
  parseLogLine,
} from "../enumerators/e13-launch-logs.js";
import { isMainModule, liveGateReason, optionValues, parseArgs } from "../../live/cli.js";
import type { PlanAction } from "../../live/dry-run.js";
import { rewriteStrings, writeEvidence } from "../../live/evidence.js";
import { Lane } from "../../live/lane.js";
import { BUNDLED_HANDLER_DIR, formatCommandLine, resolveWorkbenchExe } from "../../live/launch.js";
import {
  DECOY_NAME,
  REPO_ROOT,
  SANDBOX_NAME,
  artifactsDir,
  defaultPlaceholderContext,
  toPlaceholders,
  type PlaceholderContext,
} from "../../live/paths.js";
import { deniedSwitch, loadPolicy, type CensusPolicy } from "../../live/policy.js";
import {
  extraArgsRefusal,
  formatStep,
  recordedBuild,
  type PreflightContext,
  type StepResult as PreflightStepResult,
} from "../../live/preflight.js";
import {
  BASELINE_FILE,
  addonsDirFromDeps,
  buildActionPlan,
  decoyGproj,
  defaultDeps,
  listsLine,
  outsideArtifacts,
  registration,
  runStep,
  stepArgs,
  summarizeLists,
  type Baseline,
  type RunState,
  type ScheduledStep,
  type SessionConfig,
  type SessionDeps,
  type StepDef,
  type StepId,
  type StepRecord,
} from "../../live/s-a-headless.js";
import { startedMarkerPath } from "../../live/session-common.js";
import { sha256File } from "../../live/snapshot.js";

// ── Constants ────────────────────────────────────────────────────────────────

export const ENUMERATOR = "L13";
export const SCRIPT = "scripts/census/live/L13-cli.ts";
/** Evidence session id (`EV-L13-<seq>`). */
export const SESSION_ID = "L13";
/** The sitting queue `--emit-queue` writes and pre-flight step 7 reads by default. */
export const DEFAULT_QUEUE = join(REPO_ROOT, "docs", "v2", "sessions", "queues", "L13-queue.json");
/** Raw observation lines, inside the run folder. */
export const OBS_FILE = "L13-cli.obs.jsonl";
/** The read-only verb every L13 launch carries (S-A-2: exits by itself, code 0, 8.6 s; DEC-036). */
export const VERB = "-exitAfterInit";
/** Probes an L13 launch feeds (data/census/probes.jsonl). */
export const ANSWERS: readonly string[] = ["P-W6-09"];
/** S-A-2's two timeouts: spawn to the opened-project line, then to self-exit. */
export const INIT_TIMEOUT_MS = 120_000;
export const EXIT_TIMEOUT_MS = 120_000;
/** Longest quote an observation line carries. */
export const QUOTE_MAX = 300;
/** A line naming a switch that says the engine did not take it. */
export const REJECTION_RE =
  /\b(unknown|unrecogni[sz]ed|invalid|unsupported|not supported|not (?:a )?valid|ignor(?:ed|ing))\b/i;

// ── Candidates ───────────────────────────────────────────────────────────────

export interface Candidate {
  /** Ledger id, `cli:-<name lowercased>`. */
  id: string;
  /** The switch as it will be passed, without the dash, in the spelling given. */
  name: string;
  /** Where the candidate came from. */
  origin: "argv" | "ledger";
  /** The ledger row's signature, when the row has one. */
  signature?: string;
  /** The ledger row's spelling of the switch (no dash), when it differs from `name` only in case. */
  ledgerName?: string;
}

export interface Refusal {
  id: string;
  label: string;
  why: string;
}

/** The ledger fields L13 reads. */
export interface LedgerCliRow {
  id: string;
  dim: string;
  kind: string;
  label?: string;
  signature?: string;
  status?: string;
  sources?: Array<{ enumerator: string; build?: string }>;
}

/** A switch name: letters, digits and underscores, with internal hyphens (`-rpl-timeout-disable`). */
const SWITCH_NAME = "[A-Za-z][A-Za-z0-9_]*(?:-[A-Za-z0-9_]+)*";
const BARE_SWITCH_RE = new RegExp(`^-{1,2}(${SWITCH_NAME})$`);
/** One switch token of a `CLI Params:` echo, hyphenated names included. */
const ECHO_SWITCH_RE = new RegExp(`(?:^|\\s)-{1,2}(${SWITCH_NAME})(?==|\\s|$)`, "g");

/** The switch name of a label that is exactly one bare switch (`-noPause`, `--x`), else null. */
export function switchNameOf(label: string): string | null {
  const m = BARE_SWITCH_RE.exec(label.trim());
  return m ? m[1] : null;
}

/** The ledger id of a switch name (ids.ts: case folded). */
export function cliIdOf(name: string): string {
  return deriveRowId({ dim: "cli", kind: "cli-switch", module: "none", key: { switch: name } });
}

/** Every `cli-switch` row of the ledger shards in `dataDir`, numbered part files included. */
export function readLedgerCliRows(dataDir: string): LedgerCliRow[] {
  // allShardFiles reads a missing folder as no files; a wrong --data must not read as no rows.
  if (!existsSync(dataDir)) throw new Error(`no census folder at ${dataDir}`);
  const out: LedgerCliRow[] = [];
  for (const f of allShardFiles(censusPaths(dataDir))) {
    for (const line of splitLines(readFileSync(f, "utf-8"))) {
      if (!line.includes('"cli-switch"')) continue;
      const r = JSON.parse(line) as LedgerCliRow;
      if (r.kind === "cli-switch") out.push(r);
    }
  }
  return out;
}

/**
 * The ledger's L13 proposal: active `cli-switch` rows whose every source is the recon import
 * (E01). A row whose label is not one bare switch is refused here (prose or a list: a G6 C11
 * recon row, not a launch).
 */
export function reconOnlyCandidates(rows: readonly LedgerCliRow[]): {
  candidates: Candidate[];
  refused: Refusal[];
} {
  const candidates: Candidate[] = [];
  const refused: Refusal[] = [];
  for (const r of rows) {
    if (r.kind !== "cli-switch" || (r.status ?? "active") !== "active") continue;
    const src = r.sources ?? [];
    if (src.length === 0 || !src.every((s) => s.enumerator === "E01")) continue;
    const label = r.label ?? r.id;
    const name = switchNameOf(label);
    if (!name) {
      refused.push({
        id: r.id,
        label,
        why: "not one bare switch (prose or a list): a recon row, not a launch",
      });
      continue;
    }
    candidates.push({
      id: r.id,
      name,
      origin: "ledger",
      ...(r.signature ? { signature: r.signature } : {}),
    });
  }
  return { candidates, refused };
}

/**
 * Candidates from `--switch` values, with the ledger row's signature where one exists. A value
 * that is not one bare switch is refused; a repeat is dropped.
 */
export function argvCandidates(
  values: readonly string[],
  rows: readonly LedgerCliRow[],
): { candidates: Candidate[]; refused: Refusal[] } {
  const byId = new Map(rows.map((r) => [r.id, r]));
  const candidates: Candidate[] = [];
  const refused: Refusal[] = [];
  const seen = new Set<string>();
  for (const v of values) {
    const name = switchNameOf(v.startsWith("-") ? v : `-${v}`);
    if (!name) {
      refused.push({ id: v, label: v, why: "not one bare switch name" });
      continue;
    }
    const id = cliIdOf(name);
    if (seen.has(id)) continue;
    seen.add(id);
    const r = byId.get(id);
    const sig = r?.signature;
    const ledgerLabel = r?.label ? switchNameOf(r.label) : null;
    const ledgerName =
      ledgerLabel && ledgerLabel !== name && cliIdOf(ledgerLabel) === id ? ledgerLabel : null;
    candidates.push({
      id,
      name,
      origin: "argv",
      ...(sig ? { signature: sig } : {}),
      ...(ledgerName ? { ledgerName } : {}),
    });
  }
  return { candidates, refused };
}

/** The build's E05 static index: switch names (lower case, no dash) the executable holds. */
export interface StaticIndex {
  build: string;
  names: Set<string>;
  /** Both `cli-candidates.tsv` and `ascii.tsv` were read: a miss means absent. */
  complete: boolean;
  /** The files read (placeholder-free names only). */
  files: string[];
  /** Neither file exists for the build. */
  missing: boolean;
}

/** The names of `cli-candidates.tsv` (column `name`) and `ascii.tsv` (column 2, a bare word). */
export function staticNamesFromText(cliTsv: string | null, asciiTsv: string | null): Set<string> {
  const names = new Set<string>();
  if (cliTsv !== null) {
    const rows = splitLines(cliTsv);
    const head = (rows[0] ?? "").split("\t");
    const col = head.indexOf("name");
    for (const row of rows.slice(1)) {
      const cell = row.split("\t")[col < 0 ? 2 : col]?.trim();
      if (cell) names.add(cell.replace(/^-+/, "").toLowerCase());
    }
  }
  if (asciiTsv !== null) {
    for (const row of splitLines(asciiTsv)) {
      const tab = row.indexOf("\t");
      if (tab < 0) continue;
      const text = row.slice(tab + 1).trim();
      const m = new RegExp(`^-{0,2}(${SWITCH_NAME})$`).exec(text);
      if (m) names.add(m[1].toLowerCase());
    }
  }
  return names;
}

/** The static index of `build` from `<artifactsRoot>/census/<build>/E05/`. */
export function loadStaticIndex(artifactsRoot: string, build: string): StaticIndex {
  const dir = join(artifactsRoot, "census", build, "E05");
  const read = (f: string): string | null =>
    existsSync(join(dir, f)) ? readFileSync(join(dir, f), "utf-8") : null;
  const cli = read("cli-candidates.tsv");
  const ascii = read("ascii.tsv");
  return {
    build,
    names: staticNamesFromText(cli, ascii),
    complete: cli !== null && ascii !== null,
    files: [
      ...(cli !== null ? ["cli-candidates.tsv"] : []),
      ...(ascii !== null ? ["ascii.tsv"] : []),
    ],
    missing: cli === null && ascii === null,
  };
}

/** True when a signature names an argument after the switch (`-a2sPort PORT`, `-x=<v>`). */
export function takesValue(signature: string | undefined): boolean {
  if (!signature) return false;
  const s = signature.trim();
  return new RegExp(`^-{1,2}${SWITCH_NAME}(\\s+\\S|=)`).test(s);
}

/** The candidates that may launch, and every other one with its reason. Pure. */
export function gateCandidates(
  candidates: readonly Candidate[],
  index: StaticIndex,
  policy: CensusPolicy,
): { run: Candidate[]; refused: Refusal[] } {
  const run: Candidate[] = [];
  const refused: Refusal[] = [];
  for (const c of candidates) {
    const arg = `-${c.name}`;
    const refuse = (why: string): void => {
      refused.push({ id: c.id, label: arg, why });
    };
    if (arg.toLowerCase() === VERB.toLowerCase()) {
      refuse("the read-only verb itself: every L13 launch carries it (S-A-2 measured it)");
      continue;
    }
    const denied = deniedSwitch([arg], policy);
    if (denied) {
      refuse(`on a policy deny list (${denied})`);
      continue;
    }
    const extra = extraArgsRefusal([arg], policy);
    if (extra) {
      refuse(extra);
      continue;
    }
    if (takesValue(c.signature)) {
      refuse(`takes a value (signature ${c.signature}); L13 passes bare switches only`);
      continue;
    }
    const hit = index.names.has(c.name.toLowerCase());
    if (!hit) {
      if (index.missing)
        refuse(`no E05 static index for ${index.build}: run E05 on that build first`);
      else if (index.complete)
        refuse(
          `not in the ${index.build} executable strings (E05 cli-candidates.tsv and ascii.tsv): route absent-in-build, not L13`,
        );
      else
        refuse(
          `not in the ${index.build} E05 cli-candidates.tsv and ascii.tsv is not written yet: unknown until the E05 rerun (C8)`,
        );
      continue;
    }
    run.push(c);
  }
  return { run, refused };
}

/** Refusals for the log: one line each, but a reason shared by more than 3 is one count line. */
export function refusalLines(refused: readonly Refusal[]): string[] {
  const byWhy = new Map<string, Refusal[]>();
  for (const r of refused) byWhy.set(r.why, [...(byWhy.get(r.why) ?? []), r]);
  const out: string[] = [];
  for (const [why, rs] of byWhy) {
    if (rs.length > 3) out.push(`refused ${rs.length} rows: ${why} (e.g. ${rs[0].id})`);
    else for (const r of rs) out.push(`refused ${r.label} (${r.id}): ${why}`);
  }
  return out;
}

// ── Steps ────────────────────────────────────────────────────────────────────

/** The step id of the n-th launch (1-based): `L13-01`. */
export function stepIdOf(n: number): string {
  return `L13-${String(n).padStart(2, "0")}`;
}

/**
 * One S-A step per candidate: the new arguments, the read-only verb, then the switch (last, so
 * that a switch that unexpectedly reads a value finds none rather than the verb).
 */
export function l13Steps(run: readonly Candidate[]): StepDef[] {
  return run.map(
    (c, i) =>
      ({
        id: stepIdOf(i + 1) as unknown as StepId,
        title: `-gproj with -exitAfterInit and -${c.name}`,
        form: "new",
        verb: () => [VERB, `-${c.name}`],
        writes: false,
        risk: "read-only",
        answers: [...ANSWERS],
        initTimeoutMs: INIT_TIMEOUT_MS,
        exitTimeoutMs: EXIT_TIMEOUT_MS,
        output: "none",
      }) satisfies StepDef,
  );
}

/** The sitting queue (preflight.ts validateQueue's shape), one probe per launch, all read-only. */
export function buildQueue(
  steps: readonly StepDef[],
  run: readonly Candidate[],
): Record<string, unknown> {
  return {
    $comment: `Generated by \`${SCRIPT} --emit-queue\` from its candidate gates. Validated by scripts/live/preflight.ts validateQueue.`,
    session: SESSION_ID,
    variant: "headless-cli",
    script: SCRIPT,
    enumerator: ENUMERATOR,
    plan_refs: ["PLAN 4.5 L13", "PLAN 5.3 Headless CLI", "docs/v2/inbox/f4-triage/EXECUTION.md C7"],
    counts: { steps: steps.length },
    probes: steps.map((s, i) => ({
      id: s.id,
      title: s.title,
      answers: s.answers,
      switch: `-${run[i].name}`,
      timeout_ms: s.initTimeoutMs + s.exitTimeoutMs,
      expected:
        "the sandbox opens (opened-project line in the matched session log), the CLI Params echo carries the switch, the process exits by itself",
      kill_criterion:
        "a launcher hold (watchdog signature), the Missing Addon Dependencies modal, or a project other than the sandbox",
      side_effects: [],
      rollback:
        "none: -exitAfterInit opens and closes the sandbox; post-flight diffs the snapshot and the registry",
      risk_class: "read-only",
    })),
  };
}

/**
 * Why the loaded queue does not fit this run, or null: its probes' `switch` fields must list
 * the switches about to launch, in order (case folded). Pre-flight step 7 checks shape only.
 */
export function queueMismatch(
  queue: ReadonlyArray<unknown> | undefined,
  run: readonly Candidate[],
): string | null {
  if (!queue)
    return "pre-flight loaded no queue: no launch without the queue emitted for these switches";
  const have = queue.map((q) => String((q as { switch?: unknown }).switch ?? "").toLowerCase());
  const want = run.map((c) => `-${c.name}`.toLowerCase());
  if (have.length === want.length && have.every((s, i) => s === want[i])) return null;
  return `the queue lists ${have.join(", ") || "no switch"} but this run launches ${want.join(", ")}: emit the queue again with the same --switch values`;
}

// ── The log check ────────────────────────────────────────────────────────────

export interface SwitchCheck {
  /** The `CLI Params:` echo carries the switch (case folded). */
  echoed: boolean;
  /** The echo line's message, or null. */
  echo: string | null;
  /** Other lines that name the switch (raw, unscrubbed: never written as is). */
  trace: string[];
  /** Trace lines that say the switch was unknown, invalid, unsupported or ignored. */
  rejected: string[];
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** What one session log says about one switch. Pure. */
export function switchLogCheck(log: string, name: string): SwitchCheck {
  const want = name.toLowerCase();
  const named = new RegExp(`(^|[^A-Za-z0-9_])-{0,2}${escapeRe(name)}(?![A-Za-z0-9_-])`, "i");
  const out: SwitchCheck = { echoed: false, echo: null, trace: [], rejected: [] };
  for (const raw of log.split(/\r?\n/)) {
    if (!raw.trim()) continue;
    const l = parseLogLine(raw);
    if (l.channel === "ENGINE" && /^CLI Params:/.test(l.message)) {
      if (out.echo === null) {
        out.echo = l.message;
        const argv = l.message.replace(/^CLI Params:\s*/, "");
        // E13's parseCliEcho stops at a hyphen inside a name; a local token test keeps
        // `-rpl-timeout-disable` echoable without changing E13's output.
        out.echoed =
          parseCliEcho(argv).some((t) => t.switch.toLowerCase() === want) ||
          [...argv.matchAll(ECHO_SWITCH_RE)].some((m) => m[1].toLowerCase() === want);
      }
      continue;
    }
    if (!named.test(l.message)) continue;
    out.trace.push(raw.trim());
    if (REJECTION_RE.test(l.message)) out.rejected.push(raw.trim());
  }
  return out;
}

export type Verdict = "observed" | "echo-only" | "not-reached" | "rejected" | "launch-failed";

/** The verdict of one launch from S-A's record and the log check. Pure. */
export function verdictOf(
  r: Pick<
    StepRecord,
    "outcome" | "assertion" | "session_log_match" | "redacted" | "exit" | "detail"
  >,
  check: SwitchCheck | null,
): { verdict: Verdict; why: string } {
  if (
    r.outcome !== "pass" ||
    r.assertion !== "pass" ||
    r.session_log_match !== "matched" ||
    r.redacted !== null ||
    !r.exit.by_itself
  )
    return {
      verdict: "launch-failed",
      why: `the launch did not pass (outcome ${r.outcome}, assertion ${r.assertion}, log ${r.session_log_match}${r.redacted ? ", free text redacted" : ""}${r.exit.by_itself ? "" : ", no self-exit"})${r.detail ? `: ${r.detail}` : ""}`,
    };
  if (check === null)
    return { verdict: "launch-failed", why: "the matched session log could not be read" };
  if (check.rejected.length > 0)
    return {
      verdict: "rejected",
      why: `${check.rejected.length} log line(s) naming the switch say it was not taken`,
    };
  if (!check.echoed)
    return {
      verdict: "not-reached",
      why: "the CLI Params echo of the matched log does not carry the switch",
    };
  if (check.trace.length === 0)
    return {
      verdict: "echo-only",
      why: "echoed; no other log line names it (the echo is an argv dump: no observation line, the row stays open)",
    };
  return {
    verdict: "observed",
    why: `echoed and named by ${check.trace.length} other log line(s)`,
  };
}

// ── Observation lines ────────────────────────────────────────────────────────

/** One L13 observation line (the build's observation schema; dim cli, kind cli-switch). */
export interface CliObservation {
  dim: "cli";
  kind: "cli-switch";
  module: "none";
  key: { switch: string };
  parent_key: null;
  label: string;
  origin: "vanilla";
  ref: string;
  confidence: "high";
  quote?: string;
  paths_proposed: Array<{ path: "cli" }>;
}

/**
 * The observation line of an observed switch (a trace line of its own is required: an echo-only
 * launch writes none). `resultSha256` hashes the step result file. The key and label take the
 * ledger row's spelling when the candidate carries one, else the spelling passed.
 */
export function observationOf(
  c: Candidate,
  check: SwitchCheck,
  resultSha256: string,
  ph: PlaceholderContext,
): CliObservation {
  if (check.trace.length === 0)
    throw new Error(`-${c.name}: no trace line of its own; an echo alone writes no observation`);
  const name = c.ledgerName ?? c.name;
  const scrubbed = toPlaceholders(check.trace[0], ph).slice(0, QUOTE_MAX).trim();
  // A path the placeholder context does not cover would make the build reject the line: no quote.
  const quote = containsMachinePath(scrubbed) ? "" : scrubbed;
  return {
    dim: "cli",
    kind: "cli-switch",
    module: "none",
    key: { switch: name },
    parent_key: null,
    label: `-${name}`,
    origin: "vanilla",
    ref: `artifact:${resultSha256}#switch/${name}`,
    confidence: "high",
    ...(quote ? { quote } : {}),
    paths_proposed: [{ path: "cli" }],
  };
}

// ── The committed observation file ───────────────────────────────────────────

/** L13's registration in universes.json (the fields the build checks). */
export interface EnumeratorRegistration {
  generator: string;
  provisional?: boolean;
  dims: string[];
  kinds: string[];
  id_prefixes: string[];
  ref_pattern: string;
}

export function registrationOf(dataDir: string): EnumeratorRegistration | null {
  const u = JSON.parse(readFileSync(join(dataDir, "universes.json"), "utf-8")) as {
    enumerators: Record<string, EnumeratorRegistration>;
  };
  return u.enumerators[ENUMERATOR] ?? null;
}

/** Why the build would reject one line, as build-ledger.ts checks it; empty when it is good. */
export function lineProblems(line: unknown, reg: EnumeratorRegistration): string[] {
  const parsed = observationSchema.safeParse(line);
  if (!parsed.success)
    return parsed.error.issues.map((i) => `${i.path.join(".") || "line"}: ${i.message}`);
  const o = parsed.data;
  const out: string[] = [];
  if (allStrings(o).some(containsMachinePath)) out.push("contains a machine path");
  if (!reg.dims.includes(o.dim)) out.push(`${ENUMERATOR} may not emit dim ${o.dim}`);
  if (!reg.kinds.includes(o.kind)) out.push(`${ENUMERATOR} may not emit kind ${o.kind}`);
  if (!new RegExp(reg.ref_pattern).test(o.ref)) out.push(`ref ${o.ref} does not match`);
  try {
    const id = deriveRowId(o);
    if (!reg.id_prefixes.includes(idPrefix(id))) out.push(`id prefix ${idPrefix(id)} not allowed`);
  } catch (e) {
    out.push(e instanceof Error ? e.message : String(e));
  }
  return out;
}

export interface MergeResult {
  lines: CliObservation[];
  rejected: Array<{ source: string; line: number; reason: string }>;
  replaced: number;
}

/** Inputs in order; a later line of the same id wins (a later sitting). Sorted by id. */
export function mergeObservations(
  inputs: ReadonlyArray<{ source: string; text: string; header?: boolean }>,
  reg: EnumeratorRegistration,
): MergeResult {
  const byId = new Map<string, CliObservation>();
  const rejected: MergeResult["rejected"] = [];
  let replaced = 0;
  for (const inp of inputs) {
    splitLines(inp.text).forEach((text, i) => {
      if (!text.trim() || (inp.header && i === 0)) return;
      let v: unknown;
      try {
        v = JSON.parse(text);
      } catch {
        rejected.push({ source: inp.source, line: i + 1, reason: "not valid JSON" });
        return;
      }
      const bad = lineProblems(v, reg);
      if (bad.length) {
        rejected.push({ source: inp.source, line: i + 1, reason: bad.join("; ") });
        return;
      }
      const id = deriveRowId(v as CliObservation);
      if (byId.has(id)) replaced++;
      byId.set(id, v as CliObservation);
    });
  }
  const lines = [...byId.entries()].sort(([a], [b]) => compareCodeUnits(a, b)).map(([, l]) => l);
  return { lines, rejected, replaced };
}

/** The committed file's text: header, then one canonical line per observation. */
export function observationFileText(
  lines: readonly CliObservation[],
  build: string,
  reg: EnumeratorRegistration,
): string {
  const header = {
    $header: 1,
    build,
    enumerator: ENUMERATOR,
    generator: reg.generator,
    provisional: reg.provisional ?? false,
    row_count: lines.length,
  };
  return [jsonlLine(header, ["$header"]), ...lines.map((l) => jsonlLine(l))].join("\n") + "\n";
}

/** Raw files of a run folder (recursive, sorted by path), or the file itself. */
export function rawFilesIn(path: string): string[] {
  if (!statSync(path).isDirectory()) return [path];
  const out: string[] = [];
  const walk = (d: string): void => {
    for (const n of readdirSync(d).sort()) {
      const p = join(d, n);
      if (statSync(p).isDirectory()) walk(p);
      else if (n === OBS_FILE) out.push(p);
    }
  };
  walk(path);
  return out;
}

export interface Io {
  out: (s: string) => void;
  err: (s: string) => void;
}

/**
 * `observations`: merge raw files into `<data>/observations/L13/<build>.jsonl` (after the
 * committed file's own lines unless `--fresh`). Refuses while universes.json does not register
 * this script as L13's generator. Exit 0 written or equal, 1 rejected or `--check` differs, 2 usage.
 */
export function runObservations(
  argv: string[],
  io: Io = { out: console.log, err: console.error },
): number {
  let args;
  try {
    args = parseArgs(argv, ["build", "data"]);
  } catch (e) {
    io.err(e instanceof Error ? e.message : String(e));
    return 2;
  }
  const build = args.options.build;
  const inputsArg = args.positional.slice(1);
  if (!build || inputsArg.length === 0) {
    io.err(
      "usage: L13-cli.ts observations --build <tag> [--data <dir>] [--fresh] [--check] <raw file or run folder>...",
    );
    return 2;
  }
  const dataDir = resolve(args.options.data ?? join(REPO_ROOT, "data", "census"));
  const reg = registrationOf(dataDir);
  if (!reg) {
    io.err(`${ENUMERATOR} is not registered in universes.json`);
    return 1;
  }
  if (reg.generator !== SCRIPT) {
    io.err(
      `universes.json registers L13's generator as "${reg.generator}", not ${SCRIPT}: the build would reject the header (see docs/v2/inbox/f4-triage/proposed/C7.md)`,
    );
    return 1;
  }
  const target = join(dataDir, "observations", ENUMERATOR, `${build}.jsonl`);
  const inputs: Array<{ source: string; text: string; header?: boolean }> = [];
  if (!args.flags.has("fresh") && existsSync(target))
    inputs.push({ source: target, text: readFileSync(target, "utf-8"), header: true });
  for (const p of inputsArg) {
    const abs = resolve(p);
    const files = existsSync(abs) ? rawFilesIn(abs) : [];
    // A typo or a folder with no raw file must not pass as "nothing observed".
    if (files.length === 0) {
      io.err(
        `${p}: no ${OBS_FILE} found (a missing path, or a run folder with no observed switch)`,
      );
      return 1;
    }
    for (const f of files) inputs.push({ source: f, text: readFileSync(f, "utf-8") });
  }
  const m = mergeObservations(inputs, reg);
  for (const r of m.rejected) io.err(`rejected ${r.source}:${r.line}: ${r.reason}`);
  if (m.rejected.length) return 1;
  // A header-only file would count L13 as run at this build (gates.ts unrunLiveKinds) and move
  // every recon-only cli-switch row out of "awaits L13" with no launch evidence behind it.
  if (m.lines.length === 0) {
    io.err(
      "no observation line to write: a 0-row file would mark L13 as run at this build with no evidence",
    );
    return 1;
  }
  const text = observationFileText(m.lines, build, reg);
  const now = existsSync(target) ? readFileSync(target, "utf-8") : null;
  if (args.flags.has("check")) {
    io.out(now === text ? "equal" : "differs");
    return now === text ? 0 : 1;
  }
  if (now === text) {
    io.out(`${target}: unchanged (${m.lines.length} rows)`);
    return 0;
  }
  mkdirSync(dirname(target), { recursive: true });
  writeFileAtomic(target, text);
  io.out(`${target}: ${m.lines.length} rows (${m.replaced} replaced)`);
  return 0;
}

// ── The sitting ──────────────────────────────────────────────────────────────

export interface L13Config {
  /** S-A's session configuration (the launch fields; the S-A-only ones carry inert defaults). */
  session: SessionConfig;
  /** Candidates that passed the gates, in launch order. */
  run: Candidate[];
  /** Every candidate that did not, with its reason. */
  refused: Refusal[];
  /** The candidates were named with `--switch` (a real run needs it). */
  explicit: boolean;
  /** One line on the static index read. */
  staticLine: string;
  /** `--emit-queue`: write the queue here and stop. */
  emitQueue?: string;
}

/** What one launch produced, beyond S-A's record. */
export interface L13Block {
  switch: string;
  id: string;
  verdict: Verdict;
  why: string;
  echoed: boolean | null;
  trace_lines: number;
  rejected_lines: string[];
}

export interface L13Summary {
  mode: "dry-run" | "refused" | "real";
  exitCode: number;
  plan: PlanAction[];
  schedule: ScheduledStep[];
  preflight: PreflightStepResult[];
  records: Array<StepRecord & { l13?: L13Block }>;
  observations: CliObservation[];
  stopped: string | null;
}

function preflightContext(
  cfg: SessionConfig,
  deps: SessionDeps,
  queuePath: string,
): PreflightContext {
  return {
    variant: "headless-cli",
    lane: cfg.lane,
    purpose: "L13 headless CLI verification (F4 C7, sitting L4)",
    really: cfg.really,
    platform: deps.platform,
    workbenchPath: cfg.workbenchPath,
    gamePath: cfg.gamePath,
    port: cfg.port,
    sandboxDir: cfg.sandboxDir,
    gproj: cfg.gproj,
    artifactsDir: cfg.runDir,
    ledgerMetaPath: cfg.ledgerMetaPath,
    queuePath,
    snapshotPaths: null,
    registryKey: cfg.registryKey,
    u12Passed: false,
    lint: null,
    probePack: false,
    headlessArgs: [],
    launcherKnowsSandbox: cfg.launcherKnowsSandbox,
    ownerYesAboveMutating: false,
    openedProjectPattern: OPENED_PROJECT_PATTERN,
    sessionLog: null,
    exec: deps.exec,
    powershell: deps.powershell,
    now: () => new Date(deps.now()),
    state: {},
  };
}

/** Write one launch's result (S-A's record plus the `l13` block) and its evidence record. */
export function writeL13Record(
  cfg: SessionConfig,
  deps: SessionDeps,
  r: StepRecord & { l13: L13Block },
): { path: string; sha256: string; evidence: string } {
  mkdirSync(cfg.runDir, { recursive: true });
  const path = join(cfg.runDir, `${r.step}.json`);
  writeFileSync(path, JSON.stringify(rewriteStrings(r, cfg.ph), null, 2) + "\n", {
    encoding: "utf-8",
    flag: "wx",
  });
  const sha256 = sha256File(path);
  const artifacts = [{ path, sha256 }];
  if (r.session_log) {
    try {
      if (deps.fs.exists(r.session_log))
        artifacts.push({ path: r.session_log, sha256: deps.fs.sha256(r.session_log) });
    } catch {
      // A log that vanished is not evidence; the result names what was read.
    }
  }
  const ev = writeEvidence(
    cfg.evidenceDir,
    SESSION_ID,
    {
      ran: r.command_line,
      build: cfg.build,
      result_summary:
        `${r.step} ${r.l13.switch} (answers ${r.answers.join(", ")}): ${r.l13.verdict}; ${r.l13.why}; ` +
        `S-A outcome ${r.outcome}, assertion ${r.assertion}`,
      artifacts,
    },
    cfg.ph,
    new Date(deps.now()),
  );
  return { path, sha256, evidence: ev.record.id };
}

/** The sitting: a dry run by default; the real run launches each candidate once, in order. */
export async function runL13(c: L13Config, deps: SessionDeps): Promise<L13Summary> {
  const cfg = c.session;
  const summary: L13Summary = {
    mode: "dry-run",
    exitCode: 1,
    plan: [],
    schedule: [],
    preflight: [],
    records: [],
    observations: [],
    stopped: null,
  };
  const ph = cfg.ph;
  const stop = (why: string): L13Summary => {
    summary.stopped = why;
    summary.exitCode = 1;
    deps.log(`STOPPED: ${toPlaceholders(why, ph)}`);
    return summary;
  };
  const steps = l13Steps(c.run);
  let addons: ReturnType<typeof addonsDirFromDeps>;
  try {
    addons = addonsDirFromDeps(deps.checkDeps(cfg.gproj), cfg.addonsDirOverride);
  } catch (e) {
    addons = {
      args: [],
      refusal: `dependency check failed: ${e instanceof Error ? e.message : String(e)}`,
      detail: "",
    };
  }
  const exe = resolveWorkbenchExe(cfg.workbenchPath, deps.fs.exists);
  const v = { validateConfig: cfg.validateConfig, runDir: cfg.runDir, sandboxDir: cfg.sandboxDir };
  summary.schedule = steps.map((s) => {
    const args = stepArgs(s, cfg.gproj, addons.args, v);
    return { step: s, args, commandLine: formatCommandLine(exe, args) };
  });
  summary.plan = buildActionPlan(summary.schedule, ph, { gproj: cfg.gproj });

  if (c.emitQueue) {
    if (steps.length === 0) {
      for (const x of c.refused) deps.log(`  refused ${x.label} (${x.id}): ${x.why}`);
      return stop(
        "no candidate passed the gates: no queue written (pre-flight refuses an empty one)",
      );
    }
    mkdirSync(dirname(resolve(c.emitQueue)), { recursive: true });
    writeFileSync(c.emitQueue, JSON.stringify(buildQueue(steps, c.run), null, 2) + "\n", "utf-8");
    deps.log(`queue (${steps.length} launches) written to ${toPlaceholders(c.emitQueue, ph)}`);
    summary.exitCode = steps.length > 0 ? 0 : 1;
    return summary;
  }

  const lists = (() => {
    try {
      return deps.projectLists();
    } catch {
      return [];
    }
  })();
  const sandboxReg = registration(lists, cfg.gproj);
  const firstOther = summarizeLists(lists, cfg.gproj, decoyGproj(cfg.decoyDir)).filter(
    (l) => l.readable && l.first === "other",
  );
  const preselectionRefusal =
    firstOther.length > 0
      ? `the launcher's project list of app ${firstOther.map((l) => l.app).join(", ")} has another project ` +
        "first (neither the sandbox nor the decoy): an ignored -gproj would open it [inferred]; stop and ask the owner"
      : null;
  const gate = liveGateReason({
    really: cfg.really,
    platform: deps.platform,
    leaseHeld: cfg.lane.holdsLease(),
  });
  const ctx = preflightContext(cfg, deps, cfg.queuePath);

  deps.log(`L13 CLI verification [${gate ?? "real run"}]`);
  deps.log(`static index: ${c.staticLine}`);
  deps.log(
    `candidates: ${c.run.length} to launch, ${c.refused.length} refused (${c.explicit ? "named with --switch" : "the ledger's recon-only proposal"})`,
  );
  for (const line of refusalLines(c.refused)) deps.log(`  ${line}`);
  deps.log(`dependencies: ${toPlaceholders(addons.refusal ?? addons.detail, ph)}`);
  deps.log(
    `launcher lists: ${listsLine(lists, cfg.gproj)}; -gproj preselection gate: ${preselectionRefusal ?? "passes"}`,
  );

  if (gate !== null) {
    summary.mode = cfg.really ? "refused" : "dry-run";
    if (!cfg.really) {
      const pre = await deps.preflight(ctx, new Set());
      summary.preflight = pre.results;
      deps.log("pre-flight steps 1 to 7 (dry run):");
      for (const s of pre.results) deps.log(toPlaceholders(formatStep(s), ph));
    }
    deps.log("launch schedule (one at a time; no retry; no Enter; no nudge):");
    for (const s of summary.schedule)
      deps.log(`  ${s.step.id} ${s.step.title}\n    ${toPlaceholders(s.commandLine, ph)}`);
    if (cfg.outPlan) {
      writeFileSync(cfg.outPlan, JSON.stringify(summary.plan, null, 2) + "\n", "utf-8");
      deps.log(`action plan written to ${toPlaceholders(cfg.outPlan, ph)}`);
    }
    if (cfg.really) return stop(gate);
    summary.exitCode = 0;
    return summary;
  }

  // Real run.
  summary.mode = "real";
  if (!c.explicit)
    return stop(
      "a real run launches only switches the main session names: pass each with --switch (the ledger proposal is printed by the dry run)",
    );
  if (c.run.length === 0) return stop("no candidate passed the gates; nothing to launch");
  // A277: evidence and observation lines carry the build; an unrecorded one is refused up front.
  if (!/^\d+(\.\d+)+$/.test(cfg.build))
    return stop(
      `the build is not recorded (${cfg.build}): ledger.meta.json must name it before evidence is written`,
    );
  if (!cfg.launcherKnowsSandbox)
    return stop(
      "entry condition not met: the sandbox must already be known to the launcher (OA-3); confirm with --launcher-knows-sandbox",
    );
  for (const [what, dir] of [
    ["run folder", cfg.runDir],
    ["evidence folder", cfg.evidenceDir],
  ] as const) {
    const why = outsideArtifacts(dir, cfg.artifactsRoot);
    if (why)
      return stop(
        `the ${what} must lie inside the artifacts folder, outside every git tree: ${why}`,
      );
  }
  if (sandboxReg !== "registered")
    return stop(
      `the launcher's project lists ${sandboxReg === "unknown" ? "could not all be read" : "do not all name the sandbox"} (${listsLine(lists, cfg.gproj)}): no launch until every list names it (OA-3)`,
    );
  if (preselectionRefusal) return stop(preselectionRefusal);
  if (addons.refusal) return stop(addons.refusal);
  const used = steps.find(
    (s) =>
      existsSync(join(cfg.runDir, `${s.id}.json`)) ||
      existsSync(startedMarkerPath(cfg.runDir, s.id)),
  );
  if (used || existsSync(join(cfg.runDir, BASELINE_FILE)))
    return stop(
      `this run folder already holds an L13 run${used ? ` (${used.id})` : ""}: every L13 invocation takes a fresh run folder (no retry, no resume)`,
    );
  mkdirSync(cfg.runDir, { recursive: true });
  const pre = await deps.preflight(ctx, new Set());
  summary.preflight = pre.results;
  for (const s of pre.results) deps.log(toPlaceholders(formatStep(s), ph));
  if (!pre.ok) return stop("pre-flight stopped (steps 1 to 7)");
  const qWhy = queueMismatch(ctx.state.queue, c.run);
  if (qWhy) return stop(qWhy);
  const inRun = (p: string | undefined): string | null =>
    p ? relative(cfg.runDir, p).split(sep).join("/") : null;
  const baseline: Baseline = {
    snapshot_file: inRun(ctx.state.snapshotFile),
    registry_export: inRun(ctx.state.registryExport),
    written_at: new Date(deps.now()).toISOString(),
  };
  writeFileSync(join(cfg.runDir, BASELINE_FILE), JSON.stringify(baseline, null, 2) + "\n", {
    encoding: "utf-8",
    flag: "wx",
  });
  const state: RunState = {
    assertionPassed: false,
    validateSelfExit: false,
    validateErrorBaseline: 0,
    controlClean: false,
    lastHeartbeat: deps.now(),
    sandboxRegistration: sandboxReg,
    usedLogs: new Set(),
  };
  const obsPath = join(cfg.runDir, OBS_FILE);
  for (let i = 0; i < steps.length; i++) {
    const step = steps[i];
    const cand = c.run[i];
    deps.log(`${step.id} ${step.title}`);
    const r = await runStep(step, cfg, deps, state, addons.args);
    if (r.pid === null) {
      summary.records.push(r);
      return stop(`${step.id} refused before launch: ${r.detail}`);
    }
    let check: SwitchCheck | null = null;
    if (r.session_log_match === "matched" && r.session_log) {
      try {
        check = switchLogCheck(deps.readLog(r.session_log), cand.name);
      } catch {
        check = null;
      }
    }
    const v13 = verdictOf(r, check);
    const rec = Object.assign(r, {
      l13: {
        switch: `-${cand.name}`,
        id: cand.id,
        verdict: v13.verdict,
        why: v13.why,
        echoed: check ? check.echoed : null,
        trace_lines: check ? check.trace.length : 0,
        rejected_lines: (check?.rejected ?? [])
          .slice(0, 10)
          .map((l) => toPlaceholders(l, ph).slice(0, QUOTE_MAX)),
      },
    });
    summary.records.push(rec);
    const w = writeL13Record(cfg, deps, rec);
    if (v13.verdict === "observed" && check) {
      const line = observationOf(cand, check, w.sha256, ph);
      summary.observations.push(line);
      writeFileSync(obsPath, jsonlLine(line) + "\n", { encoding: "utf-8", flag: "a" });
    }
    deps.log(`  ${v13.verdict}: ${toPlaceholders(v13.why, ph)}; ${w.evidence}`);
    if (!r.continue_session)
      return stop(`${step.id}: ${r.outcome}${r.detail ? `: ${r.detail}` : ""}`);
  }
  summary.exitCode = 0;
  deps.log(
    `L13 launches done (${steps.length}); ${summary.observations.length} observed. Next: postflight.ts with the baseline above, then \`${SCRIPT} observations --build ${cfg.build} <run folder>\``,
  );
  return summary;
}

// ── CLI ──────────────────────────────────────────────────────────────────────

export async function main(argv: string[], override: Partial<SessionDeps> = {}): Promise<number> {
  if (argv[0] === "observations") return runObservations(argv);
  let args;
  let switches: string[];
  try {
    args = parseArgs(argv, [
      "out",
      "emit-queue",
      "id",
      "run",
      "sandbox",
      "queue",
      "registry-key",
      "workbench-path",
      "game-path",
      "logs-path",
      "ledger-meta",
      "lease-path",
      "marker-path",
      "evidence-dir",
      "addons-dir",
      "data",
      "switch",
    ]);
    switches = optionValues(argv, "switch");
  } catch (e) {
    console.error(e instanceof Error ? e.message : String(e));
    return 2;
  }
  if (args.positional.length > 0 && args.positional[0] !== "run") {
    console.error("usage: L13-cli.ts [run] [options] | observations --build <tag> <raw>...");
    return 2;
  }
  const o = args.options;
  let ph: PlaceholderContext = defaultPlaceholderContext({ v2: REPO_ROOT });
  try {
    const needConfig = !o["workbench-path"] || !o["game-path"] || !o.sandbox || !o["logs-path"];
    const config = needConfig ? loadConfig() : null;
    const sandboxDir = resolve(o.sandbox ?? join(config!.projectPath, SANDBOX_NAME));
    if (basename(sandboxDir) !== SANDBOX_NAME) {
      console.error(`refused: --sandbox must be the 2.0 sandbox folder ${SANDBOX_NAME}`);
      return 2;
    }
    const workbenchPath = o["workbench-path"] ?? config!.workbenchPath;
    const gamePath = o["game-path"] ?? config!.gamePath;
    const logsPath = o["logs-path"] ?? config!.logsPath;
    const artifactsRoot = artifactsDir();
    const runDir = resolve(
      o.run ??
        join(artifactsRoot, "sessions", SESSION_ID, new Date().toISOString().replace(/[:.]/g, "-")),
    );
    const ledgerMetaPath =
      o["ledger-meta"] ?? join(REPO_ROOT, "data", "census", "ledger.meta.json");
    const build =
      (existsSync(ledgerMetaPath) ? recordedBuild(ledgerMetaPath)?.build : null) ?? "unknown";
    ph = defaultPlaceholderContext({
      sandbox: sandboxDir,
      game: gamePath,
      tools: workbenchPath,
      v2: REPO_ROOT,
    });
    const policy = loadPolicy();
    const dataDir = resolve(o.data ?? join(REPO_ROOT, "data", "census"));
    const rows = readLedgerCliRows(dataDir);
    const picked = switches.length > 0 ? argvCandidates(switches, rows) : reconOnlyCandidates(rows);
    const index = loadStaticIndex(artifactsRoot, build);
    const gated = gateCandidates(picked.candidates, index, policy);
    const session: SessionConfig = {
      lane: new Lane({ id: o.id, leasePath: o["lease-path"], markerPath: o["marker-path"] }),
      really: args.flags.has("really"),
      workbenchPath,
      gamePath,
      sandboxDir,
      gproj: join(sandboxDir, `${SANDBOX_NAME}.gproj`),
      logsPath,
      artifactsRoot,
      runDir,
      evidenceDir: resolve(o["evidence-dir"] ?? join(runDir, "evidence")),
      decoyDir: resolve(join(dirname(sandboxDir), DECOY_NAME)),
      lint: null,
      queuePath: o.queue ?? DEFAULT_QUEUE,
      ledgerMetaPath,
      registryKey: o["registry-key"] ?? process.env.ENFUSION_WB_REGISTRY_KEY ?? null,
      validateConfig: "PC",
      bundledHandlerDir: BUNDLED_HANDLER_DIR,
      launcherKnowsSandbox: args.flags.has("launcher-knows-sandbox"),
      addonsDirOverride: o["addons-dir"],
      port: config?.workbenchPort ?? 5775,
      build,
      policy,
      ph,
      outPlan: o.out,
    };
    const deps: SessionDeps = {
      ...defaultDeps({
        logsPath,
        depsPaths: config
          ? {
              projectPath: config.projectPath,
              corePath: config.corePath,
              gamePath,
              workshopPath: config.workshopPath,
            }
          : null,
      }),
      ...override,
    };
    const summary = await runL13(
      {
        session,
        run: gated.run,
        refused: [...picked.refused, ...gated.refused],
        explicit: switches.length > 0,
        staticLine: `${build}: ${index.missing ? "no E05 artifacts" : `${index.files.join(" + ")} (${index.names.size} names${index.complete ? "" : "; ascii.tsv missing, a miss is unknown"})`}`,
        emitQueue: o["emit-queue"],
      },
      deps,
    );
    return summary.exitCode;
  } catch (e) {
    console.error(toPlaceholders(e instanceof Error ? e.message : String(e), ph));
    return 1;
  }
}

if (isMainModule(import.meta.url)) {
  void main(process.argv.slice(2)).then((code) => {
    process.exitCode = code;
  });
}
