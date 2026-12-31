/**
 * L08: container and schema introspection (universes.json `L08`; PLAN probe pack "Container and
 * schema introspection"; docs/v2/design/phase5-w2-spec.md 2.5 and OD-10). Read-only. For each
 * schema class the current build's E10 observation file names (kind schema-class, a script class
 * name the handler accepts), one `wb_container describe target=class:<Name> fields=schema
 * mode=page` walk: a fresh container of that class (BaseContainerTools.CreateContainer, never
 * saved: EMCP_WB_Container.c OpenClass), every page of it, and from the answer
 *
 *   - one `schema-class` line (`{ class }`, E10's module and E10's parent, children_count = the
 *     top-level variables read), and
 *   - one `schema-key` line per top-level variable (`{ class, key }`, the row whose path has no
 *     prefix), quoting its type and default.
 *
 * Nested rows (`a.b`, `a[0].b`) stay in the step's artifact: their class is walked as its own
 * class when E10 names it. A class the handler refuses (INVALID_ARGUMENT: CreateContainer gave no
 * container) is listed in the artifact and the step summary, with no line. A transport failure
 * (LOST, WEDGED, MODAL_OPEN, BUSY, UNREACHABLE, HANDLER_ERROR) stops the battery: no retry.
 *
 * Not emitted, though universes.json lists the kinds for L08: `property` (L06 reads grid rows;
 * a container variable is E10's schema-key form) and `module` (no module container is read here).
 * `resource-class` (OD-10, `wb_meta vars` over one meta per resource type) is not built: the kind
 * is not on L08's universes.json list, ids.ts has no id form for it, and the walker client has no
 * `wb_meta` (common.ts WalkerToolName). Those are the main session's shared-file changes.
 *
 * Steps: the classes grouped by E10 module, in chunks of CHUNK classes, ids `l08-<module>-<nn>`.
 * A stopped run resumes in a new run folder with `--from <the stopped step>`.
 *
 *   npx --no tsx scripts/census/live/L08-schema.ts [--out <plan.json>] [--outline <file>]
 *       [--emit-queue <file>] [--class <Name>]... [--plain-class <Name>]... [--plain-all] [--limits]
 *   npx --no tsx scripts/census/live/L08-schema.ts --really --id <lane> --sandbox <dir>
 *       --run-dir <dir> --build <tag> --module ResourceManager (--only <step> | --from <step>)
 *       [--class <Name>]... [--plain-class <Name>]... [--plain-all] [--limits]
 * `--module` only names the record; each class's lines go to its own E10 module's obs file.
 *
 * `--plain-class <Name>` (repeatable, an E10 class) and `--plain-all` read those classes (or all)
 * without the schema columns: the describe sends the eight plain columns (PLAIN_FIELDS), so the
 * handler walks with schema false and never calls BaseContainer.GetLimits (EMCP_WB_Container.Walk;
 * on Workbench 1.9.0.42 GetLimits raised a '!BadFloat(val)' assertion dialog for
 * AnimSrcJiggleConstraintLinear). The lines are the same but for the widget/limits/enum note; the
 * schema-class line and the step summary say the class was read plain and why. Give the same
 * flags to the dry run, `--emit-queue` and `--really`: titles and plans carry them.
 *
 * A schema read leaves the limits column empty by default: wb_container sends no `limits`, so the
 * handler never calls GetLimits and the walk is safe unattended (DEC-123 item 19). `--limits`
 * opts in (`limits: true` on every schema describe); a class that asserts then needs a hand at
 * the Workbench, so pair it with `--plain-class` for the classes known to do it. Each schema-class
 * line read without limits says so (NO_LIMITS_NOTE).
 *
 * `--class <Name>` (repeatable, an E10 class) walks only the named classes: a re-walk on a project
 * with an extra dependency loaded must not re-read (and so re-file) any other class. The steps are
 * the named classes grouped by module, ids `l08-<module>-class-<nn>` (never a full run's id, so a
 * `--from`/`--only` of a full run is refused). A name that is no E10 class, or a `--plain-class`
 * outside the `--class` set, is a usage error before any plan or call. The run folder normalises
 * as any other (normalise.ts without `--fresh`): the committed lines of every other class are kept,
 * and a named class's re-emitted schema-class line (children_count) replaces its key set (DEC-088).
 * Each `--class` step writes CLASS_WALK_MARKER in the run folder first; normalise.ts refuses
 * `--fresh` over a folder holding it (or a `--class` step record).
 */

import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { compareCodeUnits } from "../../../src/census/canon.js";
import { LIMIT_MAX } from "../../../src/manifest/vocabulary.js";
import { COLUMNS, LIMITS_OFF_WARNING } from "../../../src/tools/wb-container.js";
import type { PlanAction } from "../../live/dry-run.js";
import { REPO_ROOT, toPlaceholders } from "../../live/paths.js";
import {
  EXIT,
  StopBattery,
  isMainModule,
  obsFilePath,
  runWalker,
  type LiveObservation,
  type WalkerDef,
  type WalkerStep,
  type WalkerStepContext,
  type WalkerToolResponse,
} from "./common.js";

export const ENUMERATOR = "L08";
export const SCRIPT = "scripts/census/live/L08-schema.ts";
/** The handler wb_container calls (src/tools/wb-container.ts HANDLER). */
export const HANDLER = "EMCP_WB_Container";
/** Classes per step. */
export const CHUNK = 100;
/** The handler's page cap (EMCP_WB_Container.PAGE_ROWS, vocabulary LIMIT_MAX). */
export const PAGE = LIMIT_MAX;
/** Most pages one class may take: the handler's MAX_ROWS / PAGE. */
export const MAX_PAGES = Math.ceil(20_000 / PAGE);
/** Queue budget per class: wb_container's READ_TIMEOUT_MS (30 s) is the worst single page. */
export const PER_CLASS_MS = 35_000;
/** EMCP_WB_ContainerTarget.IsClassName: a letter or underscore, then letters, digits, underscores. */
export const CLASS_NAME = /^[A-Za-z_][A-Za-z0-9_]{0,127}$/;
/** Codes that mean the Workbench, not the class, failed: the battery stops. */
export const STOP_CODES: readonly string[] = [
  "LOST",
  "WEDGED",
  "MODAL_OPEN",
  "BUSY",
  "UNREACHABLE",
  "HANDLER_ERROR",
];
export const QUOTE_MAX = 200;

// ── Plain reads: no schema columns, so no GetLimits call ─────────────────────

/**
 * The fields of a plain describe: wb_container's eight row columns (the handler's COLUMN_NAMES).
 * Not the tool's default (FIELDS_DEFAULT "name,type,value" drops path and default, which the
 * lines need); with no schema token the tool sends no `fields`, so the handler walks with schema
 * false (EMCP_WB_Container.Walk: no GetUIWidget, LimitsText or EnumPairs).
 */
export const PLAIN_FIELDS = COLUMNS.join(",");
/** Why a class named by `--plain-class` is read plain. */
export const PLAIN_NAMED_WHY = "GetLimits asserts on this build";
/** Why a class is read plain under `--plain-all` alone. */
export const PLAIN_ALL_WHY = "--plain-all given";

/** The note a schema read without `--limits` carries on its schema-class line. */
export const NO_LIMITS_NOTE =
  "limits column not read (no --limits): GetLimits can raise assertion dialogs on Workbench 1.9.0.42";

/** The classes read without the schema columns, and whether the schema reads ask for limits. */
export interface PlainSel {
  all: boolean;
  classes: ReadonlySet<string>;
  /** `--limits`: the schema reads send `limits: true` (GetLimits). Default false. */
  limits?: boolean;
}
export const NO_PLAIN: PlainSel = { all: false, classes: new Set() };

/** Why `className` is read plain, or undefined when it is read with the schema columns. */
export function plainWhy(sel: PlainSel, className: string): string | undefined {
  if (sel.classes.has(className)) return PLAIN_NAMED_WHY;
  return sel.all ? PLAIN_ALL_WHY : undefined;
}

/** The note a plain class carries on its schema-class line and in the step artifact. */
export function plainNote(why: string): string {
  return `read without schema columns (fields ${PLAIN_FIELDS}; no widget, limits or enum read): ${why}`;
}

/**
 * L08's own options out of `argv`: every `--plain-class <Name>` / `--plain-class=<Name>`,
 * `--plain-all`, `--limits` and `--class <Name>` / `--class=<Name>` (`select`: the classes walked;
 * empty walks all), and the rest for runWalker. A missing or unacceptable class name is a usage
 * error, as is a `--plain-class` outside a non-empty `--class` set (it would never be read).
 */
export function splitPlainArgs(
  argv: readonly string[],
): { plain: PlainSel; select: ReadonlySet<string>; rest: string[] } | string {
  const classes = new Set<string>();
  const select = new Set<string>();
  let all = false;
  let limits = false;
  const rest: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--plain-all") {
      all = true;
      continue;
    }
    if (a === "--limits") {
      limits = true;
      continue;
    }
    const opt = ["--plain-class", "--class"].find((o) => a === o || a.startsWith(`${o}=`));
    if (opt === undefined) {
      rest.push(a);
      continue;
    }
    let name: string | undefined;
    if (a === opt) {
      name = argv[++i];
      if (name === undefined || name.startsWith("--")) return `Option ${opt} needs a value`;
    } else name = a.slice(opt.length + 1);
    if (!CLASS_NAME.test(name)) return `${opt} ${name} is not a class name the handler accepts`;
    (opt === "--class" ? select : classes).add(name);
  }
  if (select.size) {
    const outside = [...classes].filter((n) => !select.has(n));
    if (outside.length) return `--plain-class names a class --class does not walk: ${outside.join(", ")}`;
  }
  return { plain: { all, classes, ...(limits ? { limits } : {}) }, select, rest };
}

/**
 * The classes `select` names, in E10 order, or the names that are no E10 class. An empty `select`
 * is every class.
 */
export function selectClasses(
  classes: readonly SchemaClass[],
  select: ReadonlySet<string>,
): SchemaClass[] | string {
  if (!select.size) return [...classes];
  const known = new Set(classes.map((c) => c.class));
  const missing = [...select].filter((n) => !known.has(n));
  if (missing.length) return `--class names no E10 schema class of the current build: ${missing.join(", ")}`;
  return classes.filter((c) => select.has(c.class));
}

// ── Input: the schema classes of E10 ─────────────────────────────────────────

export interface ParentKey {
  dim: string;
  kind: string;
  module: string;
  key: Record<string, unknown>;
}

export interface SchemaClass {
  class: string;
  module: string;
  /** E10's parent of the class row (a file-type row); L08 claims the same parent. */
  parent_key: ParentKey | null;
}

/**
 * The schema classes of one E10 observation file's text: schema-class rows whose class is a name
 * the handler accepts, one per class (the first line wins), sorted by module then class.
 */
export function schemaClassesOf(text: string): { classes: SchemaClass[]; skipped: string[] } {
  const seen = new Map<string, SchemaClass>();
  const skipped: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim() || line.includes('"$header"')) continue;
    const o = JSON.parse(line) as {
      kind?: string;
      module?: string;
      key?: { class?: unknown };
      parent_key?: ParentKey | null;
    };
    if (o.kind !== "schema-class" || typeof o.key?.class !== "string") continue;
    const name = o.key.class;
    if (!CLASS_NAME.test(name)) {
      skipped.push(name);
      continue;
    }
    if (seen.has(name)) continue;
    seen.set(name, { class: name, module: String(o.module), parent_key: o.parent_key ?? null });
  }
  const classes = [...seen.values()].sort(
    (a, b) => compareCodeUnits(a.module, b.module) || compareCodeUnits(a.class, b.class),
  );
  return { classes, skipped: skipped.sort(compareCodeUnits) };
}

/** The current build's tag and its E10 observation file's classes. */
export function loadE10(root: string = REPO_ROOT): {
  tag: string;
  classes: SchemaClass[];
  skipped: string[];
} {
  const tag = (
    JSON.parse(readFileSync(join(root, "data", "census", "current-build.json"), "utf-8")) as {
      tag: string;
    }
  ).tag;
  const text = readFileSync(join(root, "data", "census", "observations", "E10", `${tag}.jsonl`), "utf-8");
  return { tag, ...schemaClassesOf(text) };
}

export interface Chunk {
  id: string;
  module: string;
  classes: SchemaClass[];
  /** Set when the classes were named by `--class` (ids `l08-<module>-class-<nn>`). */
  selected?: true;
}

/**
 * Classes grouped by module, in chunks of `size`, ids `l08-<module>-<nn>` (nn from 01);
 * `selected` (a `--class` walk): ids `l08-<module>-class-<nn>`.
 */
export function chunksOf(classes: readonly SchemaClass[], size: number = CHUNK, selected = false): Chunk[] {
  const byModule = new Map<string, SchemaClass[]>();
  for (const c of classes) byModule.set(c.module, [...(byModule.get(c.module) ?? []), c]);
  const out: Chunk[] = [];
  for (const module of [...byModule.keys()].sort(compareCodeUnits)) {
    const list = byModule.get(module)!;
    const width = Math.max(2, String(Math.ceil(list.length / size)).length);
    for (let i = 0; i * size < list.length; i++)
      out.push({
        id: `l08-${module}-${selected ? "class-" : ""}${String(i + 1).padStart(width, "0")}`,
        module,
        classes: list.slice(i * size, (i + 1) * size),
        ...(selected ? { selected: true as const } : {}),
      });
  }
  return out;
}

// ── The walk of one class ────────────────────────────────────────────────────

/** One describe row with the schema columns (wb_container rowsToObjects, SCHEMA_COLUMNS). */
export interface SchemaRow {
  path: string;
  name: string;
  type: string;
  default?: string;
  set?: string;
  setDirectly?: string;
  objectClass?: string;
  value?: string;
  widget?: string;
  limits?: string;
  enumValues?: string;
}

export interface ClassWalk {
  class: string;
  module: string;
  ok: boolean;
  /** The refusal's code and message when not ok. */
  code?: string;
  message?: string;
  rootClass?: string;
  total?: number;
  capped?: boolean;
  pages?: number;
  rows?: SchemaRow[];
  warnings?: string[];
  /** Set when the class was read without the schema columns: the plainNote. */
  plain?: string;
  /** Set when the class was read with the schema columns but without limits: NO_LIMITS_NOTE. */
  noLimits?: string;
}

/**
 * The describe request of one page; `plain` asks for the eight plain columns, no schema walk;
 * `limits` (schema reads only) asks the handler for GetLimits.
 */
export function describeArgs(
  className: string,
  cursor?: string,
  plain = false,
  limits = false,
): Record<string, unknown> {
  return {
    action: "describe",
    target: `class:${className}`,
    mode: "page",
    limit: PAGE,
    fields: plain ? PLAIN_FIELDS : "schema",
    ...(!plain && limits ? { limits: true } : {}),
    ...(cursor ? { cursor } : {}),
  };
}

type ToolFn = (args: Record<string, unknown>) => Promise<WalkerToolResponse>;

function asRows(v: unknown): SchemaRow[] {
  return Array.isArray(v)
    ? v.filter((r): r is SchemaRow => !!r && typeof r === "object" && typeof (r as SchemaRow).path === "string")
    : [];
}

/**
 * Every page of one class's describe walk through `tool` (wb_container). A refusal answers
 * `ok: false` with the code; a code in STOP_CODES throws StopBattery. A page answer whose total
 * changed (STALE_CURSOR) is a refusal of that class. `plainWhy` set: every page is a plain read.
 * `limits`: a schema read asks for GetLimits; without it the class carries NO_LIMITS_NOTE and the
 * tool's own limits warning is not repeated per class.
 */
export async function walkClass(
  c: SchemaClass,
  tool: ToolFn,
  plainWhy?: string,
  limits = false,
): Promise<ClassWalk> {
  const isPlain = plainWhy !== undefined;
  const plain = {
    ...(isPlain ? { plain: plainNote(plainWhy) } : {}),
    ...(!isPlain && !limits ? { noLimits: NO_LIMITS_NOTE } : {}),
  };
  const rows: SchemaRow[] = [];
  const warnings: string[] = [];
  let cursor: string | undefined;
  let rootClass = "";
  let total = 0;
  let capped = false;
  let pages = 0;
  for (;;) {
    const r = await tool(describeArgs(c.class, cursor, isPlain, limits));
    pages++;
    if (!r.ok) {
      const code = String(r.code ?? "UNKNOWN");
      if (STOP_CODES.includes(code))
        throw new StopBattery("stopped", `class:${c.class}: ${code}: ${r.message ?? "no message"}`);
      return { class: c.class, module: c.module, ok: false, code, message: String(r.message ?? ""), pages, ...plain };
    }
    for (const w of r.warnings ?? [])
      if (w !== LIMITS_OFF_WARNING && !warnings.includes(w)) warnings.push(w);
    const rb = (r.readback ?? {}) as Record<string, unknown>;
    rootClass = String(rb.rootClass ?? "");
    total = Number(rb.total ?? 0);
    capped = rb.capped === true;
    rows.push(...asRows(rb.rows));
    const next = typeof rb.nextCursor === "string" && rb.nextCursor ? rb.nextCursor : undefined;
    if (!next) break;
    if (pages >= MAX_PAGES) {
      warnings.push(`stopped after ${MAX_PAGES} pages with a cursor still open`);
      break;
    }
    cursor = next;
  }
  return {
    class: c.class,
    module: c.module,
    ok: true,
    rootClass,
    total,
    capped,
    pages,
    rows,
    ...(warnings.length ? { warnings } : {}),
    ...plain,
  };
}

// ── Lines ─────────────────────────────────────────────────────────────────────

/** A row of the top level: its path is its own name (EMCP_WB_Container.Walk, prefix ""). */
export function isTopLevel(r: SchemaRow): boolean {
  return r.path === r.name && !/[.[\]]/.test(r.path);
}

const fragment = (s: string): string => encodeURIComponent(s);

function clip(s: string): string {
  const one = s.replace(/\s+/g, " ").trim();
  return one.length > QUOTE_MAX ? one.slice(0, QUOTE_MAX) : one;
}

/** `<type> <name>[ = <default>]`, one line, at most QUOTE_MAX characters. */
export function keyQuote(r: SchemaRow): string {
  const d = r.default ?? "";
  return clip(`${r.type} ${r.name}${d !== "" ? ` = ${d}` : ""}`);
}

/**
 * The lines of one walked class: its schema-class line and one schema-key line per top-level
 * variable (first row of a name wins). `sha` is the step artifact's digest.
 */
export function buildLines(w: ClassWalk, parent: ParentKey | null, sha: string): LiveObservation[] {
  if (!w.ok) return [];
  const base = `artifact:${sha}#class/${fragment(w.class)}`;
  const classKey = { dim: "schema", kind: "schema-class", module: w.module, key: { class: w.class } };
  const seen = new Set<string>();
  const children: LiveObservation[] = [];
  let unnamed = 0;
  for (const r of w.rows ?? []) {
    // The engine answers some variables with an empty name (seen on 1.9.0.42, e.g. FilmGrainEffect):
    // no key can name them, so they are counted on the class line instead of filed.
    if (isTopLevel(r) && !r.name) unnamed++;
    if (!isTopLevel(r) || !r.name || seen.has(r.name)) continue;
    seen.add(r.name);
    const extra: string[] = [];
    if (r.widget || r.limits || r.enumValues)
      extra.push(
        clip(
          `schema columns: widget ${r.widget || "-"}; limits ${r.limits || "-"}; enum ${r.enumValues || "-"}`,
        ),
      );
    children.push({
      dim: "schema",
      kind: "schema-key",
      module: w.module,
      key: { class: w.class, key: r.name },
      parent_key: classKey,
      origin: "vanilla",
      label: r.name,
      observed_state: {},
      quote: keyQuote(r),
      ref: `${base}/var/${fragment(r.name)}`,
      confidence: "high",
      ...(extra.length ? { unverified: extra } : {}),
    } as unknown as LiveObservation);
  }
  const un: string[] = [];
  if (w.plain) un.push(clip(w.plain));
  if (w.noLimits) un.push(clip(w.noLimits));
  if (unnamed) un.push(`${unnamed} variable(s) answered with an empty name: no schema-key line`);
  if (w.rootClass && w.rootClass !== w.class)
    un.push(`the handler answered rootClass ${w.rootClass} for class:${w.class}`);
  if (w.capped) un.push("the walk stopped at the handler's MAX_ROWS (capped)");
  for (const x of w.warnings ?? []) un.push(clip(x));
  const head = {
    dim: "schema",
    kind: "schema-class",
    module: w.module,
    key: { class: w.class },
    parent_key: parent,
    origin: "vanilla",
    label: w.class,
    observed_state: {},
    children_count: children.length,
    quote: clip(`class:${w.class} rootClass ${w.rootClass ?? ""}, ${w.total ?? 0} rows, ${children.length} top-level`),
    ref: base,
    confidence: "high",
    ...(un.length ? { unverified: un } : {}),
  } as unknown as LiveObservation;
  return [head, ...children];
}

// ── Steps ─────────────────────────────────────────────────────────────────────

export function artifactPath(runDir: string, stepId: string): string {
  return join(runDir, `${stepId}.schema.json`);
}

function plannedCall(className: string, plain: PlainSel): PlanAction {
  const why = plainWhy(plain, className);
  return {
    kind: "net-call",
    target: HANDLER,
    params: describeArgs(className, undefined, why !== undefined, plain.limits === true),
    note:
      "read-only: wb_container describe of a fresh, never-saved container of the class (later pages by cursor)" +
      (why !== undefined
        ? `; ${plainNote(why)}`
        : plain.limits === true
          ? "; limits read (--limits): GetLimits can raise assertion dialogs on 1.9.0.42"
          : "; limits not read (no --limits)"),
  } as PlanAction;
}

/**
 * The step title's read form: `fields=schema` (with ` limits=true` under `--limits`), or how many
 * of its classes are read plain.
 */
function fieldsLabel(ch: Chunk, plain: PlainSel): string {
  const n = ch.classes.filter((c) => plainWhy(plain, c.class) !== undefined).length;
  const schema = plain.limits === true ? "fields=schema limits=true" : "fields=schema";
  if (n === 0) return schema;
  if (n === ch.classes.length) return "plain fields (no schema columns)";
  return `${schema}, ${n} plain (no schema columns)`;
}

export function buildSteps(chunks: readonly Chunk[], tag: string, plain: PlainSel = NO_PLAIN): WalkerStep[] {
  return chunks.map((ch) => ({
    id: ch.id,
    title: `${ch.module}: wb_container describe class:<Name> ${fieldsLabel(ch, plain)} over ${ch.classes.length} E10 class(es)${ch.selected ? " named by --class" : ""} (${ch.classes[0].class} .. ${ch.classes[ch.classes.length - 1].class})`,
    risk: "read-only",
    timeout_ms: ch.classes.length * PER_CLASS_MS + 30_000,
    expected: "each class answers its variables (a schema-class line and its schema-key lines) or a refusal (no container of that class)",
    kill_criterion:
      "any new window, any dialog, a transport error (LOST, WEDGED, MODAL_OPEN, BUSY, UNREACHABLE, HANDLER_ERROR): stop, no retry",
    side_effects: [
      "none in the project: CreateContainer makes an in-memory container that is never saved",
      "a class over 200 rows: wb_container writes one dump under <artifacts>/container/",
    ],
    rollback: "none (reads)",
    plan: () => ch.classes.map((c) => plannedCall(c.class, plain)),
    run: (ctx) => runChunk(ctx, ch, tag, plain),
  }));
}

async function runChunk(
  ctx: WalkerStepContext,
  ch: Chunk,
  tag: string,
  plain: PlainSel,
): Promise<{ status: "pass" | "observed"; summary: string; artifacts: Array<{ path: string; sha256: string }> }> {
  const runDir = ctx.opts.runDir;
  const walks: ClassWalk[] = [];
  const art = artifactPath(runDir, ch.id);
  const write = (stop?: string): string => {
    mkdirSync(dirname(art), { recursive: true });
    const record = { enumerator: ENUMERATOR, step: ch.id, module: ch.module, build: tag, ...(stop ? { stop } : {}), classes: walks };
    writeFileSync(art, toPlaceholders(JSON.stringify(record, null, 1) + "\n", ctx.opts.ph), "utf-8");
    return createHash("sha256").update(readFileSync(art)).digest("hex");
  };
  const tool: ToolFn = (args) => ctx.tool("wb_container", args);
  if (ch.selected) writeClassWalkMarker(runDir, ch);
  for (const c of ch.classes) {
    try {
      walks.push(await walkClass(c, tool, plainWhy(plain, c.class), plain.limits === true));
    } catch (e) {
      // Keep what was read: the artifact names the class in flight.
      write(`class:${c.class}: ${e instanceof Error ? e.message : String(e)}`);
      throw e;
    }
  }
  const sha = write();
  const parents = new Map(ch.classes.map((c) => [c.class, c.parent_key]));
  const lines = walks.flatMap((w) => buildLines(w, parents.get(w.class) ?? null, sha));
  if (lines.length) ctx.emit(lines, obsFilePath(runDir, ENUMERATOR, ch.module, {}));
  const refused = walks.filter((w) => !w.ok);
  const keys = lines.filter((l) => l.kind === "schema-key").length;
  const codes = [...new Set(refused.map((w) => w.code))].join(", ");
  const plainNames = walks.filter((w) => w.plain).map((w) => w.class);
  const plainText = plainNames.length
    ? `; ${plainNames.length} read without schema columns (${plainNames.length <= 5 ? plainNames.join(", ") : `${plainNames.slice(0, 5).join(", ")} ..`}): ${[...new Set(walks.filter((w) => w.plain).map((w) => plainWhy(plain, w.class)))].join("; ")}`
    : "";
  return {
    status: refused.length ? "observed" : "pass",
    summary: `${ch.module}: ${walks.length - refused.length} of ${walks.length} class(es) walked, ${keys} schema-key line(s); ${refused.length} refused${refused.length ? ` (${codes})` : ""}${plainText}`,
    artifacts: [{ path: art, sha256: sha }],
  };
}

/**
 * The marker a `--class` step writes in its run folder before its first call: the folder holds a
 * partial walk, so normalise.ts refuses `--fresh` over it (a fresh merge would drop every class
 * the walk did not name).
 */
export const CLASS_WALK_MARKER = "L08-class-walk.json";

/** A `--class` step's walker record name (`l08-<module>-class-<nn>.json`). */
const CLASS_STEP_RECORD = /^l08-.+-class-\d+\.json$/;

/**
 * Whether `dir` (recursively) holds a `--class` walk: the marker, or a `--class` step's walker
 * record (a run folder written before the marker existed).
 */
export function holdsClassWalk(dir: string): boolean {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      if (holdsClassWalk(p)) return true;
    } else if (name === CLASS_WALK_MARKER || CLASS_STEP_RECORD.test(name)) return true;
  }
  return false;
}

function writeClassWalkMarker(runDir: string, ch: Chunk): void {
  mkdirSync(runDir, { recursive: true });
  writeFileSync(
    join(runDir, CLASS_WALK_MARKER),
    JSON.stringify({ enumerator: ENUMERATOR, class_walk: true, step: ch.id, classes: ch.classes.map((c) => c.class) }, null, 1) + "\n",
    "utf-8",
  );
}

/** The empty `--class` selection: every E10 class is walked. */
export const ALL_CLASSES: ReadonlySet<string> = new Set();

/** The steps over the current build's E10 classes, or over those `select` names (`--class`). */
export function realSteps(plain: PlainSel = NO_PLAIN, select: ReadonlySet<string> = ALL_CLASSES): WalkerStep[] {
  const { tag, classes } = loadE10();
  const picked = selectClasses(classes, select);
  // main checks the names first; a caller that did not gets the same refusal as an exception.
  if (typeof picked === "string") throw new Error(picked);
  return buildSteps(chunksOf(picked, CHUNK, select.size > 0), tag, plain);
}

/**
 * The walker definition; `plain` names the classes read without the schema columns, `select` the
 * only classes walked (`--class`; empty: all).
 */
export function makeDef(plain: PlainSel = NO_PLAIN, select: ReadonlySet<string> = ALL_CLASSES): WalkerDef {
  return {
    enumerator: ENUMERATOR,
    script: SCRIPT,
    session: "F2-L08",
    defaultModule: "ResourceManager",
    steps: () => realSteps(plain, select),
  };
}

export const def: WalkerDef = makeDef();

/** The CLI: L08's plain options out, the rest to runWalker with one definition for plan, queue and run. */
export async function main(argv: readonly string[], say: (l: string) => void = (l) => console.log(l)): Promise<number> {
  const split = splitPlainArgs(argv);
  if (typeof split === "string") {
    say(split);
    return EXIT.usage;
  }
  const e10 = loadE10().classes;
  const known = new Set(e10.map((c) => c.class));
  const missing = [...split.plain.classes].filter((n) => !known.has(n));
  if (missing.length) {
    say(`--plain-class names no E10 schema class of the current build: ${missing.join(", ")}`);
    return EXIT.usage;
  }
  const picked = selectClasses(e10, split.select);
  if (typeof picked === "string") {
    say(picked);
    return EXIT.usage;
  }
  return runWalker(makeDef(split.plain, split.select), split.rest, { out: say });
}

if (isMainModule(import.meta.url)) main(process.argv.slice(2)).then((c) => process.exit(c));
