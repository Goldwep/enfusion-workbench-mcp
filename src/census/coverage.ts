/**
 * Coverage arithmetic and its two renderings (plan 1.5). One computation
 * serves `query.ts status`, `report.ts --summary` (text) and `COVERAGE.md`
 * (Markdown), so the numbers cannot drift between them.
 *
 * Never a single percentage. Each row (aggregate rows excluded and counted
 * apart) falls in exactly one class:
 *   driven      T5 on the current build with a strong oracle, by its own live test
 *   proven      T5 by proof through code: its own pointer and a mechanism rule, or a GUI
 *               control's locator and a rule ("accepts input"); never counted as driven
 *               (PROOF-RULES.md 3.3)
 *   weak        passes only with the weak oracle (reported apart, plan 1.4)
 *   known       carries a terminal disposition (split by disposition class)
 *   unexplored  deferred, on the frontier, or recon-only (provisional)
 *   in-progress everything else (active, explored, below T5)
 * Tables are printed twice: headline (shard `core`) and all shards.
 *
 * Criteria 1 to 4 (PLAN.md section 11 as restated by PROOF-RULES.md section 6) get their own
 * table: per criterion, rows proven live, by static image evidence (E05, E20), by pointer,
 * by mechanism rule, still owed a per-row live proof, and with no proof possible. Rows with
 * a terminal disposition are counted apart as closed, never as open and never as live.
 */
import { compareCodeUnits } from "./canon.js";
import type { GateRun } from "./gates.js";
import type { Row } from "./schemas.js";
import { upperBound95 } from "./pointers.js";
import { DISPOSITION_KINDS, TIERS, tierIndex, type PathKind, type Tier } from "./vocab.js";

export type CoverageClass = "driven" | "proven" | "weak" | "known" | "unexplored" | "in-progress";

export interface Cell {
  rows: number;
  driven: number;
  proven: number;
  weak: number;
  known: Record<string, number>;
  unexplored: number;
  inProgress: number;
}

export interface Scope {
  name: "headline" | "all";
  rows: number;
  aggregate: number;
  histogram: Record<Tier, number>;
  total: Cell;
  byDim: Record<string, Cell>;
  byModule: Record<string, Cell>;
  byKind: Record<string, Cell>;
}

export interface Coverage {
  build: { tag: string; branch: string; ui_language: string };
  shards: { name: string; rows: number }[];
  enumerators: { done: string[]; one_time?: string[]; pending: string[] };
  headline: Scope;
  all: Scope;
  deferred: string[];
  unsignedDispositions: string[];
  unverifiedRefs: Record<string, number>;
  ledgerSha: string;
  criteria: Criteria;
}

/** The single class a row counts in. */
export function classify(row: Row): CoverageClass {
  if (row.tier === "T5" && !row.weak_only)
    return row.tier_evidence.some((e) => e.tier === "T5" && e.proof) ? "proven" : "driven";
  if (row.weak_only) return "weak";
  if (row.disposition) return "known";
  if (row.status === "deferred" || row.children_enumerated === false || row.provisional)
    return "unexplored";
  return "in-progress";
}

function emptyCell(): Cell {
  return { rows: 0, driven: 0, proven: 0, weak: 0, known: {}, unexplored: 0, inProgress: 0 };
}

function add(cell: Cell, row: Row): void {
  cell.rows++;
  const c = classify(row);
  if (c === "driven") cell.driven++;
  else if (c === "proven") cell.proven++;
  else if (c === "weak") cell.weak++;
  else if (c === "known") {
    const k = row.disposition?.kind ?? "unknown";
    cell.known[k] = (cell.known[k] ?? 0) + 1;
  } else if (c === "unexplored") cell.unexplored++;
  else cell.inProgress++;
}

function scope(name: Scope["name"], rows: readonly Row[]): Scope {
  const histogram = Object.fromEntries(TIERS.map((t) => [t, 0])) as Record<Tier, number>;
  const total = emptyCell();
  const byDim: Record<string, Cell> = {};
  const byModule: Record<string, Cell> = {};
  const byKind: Record<string, Cell> = {};
  let aggregate = 0;
  for (const r of rows) {
    if (r.aggregate) {
      aggregate++;
      continue;
    }
    histogram[r.tier]++;
    add(total, r);
    add((byDim[r.dim] ??= emptyCell()), r);
    add((byModule[r.module] ??= emptyCell()), r);
    add((byKind[r.kind] ??= emptyCell()), r);
  }
  return {
    name,
    rows: rows.length - aggregate,
    aggregate,
    histogram,
    total,
    byDim,
    byModule,
    byKind,
  };
}

export interface CoverageInput {
  rows: readonly Row[];
  build: { tag: string; branch: string; ui_language: string };
  enumerators: { done: string[]; one_time?: string[]; pending: string[] };
  unverifiedRefs: Record<string, number>;
  ledgerSha: string;
  /** `ledger.meta.json` `pointers.pooled`: the draws behind the rule-proven rows. */
  pooled?: { n: number; failures: number } | null;
}

// ── Criteria 1 to 4 ───────────────────────────────────────────────────────────

/** How a row stands against one criterion. */
export type CriterionClass = "closed" | "live" | "static" | "pointer" | "rule" | "owed" | "none";

export interface CriterionCounts {
  rows: number;
  closed: number;
  live: number;
  /** Met by static image evidence (E05, E20): read from the executable's bytes, not seen live. */
  static: number;
  pointer: number;
  rule: number;
  owed: number;
  none: number;
}

export interface Criteria {
  c1: CriterionCounts;
  c2: CriterionCounts;
  c3: CriterionCounts;
  c4: CriterionCounts;
  /** Pooled draws of the rule-proven rows and their 95% upper error bound (null with none). */
  pooled: { n: number; failures: number; upper: number | null };
}

/** Chosen paths of criterion 3: handler, native function, Bohemia handler, ExecuteAction, plugin run, CLI, file format. */
const CRITERION3_PATHS: readonly PathKind[] = [
  "net-api-handler",
  "builtin-net-handler",
  "execute-action",
  "plugin-run",
  "cli",
  "file-format",
];

/** The chosen path, else the first path in precedence that is neither refuted nor none-known. */
export function effectivePath(row: Row): PathKind | null {
  if (row.chosen_path) return row.chosen_path;
  return row.paths.find((p) => p.status !== "refuted" && p.path !== "none-known")?.path ?? null;
}

/**
 * Enumerators that read the executable image as bytes (E05 its literal tables, E20 its engine
 * command-line parser reads). Their T2 is allowed (PROOF-RULES.md 1.4) but is static image
 * evidence, never a live run or a view of the running build, so it gets its own column.
 */
export const STATIC_IMAGE_ENUMERATORS: readonly string[] = ["E05", "E20"];

/** Whether a rung's evidence is a source from a static image enumerator (`E05@<build>`, `E20@<build>`). */
function staticImageEvidence(ref: string): boolean {
  const at = ref.indexOf("@");
  return at > 0 && STATIC_IMAGE_ENUMERATORS.includes(ref.slice(0, at));
}

/**
 * How a row stands at the rung a criterion asks of it. A terminal disposition closes the
 * row first, whatever its tier: a closed row is never counted live (review defect 2).
 */
export function criterionClass(row: Row, required: Tier): CriterionClass {
  if (row.disposition) return "closed";
  if (tierIndex(row.tier) >= tierIndex(required)) {
    const e = row.tier_evidence.find((x) => x.tier === required);
    if (e?.proof === "pointer") return "pointer";
    if (e?.proof === "mechanism") return "rule";
    return e && staticImageEvidence(e.ref) ? "static" : "live";
  }
  // A recon-only row cannot climb (G9 skips it); a T4 or T5 ask with no usable path has no route.
  if (row.provisional) return "none";
  if (tierIndex(required) >= 4 && effectivePath(row) === null) return "none";
  return "owed";
}

function emptyCounts(): CriterionCounts {
  return { rows: 0, closed: 0, live: 0, static: 0, pointer: 0, rule: 0, owed: 0, none: 0 };
}

export function computeCriteria(
  rows: readonly Row[],
  pooled?: { n: number; failures: number } | null,
): Criteria {
  const c = { c1: emptyCounts(), c2: emptyCounts(), c3: emptyCounts(), c4: emptyCounts() };
  const count = (k: CriterionCounts, row: Row, required: Tier): void => {
    k.rows++;
    k[criterionClass(row, required)]++;
  };
  for (const row of rows) {
    if (row.aggregate) continue;
    count(c.c1, row, row.target_tier);
    count(c.c2, row, tierIndex(row.target_tier) >= 2 ? "T2" : "T1");
    if (row.target_tier !== "T5") continue;
    const path = effectivePath(row);
    const gui = path === "gui-automation" || (path === null && row.dim === "ui");
    if (gui) count(c.c4, row, "T5");
    else if (path === null || CRITERION3_PATHS.includes(path)) count(c.c3, row, "T5");
  }
  const n = pooled?.n ?? 0;
  const failures = pooled?.failures ?? 0;
  return { ...c, pooled: { n, failures, upper: upperBound95(failures, n) } };
}

const CRITERIA_COLUMNS = [
  "Rows",
  "Closed (terminal disposition)",
  "Proven live or observed",
  "Static image",
  "Proven by pointer",
  "Proven by mechanism rule (accepts input)",
  "Per-row live still owed",
  "No proof possible",
];

const CRITERIA_NAMES: Record<keyof Omit<Criteria, "pooled">, string> = {
  c1: "1: every row at its target",
  c2: "2: T1, and T2 where the target is T2 or more",
  c3: "3: target T5, non-GUI paths",
  c4: "4: target T5, GUI rows",
};

function criteriaRows(c: Criteria): string[][] {
  return (["c1", "c2", "c3", "c4"] as const).map((k) => [
    CRITERIA_NAMES[k],
    ...[c[k].rows, c[k].closed, c[k].live, c[k].static, c[k].pointer, c[k].rule, c[k].owed, c[k].none].map(String),
  ]);
}

/** The pooled bound as a fraction: the report never prints a percentage (plan 1.5). */
function pooledText(c: Criteria): string {
  const p = c.pooled;
  const head = "Pooled upper error bound (one-sided, confidence 0.95) of rows proven by rule";
  if (p.upper === null) return `${head}: none, no row is proven by rule.`;
  return (
    `${head}: ${p.upper.toFixed(4)} over ${p.n} draws with ${p.failures} failure(s); ` +
    `${p.upper <= 0.05 ? "within" : "OVER"} the 0.05 bar.`
  );
}

export function computeCoverage(input: CoverageInput): Coverage {
  const shards = new Map<string, number>();
  for (const r of input.rows) shards.set(r.shard, (shards.get(r.shard) ?? 0) + 1);
  return {
    build: input.build,
    shards: [...shards.entries()]
      .sort((a, b) => compareCodeUnits(a[0], b[0]))
      .map(([name, rows]) => ({ name, rows })),
    enumerators: input.enumerators,
    headline: scope(
      "headline",
      input.rows.filter((r) => r.shard === "core"),
    ),
    all: scope("all", input.rows),
    deferred: input.rows.filter((r) => r.status === "deferred").map((r) => r.id),
    unsignedDispositions: input.rows
      .filter(
        (r) =>
          (r.disposition?.kind === "excluded-policy" ||
            r.disposition?.kind === "not-automatable") &&
          !r.owner_signoff,
      )
      .map((r) => r.id),
    unverifiedRefs: input.unverifiedRefs,
    ledgerSha: input.ledgerSha,
    criteria: computeCriteria(input.rows, input.pooled),
  };
}

// ── Rendering ─────────────────────────────────────────────────────────────────

/** The header line every status rendering starts with (plan 1.5 wording). */
export function headerLine(c: Coverage): string {
  const n = c.all.rows + c.all.aggregate;
  const done = c.enumerators.done.length ? c.enumerators.done.join(", ") : "none";
  return (
    `census build ${c.build.tag} (${c.build.branch}, ${c.build.ui_language}) — ${n} row${n !== 1 ? "s" : ""} ` +
    `in ${c.shards.length} shard${c.shards.length !== 1 ? "s" : ""} — complete relative to enumerators ${done} ` +
    `at build ${c.build.tag}; pending: ${c.enumerators.pending.join(", ") || "none"}` +
    (c.enumerators.one_time?.length
      ? `; one-time import, not re-run per build: ${c.enumerators.one_time.join(", ")}`
      : "")
  );
}

function knownText(known: Record<string, number>): string {
  const total = Object.values(known).reduce((a, b) => a + b, 0);
  if (total === 0) return "0";
  const parts = DISPOSITION_KINDS.filter((k) => known[k]).map((k) => `${k} ${known[k]}`);
  return `${total} (${parts.join(", ")})`;
}

const COLUMNS = [
  "Rows",
  "Driven and verified",
  "Proven by code",
  "Weak oracle",
  "Known, not driven",
  "Unexplored",
  "In progress",
];

function cellValues(c: Cell): string[] {
  return [
    `${c.rows}`,
    `${c.driven}`,
    `${c.proven}`,
    `${c.weak}`,
    knownText(c.known),
    `${c.unexplored}`,
    `${c.inProgress}`,
  ];
}

function histogramText(s: Scope): string {
  return TIERS.map((t) => `${t} ${s.histogram[t]}`).join("  ");
}

function textTable(title: string, cells: Record<string, Cell>): string[] {
  const keys = Object.keys(cells).sort(compareCodeUnits);
  const lines = [`  ${title}:`];
  if (keys.length === 0) {
    lines.push("    (no rows)");
    return lines;
  }
  const width = Math.max(...keys.map((k) => k.length), 8);
  lines.push(`    ${"".padEnd(width)}  ${COLUMNS.join(" | ")}`);
  for (const k of keys) lines.push(`    ${k.padEnd(width)}  ${cellValues(cells[k]).join(" | ")}`);
  return lines;
}

/** Plain-text rendering (`query.ts status`, `report.ts --summary`). */
export function renderCoverageText(c: Coverage, gates?: GateRun): string {
  const lines: string[] = [];
  if (gates) {
    lines.push(`gates (phase ${gates.phase}):`);
    for (const g of gates.gates)
      lines.push(`  ${g.gate.padEnd(3)} ${g.status.padEnd(7)} ${g.summary}`);
    lines.push("");
  }
  lines.push(headerLine(c));
  lines.push("");
  lines.push("criteria 1 to 4 (PROOF-RULES.md; closed rows are never open):");
  lines.push(`  ${["criterion", ...CRITERIA_COLUMNS].join(" | ")}`);
  for (const r of criteriaRows(c.criteria)) lines.push(`  ${r.join(" | ")}`);
  lines.push(`  ${pooledText(c.criteria)}`);
  for (const s of [c.headline, c.all]) {
    lines.push("");
    lines.push(
      `${s.name === "headline" ? "headline (shard core)" : "all shards"}: ${s.rows} row${s.rows !== 1 ? "s" : ""}, ${s.aggregate} aggregate excluded`,
    );
    lines.push(`  tier histogram: ${histogramText(s)}`);
    lines.push(
      `  ${COLUMNS.slice(1)
        .map((h, i) => `${h} ${cellValues(s.total)[i + 1]}`)
        .join("; ")}`,
    );
    lines.push(...textTable("by dimension", s.byDim));
    lines.push(...textTable("by module", s.byModule));
    lines.push(...textTable("by kind", s.byKind));
  }
  return lines.join("\n") + "\n";
}

/** A Markdown table with columns padded the way prettier aligns them (so `npm run format` is a no-op). */
export function alignedTable(
  header: readonly string[],
  body: readonly (readonly string[])[],
): string[] {
  const widths = header.map((h, i) => Math.max(3, h.length, ...body.map((r) => r[i].length)));
  const line = (cells: readonly string[]): string =>
    `| ${cells.map((c, i) => c.padEnd(widths[i])).join(" | ")} |`;
  return [line(header), `| ${widths.map((w) => "-".repeat(w)).join(" | ")} |`, ...body.map(line)];
}

function mdTable(cells: Record<string, Cell>, first: string): string[] {
  const keys = Object.keys(cells).sort(compareCodeUnits);
  if (keys.length === 0) return ["No rows yet."];
  return alignedTable(
    [first, ...COLUMNS],
    keys.map((k) => [k, ...cellValues(cells[k])]),
  );
}

/** Markdown rendering for `docs/v2/COVERAGE.md`. No dates; the build tag and ledger hash identify it. */
export function renderCoverageMarkdown(c: Coverage, gates: GateRun): string {
  const out: string[] = [];
  out.push("# Coverage");
  out.push("");
  out.push("Generated by `scripts/census/report.ts` from the census ledger. Do not edit by hand.");
  out.push("");
  out.push(`- Build: \`${c.build.tag}\` (${c.build.branch}, UI language ${c.build.ui_language})`);
  out.push(`- Ledger sha256 (all shards): \`${c.ledgerSha.slice(0, 12)}\``);
  out.push(`- ${headerLine(c).replace(/^census build [^—]*— /, "")}`);
  out.push("");
  out.push(
    "Never read one number on its own: each table gives the three plan 1.5 numbers (Driven and",
  );
  out.push("verified, Known not driven, Unexplored) plus weak-oracle passes and work in progress.");
  out.push("Proven by code (a pointer and a mechanism rule, PROOF-RULES.md) is never counted as driven.");
  out.push("");
  out.push(`## Gates (phase ${gates.phase})`);
  out.push("");
  out.push(
    ...alignedTable(
      ["Gate", "Status", "Summary"],
      gates.gates.map((g) => [g.gate, g.status, g.summary.replace(/\|/g, "\\|")]),
    ),
  );
  out.push("");
  out.push("## Criteria 1 to 4");
  out.push("");
  out.push(
    "Counted under `PROOF-RULES.md`. A row with a terminal disposition is closed, never open.",
  );
  out.push("");
  out.push(...alignedTable(["Criterion", ...CRITERIA_COLUMNS], criteriaRows(c.criteria)));
  out.push("");
  out.push(pooledText(c.criteria));
  for (const s of [c.headline, c.all]) {
    out.push("");
    out.push(s.name === "headline" ? "## Headline (shard core)" : "## All shards");
    out.push("");
    out.push(
      `${s.rows} row${s.rows !== 1 ? "s" : ""}; ${s.aggregate} aggregate row${s.aggregate !== 1 ? "s" : ""} excluded from every number.`,
    );
    out.push("");
    out.push("### Tier histogram");
    out.push("");
    out.push(...alignedTable(TIERS, [TIERS.map((t) => `${s.histogram[t]}`)]));
    for (const [title, cells, first] of [
      ["By dimension", s.byDim, "Dimension"],
      ["By module", s.byModule, "Module"],
      ["By kind", s.byKind, "Kind"],
    ] as const) {
      out.push("");
      out.push(`### ${title}`);
      out.push("");
      out.push(...mdTable(cells, first));
    }
  }
  out.push("");
  out.push("## Pending and open items");
  out.push("");
  out.push(
    `- Enumerators pending at build \`${c.build.tag}\`: ${c.enumerators.pending.join(", ") || "none"}`,
  );
  if (c.enumerators.one_time?.length)
    out.push(`- One-time imports, not re-run per build: ${c.enumerators.one_time.join(", ")}`);
  out.push(`- Deferred rows: ${c.deferred.length}`);
  out.push(`- Dispositions awaiting owner sign-off: ${c.unsignedDispositions.length}`);
  const refs = Object.keys(c.unverifiedRefs).sort(compareCodeUnits);
  out.push(
    `- References not verifiable on this machine: ${refs.length ? refs.map((e) => `${e} ${c.unverifiedRefs[e]}`).join(", ") : "none"}`,
  );
  return out.join("\n") + "\n";
}
