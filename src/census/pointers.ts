/**
 * Code pointers and mechanism rules (docs/v2/PROOF-RULES.md). Reads
 * `pointers/<source>/<build>.jsonl` and `mechanisms.json` under the census
 * root, checks every record, and works out per row what a pointer may lift:
 * the T1 source and T2 observation rungs, the drive link (a repo chain from a
 * registered tool action, DEC-124 item 23), the chosen path's status
 * `pointer` (T4), and T5 by a mechanism rule (route (b) of criterion 3, or
 * the generic-control route of criterion 4). Every problem found is an
 * issue; gate G11 fails on any. A rule that only owes its proofs or check is
 * "declared, check owed": it lifts nothing and is no issue (DEC-124 item 24).
 * Pure apart from reading files under the
 * census root and the repository files repo pointers cite.
 *
 * The record format leaves some checks without a field. Where it does, the
 * stricter reading is taken and the pointer lifts nothing (see the notes on
 * `entryOk`, `t2Fits` and `perRowReason`). Branch evidence (2.5) is read from a live result
 * naming the parent entry row whose evidence record lists the chain's guards as taken
 * (`branches`, keys from `branchKeys`), and whose `handler_stamp`, when it has one, is the
 * bundle digest of the handlers in this tree (`PointerContext.handlerStamp`). A record without a
 * stamp shows no key of a handler chain that only a trace can show (`traceOnlyKeys`).
 *
 * Anchors (the `id` hash input and the `at`/`to` of a chain hop):
 *   script  `<pak>:<path>#<text_sha256>@<Class>.<member>`
 *   repo    `<file>#<text_sha256>` plus `@<Class>.<member>` when `enclosing` is given
 *   exe     `<image.sha256>+<string_va or ->+<function_va>`
 * `id` is the first 16 hex characters of SHA-256 over `<row>|<claim>|<anchor>`.
 * Generators should call `pointerAnchor` and `pointerId` rather than build the strings.
 */
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, normalize, sep } from "node:path";
import { z } from "zod";
import { compareCodeUnits, sha256, splitLines, textSha256 } from "./canon.js";
import type { CensusPaths } from "./ledger-io.js";
import { bundleDigest } from "../workbench/client.js";
import {
  mechanismRuleSchema,
  pointerSchema,
  type ExePointer,
  type LiveResult,
  type MechanismSelector,
  type PointerRecord,
  type RepoPointer,
  type Row,
  type ScriptPointer,
} from "./schemas.js";
import type { PathKind, PointerClaim, PointerKind, TierProof } from "./vocab.js";

// ── Constants ─────────────────────────────────────────────────────────────────

/** The Workbench image exe pointers are read from (E05 records its hash per build). */
export const WORKBENCH_EXE = "ArmaReforgerWorkbenchSteamDiag.exe";

/** The repository folder of the EMCP handlers whose bundle digest is the handler build stamp. */
export const HANDLER_DIR = join("mod", "Scripts", "WorkbenchGame", "EnfusionMCP");

/** Kinds each claim may use (PROOF-RULES.md 1.4). */
export const CLAIM_KINDS: Readonly<Record<PointerClaim, readonly PointerKind[]>> = {
  declares: ["script", "repo"],
  calls: ["script", "repo"],
  dispatches: ["script", "repo", "exe"],
  "reads-switch": ["script", "exe"],
  registers: ["script", "exe"],
  "raises-dialog": ["script", "repo", "exe"],
  absent: ["script", "exe"],
  "native-body": ["script", "exe"],
  "exists-string": ["exe"],
};

/** Claims whose `chain` must not be empty (PROOF-RULES.md 1.5). */
export const CHAIN_CLAIMS: readonly PointerClaim[] = [
  "calls",
  "dispatches",
  "reads-switch",
  "raises-dialog",
];

/** The row pointer claims: the only ones that serve the T4 path and route (b) (2.3). */
export const ROW_POINTER_CLAIMS: readonly PointerClaim[] = ["calls", "dispatches", "reads-switch"];

/** Paths that reach public members only (2.4). */
export const PUBLIC_ONLY_PATHS: readonly PathKind[] = ["net-api-handler", "builtin-net-handler"];

/**
 * Kinds that stay per-row live whatever pointer they carry (4.4): dialogs, GUI input and
 * in-place native actions (editor buttons, menu, toolbar and context items, tools, gestures).
 */
export const PER_ROW_KINDS: readonly string[] = [
  "menu-item",
  "toolbar-button",
  "tool-button",
  "context-item",
  "plugin-button",
  "canvas-gesture",
  "hazard-dialog",
  "dialog",
  "tool",
];

/** Kinds a generic GUI control rule may serve through the row's own locator (criterion 4). */
export const GENERIC_CONTROL_KINDS: readonly string[] = ["control"];

/** Chain hops that prove "runs", not only "registered" (1.5). */
const PROVING_VIA = new Set(["direct", "table"]);

/** Script entry points a chain may start at: a plugin's run methods (1.5). */
const RUN_ENTRY_MEMBERS = new Set(["Run", "RunCommandline"]);

/** Draw size per stratum (4.3). */
export const SAMPLE_SIZE = 59;

// ── Anchors and ids ───────────────────────────────────────────────────────────

/** The anchor string of a record (the `id` input and the form of a chain hop's `at`). */
export function pointerAnchor(p: PointerRecord): string {
  switch (p.kind) {
    case "script":
      return `${p.file.pak}:${p.file.path}#${p.text_sha256}@${p.enclosing.class}.${p.enclosing.member}`;
    case "repo":
      return `${p.file}#${p.text_sha256}${p.enclosing ? `@${p.enclosing.class}.${p.enclosing.member}` : ""}`;
    case "exe":
      return `${p.image.sha256}+${p.string_va ?? "-"}+${p.function_va}`;
  }
}

/** `id`: first 16 hex characters of SHA-256 over `<row>|<claim>|<anchor>` (1.2). */
export function pointerId(row: string, claim: string, anchor: string): string {
  return sha256(`${row}|${claim}|${anchor}`).slice(0, 16);
}

/** SHA-256 of a source line as 1.3 hashes it: trailing CR removed, whitespace trimmed. */
export function lineSha256(text: string): string {
  return sha256(text.replace(/\r$/, "").trim());
}

const SCRIPT_HOP = /^[^:#\s]+:[^#]+#[0-9a-f]{64}@([A-Za-z_]\w*)\.([A-Za-z_]\w*)$/;

/** An exe hop anchor: `<image sha256>+<string_va or ->+<function_va>` (1.5). */
const EXE_HOP = /^([0-9a-f]{64})\+(0x[0-9a-fA-F]+|-)\+(0x[0-9a-fA-F]+)$/;
/** A guard anchor in an exe chain: a hop anchor, optionally with the guard's own site `@0x<va>`. */
const EXE_GUARD = /^([0-9a-f]{64})\+(0x[0-9a-fA-F]+|-)\+(0x[0-9a-fA-F]+)(?:@0x[0-9a-fA-F]+)?$/;

/** A virtual address in one spelling (lower case, no leading zeros). */
function normVa(va: string): string {
  return `0x${BigInt(va).toString(16)}`;
}

const SOURCE_HOP_FUNCTION = /^(.+)#[0-9a-f]{64}(@[A-Za-z_]\w*\.[A-Za-z_]\w*)$/;

/**
 * The function a hop anchor sits in, the line left out: `<file>@<Class>.<member>` for script and
 * repo anchors, `<image sha256>+<function_va>` for exe anchors. Null when the anchor names no
 * function (a repo anchor without `enclosing`, or a malformed one).
 */
export function hopFunction(at: string): string | null {
  const e = EXE_HOP.exec(at);
  if (e) return `${e[1]}+${normVa(e[3])}`;
  const m = SOURCE_HOP_FUNCTION.exec(at);
  return m ? `${m[1]}${m[2]}` : null;
}

/** The function a pointer's chain starts in (its dispatcher, for a dispatch rule), or null. */
function chainStart(p: PointerRecord): string | null {
  return p.chain.length > 0 ? hopFunction(p.chain[0].at) : null;
}

/**
 * A rule as `mechanisms.json` declares it (3.2, DEC-124 item 24): the fields of
 * `mechanismRuleSchema`, with `anchors` allowed empty when the rule rests on `basis_pointers`
 * instead, the member row pointers whose chains all leave one dispatcher function. A rule needs
 * one of the two; with neither it is not read.
 */
export const declaredRuleSchema = mechanismRuleSchema.extend({
  anchors: z.array(z.string().regex(/^[0-9a-f]{16}$/)),
  basis_pointers: z.array(z.string().regex(/^[0-9a-f]{16}$/)).min(1).optional(),
});
export type DeclaredRule = z.infer<typeof declaredRuleSchema>;

/** A rule's state on the build: it lifts rows only when it `passes`. */
export type RuleState = "passes" | "declared, check owed" | "fails";

// ── Exe entry points (G11 item 5) ─────────────────────────────────────────────

/**
 * The functions an exe chain may start at on one build (1.5: the command-line parsers, the
 * Workbench startup functions that call them, menu and toolbar registrations). Kept per build
 * in `pointers/entries/<build>.json` as `{ build, image: { file, sha256 }, entries: [{ va, role,
 * source }] }`; the record format has no entry marker, so a start off the list is refused.
 */
export interface ExeEntries {
  image: string;
  vas: ReadonlySet<string>;
}

export const ENTRIES_DIR = "entries";

/** Reads `pointers/entries/<build>.json`, or null with issues when it is absent or malformed. */
export function readExeEntries(paths: CensusPaths, build: string): { entries: ExeEntries | null; issues: PointerIssue[] } {
  const rel = `pointers/${ENTRIES_DIR}/${build}.json`;
  const file = join(pointersDir(paths), ENTRIES_DIR, `${build}.json`);
  if (!existsSync(file)) return { entries: null, issues: [] };
  const bad = (m: string) => ({ entries: null, issues: [{ message: `${rel}: ${m}` }] });
  let v: unknown;
  try {
    v = JSON.parse(readFileSync(file, "utf-8"));
  } catch {
    return bad("not valid JSON");
  }
  const o = v as { build?: unknown; image?: { sha256?: unknown }; entries?: unknown };
  if (o?.build !== build) return bad(`build ${String(o?.build)} is not ${build}`);
  if (typeof o.image?.sha256 !== "string" || !/^[0-9a-f]{64}$/.test(o.image.sha256)) return bad("image.sha256 is not a SHA-256");
  if (!Array.isArray(o.entries) || o.entries.length === 0) return bad("entries is not a non-empty array");
  const vas = new Set<string>();
  for (const [i, e] of o.entries.entries()) {
    const x = e as { va?: unknown; role?: unknown; source?: unknown };
    if (typeof x?.va !== "string" || !/^0x[0-9a-fA-F]+$/.test(x.va)) return bad(`entries[${i}].va is not an address`);
    if (typeof x.role !== "string" || x.role.trim() === "") return bad(`entries[${i}] has no role`);
    if (typeof x.source !== "string" || x.source.trim() === "") return bad(`entries[${i}] has no source`);
    vas.add(normVa(x.va));
  }
  return { entries: { image: o.image.sha256, vas }, issues: [] };
}

/**
 * Hop format of an exe chain (1.5): every `at`, `to` and guard `at` an exe anchor of the
 * record's image, each hop starting where the last ended, and the first hop's function on the
 * build's entry list (G11 item 5).
 */
export function exeChainProblems(p: ExePointer, entries: ExeEntries | null | undefined): string[] {
  const out: string[] = [];
  if (p.chain.length === 0) return out;
  p.chain.forEach((h, i) => {
    const ends: [string, string, RegExp][] = [["at", h.at, EXE_HOP], ["to", h.to, EXE_HOP], ...h.guards.map((g): [string, string, RegExp] => ["guard at", g.at, EXE_GUARD])];
    for (const [k, v, re] of ends) {
      const m = re.exec(v);
      if (!m) out.push(`hop ${i + 1} ${k} ${v} is not an exe anchor (<image sha256>+<string_va or ->+<function_va>)`);
      else if (m[1] !== p.image.sha256) out.push(`hop ${i + 1} ${k} names image ${m[1].slice(0, 12)}, not the record's`);
    }
    if (i > 0 && p.chain[i - 1].to !== h.at) out.push(`hop ${i + 1} does not start where hop ${i} ends`);
  });
  const first = EXE_HOP.exec(p.chain[0].at);
  if (first) {
    if (!entries)
      out.push(`no entry list for build ${p.build} (pointers/${ENTRIES_DIR}/${p.build}.json): the chain's start cannot be checked (G11 item 5)`);
    else if (entries.image !== p.image.sha256)
      out.push(`the entry list is of image ${entries.image.slice(0, 12)}, not the record's ${p.image.sha256.slice(0, 12)}`);
    else if (!entries.vas.has(normVa(first[3])))
      out.push(`chain starts at ${first[3]}, which is not on the build's entry list (G11 item 5)`);
  }
  return out;
}

// ── Intake ────────────────────────────────────────────────────────────────────

export interface PointerIssue {
  id?: string;
  message: string;
}

export interface PointerFileInfo {
  /** Census-relative path (`pointers/<source>/<build>.jsonl`). */
  file: string;
  source: string;
  build: string;
  records: number;
  sha256: string;
}

export interface LoadedPointer {
  p: PointerRecord;
  file: string;
  line: number;
  anchor: string;
}

export interface PointerIntake {
  files: PointerFileInfo[];
  /** Pointer files of other builds: not read (stale on this build, 5). */
  otherBuilds: string[];
  pointers: LoadedPointer[];
  issues: PointerIssue[];
  /** The build's exe entry list, or null when there is none (every exe chain then fails). */
  entries?: ExeEntries | null;
}

export function pointersDir(paths: CensusPaths): string {
  return join(paths.root, "pointers");
}

export function mechanismsFile(paths: CensusPaths): string {
  return join(paths.root, "mechanisms.json");
}

const SOURCE_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Checks of one record that need nothing but the record and its file. */
function staticProblems(p: PointerRecord, source: string, fileBuild: string, anchor: string): string[] {
  const out: string[] = [];
  if (!CLAIM_KINDS[p.claim].includes(p.kind))
    out.push(`claim ${p.claim} is not allowed for kind ${p.kind}`);
  if (p.build !== fileBuild) out.push(`build ${p.build} in a file of build ${fileBuild}`);
  if (p.generator.name !== source)
    out.push(`generator ${p.generator.name} differs from its directory ${source}`);
  const want = pointerId(p.row, p.claim, anchor);
  if (p.id !== want) out.push(`id ${p.id} does not derive from row, claim and anchor (derived ${want})`);
  if (CHAIN_CLAIMS.includes(p.claim) && p.chain.length === 0)
    out.push(`claim ${p.claim} needs a chain`);
  if (p.confidence === "V" && p.chain.some((h) => h.confidence === "I"))
    out.push("confidence V with an I hop (one I hop makes the whole chain I)");
  if (p.row.startsWith("mech:") && p.mechanism !== p.row.slice("mech:".length))
    out.push(`mechanism pointer ${p.row} must name its rule in mechanism`);
  if (p.claim === "calls" && (p.kind === "script" || p.kind === "repo")) {
    if (!p.receiver_type) out.push("calls without receiver_type (a name-only match gives no pointer)");
    if (!p.callee) out.push("calls without callee");
  }
  if (p.claim === "absent" && !p.evidence) out.push("absent without the evidence record of its three checks");
  if (p.kind === "exe") {
    const bytes = p.signature.split(" ").length;
    if (p.signature_offset >= bytes)
      out.push(`signature_offset ${p.signature_offset} lies outside the ${bytes}-byte signature`);
    if (p.claim === "reads-switch" && (!p.parser || !p.value || p.sets === undefined || !p.readers))
      out.push("reads-switch needs parser, value, sets and readers");
  }
  return out;
}

/**
 * Reads the pointer files of `build`. A file of another build is listed, not read. A record
 * that fails its schema or a static check is an issue and is not loaded.
 */
export function readPointerFiles(paths: CensusPaths, build: string): PointerIntake {
  const intake: PointerIntake = { files: [], otherBuilds: [], pointers: [], issues: [], entries: null };
  const dir = pointersDir(paths);
  if (!existsSync(dir)) return intake;
  const ent = readExeEntries(paths, build);
  intake.entries = ent.entries;
  intake.issues.push(...ent.issues);
  const seen = new Map<string, string>();
  const sources = readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && d.name !== ENTRIES_DIR)
    .map((d) => d.name)
    .sort(compareCodeUnits);
  for (const source of sources) {
    const files = readdirSync(join(dir, source))
      .filter((f) => f.endsWith(".jsonl"))
      .sort(compareCodeUnits);
    for (const f of files) {
      const rel = `pointers/${source}/${f}`;
      const fileBuild = f.slice(0, -".jsonl".length);
      if (fileBuild !== build) {
        intake.otherBuilds.push(rel);
        continue;
      }
      if (!SOURCE_NAME.test(source)) {
        intake.issues.push({ message: `${rel}: source ${source} is not lower case with dashes` });
        continue;
      }
      const raw = readFileSync(join(dir, source, f));
      const lines = splitLines(raw.toString("utf-8"));
      intake.files.push({ file: rel, source, build: fileBuild, records: lines.length, sha256: textSha256(raw) });
      lines.forEach((text, i) => {
        const at = `${rel}:${i + 1}`;
        if (text.trim() === "") {
          intake.issues.push({ message: `${at}: blank line` });
          return;
        }
        let value: unknown;
        try {
          value = JSON.parse(text);
        } catch {
          intake.issues.push({ message: `${at}: not valid JSON` });
          return;
        }
        const parsed = pointerSchema.safeParse(value);
        if (!parsed.success) {
          const issue = parsed.error.issues[0];
          intake.issues.push({ message: `${at}: ${issue.path.join(".") || "record"}: ${issue.message}` });
          return;
        }
        const p = parsed.data;
        const anchor = pointerAnchor(p);
        const problems = staticProblems(p, source, fileBuild, anchor);
        if (p.kind === "exe") problems.push(...exeChainProblems(p, intake.entries));
        const prior = seen.get(p.id);
        if (prior) problems.push(`id ${p.id} also at ${prior}`);
        if (problems.length > 0) {
          for (const m of problems) intake.issues.push({ id: p.row, message: `${at}: pointer ${p.id}: ${m}` });
          return;
        }
        seen.set(p.id, at);
        intake.pointers.push({ p, file: rel, line: i + 1, anchor });
      });
    }
  }
  return intake;
}

export interface MechanismIntake {
  rules: DeclaredRule[];
  issues: PointerIssue[];
  /** Hash of the file, or null when absent. */
  sha256: string | null;
}

/**
 * Reads `mechanisms.json` (an array of rules). A rule with no basis (its DEC item), or with no
 * pointer basis (neither `anchors` nor `basis_pointers`), is not read (3.2).
 */
export function readMechanisms(paths: CensusPaths): MechanismIntake {
  const file = mechanismsFile(paths);
  const out: MechanismIntake = { rules: [], issues: [], sha256: null };
  if (!existsSync(file)) return out;
  const raw = readFileSync(file);
  out.sha256 = textSha256(raw);
  let value: unknown;
  try {
    value = JSON.parse(raw.toString("utf-8"));
  } catch {
    out.issues.push({ message: "mechanisms.json is not valid JSON" });
    return out;
  }
  if (!Array.isArray(value)) {
    out.issues.push({ message: "mechanisms.json must be an array of rules" });
    return out;
  }
  const ids = new Set<string>();
  value.forEach((v, i) => {
    const id = typeof v === "object" && v && typeof (v as { id?: unknown }).id === "string"
      ? (v as { id: string }).id
      : `#${i}`;
    const basis = (v as { basis?: unknown } | null)?.basis;
    if (typeof basis !== "string" || basis.trim() === "") {
      out.issues.push({ id, message: `mechanism rule ${id} has no basis; not read` });
      return;
    }
    const r = declaredRuleSchema.safeParse(v);
    if (!r.success) {
      const issue = r.error.issues[0];
      out.issues.push({ id, message: `mechanism rule ${id}: ${issue.path.join(".") || "rule"}: ${issue.message}` });
      return;
    }
    if (r.data.anchors.length === 0 && r.data.basis_pointers === undefined) {
      out.issues.push({ id, message: `mechanism rule ${id} has no pointer basis (anchors or basis_pointers); not read` });
      return;
    }
    if (ids.has(r.data.id)) {
      out.issues.push({ id, message: `mechanism rule ${id} is declared twice` });
      return;
    }
    ids.add(r.data.id);
    out.rules.push(r.data);
  });
  return out;
}

/** The image hash E05 recorded for `build` (its observation header input), or null. */
export function recordedImage(paths: CensusPaths, build: string): string | null {
  const file = join(paths.observations, "E05", `${build}.jsonl`);
  if (!existsSync(file)) return null;
  const first = readFileSync(file, "utf-8").split(/\r?\n/, 1)[0];
  try {
    const h = JSON.parse(first) as { inputs?: { path: string; sha256: string }[] };
    return h.inputs?.find((x) => x.path.endsWith(`/${WORKBENCH_EXE}`))?.sha256 ?? null;
  } catch {
    return null;
  }
}

// ── The live schema read (L08) ────────────────────────────────────────────────

/** Lower-cased classes and `class.key` pairs of the L08 read of one build. */
export interface SchemaIndex {
  classes: Set<string>;
  keys: Set<string>;
}

export function schemaIndex(entries: Iterable<{ class?: string; key?: string }>): SchemaIndex {
  const idx: SchemaIndex = { classes: new Set(), keys: new Set() };
  for (const e of entries) {
    if (!e.class) continue;
    const c = e.class.toLowerCase();
    idx.classes.add(c);
    if (e.key) idx.keys.add(`${c}.${e.key.toLowerCase()}`);
  }
  return idx;
}

/** Class spellings tried against L08: as written, with `Class` added and removed (2.6). */
function classForms(cls: string): string[] {
  const c = cls.toLowerCase();
  const out = [c, `${c}class`];
  if (c.endsWith("class") && c.length > 5) out.push(c.slice(0, -5));
  return out;
}

/** Whether the L08 read holds the item (class, or class and key), letter case ignored. */
export function schemaHas(idx: SchemaIndex, cls: string, key?: string): boolean {
  return classForms(cls).some((c) =>
    key === undefined ? idx.classes.has(c) : idx.keys.has(`${c}.${key.toLowerCase()}`),
  );
}

/** The class and key an `absent` pointer's row names, or null when its id has no such form. */
export function absentItem(rowId: string): { cls: string; key?: string } | null {
  let m = /^api:([^.#/]+)#attr:(.+)$/.exec(rowId);
  if (m) return { cls: m[1], key: m[2] };
  m = /^api:([^.#/]+)\.([^/]+)\/\d+$/.exec(rowId);
  if (m) return { cls: m[1], key: m[2] };
  m = /^schema:([^.#/]+)\.(.+)$/.exec(rowId);
  if (m) return { cls: m[1], key: m[2] };
  m = /^(?:api|schema):([^.#/]+)$/.exec(rowId);
  if (m) return { cls: m[1] };
  return null;
}

// ── Evaluation ────────────────────────────────────────────────────────────────

export interface EvidenceLookup {
  ok: boolean;
  message?: string;
  record?: Record<string, unknown>;
}

export interface PointerContext {
  build: string;
  /** Repository root (repo pointers resolve against it). */
  repo: string;
  /** Ledger rows after pass 1 (paths, modal and locator set; tiers not yet). */
  rows: readonly Row[];
  /** `policy.json` `dispositions.terminal`. */
  terminal: ReadonlySet<string>;
  /** Ids of `mcp-action` rows. */
  mcpActions: ReadonlySet<string>;
  liveResults: readonly LiveResult[];
  weakOracle: string;
  evidence: (id: string) => EvidenceLookup;
  /** The L08 read of the build, or null when there is none. */
  l08: SchemaIndex | null;
  /** Image hash E05 recorded for the build, or null. */
  image: string | null;
  /** `policy.json` `gui.rows_enabled` (R12 still gates every GUI rule). */
  guiRowsEnabled: ReadonlySet<string>;
  /**
   * The handler build stamp branch evidence must carry when it carries one (2.5): the bundle
   * digest of this tree's handlers (src/workbench/client.ts `bundleDigest`). Trace keys hold only
   * under the stamp of the handler set that marked them, so a record whose `handler_stamp`
   * differs shows no branch. A record without a stamp is read for request-decided keys only: a
   * repo chain with a guard only a trace can show (`traceOnlyKeys`) gets nothing from it. Absent: the digest of `<repo>/mod/Scripts/WorkbenchGame/EnfusionMCP`; null:
   * no digest, and every stamped record is refused.
   */
  handlerStamp?: string | null;
}

/** What pointers prove for one row (consumed by `computeTier`). */
export interface RowPointerFacts {
  /** Ref for the T1 source rung (a `declares` pointer). */
  t1?: string;
  /** Ref for the T2 observation rung. */
  t2?: string;
  /** Id of the own pointer that gives the chosen path status `pointer` (T4). */
  path?: string;
  /** T5 by a mechanism rule. */
  t5?: { proof: TierProof; ref: string };
  /** A `raises-dialog` pointer: the row opens a modal and stays per-row live. */
  modal?: true;
  /**
   * The row's drive link from its own repo `calls` or `dispatches` pointer (DEC-124 item 23):
   * the chain from the registered tool action to the row is the link. `ref` is the pointer id
   * and, for a guarded chain, its branch evidence.
   */
  drive?: { action: string; ref: string };
}

export interface MechanismStatus {
  id: string;
  /** True only when the rule passes on the build (`state` "passes"): only then it lifts rows. */
  ok: boolean;
  /**
   * "passes"; "declared, check owed" when its basis holds and nothing it states is wrong but a
   * proof, check or native-body anchor is still owed on the build (lifts nothing, not a G11
   * failure); "fails" when anything it states is wrong (a G11 issue each).
   */
  state: RuleState;
  /** What the rule still owes on the build, when its state is "declared, check owed". */
  owed?: string[];
  /** The shared function of a rule resting on `basis_pointers`. */
  dispatcher?: string;
  served: number;
  mode?: "sweep" | "sample";
  n?: number;
  failures?: number;
  evidence?: string;
}

export interface PointerEvaluation {
  build: string;
  files: PointerFileInfo[];
  otherBuilds: string[];
  mechanismsSha256: string | null;
  records: number;
  valid: number;
  /** Valid pointers of confidence I: kept as leads, lift nothing. */
  leads: number;
  /** Valid pointers other than `absent` on rows with a terminal disposition: lift nothing. */
  onClosed: number;
  issues: PointerIssue[];
  facts: Map<string, RowPointerFacts>;
  mechanisms: MechanismStatus[];
  /** Valid script and exe pointers, for the anchor checks G11 makes against the pak and image. */
  scriptPointers: ScriptPointer[];
  exePointers: ExePointer[];
}

function tokens(id: string): string[] {
  return id.split(/[^A-Za-z0-9_]+/).filter(Boolean);
}

/** Whether `symbol` is the row's own identifier (a token of its id); switches ignore case and a leading dash. */
export function namesRow(row: Row, symbol: string): boolean {
  const loose = row.dim === "cli" || row.kind === "plugin-cli-arg";
  const s = loose ? symbol.replace(/^[-/]+/, "").toLowerCase() : symbol;
  // A switch name may hold dashes (`-log-rdb-checksum`): the whole name after `cli:` counts.
  const sw = loose ? /cli:[-/]*([^#]+)$/.exec(row.id)?.[1]?.toLowerCase() : undefined;
  if (sw !== undefined && sw === s) return true;
  // A UI label is the row's whole last path segment, never one word of it; Qt marks a
  // mnemonic with `&` and a dialog with `...`.
  if (row.dim === "ui") {
    const plain = (t: string): string => t.replace(/&(?=\S)/g, "").replace(/(?:\.\.\.|\u2026)$/, "").trim();
    const label = plain(symbol);
    return label !== "" && plain(row.id.slice(row.id.lastIndexOf("/") + 1)) === label;
  }
  return tokens(row.id).some((t) => (loose ? t.toLowerCase() : t) === s);
}

/** Class of a callee row id `api:Class.Method/n`, or null. */
function calleeClass(callee: string): string | null {
  return /^api:([^.#/]+)\.[^/]+\/\d+$/.exec(callee)?.[1] ?? null;
}

function rowVisibility(row: Row): "protected" | "private" | null {
  const m = /\b(protected|private)\b/.exec(row.signature ?? "");
  return m ? (m[1] as "protected" | "private") : null;
}

/** Why a row stays per-row live whatever pointer it carries (4.4), or null. */
export function perRowReason(row: Row, raisesDialog: boolean): string | null {
  if (raisesDialog) return "a raises-dialog pointer";
  if (row.modal === "opens" || row.modal === "blocks") return `modal ${row.modal}`;
  if (PER_ROW_KINDS.includes(row.kind)) return `kind ${row.kind}`;
  if (row.risk === "destructive" || row.risk === "credential" || row.risk === "external")
    return `risk ${row.risk}`;
  if (row.kind === "net-handler" && row.risk !== "safe") return "a mutating handler";
  return null;
}

export function selectorMatches(sel: MechanismSelector, row: Row, claim: string | null): boolean {
  if (sel.dim && !sel.dim.includes(row.dim)) return false;
  if (sel.kind && !sel.kind.includes(row.kind)) return false;
  if (sel.module && !sel.module.includes(row.module)) return false;
  if (sel.chosen_path && (!row.chosen_path || !sel.chosen_path.includes(row.chosen_path))) return false;
  if (sel.claim && (claim === null || !(sel.claim as readonly string[]).includes(claim))) return false;
  return true;
}

function inDomain(rule: DeclaredRule, row: Row): boolean {
  if (rule.domain === "all") return !rule.native_body;
  if (rule.domain.rows?.includes(row.id)) return true;
  return rule.domain.query !== undefined && selectorMatches(rule.domain.query, row, null);
}

/** A chain that proves "runs" once its guards hold: every hop V, direct or table (1.5). */
function chainRuns(p: PointerRecord): boolean {
  return (
    p.chain.length > 0 && p.chain.every((h) => h.confidence === "V" && PROVING_VIA.has(h.via))
  );
}

const REQ_FIELD_COMPARE = /^req\.([A-Za-z_]\w*)\s*(==|!=)\s*"((?:[^"\\]|\\.)*)"$/;
const REQ_FIELD_NOT = /^!\s*req\.([A-Za-z_]\w*)$/;
const REQ_ABSENT = /^!\s*req$/;

/**
 * Whether a guard condition is decided by the handler request alone (`!req`,
 * `req.<field> == "<lit>"` / `!= "<lit>"`, `!req.<field>`). Any other guard of a handler chain
 * is shown only by the handler's own trace (scripts/live/branches.ts).
 */
export function requestDecidable(cond: string): boolean {
  const c = cond.trim();
  return REQ_ABSENT.test(c) || REQ_FIELD_COMPARE.test(c) || REQ_FIELD_NOT.test(c);
}

/**
 * The branch keys of a repo (handler) chain that only a handler trace can show: those of guards
 * the request does not decide. An evidence record without `handler_stamp` cannot vouch for them
 * (trace keys hold only under the stamp of the handler set that marked them).
 */
export function traceOnlyKeys(p: PointerRecord): Set<string> {
  if (p.kind !== "repo") return new Set();
  const guards = p.chain.flatMap((h) => h.guards);
  const byRequest = new Set(guards.filter((g) => requestDecidable(g.cond)).map((g) => `${g.at}|${g.side}`));
  return new Set(
    guards.filter((g) => !requestDecidable(g.cond)).map((g) => `${g.at}|${g.side}`).filter((k) => !byRequest.has(k)),
  );
}

/**
 * The branch keys a chain needs shown taken (2.5): `<guard at>|<side>` for every guard on
 * every hop, and `ifdef:<guard>` for every preprocessor guard at the line.
 */
export function branchKeys(p: PointerRecord): string[] {
  const keys = p.chain.flatMap((h) => h.guards.map((g) => `${g.at}|${g.side}`));
  if (p.kind === "script") keys.push(...p.ifdef.map((g) => `ifdef:${g}`));
  return [...new Set(keys)];
}

/** The parent entry row whose live run must show the branch: the MCP action, or the plugin. */
function parentRow(p: PointerRecord): string | null {
  if (p.kind === "repo") return p.mcp_action;
  if (p.kind === "script") {
    const m = SCRIPT_HOP.exec(p.chain[0]?.at ?? "");
    return m ? `plugin:${m[1]}` : null;
  }
  return null;
}

/**
 * Whether the chain starts at an entry point the row's path can use (1.5). The hop format
 * has no entry marker, so only checkable forms count: a repo pointer's MCP action that is a
 * registered tool action (an `mcp-action` row, the G8 list; the chain from it is the row's
 * drive link, DEC-124 item 23); an exe chain whose hops are well formed and whose first function is on
 * the build's entry list (a parser, a startup function, a menu registration); a script chain
 * starting at a plugin's `Run` or `RunCommandline`. Any other start lifts nothing.
 */
function entryOk(
  p: PointerRecord,
  row: Row,
  rowIds: ReadonlySet<string>,
  entries: ExeEntries | null | undefined,
  mcpActions: ReadonlySet<string>,
): boolean {
  if (p.kind === "repo") return mcpActions.has(p.mcp_action);
  if (p.kind === "exe") {
    if (p.claim === "reads-switch" ? p.parser === undefined : p.string === undefined) return false;
    return exeChainProblems(p, entries).length === 0;
  }
  // A plugin's run method is an entry of the plugin-run path only.
  const m = SCRIPT_HOP.exec(p.chain[0]?.at ?? "");
  return (
    m !== null &&
    RUN_ENTRY_MEMBERS.has(m[2]) &&
    rowIds.has(`plugin:${m[1]}`) &&
    row.chosen_path === "plugin-run"
  );
}

/** Dims a `declares` pointer may observe, by pointer kind (1.4: api, attribute, net and mcp rows). */
function declaresFits(p: PointerRecord, row: Row): boolean {
  if (p.kind === "script") return row.dim === "api" || row.dim === "net";
  if (p.kind === "repo") return row.dim === "mcp";
  return false;
}

/**
 * The T2 rung each claim may give (1.4). Schema keys never (2.7). An executable string
 * counts for `ui` rows only when tied to a class or form, which the exe record has no field
 * for, so it never lifts a `ui` row here.
 */
function t2Fits(p: PointerRecord, row: Row): boolean {
  switch (p.claim) {
    case "declares":
      return declaresFits(p, row);
    case "registers":
      return row.dim !== "schema";
    case "exists-string":
      return row.dim === "api" || row.dim === "cli";
    case "reads-switch":
      return row.dim === "cli" || row.kind === "plugin-cli-arg";
    default:
      return false;
  }
}

/** A handler's action branch as a chain guard records it: `req.action == "x"` or `case "x"`. */
const ACTION_GUARD = /^\s*(?:[A-Za-z_]\w*\.)*action\s*==\s*"([^"]+)"\s*$/;
const CASE_GUARD = /^\s*case\s+"([^"]+)"\s*:?\s*$/;

/** The class of the function a hop or guard anchor sits in, or null. */
function anchorClass(at: string): string | null {
  return /@([A-Za-z_]\w*)\.[A-Za-z_]\w*$/.exec(at)?.[1] ?? null;
}

/**
 * What a repo pointer states about its handler that the ledger contradicts (1.3, 1.5): its chain
 * must start at `<handler.class>.GetResponse`, the method the engine calls with the request, and
 * its `mcp_action` must be among the links (`mcp`) of the ledger row
 * `mcp:handler-action/<handler.class>.<action>` of the handler action it runs under. The action
 * is the row's own (a `dispatches` pointer on a handler-action row), else the one action branch
 * its chain takes inside the handler class (a `then` guard `req.action == "x"`), else the
 * handler's only action. A mechanism pointer and a `declares` pointer serve every action of the
 * handler: any of its handler-action rows' links counts. A registered MCP action alone (the G8
 * list) is not enough: E11's name match links tool actions to handler actions they never send.
 */
export function repoHandlerProblems(p: RepoPointer, rows: ReadonlyMap<string, Row>): string[] {
  const bad: string[] = [];
  const mech = p.row.startsWith("mech:");
  const cls = p.handler?.class ?? (p.claim === "declares" ? /^net:handler\/(\w+)$/.exec(p.row)?.[1] : undefined);
  // A declares pointer on a row that names no handler (an mcp row's declaration) lifts no drive link: nothing to check.
  if (cls === undefined)
    return p.claim === "declares" ? [] : ["names no handler: its MCP action cannot be checked against a handler action"];
  if (p.handler) {
    const start = chainStart(p);
    if (start === null || !start.endsWith(`@${cls}.GetResponse`))
      bad.push(`chain starts at ${start ?? "(no chain)"}, not ${cls}.GetResponse (handler ${cls})`);
  }
  const prefix = `mcp:handler-action/${cls}.`;
  let targets: string[] = [];
  if (p.row.startsWith("mcp:handler-action/")) {
    if (!p.row.startsWith(prefix)) return [...bad, `row ${p.row} is not a handler action of ${cls}`];
    targets = [p.row];
  } else {
    const actions = new Set<string>();
    for (const h of p.chain)
      for (const g of h.guards) {
        if (g.side !== "then" || anchorClass(g.at) !== cls) continue;
        // `req.action == "a" || req.action == "b"` takes the branch for each action it names.
        const parts = g.cond.split("||").map((c) => ACTION_GUARD.exec(c)?.[1]);
        const named = parts.every((a) => a !== undefined) ? (parts as string[]) : [CASE_GUARD.exec(g.cond)?.[1]];
        for (const a of named) if (a !== undefined) actions.add(a);
      }
    const ofClass = [...rows.keys()].filter((id) => id.startsWith(prefix)).sort(compareCodeUnits);
    if (actions.size > 1) return [...bad, `chain takes ${actions.size} action branches of ${cls}: ${[...actions].sort(compareCodeUnits).join(", ")}`];
    if (actions.size === 1) targets = [`${prefix}${[...actions][0]}`];
    else if (mech || p.claim === "declares" || ofClass.length === 1) targets = ofClass;
    else return [...bad, `chain takes no action branch of ${cls}, which has ${ofClass.length} handler actions`];
  }
  const known = targets.filter((id) => rows.has(id));
  if (known.length === 0) return [...bad, `no ledger row ${targets.length === 1 ? targets[0] : `${prefix}*`}`];
  const links = new Set(known.flatMap((id) => (rows.get(id) as Row).mcp.map((l) => l.action)));
  if (!links.has(p.mcp_action))
    bad.push(
      `mcp_action ${p.mcp_action} is not among the links of ${known.length === 1 ? known[0] : `any handler action of ${cls}`} (${[...links].sort(compareCodeUnits).join(", ") || "none"})`,
    );
  return bad;
}

function readLines(repo: string, rel: string, cache: Map<string, string[] | null>): string[] | null | "escapes" {
  if (rel.split(/[\\/]/).some((s) => s === ".." || s === "") || /^[A-Za-z]:/.test(rel) || rel.startsWith("/"))
    return "escapes";
  const file = normalize(join(repo, rel));
  if (!file.startsWith(normalize(repo) + sep)) return "escapes";
  let lines = cache.get(file);
  if (lines === undefined) {
    lines = existsSync(file) ? splitLines(readFileSync(file, "utf-8")) : null;
    cache.set(file, lines);
  }
  return lines;
}

/**
 * Checks every loaded pointer against the ledger and the mechanism rules, and works out what
 * each open row may take. Issues are G11 offenders.
 */
export function evaluatePointers(
  intake: PointerIntake,
  mech: MechanismIntake,
  ctx: PointerContext,
): PointerEvaluation {
  const issues: PointerIssue[] = [...intake.issues, ...mech.issues];
  const rows = new Map(ctx.rows.map((r) => [r.id, r]));
  const rowIds = new Set(rows.keys());
  const rules = new Map(mech.rules.map((r) => [r.id, r]));
  const closed = (row: Row): boolean =>
    row.disposition !== undefined && ctx.terminal.has(row.disposition.kind);
  const lineCache = new Map<string, string[] | null>();
  // Base classes from the class rows' signatures (`class X : Base`), for the receiver check (2.11 item 3).
  const baseOf = new Map<string, string>();
  for (const r of ctx.rows) {
    if (r.kind !== "class") continue;
    const m = /\bclass\s+(\w+)\s*(?::|extends)\s*(\w+)/.exec(r.signature ?? "");
    if (m) baseOf.set(m[1], m[2]);
  }
  /** Whether `type` is `cls` or derives from it (a call resolves to an inherited method). */
  const isOrDerives = (type: string, cls: string): boolean => {
    const seen = new Set<string>();
    for (let c: string | undefined = type; c !== undefined && !seen.has(c); c = baseOf.get(c)) {
      if (c === cls) return true;
      seen.add(c);
    }
    return false;
  };

  // Per-pointer checks against the ledger, the repository and the recorded image.
  const valid: (typeof intake.pointers)[number][] = [];
  for (const lp of intake.pointers) {
    const { p } = lp;
    const at = `${lp.file}:${lp.line}: pointer ${p.id}`;
    const bad: string[] = [];
    const row = p.row.startsWith("mech:") ? undefined : rows.get(p.row);
    if (p.row.startsWith("mech:")) {
      if (!rules.has(p.row.slice("mech:".length))) bad.push(`${p.row} names no mechanism rule`);
      if (p.claim === "absent" || p.claim === "declares" || p.claim === "exists-string")
        bad.push(`claim ${p.claim} is about a row, not a mechanism`);
    } else if (!row) bad.push(`row ${p.row} is not a ledger row`);
    // An undeclared rule is an issue, but the pointer keeps what it proves on its own (T2, T4 path).
    if (p.mechanism !== null && !rules.has(p.mechanism))
      issues.push({ id: p.row, message: `${at}: mechanism ${p.mechanism} is not declared in mechanisms.json` });
    if (p.kind === "repo") {
      if (!ctx.mcpActions.has(p.mcp_action)) bad.push(`mcp_action ${p.mcp_action} is not an mcp-action row`);
      else bad.push(...repoHandlerProblems(p, rows));
      const lines = readLines(ctx.repo, p.file, lineCache);
      if (lines === "escapes") bad.push(`file ${p.file} leaves the repository`);
      else if (lines === null) bad.push(`stale: file ${p.file} is missing`);
      else {
        const text = lines[p.line - 1];
        if (text === undefined) bad.push(`stale: ${p.file} has no line ${p.line}`);
        else if (lineSha256(text) !== p.text_sha256) bad.push(`stale: ${p.file}:${p.line} text hash differs`);
        else if (!text.includes(p.symbol)) bad.push(`${p.file}:${p.line} does not contain symbol ${p.symbol}`);
      }
    }
    if (p.kind === "exe") {
      if (p.image.file !== WORKBENCH_EXE) bad.push(`image ${p.image.file} is not ${WORKBENCH_EXE}`);
      if (ctx.image === null) bad.push(`no image hash recorded for build ${ctx.build} (E05 header)`);
      else if (p.image.sha256 !== ctx.image) bad.push(`stale: image ${p.image.sha256.slice(0, 12)} is not the build's ${ctx.image.slice(0, 12)}`);
    }
    if (p.claim === "calls" && (p.kind === "script" || p.kind === "repo") && p.callee) {
      const cls = calleeClass(p.callee);
      if (cls === null) bad.push(`callee ${p.callee} is not a method row id`);
      else if (!isOrDerives(p.receiver_type ?? "", cls))
        bad.push(`receiver_type ${p.receiver_type} is not the callee's class ${cls} or a class derived from it`);
      if (row && p.callee !== row.id) bad.push(`callee ${p.callee} is not the row`);
    }
    if (row && ROW_POINTER_CLAIMS.includes(p.claim)) {
      const own = p.kind === "exe" ? p.string : p.symbol;
      if (own === undefined || !namesRow(row, own))
        bad.push(`${p.kind === "exe" ? "string" : "symbol"} ${own ?? "(none)"} is not the row's own identifier`);
    }
    if (p.claim === "absent") {
      const ev = p.evidence ? ctx.evidence(p.evidence) : { ok: false, message: "no evidence" };
      const checks = ev.record?.checks as Record<string, { found?: unknown } | undefined> | undefined;
      if (!ev.ok) bad.push(`absent evidence: ${ev.message ?? "unresolvable"}`);
      else {
        if (ev.record?.build !== ctx.build) bad.push(`absent evidence ${p.evidence} is not of build ${ctx.build}`);
        for (const c of ["script", "l08", "exe"])
          if (checks?.[c]?.found !== false) bad.push(`absent evidence ${p.evidence} lacks the ${c} check (2.6)`);
      }
      const item = absentItem(p.row);
      if (item === null) bad.push(`absent: row ${p.row} names no class or key to check against L08`);
      else if (ctx.l08 === null) bad.push(`absent: no L08 read at build ${ctx.build}`);
      else if (schemaHas(ctx.l08, item.cls, item.key))
        bad.push(`absent is contradicted by L08: ${item.cls}${item.key ? `.${item.key}` : ""} is in the live schema read`);
    }
    if (bad.length > 0) {
      for (const m of bad) issues.push({ id: p.row, message: `${at}: ${m}` });
      continue;
    }
    valid.push(lp);
  }

  // A line or site that serves more rows than its mechanism allows is not a row pointer (2.3).
  const shared = new Set<string>();
  const byAnchor = new Map<string, typeof valid>();
  for (const lp of valid) {
    if (lp.p.row.startsWith("mech:") || !ROW_POINTER_CLAIMS.includes(lp.p.claim)) continue;
    const list = byAnchor.get(lp.anchor) ?? [];
    list.push(lp);
    byAnchor.set(lp.anchor, list);
  }
  for (const [anchor, list] of byAnchor) {
    const served = new Set(list.map((x) => x.p.row));
    if (served.size < 2) continue;
    const mechs = new Set(list.map((x) => x.p.mechanism));
    const only = mechs.size === 1 ? [...mechs][0] : undefined;
    const rule = only ? rules.get(only) : undefined;
    const symbols = new Set(list.map((x) => (x.p.kind === "exe" ? x.p.string : x.p.symbol)));
    const ok = rule
      ? served.size <= rule.cap
      : only === null && symbols.size === list.length;
    if (ok) continue;
    for (const x of list) shared.add(x.p.id);
    issues.push({
      message: `${anchor} serves ${served.size} rows, more than ${rule ? `rule ${rule.id} cap ${rule.cap}` : "a line without a mechanism rule may"} (2.3)`,
    });
  }

  // Visibility (2.4): a protected or private member on a path that only reaches public ones.
  // The row's own visibility comes from its signature or from a declares pointer's member;
  // the enclosing member counts where the path must call it itself (no chain leads to it
  // from a public entry, or the chain starts there).
  const declaredVisibility = new Map<string, string>();
  for (const lp of valid)
    if (lp.p.claim === "declares" && lp.p.kind !== "exe" && lp.p.enclosing)
      declaredVisibility.set(lp.p.row, lp.p.enclosing.visibility);
  const blocked = new Set<string>();
  for (const lp of valid) {
    const { p } = lp;
    const row = rows.get(p.row);
    if (!row || !ROW_POINTER_CLAIMS.includes(p.claim) || p.confidence !== "V") continue;
    // The path the row's T4 and T5 facts use: the chosen one, else the effective one (coverage.ts).
    const path = row.chosen_path ?? row.paths.find((x) => x.status !== "refuted" && x.path !== "none-known")?.path;
    if (!path || !PUBLIC_ONLY_PATHS.includes(path)) continue;
    const enc = p.kind === "exe" ? undefined : p.enclosing;
    const entryIsEnclosing =
      enc !== undefined &&
      (p.chain.length === 0 || p.chain[0].at.endsWith(`@${enc.class}.${enc.member}`));
    if (enc && entryIsEnclosing && enc.visibility !== "public") {
      blocked.add(p.id);
      // A gate issue only on a chosen path; on the effective path the pointer just earns nothing.
      if (row.chosen_path) issues.push({
        id: row.id,
        message: `${lp.file}:${lp.line}: pointer ${p.id}: ${enc.visibility} ${enc.class}.${enc.member} on path ${path}, which cannot call it (2.4)`,
      });
    }
    const own = rowVisibility(row) ?? declaredVisibility.get(row.id);
    if (own && own !== "public") {
      blocked.add(p.id);
      if (row.chosen_path) issues.push({
        id: row.id,
        message: `${lp.file}:${lp.line}: pointer ${p.id}: ${row.id} is ${own}; path ${path} cannot call it (2.4)`,
      });
    }
  }

  // Pointers the rows may use.
  const dialogRows = new Set(
    valid.filter((x) => x.p.claim === "raises-dialog" && x.p.confidence === "V").map((x) => x.p.row),
  );
  const usable = (lp: (typeof valid)[number]): boolean => {
    const row = rows.get(lp.p.row);
    return row !== undefined && !closed(row) && lp.p.confidence === "V";
  };
  /**
   * Branch evidence (2.5): a passing live result with a non-weak oracle on the build that names
   * the parent entry row, whose evidence record lists every branch key of the chain in
   * `branches` and whose `handler_stamp`, if any, is this tree's (`PointerContext.handlerStamp`).
   * Returns `<test> <evidence>`, "" when the chain has no guard, null without it.
   */
  let currentStamp: string | null | undefined = ctx.handlerStamp;
  const stampOk = (record: Record<string, unknown> | undefined): boolean => {
    if (record?.handler_stamp === undefined) return true;
    if (currentStamp === undefined) currentStamp = bundleDigest(join(ctx.repo, HANDLER_DIR));
    return currentStamp !== null && record.handler_stamp === currentStamp;
  };
  const branchEvidence = (p: PointerRecord): string | null => {
    const keys = branchKeys(p);
    if (keys.length === 0) return "";
    const parent = parentRow(p);
    if (parent === null) return null;
    const traceOnly = traceOnlyKeys(p);
    for (const r of ctx.liveResults) {
      if (r.verdict !== "pass" || r.oracle === ctx.weakOracle || !r.evidence) continue;
      if (!r.rows.includes(parent)) continue;
      const ev = ctx.evidence(r.evidence);
      if (!ev.ok || !stampOk(ev.record)) continue;
      // An unstamped record vouches for request-decided keys only, never a trace-only one.
      if (ev.record?.handler_stamp === undefined && keys.some((k) => traceOnly.has(k))) continue;
      const taken = Array.isArray(ev.record?.branches) ? (ev.record.branches as unknown[]) : [];
      if (keys.every((k) => taken.includes(k))) return `${r.test} ${r.evidence}`;
    }
    return null;
  };
  /**
   * An own row pointer that proves the path runs (T4 path, and the pointer half of route (b)):
   * the suffix naming its branch evidence ("" when none is needed), or null.
   */
  const proving = (lp: (typeof valid)[number], row: Row): string | null => {
    if (!ROW_POINTER_CLAIMS.includes(lp.p.claim) || shared.has(lp.p.id) || blocked.has(lp.p.id))
      return null;
    if (!chainRuns(lp.p) || !entryOk(lp.p, row, rowIds, intake.entries, ctx.mcpActions)) return null;
    // An inferred reader leaves part of a reads-switch claim inferred: no T4 path, no route (b) (1.4).
    if (lp.p.kind === "exe" && lp.p.readers?.some((r) => r.confidence === "I")) return null;
    const b = branchEvidence(lp.p);
    return b === null ? null : b === "" ? "" : ` branch ${b}`;
  };
  /**
   * The sighting of a reads-switch observable (3.3 item 7): a passing live result with a
   * non-weak oracle on the build that names the row, whose evidence record lists
   * `{ row, line, build }` in `sightings` with `line` the pointer's exact `observable` and
   * `build` this build. Returns `<test> <evidence>`, or null without one.
   */
  const sighting = (p: PointerRecord, row: Row): string | null => {
    if (p.kind !== "exe" || p.observable === null) return null;
    for (const r of ctx.liveResults) {
      if (r.verdict !== "pass" || r.oracle === ctx.weakOracle || !r.evidence || !r.rows.includes(row.id)) continue;
      const ev = ctx.evidence(r.evidence);
      const seen = ev.ok && Array.isArray(ev.record?.sightings) ? (ev.record.sightings as unknown[]) : [];
      const hit = seen.some((s) => {
        const x = s as { row?: unknown; line?: unknown; build?: unknown } | null;
        return x?.row === row.id && x.line === p.observable && x.build === ctx.build;
      });
      if (hit) return `${r.test} ${r.evidence}`;
    }
    return null;
  };

  // Mechanism rules (3.2, 3.3, section 4). `bad` is what the rule states wrongly (a G11 issue
  // each); `owed` is what the build has not yet supplied (DEC-124 item 24): a rule with only
  // owed items is "declared, check owed", lifts nothing and is not a gate failure.
  const statuses: MechanismStatus[] = [];
  const okRules = new Map<string, { rule: DeclaredRule; failed: Set<string>; dispatcher?: string }>();
  const validIds = new Map(valid.map((x) => [x.p.id, x.p]));
  for (const rule of mech.rules) {
    const bad: string[] = [];
    const owed: string[] = [];
    // Pointer basis: the rule's mechanism pointers (`anchors`) ...
    const anchors = rule.anchors.map((a) => validIds.get(a));
    rule.anchors.forEach((a, i) => {
      const p = anchors[i];
      if (!p) bad.push(`anchor ${a} is not a valid pointer of this build`);
      else if (p.row !== `mech:${rule.id}`) bad.push(`anchor ${a} is not a mechanism pointer of ${rule.id}`);
    });
    // ... or the member row pointers whose chains all leave one dispatcher function.
    let dispatcher: string | undefined;
    if (rule.basis_pointers) {
      const codeClaims = rule.row_claims.filter((c) => c !== "locator") as string[];
      if (codeClaims.length === 0) bad.push("basis_pointers need a code row claim (calls, dispatches or reads-switch)");
      const fns = new Set<string>();
      for (const id of rule.basis_pointers) {
        const p = validIds.get(id);
        const row = p ? rows.get(p.row) : undefined;
        if (!p) {
          bad.push(`basis pointer ${id} is not a valid pointer of this build`);
          continue;
        }
        if (!row) {
          bad.push(`basis pointer ${id} is not a row pointer`);
          continue;
        }
        if (p.confidence !== "V") bad.push(`basis pointer ${id} has confidence I`);
        if (!codeClaims.includes(p.claim)) bad.push(`basis pointer ${id} claims ${p.claim}, not a row claim of the rule`);
        else if (!selectorMatches(rule.selector, row, p.claim))
          bad.push(`basis pointer ${id} on ${row.id} is outside the rule's selector`);
        if (p.mechanism !== null && p.mechanism !== rule.id) bad.push(`basis pointer ${id} names mechanism ${p.mechanism}`);
        const first = p.chain[0];
        const fn = chainStart(p);
        if (!first || fn === null || first.confidence !== "V" || !PROVING_VIA.has(first.via))
          bad.push(`basis pointer ${id}: its chain does not leave a named function by a direct or table hop`);
        else fns.add(fn);
      }
      if (fns.size > 1)
        bad.push(`basis pointers leave ${fns.size} functions, not one dispatcher: ${[...fns].sort(compareCodeUnits).join(", ")}`);
      else if (fns.size === 1) dispatcher = [...fns][0];
      // A rule that names its dispatcher (`<Class>.GetResponse dispatches ...`) rests on that function.
      const named = /^(\w+)\.GetResponse dispatches\b/.exec(rule.what)?.[1];
      if (named !== undefined && dispatcher !== undefined && !dispatcher.endsWith(`@${named}.GetResponse`))
        bad.push(`its basis pointers leave ${dispatcher}, not the ${named}.GetResponse its what names`);
    }
    const nativeAnchor = anchors.some((p) => p?.claim === "native-body");
    if (rule.native_body && !nativeAnchor) owed.push("a native-body pointer among its anchors (2.8)");
    if (!rule.native_body && nativeAnchor) bad.push("a native-body anchor on a rule that says native_body false");
    if (rule.native_body) {
      if (rule.domain === "all") bad.push("a native body needs the domain its sweep covered, not all (2.8)");
      else if (rule.domain.build !== ctx.build) owed.push(`a domain measured on build ${ctx.build} (it is of ${rule.domain.build})`);
      if (rule.check?.mode === "sample") bad.push("a native body needs a sweep, not a sample (2.8, 4.2)");
    } else if (rule.domain !== "all") bad.push("a script body's domain is all");
    // Members: open rows the selector matches that carry the row claim the rule asks for and,
    // for a rule resting on a dispatcher, whose chain leaves that dispatcher.
    const viaDispatcher = (p: PointerRecord): boolean =>
      rule.basis_pointers === undefined || (dispatcher !== undefined && chainStart(p) === dispatcher);
    const members = new Set<string>();
    for (const lp of valid) {
      const row = rows.get(lp.p.row);
      if (!row || !usable(lp) || lp.p.mechanism !== rule.id) continue;
      if (!(rule.row_claims as readonly string[]).includes(lp.p.claim) || !viaDispatcher(lp.p)) continue;
      if (!selectorMatches(rule.selector, row, lp.p.claim) || rule.per_row_excluded.includes(row.id)) continue;
      if (proving(lp, row) !== null) members.add(row.id);
    }
    if (rule.row_claims.includes("locator")) {
      for (const row of ctx.rows) {
        if (closed(row) || !GENERIC_CONTROL_KINDS.includes(row.kind) || row.dim !== "ui") continue;
        if (row.locator?.build !== ctx.build || rule.per_row_excluded.includes(row.id)) continue;
        if (selectorMatches(rule.selector, row, "locator")) members.add(row.id);
      }
    }
    if (members.size > rule.cap) bad.push(`serves ${members.size} rows, more than its cap ${rule.cap} (3.2)`);
    for (const vt of rule.value_types) {
      const proof = rule.proofs.find((x) => x.value_type === vt && x.build === ctx.build);
      if (!proof) {
        owed.push(`a live proof for value type ${vt} on build ${ctx.build}`);
        continue;
      }
      if (proof.oracle === ctx.weakOracle) bad.push(`proof of ${vt} has the weak oracle`);
      const live = ctx.liveResults.find(
        (r) => r.test === proof.test && r.verdict === "pass" && r.oracle === proof.oracle && r.evidence === proof.evidence,
      );
      if (!live) bad.push(`proof of ${vt}: no passing live result of ${proof.test} with ${proof.evidence} on build ${ctx.build}`);
      const ev = ctx.evidence(proof.evidence);
      if (!ev.ok) bad.push(`proof of ${vt}: ${ev.message ?? "evidence unresolvable"}`);
    }
    const failed = new Set<string>();
    const c = rule.check;
    if (!c) owed.push(`a sweep or sample on build ${ctx.build}`);
    else if (c.build !== ctx.build) owed.push(`a sweep or sample on build ${ctx.build} (the check is of ${c.build})`);
    else {
      const ev = ctx.evidence(c.evidence);
      if (!ev.ok) bad.push(`check: ${ev.message ?? "evidence unresolvable"}`);
      else if (ev.record?.build !== undefined && ev.record.build !== ctx.build)
        bad.push(`check evidence ${c.evidence} is of build ${String(ev.record.build)}`);
      const failRows = c.failures.map((f) => (typeof f === "string" ? f : f.row));
      if (c.mode === "sample") {
        if (ev.ok && ev.record?.kind !== "pointer-sample") bad.push(`check evidence ${c.evidence} is not a pointer-sample record`);
        if (typeof c.seed !== "number") bad.push("a sample needs its integer seed");
        if (c.n < Math.min(SAMPLE_SIZE, members.size)) bad.push(`sample of ${c.n} is below ${Math.min(SAMPLE_SIZE, members.size)} (4.3)`);
        if (failRows.length > 0) bad.push(`sample has ${failRows.length} failure(s): the group goes back to per-row proof (4.3)`);
      } else {
        if (c.n < members.size) bad.push(`sweep of ${c.n} does not cover the ${members.size} members (4.2)`);
        for (const f of failRows) failed.add(f);
      }
    }
    for (const m of bad) issues.push({ id: `mech:${rule.id}`, message: `mechanism rule ${rule.id}: ${m}` });
    const state: RuleState = bad.length > 0 ? "fails" : owed.length > 0 ? "declared, check owed" : "passes";
    statuses.push({
      id: rule.id,
      ok: state === "passes",
      state,
      ...(state === "declared, check owed" ? { owed } : {}),
      ...(dispatcher !== undefined ? { dispatcher } : {}),
      served: members.size,
      mode: c?.mode,
      n: c?.n,
      failures: c ? c.failures.length : undefined,
      evidence: c?.evidence,
    });
    if (state === "passes") okRules.set(rule.id, { rule, failed, dispatcher });
  }

  // A mechanism pointer of a rule resting on a dispatcher sits in that dispatcher: its chain starts there.
  const dispatcherOf = new Map(statuses.filter((m) => m.dispatcher !== undefined).map((m) => [m.id, m.dispatcher as string]));
  // Checked on every loaded record, so a moved mechanism pointer is named even when another check refused it.
  for (const lp of intake.pointers) {
    if (!lp.p.row.startsWith("mech:")) continue;
    const d = dispatcherOf.get(lp.p.row.slice("mech:".length));
    const start = chainStart(lp.p);
    if (d !== undefined && start !== d)
      issues.push({
        id: lp.p.row,
        message: `${lp.file}:${lp.line}: pointer ${lp.p.id}: chain starts at ${start ?? "(no chain)"}, not its rule's dispatcher ${d}`,
      });
  }

  // Facts per row.
  const facts = new Map<string, RowPointerFacts>();
  const factsOf = (id: string): RowPointerFacts => {
    let f = facts.get(id);
    if (!f) facts.set(id, (f = {}));
    return f;
  };
  let leads = 0;
  let onClosed = 0;
  for (const lp of valid) {
    const { p } = lp;
    if (p.confidence === "I") leads++;
    const row = rows.get(p.row);
    if (!row) continue;
    if (closed(row) && p.claim !== "absent") onClosed++;
    if (p.claim === "raises-dialog" && p.confidence === "V") factsOf(row.id).modal = true;
    if (!usable(lp)) continue;
    if (p.claim === "declares" && declaresFits(p, row))
      factsOf(row.id).t1 ??= `pointer:${p.id} declares@${ctx.build}`;
    if (t2Fits(p, row)) factsOf(row.id).t2 ??= `pointer:${p.id} ${p.claim}@${ctx.build}`;
    const branch = proving(lp, row);
    if (branch === null) continue;
    // The drive link (DEC-124 item 23): a repo chain from a registered tool action to the row.
    if (p.kind === "repo" && (p.claim === "calls" || p.claim === "dispatches"))
      factsOf(row.id).drive ??= { action: p.mcp_action, ref: `${p.id}${branch}` };
    const ok = p.mechanism ? okRules.get(p.mechanism) : undefined;
    const inherits =
      ok !== undefined &&
      (ok.rule.row_claims as readonly string[]).includes(p.claim) &&
      (ok.dispatcher === undefined || chainStart(p) === ok.dispatcher) &&
      selectorMatches(ok.rule.selector, row, p.claim) &&
      !ok.rule.per_row_excluded.includes(row.id) &&
      !ok.failed.has(row.id) &&
      inDomain(ok.rule, row);
    // A switch's effect counts only once its observable was seen in the build's sweep (1.4, 3.3.7):
    // a per-row sighting record of that log line on this build, not a non-null field alone.
    if (p.claim === "reads-switch" && (p.kind !== "exe" || !inherits || sighting(p, row) === null)) continue;
    const path = row.paths.find((x) => x.path === row.chosen_path);
    if (path && (path.status === "candidate" || path.status === "verified")) factsOf(row.id).path ??= `${p.id}${branch}`;
    if (inherits && ok && !perRowReason(row, dialogRows.has(row.id)))
      factsOf(row.id).t5 ??= { proof: "pointer", ref: `${p.id} ${ok.rule.id} ${ok.rule.check?.evidence}${branch}` };
  }
  // Generic GUI controls through their own locator (criterion 4: "accepts input").
  for (const { rule, failed } of okRules.values()) {
    if (!rule.row_claims.includes("locator")) continue;
    for (const row of ctx.rows) {
      if (closed(row) || !GENERIC_CONTROL_KINDS.includes(row.kind) || row.dim !== "ui") continue;
      if (row.locator?.build !== ctx.build || !ctx.guiRowsEnabled.has(row.id)) continue;
      if (!selectorMatches(rule.selector, row, "locator") || rule.per_row_excluded.includes(row.id)) continue;
      if (failed.has(row.id) || !inDomain(rule, row) || perRowReason(row, dialogRows.has(row.id))) continue;
      factsOf(row.id).t5 ??= {
        proof: "mechanism",
        ref: `locator@${ctx.build} ${rule.id} ${rule.check?.evidence}`,
      };
    }
  }

  return {
    build: ctx.build,
    files: intake.files,
    otherBuilds: intake.otherBuilds,
    mechanismsSha256: mech.sha256,
    records: intake.pointers.length + intake.issues.length,
    valid: valid.length,
    leads,
    onClosed,
    issues,
    facts,
    mechanisms: statuses,
    scriptPointers: valid.map((x) => x.p).filter((p): p is ScriptPointer => p.kind === "script"),
    exePointers: valid.map((x) => x.p).filter((p): p is ExePointer => p.kind === "exe"),
  };
}

// ── Anchor checks against the pak and the image (G11 items 2 and 7) ──────────

/** Problems of a script pointer's line in the pak text, or [] when it resolves. */
export function scriptAnchorProblems(p: ScriptPointer, text: string | null): string[] {
  if (text === null) return [`stale: ${p.file.path} is not in the build's paks`];
  const line = splitLines(text)[p.line - 1];
  if (line === undefined) return [`stale: ${p.file.path} has no line ${p.line}`];
  if (lineSha256(line) !== p.text_sha256) return [`stale: ${p.file.path}:${p.line} text hash differs`];
  if (!line.includes(p.symbol)) return [`${p.file.path}:${p.line} does not contain symbol ${p.symbol}`];
  return [];
}

/** How many places in `image` the masked signature matches (`??` matches any byte). */
export function signatureMatches(image: Buffer, signature: string, limit = 2): number {
  const bytes = signature.split(" ").map((b) => (b === "??" ? -1 : parseInt(b, 16)));
  // Anchor on the longest unmasked run so indexOf does the scanning.
  let best = { at: 0, len: 0 };
  for (let i = 0; i < bytes.length; ) {
    if (bytes[i] < 0) {
      i++;
      continue;
    }
    let j = i;
    while (j < bytes.length && bytes[j] >= 0) j++;
    if (j - i > best.len) best = { at: i, len: j - i };
    i = j;
  }
  if (best.len === 0) return limit;
  const needle = Buffer.from(bytes.slice(best.at, best.at + best.len));
  let count = 0;
  for (let k = image.indexOf(needle); k !== -1; k = image.indexOf(needle, k + 1)) {
    const start = k - best.at;
    if (start < 0 || start + bytes.length > image.length) continue;
    if (bytes.every((b, x) => b < 0 || image[start + x] === b) && ++count >= limit) break;
  }
  return count;
}

/** The parts of a PE32+ image the exe checks read: base, sections and the `.pdata` table. */
interface PeImage {
  base: bigint;
  sections: { va: number; vsize: number; raw: number; rsize: number }[];
  pdata: { off: number; count: number } | null;
}

const peCache = new WeakMap<Buffer, PeImage | string>();

/** Parses the PE32+ headers of `img`, or returns why it cannot. */
function parsePe(img: Buffer): PeImage | string {
  const hit = peCache.get(img);
  if (hit !== undefined) return hit;
  let out: PeImage | string;
  try {
    if (img.readUInt16LE(0) !== 0x5a4d) out = "the image has no MZ header";
    else {
      const pe = img.readUInt32LE(0x3c);
      if (img.readUInt32LE(pe) !== 0x4550) out = "the image has no PE signature";
      else {
        const nsec = img.readUInt16LE(pe + 6);
        const optsz = img.readUInt16LE(pe + 20);
        const opt = pe + 24;
        if (img.readUInt16LE(opt) !== 0x20b) out = "the image is not PE32+";
        else {
          const sections = [];
          for (let i = 0; i < nsec; i++) {
            const o = opt + optsz + i * 40;
            sections.push({ vsize: img.readUInt32LE(o + 8), va: img.readUInt32LE(o + 12), rsize: img.readUInt32LE(o + 16), raw: img.readUInt32LE(o + 20) });
          }
          const pe32: PeImage = { base: img.readBigUInt64LE(opt + 24), sections, pdata: null };
          // Data directory 3 (exception table) of a PE32+ optional header.
          if (img.readUInt32LE(opt + 108) > 3) {
            const rva = img.readUInt32LE(opt + 112 + 24);
            const size = img.readUInt32LE(opt + 112 + 28);
            const off = rvaToOff(pe32, rva);
            if (off >= 0 && size >= 12) pe32.pdata = { off, count: Math.floor(size / 12) };
          }
          out = pe32;
        }
      }
    }
  } catch {
    out = "the image's PE headers are truncated";
  }
  peCache.set(img, out);
  return out;
}

/** File offset of an RVA that has bytes in the file, or -1. */
function rvaToOff(pe: PeImage, rva: number): number {
  for (const s of pe.sections) if (rva >= s.va && rva - s.va < s.rsize) return s.raw + (rva - s.va);
  return -1;
}

/** File offset of a virtual address, or -1. */
function vaToOff(pe: PeImage, va: bigint, img: Buffer, len = 1): number {
  const rva = va - pe.base;
  if (rva < 0n || rva > 0xffffffffn) return -1;
  const off = rvaToOff(pe, Number(rva));
  return off >= 0 && off + len <= img.length ? off : -1;
}

/**
 * The function that owns `va` by `.pdata`: the runtime function entry whose range holds it,
 * followed through chained unwind info (UNW_FLAG_CHAININFO) to the primary entry. Null when
 * no entry holds it or a chain cannot be followed.
 */
function owningFunction(pe: PeImage, img: Buffer, va: bigint): bigint | null {
  if (!pe.pdata) return null;
  const rva = Number(va - pe.base);
  let lo = 0;
  let hi = pe.pdata.count - 1;
  let e = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    const o = pe.pdata.off + mid * 12;
    if (img.readUInt32LE(o + 4) <= rva) lo = mid + 1;
    else if (img.readUInt32LE(o) > rva) hi = mid - 1;
    else {
      e = o;
      break;
    }
  }
  if (e < 0) return null;
  let begin = img.readUInt32LE(e);
  let unwind = img.readUInt32LE(e + 8);
  for (let hops = 0; hops < 32; hops++) {
    const u = rvaToOff(pe, unwind);
    if (u < 0 || u + 4 > img.length) return null;
    if (((img[u] >> 3) & 0x4) === 0) return pe.base + BigInt(begin);
    const codes = img[u + 2];
    const c = u + 4 + 2 * ((codes + 1) & ~1);
    if (c + 12 > img.length) return null;
    begin = img.readUInt32LE(c);
    unwind = img.readUInt32LE(c + 8);
  }
  return null;
}

/** Target of a RIP-relative `REX.W <opcode> reg, [rip+disp32]` at `off`, or null when it is not one. */
function ripTarget(img: Buffer, off: number, va: bigint, opcode: number): bigint | null {
  if (off < 0 || off + 7 > img.length) return null;
  if ((img[off] & 0xf8) !== 0x48 || img[off + 1] !== opcode || (img[off + 2] & 0xc7) !== 0x05) return null;
  return va + 7n + BigInt(img.readInt32LE(off + 3));
}

/** Whether the masked signature matches at file offset `start`. */
function signatureAt(image: Buffer, signature: string, start: number): boolean {
  const bytes = signature.split(" ").map((b) => (b === "??" ? -1 : parseInt(b, 16)));
  if (start < 0 || start + bytes.length > image.length) return false;
  return bytes.every((b, x) => b < 0 || image[start + x] === b);
}

/**
 * Problems of an exe pointer against the installed image bytes and their hash (G11 item 7).
 * The record must hold at every field it states: the signature matches once and there,
 * at `ref_site_va` minus `signature_offset`; `string` sits at `string_va` with its terminating
 * zero; the instruction at `ref_site_va` loads `string_va` (`lea`) or loads a pointer slot
 * holding it (`ptr-slot`); `function_va` owns `ref_site_va` by `.pdata`; and the chain ends at
 * the record's anchor (a `dispatches` chain starts there instead: the registration that names
 * the label is its entry, and the chain leads to the handler). A `ref_kind` with no byte check
 * here fails.
 */
export function exeAnchorProblems(p: ExePointer, image: Buffer, imageSha: string): string[] {
  if (p.image.sha256 !== imageSha)
    return [`stale: image ${p.image.sha256.slice(0, 12)} differs from the installed ${imageSha.slice(0, 12)}`];
  const out: string[] = [];
  const n = signatureMatches(image, p.signature);
  if (n !== 1) out.push(`signature matches ${n === 0 ? "nowhere" : "more than once"} in the image`);
  if (p.chain.length > 0) {
    const anchor = pointerAnchor(p);
    if (p.claim === "dispatches") {
      if (p.chain[0].at !== anchor) out.push("the chain's first hop does not start at the record's anchor");
    } else if (p.chain[p.chain.length - 1].to !== anchor) out.push("the chain's last hop does not end at the record's anchor");
  }
  const pe = parsePe(image);
  if (typeof pe === "string") return [...out, pe];
  if (p.image.base !== undefined && BigInt(p.image.base) !== pe.base)
    out.push(`image base ${p.image.base} is not the image's 0x${pe.base.toString(16)}`);
  const ref = BigInt(p.ref_site_va);
  const refOff = vaToOff(pe, ref, image, 7);
  if (refOff < 0) return [...out, `ref_site_va ${p.ref_site_va} has no bytes in the image`];
  if (!signatureAt(image, p.signature, refOff - p.signature_offset))
    out.push(`the signature does not match at ref_site_va ${p.ref_site_va} minus offset ${p.signature_offset}`);
  const strVa = p.string_va !== undefined ? BigInt(p.string_va) : null;
  if (p.string !== undefined || strVa !== null) {
    if (p.string === undefined || strVa === null) out.push("string and string_va must be given together");
    else {
      const want = Buffer.from(`${p.string}\0`, "utf-8");
      const so = vaToOff(pe, strVa, image, want.length);
      if (so < 0 || !image.subarray(so, so + want.length).equals(want))
        out.push(`string_va ${p.string_va} does not hold "${p.string}" with a terminating zero`);
    }
  }
  if (p.ref_kind === "lea" || p.ref_kind === "ptr-slot") {
    if (strVa === null) out.push(`a ${p.ref_kind} record needs string_va`);
    else if (p.ref_kind === "lea") {
      const t = ripTarget(image, refOff, ref, 0x8d);
      if (t === null) out.push(`no RIP-relative lea at ref_site_va ${p.ref_site_va}`);
      else if (t !== strVa) out.push(`the lea at ref_site_va loads 0x${t.toString(16)}, not string_va ${p.string_va}`);
    } else {
      const slot = ripTarget(image, refOff, ref, 0x8b);
      const so = slot === null ? -1 : vaToOff(pe, slot, image, 8);
      if (slot === null) out.push(`no RIP-relative pointer-slot load at ref_site_va ${p.ref_site_va}`);
      else if (so < 0) out.push(`pointer slot 0x${slot.toString(16)} has no bytes in the image`);
      else if (image.readBigUInt64LE(so) !== strVa)
        out.push(`pointer slot 0x${slot.toString(16)} does not hold string_va ${p.string_va}`);
    }
  } else out.push(`ref_kind ${p.ref_kind} has no byte check; the record cannot be verified`);
  const fn = owningFunction(pe, image, ref);
  if (fn === null) out.push(`no .pdata function holds ref_site_va ${p.ref_site_va}`);
  else if (fn !== BigInt(p.function_va))
    out.push(`ref_site_va ${p.ref_site_va} lies in function 0x${fn.toString(16)} by .pdata, not function_va ${p.function_va}`);
  return out;
}

/** Upper bound of a one-sided 95% Clopper-Pearson interval for `k` failures in `n` draws. */
export function upperBound95(k: number, n: number): number | null {
  if (n <= 0) return null;
  if (k >= n) return 1;
  if (k === 0) return 1 - Math.pow(0.05, 1 / n);
  // Largest p with P(X <= k | n, p) >= 0.05, by bisection.
  const cdf = (p: number): number => {
    let term = Math.pow(1 - p, n);
    let sum = term;
    for (let i = 1; i <= k; i++) {
      term *= ((n - i + 1) / i) * (p / (1 - p));
      sum += term;
    }
    return sum;
  };
  let lo = k / n;
  let hi = 1;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (cdf(mid) > 0.05) lo = mid;
    else hi = mid;
  }
  return hi;
}
