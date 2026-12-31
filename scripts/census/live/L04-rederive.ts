/**
 * Offline re-derive of the L04 hand-step lines of a run folder (F4-L1 fix): reruns `dialogLines`
 * (through `dialogWalkLines` / `toolPanelLines`, the functions the live steps call) over the walk
 * documents the sitting left, and rewrites that folder's `L04-<module>-<state>.obs.jsonl` files
 * exactly as the steps would have written them: same refs (`artifact:<sha256 of the walk file>`),
 * same module and state file, steps in the order they ran, one canonical JSONL line each, placeholders
 * as the walker writes them. No Workbench and no new sitting.
 *
 *   npx --no tsx scripts/census/live/L04-rederive.ts [--check] <run folder>...
 *
 * A step record (`<step>.json`) counts only when its status is pass or observed (the walker writes
 * the lines of no other step). Re-derivable steps: `p4-l04-hand-options-<page>` and
 * `p4-l04-hand-tool-<slug>`. A kept step of any other id, a walk file missing or whose sha256 is not
 * the record's, a page guard that now hands off, a line validateLine refuses, or an L04 obs file of
 * the folder no step re-derives: the folder is refused, nothing written (exit 1).
 * Each changed obs file is first copied once to `<file>.pre-rederive` (normalise reads only
 * `*.obs.jsonl`). `--check`: write nothing, exit 1 when a file would change.
 * Then: `normalise.ts --enumerator L04 --build <tag> <run folders>`.
 * Exit: 0 written or current, 1 refused or (--check) differs, 2 usage.
 */

import { createHash } from "node:crypto";
import { copyFileSync, existsSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { compareCodeUnits, jsonlLine } from "../../../src/census/canon.js";
import { REPO_ROOT, defaultPlaceholderContext, toPlaceholders } from "../../live/paths.js";
import {
  EDITOR_WINDOW_CLASS,
  StopBattery,
  isMainModule,
  obsFilePath,
  validateLine,
  type LiveObservation,
  type ObservedState,
} from "./common.js";
import {
  ENUMERATOR,
  HAND_PREFIX,
  MAIN_HAND_NOTE,
  OPTIONS_PAGES,
  OPTIONS_TITLE,
  WE_TOOLS,
  dialogWalkLines,
  slugOf,
  toolPanelLines,
  type WalkDoc,
} from "./L04-dialogs.js";

export const USAGE = "usage: L04-rederive.ts [--check] <run folder>...";

interface StepRecord {
  step: string;
  module: string;
  state: ObservedState;
  status: string;
  startedAt: string;
  artifacts?: Array<{ path: string; sha256: string }>;
}

export interface RederivedStep {
  step: string;
  status: string;
  lines: number;
  options: number;
}

export interface RederiveResult {
  /** obs file path -> its re-derived text. */
  files: Map<string, string>;
  steps: RederivedStep[];
  problems: string[];
}

/** The lines one kept step re-derives, or a problem. */
function stepLines(runDir: string, rec: StepRecord): LiveObservation[] | string {
  const walkName = `${rec.step}-walk.json`;
  const walkPath = join(runDir, walkName);
  if (!existsSync(walkPath)) return `${rec.step}: no walk file ${walkName}`;
  const buf = readFileSync(walkPath);
  const sha256 = createHash("sha256").update(buf).digest("hex");
  const recorded = (rec.artifacts ?? []).find((a) =>
    a.path.replace(/\\/g, "/").endsWith(`/${walkName}`),
  );
  if (!recorded) return `${rec.step}: the record names no artifact ${walkName}`;
  if (recorded.sha256 !== sha256)
    return `${rec.step}: ${walkName} sha256 ${sha256} is not the recorded ${recorded.sha256}`;
  const doc = JSON.parse(buf.toString("utf-8")) as WalkDoc & { target?: { className?: string } };
  const windowClass = doc.target?.className ?? EDITOR_WINDOW_CLASS;
  const opt = new RegExp(`^${HAND_PREFIX}-options-(.+)$`).exec(rec.step);
  if (opt) {
    const page = OPTIONS_PAGES.find((p) => slugOf(p) === opt[1]);
    if (!page) return `${rec.step}: no Options page of slug ${opt[1]}`;
    try {
      return dialogWalkLines(doc, sha256, {
        module: rec.module,
        title: OPTIONS_TITLE,
        credential: false,
        windowClass,
        page,
        note: MAIN_HAND_NOTE,
      });
    } catch (e) {
      if (e instanceof StopBattery)
        return `${rec.step}: the step would now end ${e.kind}: ${e.message}`;
      throw e;
    }
  }
  const tool = new RegExp(`^${HAND_PREFIX}-tool-(.+)$`).exec(rec.step);
  if (tool) {
    const t = WE_TOOLS.find((x) => x.slug === tool[1]);
    if (!t) return `${rec.step}: no World Editor tool of slug ${tool[1]}`;
    const got = toolPanelLines(doc, sha256, { module: rec.module, tool: t.tool, windowClass });
    return got ? got.lines : `${rec.step}: no tool panel in the walk`;
  }
  return `${rec.step}: kept lines, and this step is not re-derivable offline`;
}

/** Re-derive one run folder (pure apart from reading it). */
export function rederiveRunDir(
  runDir: string,
  ph = defaultPlaceholderContext({ v2: REPO_ROOT }),
): RederiveResult {
  const problems: string[] = [];
  const steps: RederivedStep[] = [];
  const files = new Map<string, string>();
  const records = readdirSync(runDir)
    .filter((f) => /^p4-l04-.+\.json$/.test(f) && !f.endsWith("-walk.json"))
    .map((f) => JSON.parse(readFileSync(join(runDir, f), "utf-8")) as StepRecord)
    .sort((a, b) => compareCodeUnits(a.startedAt, b.startedAt) || compareCodeUnits(a.step, b.step));
  for (const rec of records) {
    if (rec.status !== "pass" && rec.status !== "observed") {
      steps.push({ step: rec.step, status: rec.status, lines: 0, options: 0 });
      continue;
    }
    const got = stepLines(runDir, rec);
    if (typeof got === "string") {
      problems.push(got);
      continue;
    }
    got.forEach((l, i) => {
      const bad = validateLine(l, ENUMERATOR);
      if (bad.length) problems.push(`${rec.step}: line ${i} is not conformant: ${bad.join("; ")}`);
    });
    const p = obsFilePath(runDir, ENUMERATOR, rec.module, rec.state);
    files.set(
      p,
      (files.get(p) ?? "") + got.map((l) => toPlaceholders(jsonlLine(l), ph) + "\n").join(""),
    );
    steps.push({
      step: rec.step,
      status: rec.status,
      lines: got.length,
      options: got.filter((l) => l.kind === "option").length,
    });
  }
  for (const f of readdirSync(runDir)) {
    const p = join(runDir, f);
    if (f.startsWith(`${ENUMERATOR}-`) && f.endsWith(".obs.jsonl") && !files.has(p))
      problems.push(`${f}: an L04 obs file no step of this folder re-derives`);
  }
  return { files, steps, problems };
}

export function run(argv: string[], io = { out: console.log, err: console.error }): number {
  let parsed;
  try {
    parsed = parseArgs({
      args: argv,
      allowPositionals: true,
      options: { check: { type: "boolean" } },
    });
  } catch (e) {
    io.err(`${e instanceof Error ? e.message : String(e)}\n${USAGE}`);
    return 2;
  }
  if (!parsed.positionals.length) {
    io.err(USAGE);
    return 2;
  }
  let code = 0;
  for (const dir of parsed.positionals.map((d) => resolve(d))) {
    if (!existsSync(dir)) {
      io.err(`${dir} does not exist`);
      return 2;
    }
    const r = rederiveRunDir(dir);
    for (const s of r.steps)
      io.out(`  ${s.step}: ${s.status}, ${s.lines} lines (${s.options} option)`);
    if (r.problems.length) {
      for (const p of r.problems) io.err(`refused ${dir}: ${p}`);
      code = 1;
      continue;
    }
    for (const [p, text] of r.files) {
      const now = existsSync(p) ? readFileSync(p, "utf-8") : null;
      if (now === text) {
        io.out(`${p}: current`);
        continue;
      }
      if (parsed.values.check) {
        io.out(`${p}: differs from the re-derive`);
        code = 1;
        continue;
      }
      if (now !== null && !existsSync(`${p}.pre-rederive`)) copyFileSync(p, `${p}.pre-rederive`);
      writeFileSync(p, text, "utf-8");
      io.out(`${p}: rewritten (${text.split("\n").length - 1} lines)`);
    }
  }
  return code;
}

if (isMainModule(import.meta.url)) process.exitCode = run(process.argv.slice(2));
