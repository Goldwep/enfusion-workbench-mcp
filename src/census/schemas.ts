/**
 * zod schemas for every census record (main ruling 1: zod is the validator;
 * `data/census/schema/*.schema.json` is the published contract, kept equal by
 * `tests/census/schema-parity.test.ts`).
 *
 * Observation lines are strict: a field that is not listed here (`tier`,
 * `disposition`, `mcp`, `enumerator`, ...) makes the line invalid, so an
 * enumerator cannot claim anything that only state may say (plan 4.1).
 */
import { z } from "zod";
import {
  BRANCHES,
  CONFIDENCES,
  DIMS,
  DISPOSITION_KINDS,
  ENUMERATOR_ID_PATTERN,
  EVIDENCE_ID_PATTERN,
  KINDS,
  MCP_ROLES,
  MODALS,
  MODULES,
  ORACLES,
  ORIGIN_PATTERN,
  PATCH_OPS,
  PATCH_WRITERS,
  PATH_KINDS,
  PATH_STATUSES,
  PROBE_ID_PATTERN,
  PROBE_OPS,
  RECON_COVERAGES,
  RISKS,
  WHAT_SOURCES,
  SHARDS,
  STATUSES,
  TARGET_SOURCES,
  TEST_KINDS,
  TIER_PROOFS,
  TIERS,
  VERDICTS,
  POINTER_CLAIMS,
} from "./vocab.js";

const nonEmpty = z.string().min(1);

// ── Shared pieces ─────────────────────────────────────────────────────────────

/**
 * Identity components of an observation (plan 4.4). Which fields a kind needs
 * is checked by `deriveId` in `ids.ts`; this schema only closes the set.
 */
export const keySchema = z
  .object({
    class: nonEmpty.optional(),
    method: nonEmpty.optional(),
    arity: z.number().int().min(0).optional(),
    member: nonEmpty.optional(),
    attr: nonEmpty.optional(),
    button: nonEmpty.optional(),
    cli: nonEmpty.optional(),
    native: nonEmpty.optional(),
    handler: nonEmpty.optional(),
    req: nonEmpty.optional(),
    resp: nonEmpty.optional(),
    switch: nonEmpty.optional(),
    path: z.array(nonEmpty).min(1).optional(),
    object_name: nonEmpty.optional(),
    ext: nonEmpty.optional(),
    section: nonEmpty.optional(),
    key: nonEmpty.optional(),
    tool: nonEmpty.optional(),
    action: nonEmpty.optional(),
    name: nonEmpty.optional(),
  })
  .strict();
export type ObservationKey = z.infer<typeof keySchema>;

/** Reference to another row by identity, resolved to an id by `build.ts`. */
export const parentKeySchema = z
  .object({
    dim: z.enum(DIMS),
    kind: z.enum(KINDS),
    module: z.enum(MODULES),
    key: keySchema,
  })
  .strict();
export type ParentKey = z.infer<typeof parentKeySchema>;

/** One combination of the declared state matrix (plan 4.3 `observed_states[]`). */
export const observedStateSchema = z
  .object({
    mode: z.enum(["edit", "play", "prefab-edit"]).optional(),
    selection: z
      .enum(["none", "entity", "prefab-instance", "shape", "terrain", "layer", "folder", "multi"])
      .optional(),
    resource_type: nonEmpty.optional(),
    world_type: z.enum(["with-terrain", "without-terrain"]).optional(),
    script_debug: z.enum(["on", "off"]).optional(),
  })
  .strict();
export type ObservedState = z.infer<typeof observedStateSchema>;

export const locatorSchema = z
  .object({
    automationId: nonEmpty.optional(),
    controlType: nonEmpty.optional(),
    windowClass: nonEmpty.optional(),
    menuPath: z.array(nonEmpty).min(1).optional(),
    /**
     * DEC-078: zero-based index, in document order, among the elements of the walked tree that
     * match the locator's other fields (automationId and controlType), emitted by the walker only
     * when more than one matches.
     */
    ordinal: z.number().int().min(0).optional(),
    /** DEC-078: labels from the element named by automationId (a property grid) down to the item. */
    itemPath: z.array(nonEmpty).min(1).optional(),
    /**
     * DEC-084 option B (DEC-088): the element's own UIA name in the walk, written only when the
     * row's label was folded from a sibling Text. A locator check compares the live name with
     * this, not with the folded label (it may be empty: the walk saw no name).
     */
    uiaName: z.string().optional(),
  })
  .strict();

// ── Observations ──────────────────────────────────────────────────────────────

/** First line of every observation file. */
export const observationHeaderSchema = z
  .object({
    $header: z.literal(1),
    enumerator: z.string().regex(ENUMERATOR_ID_PATTERN),
    build: nonEmpty,
    generator: nonEmpty,
    provisional: z.boolean(),
    row_count: z.number().int().min(0),
    branch: z.enum(BRANCHES).optional(),
    ui_language: nonEmpty.optional(),
    inputs: z
      .array(z.object({ path: nonEmpty, sha256: z.string().regex(/^[0-9a-f]{64}$/) }).strict())
      .optional(),
  })
  .strict();
export type ObservationHeader = z.infer<typeof observationHeaderSchema>;

/** One observation line (every line after the header). */
export const observationSchema = z
  .object({
    id: nonEmpty.optional(),
    dim: z.enum(DIMS),
    kind: z.enum(KINDS),
    module: z.enum(MODULES),
    key: keySchema,
    parent_key: parentKeySchema.nullable().optional(),
    label: nonEmpty.optional(),
    label_raw: nonEmpty.optional(),
    object_name: nonEmpty.optional(),
    class_name: nonEmpty.optional(),
    signature: nonEmpty.optional(),
    shortcut_default: nonEmpty.optional(),
    what: nonEmpty.optional(),
    risk_hint: z.enum(RISKS).optional(),
    risk_open_hint: z.enum(RISKS).optional(),
    risk_commit_hint: z.enum(RISKS).optional(),
    origin: z.string().regex(ORIGIN_PATTERN),
    aggregate: z.boolean().optional(),
    ref: nonEmpty,
    quote: nonEmpty.optional(),
    confidence: z.enum(CONFIDENCES),
    children_count: z.number().int().min(0).optional(),
    observed_state: observedStateSchema.optional(),
    locator: locatorSchema.optional(),
    modal: z.enum(MODALS).optional(),
    paths_proposed: z
      .array(z.object({ path: z.enum(PATH_KINDS), reason: nonEmpty.optional() }).strict())
      .optional(),
    covers_proposed: z.array(nonEmpty).optional(),
    control_type: nonEmpty.optional(),
    dismissed_by: nonEmpty.optional(),
    unverified: z.array(nonEmpty).optional(),
    recon_coverage: z.enum(RECON_COVERAGES).optional(),
  })
  .strict();
export type Observation = z.infer<typeof observationSchema>;

// ── Ledger rows ───────────────────────────────────────────────────────────────

export const sourceSchema = z
  .object({
    enumerator: z.string().regex(ENUMERATOR_ID_PATTERN),
    build: nonEmpty,
    ref: nonEmpty,
    quote: nonEmpty.optional(),
    confidence: z.enum(CONFIDENCES),
    observed_state: observedStateSchema.optional(),
  })
  .strict();
export type Source = z.infer<typeof sourceSchema>;

export const rowPathSchema = z
  .object({
    path: z.enum(PATH_KINDS),
    status: z.enum(PATH_STATUSES),
    evidence: z.string().regex(EVIDENCE_ID_PATTERN).optional(),
    reason: nonEmpty.optional(),
  })
  .strict();
export type RowPath = z.infer<typeof rowPathSchema>;

export const dispositionSchema = z
  .object({
    kind: z.enum(DISPOSITION_KINDS),
    ref: nonEmpty.optional(),
    why: nonEmpty,
    evidence: z.string().regex(EVIDENCE_ID_PATTERN),
  })
  .strict();
export type Disposition = z.infer<typeof dispositionSchema>;

export const mcpLinkSchema = z
  .object({
    action: z.string().regex(/^mcp:action\/[a-z0-9_]+\.[A-Za-z0-9_-]+$/),
    role: z.enum(MCP_ROLES),
  })
  .strict();
export type McpLink = z.infer<typeof mcpLinkSchema>;

export const testRefSchema = z
  .object({
    id: nonEmpty,
    file: nonEmpty,
    kind: z.enum(TEST_KINDS),
  })
  .strict();
export type TestRef = z.infer<typeof testRefSchema>;

export const unverifiedSchema = z
  .object({
    claim: nonEmpty,
    cleared_by: z.string().regex(EVIDENCE_ID_PATTERN).optional(),
  })
  .strict();

export const tierEvidenceSchema = z
  .object({
    tier: z.enum(TIERS),
    /** Set when the rung was proven through code, not by a source or a live run (PROOF-RULES.md 3.3). */
    proof: z.enum(TIER_PROOFS).optional(),
    ref: nonEmpty,
  })
  .strict();

/** One derived ledger row (plan 4.3). Written only by `build.ts`. */
export const rowSchema = z
  .object({
    id: nonEmpty,
    shard: z.enum(SHARDS),
    dim: z.enum(DIMS),
    kind: z.enum(KINDS),
    module: z.enum(MODULES),
    parent: nonEmpty.nullable().optional(),
    label: nonEmpty.optional(),
    label_raw: nonEmpty.optional(),
    object_name: nonEmpty.optional(),
    class_name: nonEmpty.optional(),
    signature: nonEmpty.optional(),
    shortcut_default: nonEmpty.optional(),
    what: nonEmpty.optional(),
    /** Where `what` came from: an observation, or the ledger's synthesis from kind, label and parent (DEC-056 ruling 6). */
    what_source: z.enum(WHAT_SOURCES).optional(),
    risk: z.enum(RISKS).optional(),
    risk_open: z.enum(RISKS).optional(),
    risk_commit: z.enum(RISKS).optional(),
    risk_floor: nonEmpty.optional(),
    risk_confirmed: z.boolean(),
    origin: z.string().regex(ORIGIN_PATTERN),
    aggregate: z.boolean(),
    provisional: z.boolean(),
    recon_coverage: z.enum(RECON_COVERAGES).optional(),
    sources: z.array(sourceSchema).min(1),
    build: z.object({ first_seen: nonEmpty, last_seen: nonEmpty }).strict(),
    children_enumerated: z.union([z.literal(true), z.literal(false), z.literal("n/a")]),
    children_count: z.number().int().min(0).optional(),
    observed_states: z.array(observedStateSchema),
    status: z.enum(STATUSES),
    deferred_reason: nonEmpty.optional(),
    paths: z.array(rowPathSchema),
    locator: locatorSchema.extend({ build: nonEmpty }).strict().optional(),
    modal: z.enum(MODALS).optional(),
    tier: z.enum(TIERS),
    target_tier: z.enum(TIERS),
    target_tier_source: z.enum(TARGET_SOURCES),
    tier_evidence: z.array(tierEvidenceSchema),
    weak_only: z.boolean(),
    disposition: dispositionSchema.optional(),
    owner_signoff: z.string().regex(EVIDENCE_ID_PATTERN).optional(),
    chosen_path: z.enum(PATH_KINDS).optional(),
    mcp: z.array(mcpLinkSchema),
    mcp_proposed: z.array(nonEmpty),
    tests: z.array(testRefSchema),
    work_item: nonEmpty.optional(),
    unverified: z.array(unverifiedSchema),
    notes: nonEmpty.optional(),
  })
  .strict();
export type Row = z.infer<typeof rowSchema>;

/** Field order of a serialised ledger row: the `properties` order of `row.schema.json`. */
export const ROW_FIELD_ORDER: readonly string[] = Object.keys(rowSchema.shape);

// ── State patches ─────────────────────────────────────────────────────────────

/**
 * One line of the append-only `state.jsonl` patch log (main ruling 5). The
 * `fields` payload is checked per field by `state.ts`.
 */
export const statePatchSchema = z
  .object({
    seq: z.number().int().min(1),
    id: nonEmpty,
    op: z.enum(PATCH_OPS),
    fields: z.record(z.unknown()),
    evidence: z.string().regex(EVIDENCE_ID_PATTERN),
    session: nonEmpty,
    at: nonEmpty,
    by: z.enum(PATCH_WRITERS),
  })
  .strict();
export type StatePatch = z.infer<typeof statePatchSchema>;

// ── Probes ────────────────────────────────────────────────────────────────────

/** One line of the append-only `probes.jsonl` log. */
export const probeLineSchema = z
  .object({
    seq: z.number().int().min(1),
    id: z.string().regex(PROBE_ID_PATTERN),
    op: z.enum(PROBE_OPS),
    source: nonEmpty.optional(),
    question: nonEmpty.optional(),
    status: z.enum(["open", "scheduled", "resolved", "blocked", "deferred"]).optional(),
    scheduled_session: nonEmpty.optional(),
    architecture_deciding: z.boolean().optional(),
    outcome: nonEmpty.optional(),
    deferral_accepted_by_owner: z.boolean().optional(),
    evidence: z.string().regex(EVIDENCE_ID_PATTERN).optional(),
    by: nonEmpty,
  })
  .strict();
export type ProbeLine = z.infer<typeof probeLineSchema>;

// ── Live results, aliases, evidence ───────────────────────────────────────────

/** One line of `live-results/<build>.jsonl` (written by the harness). */
export const liveResultSchema = z
  .object({
    test: nonEmpty,
    rows: z.array(nonEmpty).min(1),
    verdict: z.enum(VERDICTS),
    oracle: z.enum(ORACLES),
    evidence: z.string().regex(EVIDENCE_ID_PATTERN).optional(),
    date: nonEmpty.optional(),
  })
  .strict();
export type LiveResult = z.infer<typeof liveResultSchema>;

/** One accepted alias in `aliases.json`: `from` merges into canonical `to`. */
export const aliasSchema = z
  .object({
    from: nonEmpty,
    to: nonEmpty,
    why: nonEmpty,
    proposed_by: nonEmpty,
    evidence: z.string().regex(EVIDENCE_ID_PATTERN),
  })
  .strict();
export type Alias = z.infer<typeof aliasSchema>;

export const aliasesFileSchema = z
  .object({
    $comment: z.string().optional(),
    aliases: z.array(aliasSchema),
  })
  .strict();

/**
 * The fields of an evidence record that census scripts read. The harness
 * writer (`scripts/live/evidence.ts`) owns the full shape.
 */
export const evidenceSchema = z
  .object({
    id: nonEmpty.optional(),
    build: nonEmpty.optional(),
    kind: nonEmpty.optional(),
  })
  .passthrough();

/** Statuses of a carry-over: applied while the sample is pending or accepted; never once refused. */
export const CARRY_OVER_STATUSES = ["pending-sample", "accepted", "refused"] as const;

/**
 * One carry-over in `current-build.json`: observation files of the named
 * enumerators recorded at the earlier build `from` count as observed on the
 * current build (tier T2, the G2 reconciliation), by an owner's rule cited
 * by `evidence`. The observations themselves are not copied or re-dated:
 * every source keeps its own build, and the ledger meta lists the carry-over.
 */
export const carryOverSchema = z
  .object({
    from: nonEmpty,
    enumerators: z.array(z.string().regex(ENUMERATOR_ID_PATTERN)).min(1),
    status: z.enum(CARRY_OVER_STATUSES),
    evidence: z.string().regex(EVIDENCE_ID_PATTERN),
    rule: nonEmpty,
  })
  .strict();
export type CarryOver = z.infer<typeof carryOverSchema>;

/** `current-build.json` (main ruling 8). */
export const currentBuildSchema = z
  .object({
    $comment: z.string().optional(),
    tag: nonEmpty,
    branch: z.enum(BRANCHES),
    ui_language: nonEmpty,
    recorded_by: nonEmpty,
    carry_over: z.array(carryOverSchema).optional(),
  })
  .strict();
export type CurrentBuild = z.infer<typeof currentBuildSchema>;

// ── Pointers and mechanism rules (PROOF-RULES.md 1 and 3) ─────────────────────

const sha256Hex = z.string().regex(/^[0-9a-f]{64}$/);
const va = z.string().regex(/^0x[0-9a-fA-F]+$/);
const vOrI = z.enum(["V", "I"]);

/** One hop of a pointer's `chain` (PROOF-RULES.md 1.5). */
export const chainHopSchema = z
  .object({
    at: nonEmpty,
    to: nonEmpty,
    via: z.enum(["direct", "virtual", "slot", "callback", "table"]),
    guards: z.array(
      z
        .object({ cond: nonEmpty, at: nonEmpty, side: z.enum(["then", "else"]) })
        .strict(),
    ),
    confidence: vOrI,
  })
  .strict();
export type ChainHop = z.infer<typeof chainHopSchema>;

export const enclosingSchema = z
  .object({
    class: nonEmpty,
    member: nonEmpty,
    visibility: z.enum(["public", "protected", "private"]),
  })
  .strict();

/** Fields every pointer kind carries (PROOF-RULES.md 1.2). */
const pointerCommon = {
  id: z.string().regex(/^[0-9a-f]{16}$/),
  row: nonEmpty,
  claim: z.enum(POINTER_CLAIMS),
  build: nonEmpty,
  chain: z.array(chainHopSchema),
  mechanism: nonEmpty.nullable(),
  confidence: vOrI,
  generator: z
    .object({
      name: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
      version: z.string().regex(/^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/),
      commit: z.string().regex(/^[0-9a-f]{7,40}$/),
    })
    .strict(),
  generated: z.string().regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})$/),
  notes: nonEmpty.optional(),
  /**
   * The evidence record of the absent audit (PROOF-RULES.md 2.6): required for `absent`, which
   * the record format otherwise leaves without a place for the three checks.
   */
  evidence: z.string().regex(EVIDENCE_ID_PATTERN).optional(),
};

export const scriptPointerSchema = z
  .object({
    ...pointerCommon,
    kind: z.literal("script"),
    file: z.object({ pak: nonEmpty, path: nonEmpty }).strict(),
    line: z.number().int().min(1),
    text_sha256: sha256Hex,
    symbol: nonEmpty,
    enclosing: enclosingSchema,
    ifdef: z.array(nonEmpty),
    receiver_type: nonEmpty.optional(),
    callee: nonEmpty.optional(),
  })
  .strict();

export const repoPointerSchema = z
  .object({
    ...pointerCommon,
    kind: z.literal("repo"),
    file: nonEmpty,
    line: z.number().int().min(1),
    commit: z.string().regex(/^[0-9a-f]{7,40}$/),
    text_sha256: sha256Hex,
    symbol: nonEmpty,
    mcp_action: z.string().regex(/^mcp:action\/[a-z0-9_]+\.[A-Za-z0-9_-]+$/),
    handler: z.object({ class: nonEmpty, method: nonEmpty }).strict().optional(),
    enclosing: enclosingSchema.optional(),
    receiver_type: nonEmpty.optional(),
    callee: nonEmpty.optional(),
  })
  .strict();

export const exePointerSchema = z
  .object({
    ...pointerCommon,
    kind: z.literal("exe"),
    image: z
      .object({ file: nonEmpty, sha256: sha256Hex, size: z.number().int().min(1), base: va })
      .strict(),
    string: nonEmpty.optional(),
    string_va: va.optional(),
    ref_site_va: va,
    ref_kind: z.enum(["lea", "ptr-slot", "module-arg-table", "registration-table"]),
    function_va: va,
    function_does: nonEmpty,
    parser: z.enum(["engine", "wb-args", "module-args"]).optional(),
    value: z.enum(["presence", "value", "none"]).optional(),
    sets: z.string().optional(),
    readers: z
      .array(
        z
          .object({ va, tests: nonEmpty, does: nonEmpty, confidence: vOrI })
          .strict(),
      )
      .optional(),
    signature: z
      .string()
      .regex(/^(?:[0-9a-fA-F]{2}|\?\?)(?: (?:[0-9a-fA-F]{2}|\?\?)){15,23}$/),
    signature_offset: z.number().int().min(0),
    observable: nonEmpty.nullable(),
  })
  .strict();

/** One line of `pointers/<source>/<build>.jsonl` (PROOF-RULES.md 1). */
export const pointerSchema = z.discriminatedUnion("kind", [
  scriptPointerSchema,
  repoPointerSchema,
  exePointerSchema,
]);
export type PointerRecord = z.infer<typeof pointerSchema>;
export type ScriptPointer = z.infer<typeof scriptPointerSchema>;
export type RepoPointer = z.infer<typeof repoPointerSchema>;
export type ExePointer = z.infer<typeof exePointerSchema>;

/** A ledger query on `dim`, `kind`, `module`, `chosen_path` and the row pointer claim (PROOF-RULES.md 3.2). */
export const mechanismSelectorSchema = z
  .object({
    dim: z.array(z.enum(DIMS)).min(1).optional(),
    kind: z.array(z.enum(KINDS)).min(1).optional(),
    module: z.array(z.enum(MODULES)).min(1).optional(),
    chosen_path: z.array(z.enum(PATH_KINDS)).min(1).optional(),
    claim: z.array(z.enum(["calls", "dispatches", "reads-switch", "locator"])).min(1).optional(),
  })
  .strict()
  .refine((s) => Object.keys(s).length > 0, "a selector names at least one field");
export type MechanismSelector = z.infer<typeof mechanismSelectorSchema>;

/** One rule of `mechanisms.json` (PROOF-RULES.md 3.2). */
export const mechanismRuleSchema = z
  .object({
    id: z.string().regex(/^M-[a-z0-9]+(?:-[a-z0-9]+)*-\d+$/),
    what: nonEmpty,
    anchors: z.array(z.string().regex(/^[0-9a-f]{16}$/)).min(1),
    native_body: z.boolean(),
    value_types: z.array(nonEmpty).min(1),
    /**
     * `all` for a script body. For a native body: the population the live sweep covered, with
     * the rows it holds listed (`rows`) or selected (`query`); a row named by neither is outside.
     */
    domain: z.union([
      z.literal("all"),
      z
        .object({
          name: nonEmpty,
          count: z.number().int().min(0),
          build: nonEmpty,
          rows: z.array(nonEmpty).optional(),
          query: mechanismSelectorSchema.optional(),
        })
        .strict(),
    ]),
    selector: mechanismSelectorSchema,
    row_claims: z.array(z.enum(["calls", "dispatches", "reads-switch", "locator"])).min(1),
    cap: z.number().int().min(1),
    version: z.number().int().min(1),
    proofs: z.array(
      z
        .object({
          value_type: nonEmpty,
          build: nonEmpty,
          test: nonEmpty,
          evidence: z.string().regex(EVIDENCE_ID_PATTERN),
          oracle: z.enum(ORACLES),
        })
        .strict(),
    ),
    check: z
      .object({
        mode: z.enum(["sweep", "sample"]),
        evidence: z.string().regex(EVIDENCE_ID_PATTERN),
        build: nonEmpty,
        n: z.number().int().min(1),
        seed: z.number().int().nullable().optional(),
        failures: z.array(
          z.union([nonEmpty, z.object({ row: nonEmpty, cause: nonEmpty }).strict()]),
        ),
      })
      .strict()
      .nullable(),
    per_row_excluded: z.array(nonEmpty),
    basis: nonEmpty,
  })
  .strict();
export type MechanismRule = z.infer<typeof mechanismRuleSchema>;

