/**
 * Re-proves an earlier build's live results on the current build: for each
 * `live_result` line of `live-results/<from build>.jsonl` whose test is a step
 * of a battery result file (`<sitting>/w<N>-result.json`), writes a promote
 * `--batch` line citing that step's newest evidence record on the current
 * build, but only when the step passed on a run of the current build. Nothing
 * is carried: a step that did not pass, has no current-build evidence, or is
 * missing from the result file is reported, not emitted. Writes nothing under
 * data/census; main records the lines with promote.ts.
 *
 *   npx --no tsx scripts/census/reprove.ts --from-build <tag> --result <w<N>-result.json>
 *       [--result ...] [--out <batch.jsonl>] [--data <dir>] [--json]
 *
 * promote.ts --batch keeps each live_result line's own `evidence` (it checks
 * that the record exists); its `--evidence` only has to name a current-build
 * record, so one batch file per battery suffices.
 *
 * Exit: 0 ok; 1 refused (bad input); 2 usage; 3 malformed census data.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { parseArgs } from "node:util";
import { loadCurrentBuild } from "../../src/census/census-config.js";
import { readJsonl, shardFilesOnDisk } from "../../src/census/ledger-io.js";
import { liveResultSchema, type LiveResult } from "../../src/census/schemas.js";
import { SHARDS } from "../../src/census/vocab.js";
import {
  EXIT_FAIL,
  EXIT_OK,
  EXIT_USAGE,
  PROCESS_IO,
  guard,
  isMainModule,
  pathsFrom,
  type Io,
} from "./cli-common.js";

const USAGE =
  "usage: reprove.ts --from-build <tag> --result <w<N>-result.json> [--result ...] [--out <batch.jsonl>] [--data <dir>] [--json]";

/** One step of a battery result file. */
export interface ResultStep {
  id: string;
  status: string;
  detail?: string;
  run?: string;
}

/** A battery result file (`<sitting>/w<N>-result.json`), the fields read here. */
export interface ResultFile {
  session: string;
  script: string;
  build: string;
  steps: ResultStep[];
}

/** An evidence record, the fields read here. */
export interface EvidenceRec {
  id: string;
  ran?: string;
  build?: string;
  result_summary?: string;
  written_at?: string;
}

export type NotEmittedReason = "not-pass" | "no-evidence" | "absent" | "wrong-build" | "no-rows";

export interface NotEmitted {
  test: string;
  oracle: string;
  reason: NotEmittedReason;
  /** The step's status and detail, or why no evidence or rows qualify. */
  detail: string;
}

export interface ReproveInput {
  oldLines: readonly LiveResult[];
  results: readonly ResultFile[];
  evidence: readonly EvidenceRec[];
  ledgerIds: ReadonlySet<string>;
  currentBuild: string;
}

export interface ReproveOutput {
  lines: LiveResult[];
  notEmitted: NotEmitted[];
  /** Old lines with a verdict other than pass (only passes are re-proved). */
  skipped: { test: string; verdict: string }[];
  /** Row ids of emitted tests no longer in the ledger. */
  droppedRows: { test: string; rows: string[] }[];
  /** Old lines identical (test, oracle, rows) to one already emitted. */
  duplicates: number;
  /** Old lines of batteries no result file was given for. */
  outOfScope: number;
  /** In-scope old lines (lines in minus out-of-scope). */
  inScope: number;
  /** Evidence ids the emitted lines cite, oldest first. */
  evidenceUsed: string[];
}

function seqOf(id: string): number {
  const m = /-(\d+)$/.exec(id);
  return m ? Number(m[1]) : -1;
}

/** Newer of two evidence records: by written_at, then by sequence number. */
function newer(a: EvidenceRec, b: EvidenceRec): boolean {
  const ta = a.written_at ?? "";
  const tb = b.written_at ?? "";
  if (ta !== tb) return ta > tb;
  return seqOf(a.id) > seqOf(b.id);
}

/** The pure core: which old lines are re-proved on the current build, and why the rest are not. */
export function reprove(input: ReproveInput): ReproveOutput {
  const { currentBuild, ledgerIds } = input;
  // step id -> its result file and step (a later result file wins on a repeated step id).
  const steps = new Map<string, { file: ResultFile; step: ResultStep }>();
  const prefixes: { prefix: string; file: ResultFile }[] = [];
  for (const file of input.results) {
    for (const step of file.steps) steps.set(step.id, { file, step });
    prefixes.push({ prefix: `${file.session.toLowerCase()}-`, file });
  }
  // `<script> <step>` -> newest current-build evidence record of the battery's session.
  const latest = new Map<string, EvidenceRec>();
  for (const ev of input.evidence) {
    if (ev.build !== currentBuild || !ev.ran) continue;
    const prev = latest.get(ev.ran);
    if (!prev || newer(ev, prev)) latest.set(ev.ran, ev);
  }

  const out: ReproveOutput = {
    lines: [],
    notEmitted: [],
    skipped: [],
    droppedRows: [],
    duplicates: 0,
    outOfScope: 0,
    inScope: 0,
    evidenceUsed: [],
  };
  const seen = new Set<string>();
  const used = new Map<string, string>();
  for (const old of input.oldLines) {
    const hit = steps.get(old.test);
    const owner = hit?.file ?? prefixes.find((p) => old.test.startsWith(p.prefix))?.file;
    if (!owner) {
      out.outOfScope++;
      continue;
    }
    out.inScope++;
    if (old.verdict !== "pass") {
      out.skipped.push({ test: old.test, verdict: old.verdict });
      continue;
    }
    const miss = (reason: NotEmittedReason, detail: string): void => {
      out.notEmitted.push({ test: old.test, oracle: old.oracle, reason, detail });
    };
    if (!hit) {
      miss("absent", `no step ${old.test} in the ${owner.session} result file`);
      continue;
    }
    const { file, step } = hit;
    if (file.build !== currentBuild) {
      miss(
        "wrong-build",
        `the ${file.session} result is of build ${file.build}, current is ${currentBuild}`,
      );
      continue;
    }
    if (step.status !== "PASS") {
      miss("not-pass", `${step.status}${step.detail ? `: ${step.detail}` : ""}`);
      continue;
    }
    const ev = latest.get(`${file.script} ${step.id}`);
    if (!ev) {
      miss(
        "no-evidence",
        `no evidence record of ${file.script} ${step.id} on build ${currentBuild}`,
      );
      continue;
    }
    if (ev.result_summary !== undefined && !ev.result_summary.startsWith(`${step.id}: PASS`)) {
      miss("no-evidence", `newest record ${ev.id} does not record a pass: ${ev.result_summary}`);
      continue;
    }
    const rows = old.rows.filter((r) => ledgerIds.has(r));
    const dropped = old.rows.filter((r) => !ledgerIds.has(r));
    if (rows.length === 0) {
      miss("no-rows", `none of its ${old.rows.length} row(s) is still a ledger row`);
      continue;
    }
    const key = JSON.stringify([old.test, old.oracle, [...rows].sort()]);
    if (seen.has(key)) {
      out.duplicates++;
      continue;
    }
    seen.add(key);
    if (dropped.length) out.droppedRows.push({ test: old.test, rows: dropped });
    const line: LiveResult = {
      test: old.test,
      rows,
      verdict: "pass",
      oracle: old.oracle,
      evidence: ev.id,
      ...(ev.written_at ? { date: ev.written_at.slice(0, 10) } : {}),
    };
    out.lines.push(liveResultSchema.parse(line));
    used.set(ev.id, ev.written_at ?? "");
  }
  out.evidenceUsed = [...used.entries()]
    .sort((a, b) => (a[1] !== b[1] ? (a[1] < b[1] ? -1 : 1) : seqOf(a[0]) - seqOf(b[0])))
    .map(([id]) => id);
  return out;
}

/** The promote --batch text of the emitted lines. */
export function batchText(lines: readonly LiveResult[]): string {
  return lines.map((l) => JSON.stringify({ live_result: l }) + "\n").join("");
}

function readJson(file: string): unknown {
  return JSON.parse(readFileSync(file, "utf-8").replace(/^﻿/, ""));
}

function asResultFile(file: string, v: unknown): ResultFile {
  const r = v as Partial<ResultFile>;
  if (
    !r ||
    typeof r.session !== "string" ||
    typeof r.script !== "string" ||
    typeof r.build !== "string" ||
    !Array.isArray(r.steps)
  )
    throw new Error(`${file}: not a battery result file (needs session, script, build, steps)`);
  for (const s of r.steps)
    if (typeof s?.id !== "string" || typeof s?.status !== "string")
      throw new Error(`${file}: a step needs an id and a status`);
  return r as ResultFile;
}

export function run(argv: string[], io: Io = PROCESS_IO): number {
  return guard(io, "reprove", () => {
    const { values } = parseArgs({
      args: argv,
      options: {
        "from-build": { type: "string" },
        result: { type: "string", multiple: true },
        out: { type: "string" },
        data: { type: "string" },
        json: { type: "boolean" },
        help: { type: "boolean" },
      },
      strict: true,
    });
    if (values.help) {
      io.out(USAGE);
      return EXIT_OK;
    }
    if (!values["from-build"] || !values.result?.length) {
      io.err(`reprove: --from-build and at least one --result are required\n${USAGE}`);
      return EXIT_USAGE;
    }
    const paths = pathsFrom(values.data);
    const currentBuild = loadCurrentBuild(paths).tag;
    const from = values["from-build"];
    if (from === currentBuild) {
      io.err(`reprove: --from-build ${from} is the current build; nothing to re-prove`);
      return EXIT_FAIL;
    }
    const oldFile = join(paths.liveResults, `${from}.jsonl`);
    if (!existsSync(oldFile)) {
      io.err(`reprove: no live-results/${from}.jsonl`);
      return EXIT_FAIL;
    }
    const oldLines = readJsonl(oldFile, `live-results/${from}.jsonl`).map((l) => {
      const r = liveResultSchema.safeParse(l.value);
      if (!r.success)
        throw new Error(`live-results/${from}.jsonl line ${l.line}: ${r.error.issues[0].message}`);
      return r.data;
    });
    const results = values.result.map((f) => asResultFile(f, readJson(f)));
    const sessions = new Set(results.map((r) => r.session));
    const evidence: EvidenceRec[] = existsSync(paths.evidence)
      ? readdirSync(paths.evidence)
          .filter((f) => f.endsWith(".json") && [...sessions].some((s) => f.startsWith(`EV-${s}-`)))
          .map((f) => readJson(join(paths.evidence, f)) as EvidenceRec)
          .filter((e) => typeof e?.id === "string")
      : [];
    const ledgerIds = new Set<string>();
    for (const s of SHARDS)
      for (const f of shardFilesOnDisk(paths, s))
        for (const l of readJsonl(f)) {
          const id = (l.value as { id?: unknown })?.id;
          if (typeof id === "string") ledgerIds.add(id);
        }

    const res = reprove({ oldLines, results, evidence, ledgerIds, currentBuild });

    let outFile: string | null = null;
    if (values.out) {
      outFile = resolve(values.out);
      const rel = relative(paths.root, outFile);
      if (!rel.startsWith("..") && !/^[A-Za-z]:/.test(rel)) {
        io.err("reprove: --out may not point inside the census data directory");
        return EXIT_FAIL;
      }
      writeFileSync(outFile, batchText(res.lines), "utf-8");
    }
    const promoteEv = res.evidenceUsed[res.evidenceUsed.length - 1];
    const command =
      outFile && promoteEv
        ? `npx --no tsx scripts/census/promote.ts --batch ${outFile} --evidence ${promoteEv}`
        : null;
    const count = (r: NotEmittedReason): number =>
      res.notEmitted.filter((n) => n.reason === r).length;
    const summary = {
      lines_in: oldLines.length,
      in_scope: res.inScope,
      out_of_scope: res.outOfScope,
      emitted: res.lines.length,
      duplicates: res.duplicates,
      not_pass: count("not-pass"),
      no_evidence: count("no-evidence"),
      absent: count("absent"),
      wrong_build: count("wrong-build"),
      no_rows: count("no-rows"),
      skipped_verdict: res.skipped.length,
      rows_dropped: res.droppedRows.reduce((n, d) => n + d.rows.length, 0),
    };

    if (values.json) {
      io.out(
        JSON.stringify({
          ok: true,
          command: "reprove",
          current_build: currentBuild,
          from_build: from,
          out: outFile,
          promote: command,
          summary,
          not_emitted: res.notEmitted,
          skipped: res.skipped,
          dropped_rows: res.droppedRows,
          evidence_used: res.evidenceUsed,
          lines: outFile ? undefined : res.lines,
        }),
      );
      return EXIT_OK;
    }
    io.out(
      `reprove ${from} -> ${currentBuild}: ${summary.lines_in} line(s) in, ${summary.in_scope} in scope, ` +
        `${summary.emitted} emitted, ${summary.duplicates} duplicate(s), ${summary.not_pass} not-pass, ` +
        `${summary.no_evidence} no-evidence, ${summary.absent} absent, ${summary.wrong_build} wrong-build, ` +
        `${summary.no_rows} no-rows, ${summary.skipped_verdict} skipped (verdict), ${summary.rows_dropped} row(s) dropped`,
    );
    for (const n of res.notEmitted)
      io.out(`not emitted ${n.test} [${n.oracle}] ${n.reason}: ${n.detail}`);
    for (const s of res.skipped) io.out(`skipped ${s.test}: verdict ${s.verdict}`);
    for (const d of res.droppedRows) io.out(`dropped from ${d.test}: ${d.rows.join(", ")}`);
    if (outFile) io.out(`wrote ${res.lines.length} line(s) to ${outFile}`);
    else io.out("no --out given; nothing written");
    if (command) io.out(`run: ${command}`);
    return EXIT_OK;
  });
}

if (isMainModule(import.meta.url)) process.exitCode = run(process.argv.slice(2));
