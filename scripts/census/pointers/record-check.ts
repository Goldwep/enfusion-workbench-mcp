/**
 * Records a declared mechanism rule's check, and the proofs its runs can name, in
 * `data/census/mechanisms.json` from the rule's sweep runs (PROOF-RULES.md 3.2, 4.2, 4.3; DEC-124
 * item 24). Main declares rules; this script only fills `check` and `proofs` of one, and only when
 * the runs meet the check:
 *
 *   - Members: the open rows (no terminal disposition) whose V row pointer names the rule as its
 *     `mechanism`, carries a claim in `row_claims`, matches the `selector`, proves "runs" and, for a
 *     rule resting on `basis_pointers`, starts in the rule's dispatcher; `per_row_excluded` rows are
 *     out. This is the resolver's member set before branch evidence (pointers.ts), so it is never
 *     smaller than the members the rule serves once its runs are promoted.
 *   - The check is met only when every member has a passing run on the build in the given run
 *     folders (the latest run of a row counts), each under the current handler stamp (the bundle
 *     digest of this tree's handlers) for a handler rule. A sample smaller than the members never
 *     records a check. The check is the run's own check record when one record covers every member
 *     with no failure; otherwise, with `--really`, a `pointer-sweep` evidence record over the member
 *     runs is written and recorded as a sweep.
 *   - A proof per value type names the oracle the run actually compared: `log-line` for a run whose
 *     record shows the predicted line (`sightings`), `readback:<field>` for a run whose record names
 *     the answer field read back (`detail.readback`, sweep.ts `--readback-file`). The label must be
 *     one the vocabulary accepts (src/census/vocab.ts ORACLES), not the weak one, and the run's live
 *     result must carry it; `state-readback` is never recorded for a read-only answer, which changed
 *     nothing. A value type with no such run is printed as owed and gets no proof.
 *
 *   npx tsx scripts/census/pointers/record-check.ts <rule id> --run <dir> [--run <dir> ...]
 *       [--really] [--replace] [--build <tag>] [--data <census root>] [--evidence-dir <dir>]
 *
 * Without `--really` it writes nothing. A run folder is one `sweep.ts <rule> --really` or `collect`
 * wrote: `promote-batch.jsonl` (lines `sweep:<rule>:<row>`) and, from runs since this script,
 * `sweep-run.json` naming the check record. A rule that already holds a check on the build is left
 * alone unless `--replace`.
 *
 * A rule whose `row_claims` include `locator` is refused (exit 2): its locator members have no
 * pointer and no sweep run, and the resolver counts them (`unsupportedRule`).
 *
 * Exit: 0 the check is met (and written with --really); 1 not met (what is owed is printed); 2 usage
 * or an unsupported rule.
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { loadPolicy } from "../../../src/census/census-config.js";
import { censusPaths, loadLedger, writeFileAtomic } from "../../../src/census/ledger-io.js";
import {
  declaredRuleSchema,
  hopFunction,
  readPointerFiles,
  selectorMatches,
  type DeclaredRule,
} from "../../../src/census/pointers.js";
import type { PointerRecord, Row } from "../../../src/census/schemas.js";
import { ORACLES } from "../../../src/census/vocab.js";
import { bundleDigest } from "../../../src/workbench/client.js";
import { DEFAULT_EVIDENCE_DIR, writeEvidence } from "../../live/evidence.js";
import { isMainModule } from "../cli-common.js";
import { RUN_SUMMARY, readProposals, type SweepRunSummary } from "./sweep.js";

// ── Members ──────────────────────────────────────────────────────────────────

const start = (p: PointerRecord): string | null =>
  p.chain.length > 0 ? hopFunction(p.chain[0].at) : null;

/** A member row and the pointer that makes it one. */
export interface Member {
  row: string;
  pointer: PointerRecord;
}

/**
 * Why this script cannot count the rule's members, or null. A rule with the `locator` row claim
 * also serves generic GUI controls through their own locator (the resolver's locator branch,
 * src/census/pointers.ts), rows with no pointer that no sweep run covers: counting pointer members
 * only would make the member set smaller than the resolver's, so such a rule is refused.
 */
export function unsupportedRule(rule: DeclaredRule): string | null {
  return rule.row_claims.includes("locator")
    ? `${rule.id} serves rows through their locator (row_claims holds locator): record-check counts pointer members only, so its member set would be smaller than the resolver's; not supported`
    : null;
}

/** The rule's members (see the module notes), sorted by row id. Throws for an `unsupportedRule`. */
export function ruleMembers(
  rule: DeclaredRule,
  rows: readonly Row[],
  pointers: readonly PointerRecord[],
  terminal: ReadonlySet<string>,
): Member[] {
  const refused = unsupportedRule(rule);
  if (refused) throw new Error(refused);
  const byId = new Map(rows.map((r) => [r.id, r]));
  let dispatcher: string | null | undefined;
  if (rule.basis_pointers) {
    const basis = pointers.find((p) => rule.basis_pointers!.includes(p.id));
    dispatcher = basis ? start(basis) : null;
  }
  const out = new Map<string, PointerRecord>();
  for (const p of pointers.slice().sort((a, b) => (a.id < b.id ? -1 : 1))) {
    if (p.mechanism !== rule.id || p.confidence !== "V" || p.row.startsWith("mech:")) continue;
    if (!(rule.row_claims as readonly string[]).includes(p.claim)) continue;
    if (dispatcher !== undefined && (dispatcher === null || start(p) !== dispatcher)) continue;
    if (
      !(
        p.chain.length > 0 &&
        p.chain.every((h) => h.confidence === "V" && (h.via === "direct" || h.via === "table"))
      )
    )
      continue;
    const row = byId.get(p.row);
    if (
      !row ||
      (row.disposition && terminal.has(row.disposition.kind)) ||
      rule.per_row_excluded.includes(row.id)
    )
      continue;
    if (!selectorMatches(rule.selector, row, p.claim)) continue;
    if (!out.has(row.id)) out.set(row.id, p);
  }
  return [...out]
    .map(([row, pointer]) => ({ row, pointer }))
    .sort((a, b) => (a.row < b.row ? -1 : 1));
}

// ── Runs ─────────────────────────────────────────────────────────────────────

/** One row's run as the folders and the evidence directory show it. */
export interface RowRun {
  row: string;
  dir: string;
  verdict: string;
  /** The oracle its live result (`promote-batch.jsonl`) carries. */
  oracle: string;
  evidence: string;
  /** The evidence record, or null when it is not in the evidence directory. */
  record: Record<string, unknown> | null;
}

/** A check record of a run folder. */
export interface CheckRecord {
  id: string;
  dir: string;
  record: Record<string, unknown>;
}

export interface RunsRead {
  /** The latest run per row (a later folder wins). */
  runs: Map<string, RowRun>;
  checks: CheckRecord[];
  problems: string[];
}

function readJson(file: string): Record<string, unknown> | null {
  try {
    return JSON.parse(readFileSync(file, "utf-8")) as Record<string, unknown>;
  } catch {
    return null;
  }
}

/** The check record of a run folder without `sweep-run.json`: the one of the rule citing its runs. */
function findCheckRecord(
  evidenceDir: string,
  ruleId: string,
  cited: ReadonlySet<string>,
): CheckRecord | null {
  if (cited.size === 0 || !existsSync(evidenceDir)) return null;
  for (const f of readdirSync(evidenceDir)
    .filter((n) => n.endsWith(".json"))
    .sort()
    .reverse()) {
    const rec = readJson(join(evidenceDir, f));
    const d = rec?.detail as { rule?: unknown; rows?: Array<{ evidence?: unknown }> } | undefined;
    if (!rec || d?.rule !== ruleId || !Array.isArray(d.rows)) continue;
    if (d.rows.some((x) => typeof x.evidence === "string" && cited.has(x.evidence)))
      return { id: String(rec.id), dir: "", record: rec };
  }
  return null;
}

export function readRuns(ruleId: string, dirs: readonly string[], evidenceDir: string): RunsRead {
  const out: RunsRead = { runs: new Map(), checks: [], problems: [] };
  const prefix = `sweep:${ruleId}:`;
  for (const dir of dirs) {
    const batch = join(dir, "promote-batch.jsonl");
    if (!existsSync(batch)) {
      out.problems.push(`${dir}: no promote-batch.jsonl`);
      continue;
    }
    const cited = new Set<string>();
    for (const line of readFileSync(batch, "utf-8").split(/\r?\n/)) {
      if (!line.trim()) continue;
      const lr = (
        JSON.parse(line) as {
          live_result?: { test?: string; verdict?: string; oracle?: string; evidence?: string };
        }
      ).live_result;
      if (!lr?.test?.startsWith(prefix) || !lr.evidence) continue;
      const row = lr.test.slice(prefix.length);
      cited.add(lr.evidence);
      out.runs.set(row, {
        row,
        dir,
        verdict: lr.verdict ?? "",
        oracle: lr.oracle ?? "",
        evidence: lr.evidence,
        record: readJson(join(evidenceDir, `${lr.evidence}.json`)),
      });
    }
    const summary = readJson(join(dir, RUN_SUMMARY)) as SweepRunSummary | null;
    const check = summary?.check_evidence
      ? {
          id: summary.check_evidence,
          dir,
          record: readJson(join(evidenceDir, `${summary.check_evidence}.json`)),
        }
      : findCheckRecord(evidenceDir, ruleId, cited);
    if (check?.record) out.checks.push({ ...check, dir, record: check.record });
    else out.problems.push(`${dir}: no check record of ${ruleId} found`);
  }
  return out;
}

// ── Decision ─────────────────────────────────────────────────────────────────

export interface CheckContext {
  build: string;
  /** The bundle digest of this tree's handlers; a handler rule's runs must carry it. */
  digest: string | null;
  weakOracle: string;
}

type Check = NonNullable<DeclaredRule["check"]>;
type Proof = DeclaredRule["proofs"][number];

export interface Decision {
  members: string[];
  /** Per member that is not passing: why. */
  owed: Array<{ row: string; why: string }>;
  met: boolean;
  /** The check to record: from a run's own check record, or "aggregate" (a new sweep record). */
  check: Check | "aggregate" | null;
  proofs: Proof[];
  proofsOwed: string[];
  notes: string[];
}

/** Whether a rule calls a handler (its runs carry a handler stamp) rather than reading switches. */
function handlerRule(rule: DeclaredRule): boolean {
  return rule.row_claims.some((c) => c === "calls" || c === "dispatches");
}

/** Why a member's run does not count, or null when it passes on the build under the stamp. */
function runProblem(rule: DeclaredRule, run: RowRun | undefined, ctx: CheckContext): string | null {
  if (!run) return "no run in the given folders";
  if (run.verdict !== "pass") {
    const summary =
      typeof run.record?.result_summary === "string" ? `: ${run.record.result_summary}` : "";
    return `its run ${run.evidence} failed${summary}`;
  }
  if (!run.record) return `evidence ${run.evidence} is not in the evidence directory`;
  if (run.record.build !== ctx.build)
    return `its run ${run.evidence} is of build ${String(run.record.build)}, not ${ctx.build}`;
  if (handlerRule(rule)) {
    if (ctx.digest === null)
      return "no bundle digest for this tree's handlers to check its stamp against";
    if (run.record.handler_stamp !== ctx.digest)
      return `its run ${run.evidence} is under handler stamp ${String(run.record.handler_stamp ?? "(none)")}, not the current ${ctx.digest}`;
  }
  return null;
}

/** The oracle a passing run compared: the predicted line, or the named read-back field. */
export function comparedOracle(run: RowRun): { label: string; what: string } | null {
  const seen = Array.isArray(run.record?.sightings)
    ? (run.record.sightings as Array<{ row?: unknown; line?: unknown }>)
    : [];
  const s = seen.find((x) => x.row === run.row && typeof x.line === "string");
  if (s) return { label: "log-line", what: `the line "${String(s.line)}"` };
  const rb = (run.record?.detail as { readback?: { field?: unknown } } | undefined)?.readback;
  if (typeof rb?.field === "string" && rb.field)
    return { label: `readback:${rb.field}`, what: `the answer field ${rb.field}` };
  return null;
}

/** The value type a member stands for: an exe switch's `value`, else the rule's only value type. */
function valueTypeOf(rule: DeclaredRule, m: Member): string | null {
  if (m.pointer.kind === "exe" && m.pointer.value && rule.value_types.includes(m.pointer.value))
    return m.pointer.value;
  return rule.value_types.length === 1 ? rule.value_types[0] : null;
}

export function decide(
  rule: DeclaredRule,
  members: readonly Member[],
  read: RunsRead,
  ctx: CheckContext,
): Decision {
  const d: Decision = {
    members: members.map((m) => m.row),
    owed: [],
    met: false,
    check: null,
    proofs: [],
    proofsOwed: [],
    notes: [...read.problems],
  };
  for (const m of members) {
    const why = runProblem(rule, read.runs.get(m.row), ctx);
    if (why) d.owed.push({ row: m.row, why });
  }
  const memberSet = new Set(d.members);
  for (const r of read.runs.keys())
    if (!memberSet.has(r)) d.notes.push(`${r} ran but is not a member (not counted)`);
  if (members.length === 0) d.notes.push("the rule has no member: no check to record");
  d.met = members.length > 0 && d.owed.length === 0;
  if (!d.met) return d;
  // One check record that covers every member with a pass, from the run that wrote it, and lists no failure.
  for (const c of read.checks.slice().reverse()) {
    const det = c.record.detail as
      | {
          mode?: unknown;
          n?: unknown;
          seed?: unknown;
          rows?: Array<{ row?: unknown; verdict?: unknown; evidence?: unknown }>;
          failures?: unknown[];
        }
      | undefined;
    if (!det || c.record.build !== ctx.build || !Array.isArray(det.rows)) continue;
    if ((det.failures ?? []).length > 0) {
      d.notes.push(
        `check record ${c.id} lists ${(det.failures ?? []).length} failure(s): not recorded`,
      );
      continue;
    }
    const covers = members.every((m) =>
      det.rows!.some(
        (x) =>
          x.row === m.row && x.verdict === "pass" && x.evidence === read.runs.get(m.row)?.evidence,
      ),
    );
    const mode = det.mode === "sweep" || det.mode === "sample" ? det.mode : null;
    const n = typeof det.n === "number" ? det.n : 0;
    if (!covers || mode === null || n < members.length) continue;
    d.check = {
      mode,
      evidence: c.id,
      build: ctx.build,
      n,
      seed: typeof det.seed === "number" ? det.seed : null,
      failures: [],
    };
    break;
  }
  d.check ??= "aggregate";
  // Proofs, one per value type, naming the oracle the run compared.
  for (const vt of rule.value_types) {
    if (rule.proofs.some((p) => p.value_type === vt && p.build === ctx.build)) continue;
    const runs = members
      .filter((m) => valueTypeOf(rule, m) === vt)
      .map((m) => read.runs.get(m.row)!);
    let why = runs.length === 0 ? `no member of value type ${vt}` : "";
    for (const run of runs) {
      const o = comparedOracle(run);
      if (!o) {
        why ||= `the runs compared no named read-back field and no log line (their live results say ${run.oracle}; an answer that changed nothing is no state read-back)`;
        continue;
      }
      if (!(ORACLES as readonly string[]).includes(o.label) || o.label === ctx.weakOracle) {
        why ||= `${run.row} compared ${o.what}, but "${o.label}" is not an oracle label the ledger accepts (src/census/vocab.ts ORACLES): main ruling needed`;
        continue;
      }
      if (run.oracle !== o.label) {
        why ||= `${run.row} compared ${o.what} but its live result is labelled ${run.oracle}, not ${o.label}`;
        continue;
      }
      d.proofs.push({
        value_type: vt,
        build: ctx.build,
        test: `sweep:${rule.id}:${run.row}`,
        evidence: run.evidence,
        oracle: o.label as Proof["oracle"],
      });
      why = "";
      break;
    }
    if (why) d.proofsOwed.push(`proof of ${vt}: ${why}`);
  }
  return d;
}

/** The rule with the check and proofs written in, validated against the declared rule schema. */
export function withCheck(
  rule: DeclaredRule,
  check: Check,
  proofs: readonly Proof[],
): DeclaredRule {
  return declaredRuleSchema.parse({
    ...rule,
    proofs: [...rule.proofs, ...proofs],
    check,
  }) as DeclaredRule;
}

// ── CLI ──────────────────────────────────────────────────────────────────────

export interface RecordCheckDeps {
  digest?: string | null;
  evidenceDir?: string;
  /** The ledger rows and pointers (tests); read from the census root when absent. */
  rows?: readonly Row[];
  pointers?: readonly PointerRecord[];
  out?: (s: string) => void;
  err?: (s: string) => void;
}

export function run(argv: string[], deps: RecordCheckDeps = {}): number {
  const out = deps.out ?? ((s: string) => console.log(s));
  const err = deps.err ?? ((s: string) => console.error(s));
  let values: {
    run?: string[];
    really?: boolean;
    replace?: boolean;
    build?: string;
    data?: string;
    "evidence-dir"?: string;
  };
  let positionals: string[];
  try {
    ({ values, positionals } = parseArgs({
      args: argv,
      options: {
        run: { type: "string", multiple: true },
        really: { type: "boolean" },
        replace: { type: "boolean" },
        build: { type: "string" },
        data: { type: "string" },
        "evidence-dir": { type: "string" },
      },
      allowPositionals: true,
      strict: true,
    }));
  } catch (e) {
    err(e instanceof Error ? e.message : String(e));
    return 2;
  }
  const ruleId = positionals[0];
  if (!ruleId || positionals.length !== 1 || !values.run?.length) {
    err(
      "usage: record-check.ts <rule id> --run <dir> [--run <dir> ...] [--really] [--replace] [--build <tag>] [--data <dir>] [--evidence-dir <dir>]",
    );
    return 2;
  }
  const paths = censusPaths(values.data);
  const file = join(paths.root, "mechanisms.json");
  const declared = JSON.parse(readFileSync(file, "utf-8")) as Record<string, unknown>[];
  const at = declared.findIndex((r) => r.id === ruleId);
  if (at < 0) {
    err(`${ruleId} is not a declared rule of mechanisms.json`);
    return 2;
  }
  const rule = declaredRuleSchema.parse(declared[at]) as DeclaredRule;
  const unsupported = unsupportedRule(rule);
  if (unsupported) {
    err(unsupported);
    return 2;
  }
  const build = values.build ?? readProposals(paths).build;
  const policy = loadPolicy(paths);
  const rows = deps.rows ?? loadLedger(paths).rows;
  const pointers = deps.pointers ?? readPointerFiles(paths, build).pointers.map((x) => x.p);
  const members = ruleMembers(rule, rows, pointers, new Set(policy.dispositions.terminal));
  const evidenceDir = deps.evidenceDir ?? values["evidence-dir"] ?? DEFAULT_EVIDENCE_DIR;
  const ctx: CheckContext = {
    build,
    digest: deps.digest !== undefined ? deps.digest : bundleDigest(),
    weakOracle: policy.weak_oracle,
  };
  const read = readRuns(ruleId, values.run, evidenceDir);
  const d = decide(rule, members, read, ctx);

  out(
    `rule ${ruleId} (build ${build}): ${d.members.length} member(s), ${d.members.length - d.owed.length} with a passing run under the current stamp`,
  );
  for (const n of d.notes) out(`  note: ${n}`);
  for (const o of d.owed) out(`  owed ${o.row}: ${o.why}`);
  if (!d.met) {
    out("  check not met: nothing recorded");
    return 1;
  }
  for (const p of d.proofsOwed) out(`  owed ${p}`);
  if (rule.check && rule.check.build === build && !values.replace) {
    err(
      `${ruleId} already holds a check on ${build} (${rule.check.evidence}); --replace to overwrite`,
    );
    return 1;
  }
  const describe =
    d.check === "aggregate"
      ? "a new pointer-sweep record over the member runs"
      : `${d.check!.mode} ${d.check!.evidence} (n ${d.check!.n})`;
  out(`  check met: ${describe}; ${d.proofs.length} proof(s) to record`);
  if (!values.really) {
    out("  dry run: pass --really to write mechanisms.json");
    return 0;
  }
  let check: Check;
  if (d.check === "aggregate") {
    const { record } = writeEvidence(evidenceDir, `RCHECK-${ruleId.slice(2)}`, {
      kind: "pointer-sweep",
      ran: `record-check.ts ${ruleId} over ${values.run.length} run folder(s)`,
      build,
      ...(handlerRule(rule) && ctx.digest ? { handler_stamp: ctx.digest } : {}),
      result_summary: `${ruleId} sweep: ${d.members.length} member(s) run, 0 failure(s)`,
      detail: {
        rule: ruleId,
        mode: "sweep",
        seed: null,
        n: d.members.length,
        rows: d.members.map((row) => ({
          row,
          verdict: "pass",
          evidence: read.runs.get(row)!.evidence,
        })),
        failures: [],
      },
    });
    check = {
      mode: "sweep",
      evidence: record.id,
      build,
      n: d.members.length,
      seed: null,
      failures: [],
    };
  } else check = d.check!;
  declared[at] = withCheck(rule, check, d.proofs) as unknown as Record<string, unknown>;
  writeFileAtomic(file, JSON.stringify(declared, null, 2) + "\n");
  out(
    `  written: ${ruleId} check ${check.mode} ${check.evidence}${d.proofs.length > 0 ? `, proofs ${d.proofs.map((p) => p.value_type).join(", ")}` : ""}`,
  );
  return 0;
}

if (isMainModule(import.meta.url)) process.exitCode = run(process.argv.slice(2));
