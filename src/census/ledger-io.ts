/**
 * Census file locations and line-oriented I/O. Every census script resolves
 * its files through `censusPaths` so a test can point the whole set at a
 * temporary directory (`--data <dir>`).
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { writeFileAtomic as writeAtomic } from "../utils/atomic-write.js";
import { splitLines } from "./canon.js";
import type { Row } from "./schemas.js";
import { SHARDS, type Shard } from "./vocab.js";

// ── Errors ────────────────────────────────────────────────────────────────────

/**
 * A census file is malformed (bad JSON line, duplicate id, schema violation).
 * CLIs branch on it to exit 3 instead of 1, so a corrupt ledger is never read
 * as "not found".
 */
export class CensusDataError extends Error {
  readonly code = "MALFORMED";
  constructor(message: string) {
    super(message);
    this.name = "CensusDataError";
  }
}

// ── Paths ─────────────────────────────────────────────────────────────────────

/** `<repo>/data/census`, from both `src/census/` and a compiled `dist/census/`. */
// fileURLToPath(import.meta.url), not import.meta.dirname: the latter is Node >=20.11 only and
// engines allows 20.0, where a "." fallback would resolve against the client's cwd.
export const DEFAULT_CENSUS_ROOT = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
  "data",
  "census",
);

export interface CensusPaths {
  root: string;
  /** Repository root: two levels above the census root (`<repo>/data/census`). */
  repo: string;
  shards: Record<Shard, string>;
  meta: string;
  state: string;
  aliases: string;
  universes: string;
  policy: string;
  probes: string;
  stateMatrix: string;
  currentBuild: string;
  g4Rules: string;
  knownDefects: string;
  observations: string;
  evidence: string;
  liveResults: string;
  schema: string;
}

/** File name of a shard: `ledger.jsonl` for core, `ledger.<shard>.jsonl` otherwise. */
export function shardFileName(shard: Shard): string {
  return shard === "core" ? "ledger.jsonl" : `ledger.${shard}.jsonl`;
}

/**
 * Size cap in LF bytes for one written shard file (W17): a shard over this is split into
 * numbered part files so no file passes the 50 MiB export scan limit.
 */
export const SHARD_PART_MAX_BYTES = 40_000_000;

/** Numbered part file name of a split shard: `ledger.schema.1.jsonl`. */
export function shardPartFileName(shard: Shard, n: number): string {
  return `${shardFileName(shard).replace(/\.jsonl$/, "")}.${n}.jsonl`;
}

/**
 * Splits a shard's text into part texts of at most `maxBytes` LF bytes each; `[text]` when it
 * fits. Whole lines only, and the parts joined equal `text` byte for byte.
 */
export function splitShardText(text: string, maxBytes: number = SHARD_PART_MAX_BYTES): string[] {
  if (Buffer.byteLength(text, "utf-8") <= maxBytes) return [text];
  const parts: string[] = [];
  let cur = "";
  let curBytes = 0;
  for (const line of text.split(/(?<=\n)/)) {
    if (line === "") continue;
    const b = Buffer.byteLength(line, "utf-8");
    if (cur !== "" && curBytes + b > maxBytes) {
      parts.push(cur);
      cur = "";
      curBytes = 0;
    }
    cur += line;
    curBytes += b;
  }
  if (cur !== "") parts.push(cur);
  return parts;
}

/**
 * Shard files on disk for one shard, in read order: the base file when present, then any
 * numbered parts (`ledger.schema.1.jsonl`, `.2`, ...).
 */
export function shardFilesOnDisk(paths: CensusPaths, shard: Shard): string[] {
  const base = shardFileName(shard);
  const stem = base.slice(0, -".jsonl".length);
  const escaped = stem.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`^${escaped}(?:\\.(\\d+))?\\.jsonl$`);
  let names: string[];
  try {
    names = readdirSync(paths.root);
  } catch {
    return [];
  }
  const hits: { name: string; part: number }[] = [];
  for (const name of names) {
    const m = re.exec(name);
    if (m) hits.push({ name, part: m[1] ? Number(m[1]) : 0 });
  }
  hits.sort((a, b) => a.part - b.part);
  return hits.map((h) => join(paths.root, h.name));
}

/** Every shard file on disk, all shards, in read order. */
export function allShardFiles(paths: CensusPaths): string[] {
  return SHARDS.flatMap((s) => shardFilesOnDisk(paths, s));
}

export function censusPaths(root: string = DEFAULT_CENSUS_ROOT): CensusPaths {
  const r = resolve(root);
  const shards = {} as Record<Shard, string>;
  for (const s of SHARDS) shards[s] = join(r, shardFileName(s));
  return {
    root: r,
    repo: dirname(dirname(r)),
    shards,
    meta: join(r, "ledger.meta.json"),
    state: join(r, "state.jsonl"),
    aliases: join(r, "aliases.json"),
    universes: join(r, "universes.json"),
    policy: join(r, "policy.json"),
    probes: join(r, "probes.jsonl"),
    stateMatrix: join(r, "state-matrix.json"),
    currentBuild: join(r, "current-build.json"),
    g4Rules: join(r, "g4-rules.json"),
    knownDefects: join(r, "known-defects.json"),
    observations: join(r, "observations"),
    evidence: join(r, "evidence"),
    liveResults: join(r, "live-results"),
    schema: join(r, "schema"),
  };
}

// ── Reading ───────────────────────────────────────────────────────────────────

export interface JsonlLine {
  /** 1-based line number in the file. */
  line: number;
  value: unknown;
  /** The raw text of the line. */
  text: string;
}

/**
 * Reads a JSONL file. A missing file reads as no lines. Blank lines are
 * skipped; a line that is not JSON throws `CensusDataError` naming file and line.
 */
export function readJsonl(file: string, displayName: string = file): JsonlLine[] {
  if (!existsSync(file)) return [];
  const out: JsonlLine[] = [];
  const lines = splitLines(readFileSync(file, "utf-8"));
  for (let i = 0; i < lines.length; i++) {
    const text = lines[i];
    if (text.trim() === "") continue;
    try {
      out.push({ line: i + 1, value: JSON.parse(text), text });
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      throw new CensusDataError(`${displayName} line ${i + 1}: not valid JSON (${msg})`);
    }
  }
  return out;
}

/** Reads a JSON file, or returns `fallback` when it is absent. Throws `CensusDataError` on bad JSON. */
export function readJson<T>(file: string, fallback: T, displayName: string = file): T {
  if (!existsSync(file)) return fallback;
  try {
    return JSON.parse(readFileSync(file, "utf-8")) as T;
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    throw new CensusDataError(`${displayName}: not valid JSON (${msg})`);
  }
}

/**
 * Writes a file through a temporary sibling and a rename, so a reader never sees half a file. The
 * shared route of src/utils/atomic-write.ts (review round 1, F9).
 */
export function writeFileAtomic(file: string, text: string): void {
  writeAtomic(file, text);
}

// ── Observation files ─────────────────────────────────────────────────────────

export interface ObservationFileRef {
  enumerator: string;
  build: string;
  /** Absolute path. */
  file: string;
  /** Census-relative path with forward slashes (`observations/E01/unknown.jsonl`). */
  rel: string;
}

/** Lists `observations/<enumerator>/<build>.jsonl` files in code-unit order. */
export function listObservationFiles(paths: CensusPaths): ObservationFileRef[] {
  if (!existsSync(paths.observations)) return [];
  const out: ObservationFileRef[] = [];
  const dirs = readdirSync(paths.observations, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  for (const enumerator of dirs) {
    const dir = join(paths.observations, enumerator);
    const files = readdirSync(dir)
      .filter((f) => f.endsWith(".jsonl"))
      .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
    for (const f of files) {
      out.push({
        enumerator,
        build: f.slice(0, -".jsonl".length),
        file: join(dir, f),
        rel: `observations/${enumerator}/${f}`,
      });
    }
  }
  return out;
}

// ── Ledger loading (query side) ───────────────────────────────────────────────

export interface LedgerMeta {
  build: { tag: string; branch: string; ui_language: string };
  [key: string]: unknown;
}

export interface LoadedLedger {
  rows: Row[];
  byId: Map<string, Row>;
  children: Map<string, Row[]>;
  meta: LedgerMeta | null;
}

/**
 * Loads every ledger shard (no observations, no state). Parses JSON only;
 * full schema validation is `validate.ts`'s job. Throws `CensusDataError` on a
 * bad line or an id present twice (within or across shards).
 */
export function loadLedger(paths: CensusPaths): LoadedLedger {
  const rows: Row[] = [];
  const byId = new Map<string, Row>();
  const children = new Map<string, Row[]>();
  for (const shard of SHARDS) {
    for (const file of shardFilesOnDisk(paths, shard)) {
      const name = basename(file);
      for (const l of readJsonl(file, name)) {
        const row = l.value as Row;
        if (typeof row !== "object" || row === null || typeof row.id !== "string") {
          throw new CensusDataError(`${name} line ${l.line}: row without an id`);
        }
        if (byId.has(row.id)) {
          throw new CensusDataError(`${name} line ${l.line}: duplicate id ${row.id}`);
        }
        byId.set(row.id, row);
        rows.push(row);
        if (typeof row.parent === "string") {
          const list = children.get(row.parent);
          if (list) list.push(row);
          else children.set(row.parent, [row]);
        }
      }
    }
  }
  const meta = readJson<LedgerMeta | null>(paths.meta, null, "ledger.meta.json");
  return { rows, byId, children, meta };
}

/** True when no ledger shard file and no meta file exist ("run build.ts"). */
export function ledgerMissing(paths: CensusPaths): boolean {
  return !existsSync(paths.meta) && allShardFiles(paths).length === 0;
}
