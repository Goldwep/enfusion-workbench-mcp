/**
 * The per-game-update refresh of the live schema rows (DEC-123 item 20). The owner accepted the
 * schema keys only L08 reads (the engine's own schema of each class, through `wb_container
 * describe`) on condition that they can be refreshed quickly between game updates; this is that
 * step. Given the run folder(s) of a fresh L08 walk it:
 *
 *   1. merges the walk into `data/census/observations/L08/<build>.jsonl` (normalise.ts
 *      --enumerator L08 --fresh: a full walk replaces the file, it is not merged into it);
 *   2. rebuilds the ledger (build.ts) and COVERAGE.md (report.ts);
 *   3. prints what changed against the previous L08 file: schema classes and keys added and
 *      removed, counts plus the first 50 names of each.
 *
 *   npx --no tsx scripts/census/update-schema.ts --build <tag> [--prev <file>] [--data <dir>]
 *       [--no-build] <run folder>...
 *
 * --build    the build the walk read (default: data/census/current-build.json `tag`)
 * --prev     the L08 file to compare with (default: the committed file of this build if there is
 *            one, else the L08 file of the latest earlier build)
 * --no-build merge and diff only; skip build.ts and report.ts
 *
 * The walk itself is `L08-schema.ts --really` (docs/UPDATE-PLAYBOOK.md). Exit: 0 done; 1 a
 * non-conformant line (nothing written), or build.ts or report.ts failed; 2 usage.
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { compareCodeUnits, splitLines } from "../../src/census/canon.js";
import { REPO_ROOT } from "../live/paths.js";
import { run as runBuild } from "./build.js";
import { EXIT_FAIL, EXIT_OK, EXIT_USAGE, PROCESS_IO, isMainModule, type Io } from "./cli-common.js";
import { run as runNormalise } from "./live/normalise.js";
import { run as runReport } from "./report.js";

export const USAGE =
  "usage: update-schema.ts --build <tag> [--prev <file>] [--data <dir>] [--no-build] <run folder>...";

/** How many names of each list the summary prints. */
export const NAME_LIMIT = 50;

export interface SchemaSets {
  classes: Set<string>;
  /** `<class>.<key>` */
  keys: Set<string>;
}

export interface SetDiff {
  added: string[];
  removed: string[];
}

export interface SchemaDiff {
  classes: SetDiff;
  keys: SetDiff;
  before: { classes: number; keys: number };
  after: { classes: number; keys: number };
}

/** Schema classes and keys of an L08 observation file (header and other kinds skipped). */
export function schemaSets(text: string): SchemaSets {
  const classes = new Set<string>();
  const keys = new Set<string>();
  for (const line of splitLines(text)) {
    if (!line.trim()) continue;
    const o = JSON.parse(line) as { $header?: unknown; kind?: string; key?: Record<string, string> };
    if (o.$header !== undefined || !o.key) continue;
    if (o.kind === "schema-class" && o.key.class) classes.add(o.key.class);
    else if (o.kind === "schema-key" && o.key.class && o.key.key !== undefined)
      keys.add(`${o.key.class}.${o.key.key}`);
  }
  return { classes, keys };
}

function setDiff(a: Set<string>, b: Set<string>): SetDiff {
  return {
    added: [...b].filter((x) => !a.has(x)).sort(compareCodeUnits),
    removed: [...a].filter((x) => !b.has(x)).sort(compareCodeUnits),
  };
}

/** What changed between two L08 files (`before` may be empty: a first walk). */
export function diffSchema(before: string, after: string): SchemaDiff {
  const a = schemaSets(before);
  const b = schemaSets(after);
  return {
    classes: setDiff(a.classes, b.classes),
    keys: setDiff(a.keys, b.keys),
    before: { classes: a.classes.size, keys: a.keys.size },
    after: { classes: b.classes.size, keys: b.keys.size },
  };
}

/** The summary lines of a diff, each list cut to `limit` names. */
export function renderDiff(d: SchemaDiff, prevName: string, limit = NAME_LIMIT): string[] {
  const out = [
    `against ${prevName}: classes ${d.before.classes} -> ${d.after.classes}, keys ${d.before.keys} -> ${d.after.keys}`,
  ];
  const list = (what: string, names: string[]) => {
    out.push(`${what}: ${names.length}`);
    if (names.length === 0) return;
    const shown = names.slice(0, limit);
    out.push(
      `  ${shown.join(", ")}${names.length > limit ? `, ... (${names.length - limit} more)` : ""}`,
    );
  };
  list("classes added", d.classes.added);
  list("classes removed", d.classes.removed);
  list("keys added", d.keys.added);
  list("keys removed", d.keys.removed);
  return out;
}

/** Numeric comparison of dotted build tags (`1.9.0.42` after `1.9.0.37`). */
export function compareBuildTags(a: string, b: string): number {
  const pa = a.split(".").map(Number);
  const pb = b.split(".").map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d !== 0 && !Number.isNaN(d)) return d;
  }
  return compareCodeUnits(a, b);
}

/** The default file to compare with: this build's own file, else the latest earlier one. */
export function previousFile(dir: string, build: string): string | null {
  if (!existsSync(dir)) return null;
  const own = join(dir, `${build}.jsonl`);
  if (existsSync(own)) return own;
  const earlier = readdirSync(dir)
    .filter((f) => f.endsWith(".jsonl"))
    .map((f) => f.slice(0, -".jsonl".length))
    .filter((t) => compareBuildTags(t, build) < 0)
    .sort(compareBuildTags);
  return earlier.length ? join(dir, `${earlier[earlier.length - 1]}.jsonl`) : null;
}

export function run(argv: string[], io: Io = PROCESS_IO): number {
  let parsed;
  try {
    parsed = parseArgs({
      args: argv,
      allowPositionals: true,
      options: {
        build: { type: "string" },
        prev: { type: "string" },
        data: { type: "string" },
        "no-build": { type: "boolean" },
        help: { type: "boolean" },
      },
      strict: true,
    });
  } catch (e) {
    io.err(`${e instanceof Error ? e.message : String(e)}\n${USAGE}`);
    return EXIT_USAGE;
  }
  const v = parsed.values;
  if (v.help) {
    io.out(USAGE);
    return EXIT_OK;
  }
  if (parsed.positionals.length === 0) {
    io.err(`no run folder given\n${USAGE}`);
    return EXIT_USAGE;
  }
  const dataDir = resolve(v.data ?? join(REPO_ROOT, "data", "census"));
  const build =
    v.build ??
    (JSON.parse(readFileSync(join(dataDir, "current-build.json"), "utf-8")) as { tag: string }).tag;
  const dir = join(dataDir, "observations", "L08");
  const prev = v.prev ? resolve(v.prev) : previousFile(dir, build);
  if (v.prev && !existsSync(prev as string)) {
    io.err(`${v.prev} does not exist`);
    return EXIT_USAGE;
  }
  // Read before the merge: for a rewalk of the same build the merge overwrites it.
  const before = prev ? readFileSync(prev, "utf-8") : "";

  const n = runNormalise(
    ["--enumerator", "L08", "--build", build, "--data", dataDir, "--fresh", ...parsed.positionals],
    io,
  );
  if (n !== 0) return n === 2 ? EXIT_USAGE : EXIT_FAIL;
  const after = readFileSync(join(dir, `${build}.jsonl`), "utf-8");

  if (!v["no-build"]) {
    const b = runBuild(["--build", build, "--data", dataDir], io);
    if (b !== 0) {
      io.err(`build.ts exited ${b}`);
      return EXIT_FAIL;
    }
    const r = runReport(["--data", dataDir], io);
    if (r !== 0) {
      io.err(`report.ts exited ${r}`);
      return EXIT_FAIL;
    }
  }
  for (const line of renderDiff(diffSchema(before, after), prev ?? "no earlier L08 file"))
    io.out(line);
  return EXIT_OK;
}

if (isMainModule(import.meta.url)) process.exitCode = run(process.argv.slice(2));
