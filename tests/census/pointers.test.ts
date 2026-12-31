/**
 * Code pointers and mechanism rules (docs/v2/PROOF-RULES.md): the loader, what each claim may
 * lift, the mechanism rules and their checks, gate G11 and the criteria counts. The
 * regression tests named "review" replay each refutation of the adversarial review of the
 * draft (DEC-124 items 10 to 20) and must keep failing to lift.
 */
import { describe, it, expect } from "vitest";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildLedger } from "../../src/census/build-ledger.js";
import { classify, computeCriteria, criterionClass } from "../../src/census/coverage.js";
import { runGates } from "../../src/census/gates.js";
import {
  absentItem,
  evaluatePointers,
  exeAnchorProblems,
  hopFunction,
  lineSha256,
  perRowReason,
  pointerAnchor,
  pointerId,
  readMechanisms,
  readPointerFiles,
  schemaHas,
  schemaIndex,
  signatureMatches,
  upperBound95,
  type DeclaredRule,
  type MechanismIntake,
  type MechanismStatus,
  type PointerContext,
  type PointerIntake,
} from "../../src/census/pointers.js";
import { computeTier } from "../../src/census/tier.js";
import type { ExePointer, MechanismRule, PointerRecord, Row } from "../../src/census/schemas.js";
import { run as runBuild } from "../../scripts/census/build.js";
import { run as runPromote } from "../../scripts/census/promote.js";
import { run as runApply } from "../../scripts/census/pointers/apply.js";
import {
  apiClass,
  apiMethod,
  makeCensus,
  mcpTool,
  runIn,
  writeEvidence,
  writeLiveResults,
  writeObservations,
  writeRepoFile,
  type Fixture,
} from "./helpers.js";

const BUILD = "1.0.0.1";
const METHOD = "api:WorldEditorAPI.GetSelectedEntity/1";
const ACTION = "mcp:action/wb_world.getSelection";
const RULE = "M-api-call-1";
const HANDLER = "mod/Scripts/EMCP_WB_World.c";
const LINES = [
  "class EMCP_WB_World {",
  "  override void GetResponse() {",
  "    IEntity e = api.GetSelectedEntity(0);",
  "    return Dispatch(req);",
  "  }",
];
const SHA = LINES.map(lineSha256);
const GEN = { name: "repo-handlers", version: "1.0.0", commit: "abcdef1" };
const AT = "2026-12-18T12:00:00Z";

type Draft = Record<string, unknown>;

function withId(p: Draft): PointerRecord {
  const r = { ...p, id: "0000000000000000" } as unknown as PointerRecord;
  return { ...r, id: pointerId(r.row, r.claim, pointerAnchor(r)) };
}

function hop(at: string, extra: Record<string, unknown> = {}): Record<string, unknown> {
  return { at, to: at, via: "direct", guards: [], confidence: "V", ...extra };
}

const ENTRY = `${HANDLER}#${SHA[1]}@EMCP_WB_World.GetResponse`;

/** A repo `calls` pointer from the handler's public GetResponse to the tracer method. */
function repoCalls(over: Record<string, unknown> = {}): PointerRecord {
  return withId({
    row: METHOD,
    kind: "repo",
    claim: "calls",
    build: BUILD,
    file: HANDLER,
    line: 3,
    commit: "abcdef1",
    text_sha256: SHA[2],
    symbol: "GetSelectedEntity",
    mcp_action: ACTION,
    handler: { class: "EMCP_WB_World", method: "GetResponse" },
    enclosing: { class: "EMCP_WB_World", member: "GetResponse", visibility: "public" },
    receiver_type: "WorldEditorAPI",
    callee: METHOD,
    chain: [hop(ENTRY)],
    mechanism: null,
    confidence: "V",
    generator: GEN,
    generated: AT,
    ...over,
  } as Draft);
}

/** The shared dispatch line, as the mechanism pointer of RULE. */
function mechPointer(over: Record<string, unknown> = {}): PointerRecord {
  return withId({
    row: `mech:${RULE}`,
    kind: "repo",
    claim: "dispatches",
    build: BUILD,
    file: HANDLER,
    line: 4,
    commit: "abcdef1",
    text_sha256: SHA[3],
    symbol: "Dispatch",
    mcp_action: ACTION,
    handler: { class: "EMCP_WB_World", method: "GetResponse" },
    enclosing: { class: "EMCP_WB_World", member: "GetResponse", visibility: "public" },
    chain: [hop(ENTRY)],
    mechanism: RULE,
    confidence: "V",
    generator: GEN,
    generated: AT,
    ...over,
  } as Draft);
}

/** The handler action the fixtures' chains run under; the ledger links ACTION to it. */
const HA = "mcp:handler-action/EMCP_WB_World.getSelection";
const HA_OBS = {
  dim: "mcp",
  kind: "handler-action",
  module: "none",
  key: { handler: "EMCP_WB_World", action: "getSelection" },
  parent_key: null,
  what: "handler action EMCP_WB_World.getSelection",
  risk_hint: "safe",
  origin: "vanilla",
  ref: `<repo>/${HANDLER}#L4`,
  quote: "Dispatch",
  confidence: "high",
  paths_proposed: [{ path: "net-api-handler" }],
};

/** E11 for the fixtures: the tool, its action and the handler action, linked to ACTION in the ledger. */
function writeE11(fx: Fixture): void {
  writeObservations(fx, "E11", BUILD, [...mcpTool("wb_world", ["getSelection"]), HA_OBS]);
}
function linkHandlerAction(fx: Fixture): void {
  const r = runIn(fx, runPromote, [HA, "--evidence", "EV-s1-001", "--at", AT, "--mcp", "wb_world.getSelection:drive"]);
  expect(r.code, r.stderr + r.stdout).toBe(0);
}

function rule(over: Partial<MechanismRule> = {}, anchor = mechPointer().id): MechanismRule {
  return {
    id: RULE,
    what: "The handler's generic call of one API method by name.",
    anchors: [anchor],
    native_body: false,
    value_types: ["int"],
    domain: "all",
    selector: { dim: ["api"] },
    row_claims: ["calls"],
    cap: 5,
    version: 1,
    proofs: [
      { value_type: "int", build: BUILD, test: "live-mech-1", evidence: "EV-s1-002", oracle: "state-readback" },
    ],
    check: { mode: "sample", evidence: "EV-s1-003", build: BUILD, n: 1, seed: 7, failures: [] },
    per_row_excluded: [],
    basis: "DEC-124 test rule",
    ...over,
  };
}

function writePointers(fx: Fixture, source: string, build: string, recs: readonly unknown[]): void {
  const dir = join(fx.root, "pointers", source);
  mkdirSync(dir, { recursive: true });
  writeFileSync(
    join(dir, `${build}.jsonl`),
    recs.map((r) => (typeof r === "string" ? r : JSON.stringify(r))).join("\n") + "\n",
  );
}

function writeMechanisms(fx: Fixture, rules: readonly unknown[]): void {
  writeFileSync(join(fx.root, "mechanisms.json"), JSON.stringify(rules, null, 2) + "\n");
}

function promote(fx: Fixture, args: string[]): void {
  const r = runIn(fx, runPromote, [METHOD, "--evidence", "EV-s1-001", "--at", AT, ...args]);
  expect(r.code, r.stderr + r.stdout).toBe(0);
}

/** The tracer method at T3, with a drive link, chosen path net-api-handler (candidate) and risk confirmed. */
function tracer(): Fixture {
  const fx = makeCensus(BUILD);
  writeObservations(fx, "E02", BUILD, [
    apiClass("WorldEditorAPI", { children_count: 1 }),
    apiMethod("WorldEditorAPI", "GetSelectedEntity", 1),
  ]);
  writeE11(fx);
  writeEvidence(fx, "EV-s1-001");
  writeEvidence(fx, "EV-s1-002");
  writeEvidence(fx, "EV-s1-003", { kind: "pointer-sample" });
  writeRepoFile(fx, "tests/tools/wb-world.test.ts", `// census:${METHOD}\n`);
  writeRepoFile(fx, HANDLER, LINES.join("\n") + "\n");
  promote(fx, [
    "--mcp",
    "wb_world.getSelection:read",
    "--mcp",
    "wb_world.getSelection:drive",
    "--test",
    "wb-world-read:tests/tools/wb-world.test.ts:contract",
    "--chosen-path",
    "net-api-handler",
    "--confirm-risk",
    "safe",
  ]);
  linkHandlerAction(fx);
  return fx;
}

function rowOf(fx: Fixture, id = METHOD): Row {
  return buildLedger(fx.paths).rows.find((r) => r.id === id) as Row;
}

function g11(fx: Fixture): ReturnType<typeof runGates>["gates"][number] {
  return runGates(fx.paths, {
    gates: ["G11"],
    pointerSources: { readPak: null, image: null },
  }).gates[0];
}

/** The full T5-by-rule scenario: own pointer, mechanism pointer, rule, proof and sample. */
function provenByRule(fx: Fixture, over: Partial<MechanismRule> = {}): void {
  writePointers(fx, "repo-handlers", BUILD, [repoCalls({ mechanism: RULE }), mechPointer()]);
  writeMechanisms(fx, [rule(over)]);
  writeLiveResults(fx, BUILD, [
    { test: "live-mech-1", rows: [METHOD], verdict: "pass", oracle: "state-readback", evidence: "EV-s1-002" },
  ]);
}

// ── Unit level: a context without a census ───────────────────────────────────

function mkRow(over: Partial<Row> & { id: string }): Row {
  return {
    shard: "core",
    dim: "api",
    kind: "method",
    module: "Shared",
    parent: null,
    risk: "safe",
    risk_confirmed: true,
    origin: "vanilla",
    aggregate: false,
    provisional: false,
    sources: [{ enumerator: "E02", build: BUILD, ref: "pak:x.c#L1", confidence: "high" }],
    build: { first_seen: BUILD, last_seen: BUILD },
    children_enumerated: "n/a",
    observed_states: [],
    status: "active",
    paths: [{ path: "net-api-handler", status: "candidate" }],
    tier: "T2",
    target_tier: "T5",
    target_tier_source: "policy",
    tier_evidence: [],
    weak_only: false,
    mcp: [{ action: ACTION, role: "drive" }],
    mcp_proposed: [],
    tests: [],
    unverified: [],
    chosen_path: "net-api-handler",
    ...over,
  } as Row;
}

// An exe image and its entry list for the unit tests (G11 item 5).
const IMG = "b".repeat(64);
const PARSER = "0x140000f00";
const ENTRIES = { image: IMG, vas: new Set([PARSER]) };
const exeAt = (s: string, f: string): string => `${IMG}+${s}+${f}`;

function intakeOf(...ps: PointerRecord[]): PointerIntake {
  return {
    files: [],
    otherBuilds: [],
    issues: [],
    entries: ENTRIES,
    pointers: ps.map((p, i) => ({ p, file: "pointers/t/1.0.0.1.jsonl", line: i + 1, anchor: pointerAnchor(p) })),
  };
}

const NO_RULES: MechanismIntake = { rules: [], issues: [], sha256: null };

function unitCtx(rows: Row[], extra: Partial<PointerContext> = {}): PointerContext {
  const repo = mkdtempSync(join(tmpdir(), "ptr-"));
  mkdirSync(join(repo, "mod", "Scripts"), { recursive: true });
  writeFileSync(join(repo, HANDLER), LINES.join("\n") + "\n");
  const ha = mkRow({ id: HA, dim: "mcp", kind: "handler-action", mcp: [{ action: ACTION, role: "drive" }] });
  return {
    build: BUILD,
    repo,
    rows: rows.some((r) => r.id === HA) ? rows : [...rows, ha],
    terminal: new Set([
      "excluded-policy",
      "not-automatable",
      "blocked",
      "absent-in-build",
      "duplicate-of",
      "subsumed-by",
    ]),
    mcpActions: new Set([ACTION]),
    liveResults: [],
    weakOracle: "returned-true-only",
    evidence: () => ({ ok: false, message: "missing" }),
    l08: null,
    image: null,
    guiRowsEnabled: new Set(),
    ...extra,
  };
}

const SCRIPT_FILE = { pak: "data/data.pak", path: "scripts/WorkbenchGame/SCR_BasicCodeFormatterPlugin.c" };
const PF = "api:SCR_BasicCodeFormatterPlugin.ProcessFile/2";

function scriptPtr(over: Record<string, unknown> = {}): PointerRecord {
  return withId({
    row: PF,
    kind: "script",
    claim: "calls",
    build: BUILD,
    file: SCRIPT_FILE,
    line: 322,
    text_sha256: lineSha256("    ProcessFile(path, text);"),
    symbol: "ProcessFile",
    enclosing: { class: "SCR_BasicCodeFormatterPlugin", member: "RunCurrentFile", visibility: "protected" },
    ifdef: [],
    receiver_type: "SCR_BasicCodeFormatterPlugin",
    callee: PF,
    chain: [hop(`${SCRIPT_FILE.pak}:${SCRIPT_FILE.path}#${"a".repeat(64)}@SCR_BasicCodeFormatterPlugin.Run`)],
    mechanism: null,
    confidence: "V",
    generator: { name: "script-calls", version: "1.0.0", commit: "abcdef1" },
    generated: AT,
    ...over,
  } as Draft);
}

const SW = "cli:-logtime";
const LEA_SIG = "48 8d 15 ?? ?? ?? ?? 48 8b c8 e8 ?? ?? ?? ?? 80";
const SLOT_SIG = "48 8b 15 ?? ?? ?? ?? 48 8b cf e8 ?? ?? ?? ?? 48";

/** An exe reads-switch pointer on SW: one table hop from the parser to its anchor. */
function exeSwitch(over: Record<string, unknown> = {}): PointerRecord {
  const s = (over.string_va as string | undefined) ?? "0x140002000";
  const f = (over.function_va as string | undefined) ?? "0x140001000";
  return withId({
    row: SW,
    kind: "exe",
    claim: "reads-switch",
    build: BUILD,
    image: { file: "ArmaReforgerWorkbenchSteamDiag.exe", sha256: IMG, size: 0x4000, base: "0x140000000" },
    string: "logTime",
    string_va: s,
    ref_site_va: "0x140001090",
    ref_kind: "lea",
    function_va: f,
    function_does: "Reads the log switches at engine init.",
    parser: "engine",
    value: "presence",
    sets: "0x140003000 = 1",
    readers: [{ va: "0x140001100", tests: "0x140003000", does: "Prefixes each log line with the time.", confidence: "V" }],
    signature: LEA_SIG,
    signature_offset: 0,
    observable: "00:00:00.000 ENGINE : logTime on",
    chain: [{ at: exeAt("-", PARSER), to: exeAt(s, f), via: "table", guards: [], confidence: "V" }],
    mechanism: null,
    confidence: "V",
    generator: { name: "exe-cli", version: "1.0.0", commit: "abcdef1" },
    generated: AT,
    ...over,
  } as Draft);
}

/**
 * A minimal PE32+ image: one section mapping RVA 0x1000-0x4000 at the same file offsets;
 * function 0x1000-0x1080 with a chained fragment 0x1080-0x1100; a lea of "logTime" at 0x1090
 * and a pointer-slot load of it at 0x10a0.
 */
function peImage(): Buffer {
  const b = Buffer.alloc(0x4000);
  b.writeUInt16LE(0x5a4d, 0);
  b.writeUInt32LE(0x40, 0x3c);
  b.writeUInt32LE(0x4550, 0x40);
  b.writeUInt16LE(0x8664, 0x44);
  b.writeUInt16LE(1, 0x46);
  b.writeUInt16LE(240, 0x54);
  const opt = 0x58;
  b.writeUInt16LE(0x20b, opt);
  b.writeBigUInt64LE(0x140000000n, opt + 24);
  b.writeUInt32LE(16, opt + 108);
  b.writeUInt32LE(0x3000, opt + 112 + 24);
  b.writeUInt32LE(24, opt + 112 + 28);
  const sec = opt + 240;
  b.writeUInt32LE(0x3000, sec + 8);
  b.writeUInt32LE(0x1000, sec + 12);
  b.writeUInt32LE(0x3000, sec + 16);
  b.writeUInt32LE(0x1000, sec + 20);
  // .pdata: the primary entry and a fragment whose unwind info chains back to it.
  [[0x1000, 0x1080, 0x3100], [0x1080, 0x1100, 0x3110]].forEach(([s, e, u], i) => {
    b.writeUInt32LE(s, 0x3000 + i * 12);
    b.writeUInt32LE(e, 0x3004 + i * 12);
    b.writeUInt32LE(u, 0x3008 + i * 12);
  });
  b[0x3100] = 1;
  b[0x3110] = 1 | (4 << 3);
  b.writeUInt32LE(0x1000, 0x3114);
  b.writeUInt32LE(0x1080, 0x3118);
  b.writeUInt32LE(0x3100, 0x311c);
  Buffer.from([0x48, 0x8d, 0x15]).copy(b, 0x1090);
  b.writeInt32LE(0x2000 - 0x1097, 0x1093);
  Buffer.from([0x48, 0x8b, 0xc8, 0xe8, 0, 0, 0, 0, 0x80]).copy(b, 0x1097);
  Buffer.from([0x48, 0x8b, 0x15]).copy(b, 0x10a0);
  b.writeInt32LE(0x2100 - 0x10a7, 0x10a3);
  Buffer.from([0x48, 0x8b, 0xcf, 0xe8, 0, 0, 0, 0, 0x48]).copy(b, 0x10a7);
  Buffer.from("logTime\0", "utf-8").copy(b, 0x2000);
  b.writeBigUInt64LE(0x140002000n, 0x2100);
  return b;
}

/** A rule over cli switches whose mechanism pointer is mechPointer(), for route (b) of a switch. */
function switchRule(): MechanismRule {
  return rule({ selector: { dim: ["cli"] }, row_claims: ["reads-switch"] });
}

function switchCtx(rows: Row[], sightings: unknown[] | null): PointerContext {
  const live = [{ test: "live-mech-1", rows: [SW], verdict: "pass" as const, oracle: "state-readback" as const, evidence: "EV-s1-002" }];
  if (sightings) live.push({ test: "live-sw-1", rows: [SW], verdict: "pass", oracle: "log-line" as "state-readback", evidence: "EV-s1-010" });
  return unitCtx(rows, {
    image: IMG,
    liveResults: live,
    evidence: (id) => ({
      ok: true,
      record: id === "EV-s1-003" ? { kind: "pointer-sample", build: BUILD } : id === "EV-s1-010" ? { build: BUILD, sightings } : { build: BUILD },
    }),
  });
}

const swRow = (): Row =>
  mkRow({ id: SW, dim: "cli", kind: "cli-switch", chosen_path: "cli", paths: [{ path: "cli", status: "candidate" }], mcp: [] });

// ── Tests ─────────────────────────────────────────────────────────────────────

describe("adversarial review of the pointer proof (defects 1, 4, 5, 6, 7)", () => {
  it("defect 1: an exe record must hold at every address it states; a planted one fails", () => {
    const img = peImage();
    expect(exeAnchorProblems(exeSwitch() as ExePointer, img, IMG)).toEqual([]);
    const slot = exeSwitch({ ref_site_va: "0x1400010a0", ref_kind: "ptr-slot", signature: SLOT_SIG });
    expect(exeAnchorProblems(slot as ExePointer, img, IMG)).toEqual([]);
    // The reviewer's plant: every address moved to one place and the id re-derived, chain kept.
    const good = exeSwitch();
    const planted = withId({ ...(good as Draft), string_va: "0x140001000", function_va: "0x140001000", ref_site_va: "0x140001000" } as Draft);
    const text = exeAnchorProblems(planted as ExePointer, img, IMG).join("\n");
    expect(text).toContain("the signature does not match at ref_site_va 0x140001000");
    expect(text).toContain('string_va 0x140001000 does not hold "logTime"');
    expect(text).toContain("no RIP-relative lea at ref_site_va 0x140001000");
    expect(text).toContain("the chain's last hop does not end at the record's anchor");
    // The owning function comes through the chained .pdata entry, not the fragment.
    const fragment = exeSwitch({ function_va: "0x140001080" });
    expect(exeAnchorProblems(fragment as ExePointer, img, IMG).join("\n")).toContain(
      "lies in function 0x140001000 by .pdata, not function_va 0x140001080",
    );
    // A lea that loads another address than string_va, and a slot that holds another value.
    const elsewhere = exeSwitch({ string: "ogTime", string_va: "0x140002001" });
    expect(exeAnchorProblems(elsewhere as ExePointer, img, IMG).join("\n")).toContain("loads 0x140002000, not string_va 0x140002001");
    const slotOff = exeSwitch({ ref_site_va: "0x1400010a0", ref_kind: "ptr-slot", signature: SLOT_SIG, string: "ogTime", string_va: "0x140002001" });
    expect(exeAnchorProblems(slotOff as ExePointer, img, IMG).join("\n")).toContain("does not hold string_va 0x140002001");
  });

  it("defect 4: a reads-switch observable lifts nothing past T2 without a per-row sighting on the build", () => {
    const rows = [swRow()];
    const run = (s: unknown[] | null) =>
      evaluatePointers(intakeOf(exeSwitch({ mechanism: RULE }), mechPointer()), { rules: [switchRule()], issues: [], sha256: "x" }, switchCtx(rows, s));
    const none = run(null);
    expect(none.mechanisms[0].ok).toBe(true);
    expect(none.facts.get(SW)?.t2).toBeDefined();
    expect(none.facts.get(SW)?.path).toBeUndefined();
    expect(none.facts.get(SW)?.t5).toBeUndefined();
    const obs = "00:00:00.000 ENGINE : logTime on";
    expect(run([{ row: SW, line: obs, build: "0.0.0.1" }]).facts.get(SW)?.t5).toBeUndefined();
    expect(run([{ row: "cli:-other", line: obs, build: BUILD }]).facts.get(SW)?.t5).toBeUndefined();
    expect(run([{ row: SW, line: "another line", build: BUILD }]).facts.get(SW)?.t5).toBeUndefined();
    const seen = run([{ row: SW, line: obs, build: BUILD }]);
    expect(seen.facts.get(SW)?.t5?.proof).toBe("pointer");
    expect(seen.facts.get(SW)?.path).toBeDefined();
  });

  it("defect 5: an exe chain must start on the build's entry list, with well-formed hops", () => {
    const fx = makeCensus(BUILD);
    const issues = (): string => readPointerFiles(fx.paths, BUILD).issues.map((i) => i.message).join("\n");
    writePointers(fx, "exe-cli", BUILD, [exeSwitch()]);
    expect(issues()).toContain("no entry list for build");
    const entries = (vas: string[]) => {
      mkdirSync(join(fx.root, "pointers", "entries"), { recursive: true });
      writeFileSync(
        join(fx.root, "pointers", "entries", `${BUILD}.json`),
        JSON.stringify({ build: BUILD, image: { file: "x.exe", sha256: IMG }, entries: vas.map((va) => ({ va, role: "parser", source: "test" })) }),
      );
    };
    entries(["0x140000e00"]);
    expect(issues()).toContain(`chain starts at ${PARSER}, which is not on the build's entry list`);
    entries([PARSER]);
    expect(issues()).toBe("");
    const s = "0x140002000";
    const f = "0x140001000";
    writePointers(fx, "exe-cli", BUILD, [
      exeSwitch({ chain: [{ at: `${PARSER}`, to: exeAt(s, f), via: "table", guards: [], confidence: "V" }] }),
      exeSwitch({ row: "cli:-logtime2", chain: [
        { at: exeAt("-", PARSER), to: exeAt("-", "0x140000a00"), via: "direct", guards: [], confidence: "V" },
        { at: exeAt("-", "0x140000b00"), to: exeAt(s, f), via: "table", guards: [], confidence: "V" },
      ] }),
    ]);
    const text = issues();
    expect(text).toContain("hop 1 at 0x140000f00 is not an exe anchor");
    expect(text).toContain("hop 2 does not start where hop 1 ends");
    // Without the list, the unit-level evaluation gives no T4 path either.
    const row = swRow();
    const bare = evaluatePointers({ ...intakeOf(exeSwitch()), entries: null }, NO_RULES, unitCtx([row], { image: IMG }));
    expect(bare.facts.get(SW)?.t2).toBeDefined();
  });

  it("defect 6: an inferred reader bars the T4 path and route (b), not T2", () => {
    const rows = [swRow()];
    const obs = "00:00:00.000 ENGINE : logTime on";
    const inferred = exeSwitch({
      mechanism: RULE,
      readers: [{ va: "0x140001100", tests: "0x140003000", does: "Prefixes each log line with the time.", confidence: "I" }],
    });
    const ev = evaluatePointers(
      intakeOf(inferred, mechPointer()),
      { rules: [switchRule()], issues: [], sha256: "x" },
      switchCtx(rows, [{ row: SW, line: obs, build: BUILD }]),
    );
    expect(ev.facts.get(SW)?.t2).toBeDefined();
    expect(ev.facts.get(SW)?.path).toBeUndefined();
    expect(ev.facts.get(SW)?.t5).toBeUndefined();
  });

  it("defect 7: the visibility check uses the effective path when no path is chosen", () => {
    const row = mkRow({ id: PF, signature: "protected bool ProcessFile(string a, string b)", chosen_path: undefined });
    const own = scriptPtr({ enclosing: { class: "SCR_BasicCodeFormatterPlugin", member: "Run", visibility: "public" } });
    const ev = evaluatePointers(intakeOf(own), NO_RULES, unitCtx([row]));
    // Blocked from credit, but not a gate issue: only a chosen path raises one.
    expect(ev.issues.map((i) => i.message).join("\n")).not.toContain("cannot call it");
    expect(ev.facts.get(PF)?.path).toBeUndefined();
    const chosen = evaluatePointers(intakeOf(own), NO_RULES, unitCtx([mkRow({ id: PF, signature: "protected bool ProcessFile(string a, string b)" })]));
    expect(chosen.issues.map((i) => i.message).join("\n")).toContain(`${PF} is protected; path net-api-handler cannot call it`);
  });
});

describe("pointer loader", () => {
  it("builds the ledger unchanged with no pointer file and no mechanisms.json", () => {
    const fx = tracer();
    const before = buildLedger(fx.paths);
    expect(before.pointers).toBeNull();
    expect(before.meta.pointers).toBeUndefined();
    mkdirSync(join(fx.root, "pointers"), { recursive: true });
    const after = buildLedger(fx.paths);
    expect(after.metaText).toBe(before.metaText);
    expect(after.shardTexts).toEqual(before.shardTexts);
    expect(g11(fx).status).toBe("SKIPPED");
  });

  it("rejects malformed records, unknown claims, claims not allowed for the kind, and bad ids", () => {
    const fx = makeCensus(BUILD);
    const good = repoCalls();
    writePointers(fx, "repo-handlers", BUILD, [
      "{not json",
      { ...good, claim: "proves-everything" },
      withId({ ...(good as Draft), claim: "exists-string" } as Draft),
      { ...good, id: "ffffffffffffffff" },
      { ...good, extra: 1 },
      good,
    ]);
    const intake = readPointerFiles(fx.paths, BUILD);
    const text = intake.issues.map((i) => i.message).join("\n");
    expect(text).toContain(":1: not valid JSON");
    expect(text).toMatch(/:2: claim: Invalid enum value/);
    expect(text).toContain(":3: pointer");
    expect(text).toContain("claim exists-string is not allowed for kind repo");
    expect(text).toContain(":4: pointer ffffffffffffffff: id ffffffffffffffff does not derive");
    expect(text).toContain(":5: record: Unrecognized key");
    expect(intake.pointers.map((p) => p.p.id)).toEqual([good.id]);
  });

  it("rejects a record for another build and does not read another build's file", () => {
    const fx = makeCensus(BUILD);
    const other = withId({ ...(repoCalls() as Draft), build: "1.0.0.0" } as Draft);
    writePointers(fx, "repo-handlers", BUILD, [other]);
    writePointers(fx, "repo-handlers", "1.0.0.0", [other]);
    const intake = readPointerFiles(fx.paths, BUILD);
    expect(intake.pointers).toEqual([]);
    expect(intake.issues[0].message).toContain("build 1.0.0.0 in a file of build 1.0.0.1");
    expect(intake.otherBuilds).toEqual(["pointers/repo-handlers/1.0.0.0.jsonl"]);
  });

  it("rejects a name-only calls pointer (no receiver type) and a generator from another directory (review row 8)", () => {
    const fx = makeCensus(BUILD);
    const { receiver_type: _drop, ...noReceiver } = repoCalls() as Draft & { receiver_type?: string };
    writePointers(fx, "repo-handlers", BUILD, [withId(noReceiver as Draft)]);
    writePointers(fx, "other", BUILD, [repoCalls()]);
    const text = readPointerFiles(fx.paths, BUILD).issues.map((i) => i.message).join("\n");
    expect(text).toContain("calls without receiver_type (a name-only match gives no pointer)");
    expect(text).toContain("generator repo-handlers differs from its directory other");
  });

  it("refuses chains where required, an I hop under a V pointer, and absent without its evidence", () => {
    const fx = makeCensus(BUILD);
    writePointers(fx, "repo-handlers", BUILD, [
      repoCalls({ chain: [] }),
      repoCalls({ chain: [hop(ENTRY, { confidence: "I" })] }),
    ]);
    writePointers(fx, "script-calls", BUILD, [scriptPtr({ claim: "absent", chain: [] })]);
    const text = readPointerFiles(fx.paths, BUILD).issues.map((i) => i.message).join("\n");
    expect(text).toContain("claim calls needs a chain");
    expect(text).toContain("confidence V with an I hop");
    expect(text).toContain("absent without the evidence record of its three checks");
  });
});

describe("what a claim may lift", () => {
  it("gives the chosen path status pointer and T4 from an own calls pointer", () => {
    const fx = tracer();
    expect(rowOf(fx).tier).toBe("T3");
    writePointers(fx, "repo-handlers", BUILD, [repoCalls()]);
    const row = rowOf(fx);
    expect(row.paths.find((p) => p.path === "net-api-handler")?.status).toBe("pointer");
    expect(row.tier).toBe("T4");
    expect(row.tier_evidence.find((e) => e.tier === "T4")).toEqual({
      tier: "T4",
      proof: "pointer",
      ref: `${ACTION} net-api-handler pointer:${repoCalls().id}`,
    });
    expect(g11(fx).status).toBe("PASS");
  });

  it("lifts nothing past T4 without a mechanism rule, and never with confidence I", () => {
    const fx = tracer();
    writePointers(fx, "repo-handlers", BUILD, [
      repoCalls({ confidence: "I", chain: [hop(ENTRY, { confidence: "I" })] }),
    ]);
    const row = rowOf(fx);
    expect(row.tier).toBe("T3");
    expect(buildLedger(fx.paths).meta.pointers).toMatchObject({ leads: 1, valid: 1 });
  });

  it("gives T5 by rule with proof pointer, never counted as driven", () => {
    const fx = tracer();
    provenByRule(fx);
    const row = rowOf(fx);
    expect(row.tier).toBe("T5");
    expect(row.tier_evidence.at(-1)).toEqual({
      tier: "T5",
      proof: "pointer",
      ref: `${repoCalls({ mechanism: RULE }).id} ${RULE} EV-s1-003`,
    });
    expect(classify(row)).toBe("proven");
    expect(criterionClass(row, "T5")).toBe("pointer");
    const meta = buildLedger(fx.paths).meta.pointers as Record<string, unknown>;
    expect(meta.lifted_to_t5_by_rule).toEqual({ pointer: [METHOD], mechanism: [] });
    expect(meta.pooled).toEqual({ n: 1, failures: 0 });
    expect(g11(fx).status).toBe("PASS");
    expect(runIn(fx, runBuild, []).code).toBe(0);
    const apply = runIn(fx, runApply, []);
    expect(apply.stdout).toContain("T5 by rule: pointer 1");
    expect(apply.code).toBe(0);
  });

  it("keeps the contract test, risk and negative-safety per row: the pointer's drive link alone lifts no tier (review defect 10)", () => {
    const fx = makeCensus(BUILD);
    writeObservations(fx, "E02", BUILD, [
      apiClass("WorldEditorAPI", { children_count: 1 }),
      apiMethod("WorldEditorAPI", "GetSelectedEntity", 1),
    ]);
    writeE11(fx);
    writeEvidence(fx, "EV-s1-001");
    writeEvidence(fx, "EV-s1-002");
    writeEvidence(fx, "EV-s1-003", { kind: "pointer-sample" });
    writeRepoFile(fx, HANDLER, LINES.join("\n") + "\n");
    promote(fx, ["--chosen-path", "net-api-handler", "--confirm-risk", "safe"]);
    linkHandlerAction(fx);
    provenByRule(fx);
    const row = rowOf(fx);
    // The pointer gives the drive link (DEC-124 item 23), but the row has no contract test.
    expect(row.tier).toBe("T2");
    expect(row.tier_evidence.some((e) => e.proof)).toBe(false);
  });

  it("gives T1 and T2 from a declares pointer, not children_enumerated (review row 9) nor schema keys (2.7)", () => {
    const rows = [
      mkRow({ id: METHOD }),
      mkRow({ id: "api:WorldEditorAPI", kind: "class", children_enumerated: false }),
      mkRow({ id: "schema:Foo.bar", dim: "schema", kind: "schema-key", shard: "schema" }),
    ];
    const decl = (row: string, symbol: string): PointerRecord =>
      scriptPtr({
        row,
        claim: "declares",
        chain: [],
        symbol,
        enclosing: { class: "WorldEditorAPI", member: symbol, visibility: "public" },
        receiver_type: undefined,
        callee: undefined,
      });
    const ev = evaluatePointers(
      intakeOf(decl(METHOD, "GetSelectedEntity"), decl("api:WorldEditorAPI", "WorldEditorAPI"), decl("schema:Foo.bar", "bar")),
      NO_RULES,
      unitCtx(rows),
    );
    expect(ev.facts.get(METHOD)?.t2).toMatch(/^pointer:[0-9a-f]{16} declares@1\.0\.0\.1$/);
    expect(ev.facts.get(METHOD)?.t1).toBeDefined();
    expect(ev.facts.get("schema:Foo.bar")).toBeUndefined();

    // The class row: T1 by its E12 source only, children not enumerated, stays T1 with the pointer.
    const fx = makeCensus(BUILD);
    writeObservations(fx, "E12", BUILD, [
      apiClass("WorldEditorAPI", { ref: "<repo>/data/api/enfusion-classes.json#L5", confidence: "medium" }),
    ]);
    writePointers(fx, "script-calls", BUILD, [decl("api:WorldEditorAPI", "WorldEditorAPI")]);
    expect(rowOf(fx, "api:WorldEditorAPI").tier).toBe("T1");
  });

  it("gives an executable string T2 for api and cli rows only, never for ui rows (review defect 11)", () => {
    const exe = (row: string, s: string): PointerRecord =>
      withId({
        row,
        kind: "exe",
        claim: "exists-string",
        build: BUILD,
        image: { file: "ArmaReforgerWorkbenchSteamDiag.exe", sha256: "b".repeat(64), size: 10, base: "0x140000000" },
        string: s,
        string_va: "0x1",
        ref_site_va: "0x2",
        ref_kind: "lea",
        function_va: "0x3",
        function_does: "Registers the name.",
        signature: Array(16).fill("aa").join(" "),
        signature_offset: 0,
        observable: null,
        chain: [],
        mechanism: null,
        confidence: "V",
        generator: { name: "exe-strings", version: "1.0.0", commit: "abcdef1" },
        generated: AT,
      } as Draft);
    const rows = [
      mkRow({ id: "cli:wbSilent", dim: "cli", kind: "cli-switch" }),
      mkRow({ id: "ui:WorldEditor/dock/Foo", dim: "ui", kind: "dock" }),
    ];
    const ev = evaluatePointers(
      intakeOf(exe("cli:wbSilent", "wbSilent"), exe("ui:WorldEditor/dock/Foo", "Foo")),
      NO_RULES,
      unitCtx(rows, { image: "b".repeat(64) }),
    );
    expect(ev.facts.get("cli:wbSilent")?.t2).toBeDefined();
    expect(ev.facts.get("ui:WorldEditor/dock/Foo")).toBeUndefined();
    // A pointer for another image is stale.
    const stale = evaluatePointers(intakeOf(exe("cli:wbSilent", "wbSilent")), NO_RULES, unitCtx(rows, { image: "c".repeat(64) }));
    expect(stale.issues[0].message).toContain("stale: image");
  });

  it("sets modal opens from raises-dialog and keeps the row per-row live", () => {
    const row = mkRow({ id: PF });
    const ev = evaluatePointers(
      intakeOf(scriptPtr({ claim: "raises-dialog", receiver_type: undefined, callee: undefined })),
      NO_RULES,
      unitCtx([row]),
    );
    expect(ev.facts.get(PF)?.modal).toBe(true);
    expect(perRowReason(row, true)).toBe("a raises-dialog pointer");
    expect(perRowReason(mkRow({ id: "x", kind: "menu-item" }), false)).toBe("kind menu-item");
    expect(perRowReason(mkRow({ id: "y", risk: "destructive" }), false)).toBe("risk destructive");
  });
});

describe("review regressions (DEC-124 items 10 to 20)", () => {
  it("row 3: a protected method on the handler path takes no pointer path, and G11 names it", () => {
    const row = mkRow({ id: PF, signature: "protected bool ProcessFile(string a, string b)" });
    const own = scriptPtr({
      enclosing: { class: "SCR_BasicCodeFormatterPlugin", member: "Run", visibility: "public" },
    });
    const ev = evaluatePointers(intakeOf(own), NO_RULES, unitCtx([row, mkRow({ id: "plugin:SCR_BasicCodeFormatterPlugin", dim: "plugin", kind: "plugin" })]));
    expect(ev.facts.get(PF)?.path).toBeUndefined();
    expect(ev.issues.map((i) => i.message).join("\n")).toContain(`${PF} is protected; path net-api-handler cannot call it`);
  });

  it("row 3: a protected enclosing member the path must call itself is refused (G11 item 6)", () => {
    const row = mkRow({ id: PF });
    const p = scriptPtr({ chain: [hop(`${SCRIPT_FILE.pak}:${SCRIPT_FILE.path}#${"a".repeat(64)}@SCR_BasicCodeFormatterPlugin.RunCurrentFile`)] });
    const ev = evaluatePointers(intakeOf(p), NO_RULES, unitCtx([row]));
    expect(ev.issues.map((i) => i.message).join("\n")).toContain(
      "protected SCR_BasicCodeFormatterPlugin.RunCurrentFile on path net-api-handler, which cannot call it",
    );
  });

  it("row 3: a callee on an exclusive branch or behind editor state lifts nothing without branch evidence", () => {
    const plugin = mkRow({ id: "plugin:SCR_BasicCodeFormatterPlugin", dim: "plugin", kind: "plugin" });
    const row = mkRow({ id: PF, chosen_path: "plugin-run", paths: [{ path: "plugin-run", status: "candidate" }] });
    const runAt = `${SCRIPT_FILE.pak}:${SCRIPT_FILE.path}#${"a".repeat(64)}@SCR_BasicCodeFormatterPlugin.Run`;
    const guard = { cond: "m_bBatchProcessAddon", at: `${runAt}#guard`, side: "else" };
    const editor = { cond: "GetCurrentFile(path)", at: `${runAt}#file`, side: "then" };
    const p = scriptPtr({
      enclosing: { class: "SCR_BasicCodeFormatterPlugin", member: "RunCurrentFile", visibility: "protected" },
      chain: [hop(runAt, { guards: [guard, editor] })],
    });
    const plain = evaluatePointers(intakeOf(p), NO_RULES, unitCtx([row, plugin]));
    expect(plain.facts.get(PF)?.path).toBeUndefined();

    // The plugin's live run shows only the batch branch: still nothing.
    const live = [{ test: "live-fmt", rows: ["plugin:SCR_BasicCodeFormatterPlugin"], verdict: "pass" as const, oracle: "log-line" as const, evidence: "EV-s1-009" }];
    const partial = evaluatePointers(intakeOf(p), NO_RULES, unitCtx([row, plugin], {
      liveResults: live,
      evidence: () => ({ ok: true, record: { branches: [`${guard.at}|then`] } }),
    }));
    expect(partial.facts.get(PF)?.path).toBeUndefined();

    // Both guards on the recorded side: the path lifts, and the ref names the branch evidence.
    const shown = evaluatePointers(intakeOf(p), NO_RULES, unitCtx([row, plugin], {
      liveResults: live,
      evidence: () => ({ ok: true, record: { branches: [`${guard.at}|else`, `${editor.at}|then`] } }),
    }));
    expect(shown.facts.get(PF)?.path).toBe(`${p.id} branch live-fmt EV-s1-009`);
  });

  it("row 3: a row with a terminal disposition is closed and lifts nothing", () => {
    const row = mkRow({
      id: PF,
      disposition: { kind: "subsumed-by", ref: "plugin:SCR_BasicCodeFormatterPlugin", why: "x", evidence: "EV-s1-001" },
    });
    const ev = evaluatePointers(
      intakeOf(scriptPtr({ claim: "declares", chain: [], receiver_type: undefined, callee: undefined })),
      NO_RULES,
      unitCtx([row]),
    );
    expect(ev.facts.get(PF)).toBeUndefined();
    expect(ev.onClosed).toBe(1);
    expect(criterionClass(row, "T5")).toBe("closed");
  });

  it("rows 4 and 6: an absent pointer contradicted by an L08 key fails (Class suffix removed)", () => {
    const id = "api:SCR_VehicleDustPerWheelClass#attr:m_fDustTopSpeed";
    expect(absentItem(id)).toEqual({ cls: "SCR_VehicleDustPerWheelClass", key: "m_fDustTopSpeed" });
    const l08 = schemaIndex([{ class: "SCR_VehicleDustPerWheel", key: "m_fDustTopSpeed" }]);
    expect(schemaHas(l08, "SCR_VehicleDustPerWheelClass", "M_FDUSTTOPSPEED")).toBe(true);
    const p = scriptPtr({ row: id, claim: "absent", chain: [], evidence: "EV-s1-004", receiver_type: undefined, callee: undefined, symbol: "m_fDustTopSpeed" });
    const ev = evaluatePointers(intakeOf(p), NO_RULES, unitCtx([mkRow({ id, kind: "attribute", shard: "attribute" })], {
      l08,
      evidence: () => ({ ok: true, record: { build: BUILD, checks: { script: { found: false }, l08: { found: false }, exe: { found: false } } } }),
    }));
    expect(ev.issues.map((i) => i.message).join("\n")).toContain("absent is contradicted by L08");
  });

  it("2.6: an absent pointer lacking one of the three checks fails", () => {
    const id = "api:BlenderPathContainer#attr:m_sPath";
    const p = scriptPtr({ row: id, claim: "absent", chain: [], evidence: "EV-s1-004", receiver_type: undefined, callee: undefined, symbol: "m_sPath" });
    const ev = evaluatePointers(intakeOf(p), NO_RULES, unitCtx([mkRow({ id, kind: "attribute" })], {
      l08: schemaIndex([{ class: "EBTConfigPlugin", key: "m_sPath" }]),
      evidence: () => ({ ok: true, record: { build: BUILD, checks: { script: { found: false }, l08: { found: false } } } }),
    }));
    const text = ev.issues.map((i) => i.message).join("\n");
    expect(text).toContain("lacks the exe check");
    expect(text).not.toContain("contradicted");
  });

  it("item 16: a line serving more rows than its rule's cap is a mechanism pointer, not a row pointer", () => {
    const rows = [mkRow({ id: METHOD }), mkRow({ id: "api:WorldEditorAPI.GetSelectedEntity/2" })];
    const a = repoCalls({ mechanism: RULE });
    const b = repoCalls({ mechanism: RULE, row: "api:WorldEditorAPI.GetSelectedEntity/2", callee: "api:WorldEditorAPI.GetSelectedEntity/2" });
    const ev = evaluatePointers(intakeOf(a, b, mechPointer()), { rules: [rule({ cap: 1 })], issues: [], sha256: "x" }, unitCtx(rows));
    expect(ev.issues.map((i) => i.message).join("\n")).toContain("serves 2 rows, more than rule M-api-call-1 cap 1");
    expect(ev.facts.get(METHOD)?.path).toBeUndefined();
  });

  it("item 16: a symbol that is not the row's own identifier gives no pointer", () => {
    const p = repoCalls({ symbol: "Dispatch", line: 4, text_sha256: SHA[3] });
    const ev = evaluatePointers(intakeOf(p), NO_RULES, unitCtx([mkRow({ id: METHOD })]));
    expect(ev.issues.map((i) => i.message).join("\n")).toContain("symbol Dispatch is not the row's own identifier");
  });

  it("item 16: declares never reaches T5, even inside a rule", () => {
    const fx = tracer();
    const decl = withId({ ...(repoCalls() as Draft), claim: "declares", chain: [], mechanism: RULE, receiver_type: undefined, callee: undefined } as Draft);
    writePointers(fx, "repo-handlers", BUILD, [decl, mechPointer()]);
    writeMechanisms(fx, [rule()]);
    writeLiveResults(fx, BUILD, [{ test: "live-mech-1", rows: [METHOD], verdict: "pass", oracle: "state-readback", evidence: "EV-s1-002" }]);
    expect(rowOf(fx).tier).toBe("T3");
  });

  it("item 12: a native body needs a sweep over its domain; a row outside the domain stays per-row", () => {
    const img = "b".repeat(64);
    const native = withId({
      row: `mech:${RULE}`,
      kind: "exe",
      claim: "native-body",
      build: BUILD,
      image: { file: "ArmaReforgerWorkbenchSteamDiag.exe", sha256: img, size: 10, base: "0x140000000" },
      string: null,
      string_va: null,
      ref_site_va: null,
      ref_kind: null,
      function_va: "0x3",
      function_does: "Sets the property through the reflection table.",
      signature: Array(16).fill("aa").join(" "),
      signature_offset: 0,
      observable: null,
      chain: [],
      mechanism: RULE,
      confidence: "V",
      generator: { name: "exe-bodies", version: "1.0.0", commit: "abcdef1" },
      generated: AT,
    });
    const row = mkRow({ id: METHOD });
    const nat = (over: Partial<MechanismRule>): MechanismRule =>
      rule({ anchors: [mechPointer().id, native.id], native_body: true, ...over });
    const sweep = { mode: "sweep" as const, evidence: "EV-s1-005", build: BUILD, n: 1, failures: [] };
    const ctx = unitCtx([row], {
      image: img,
      liveResults: [{ test: "live-mech-1", rows: [METHOD], verdict: "pass", oracle: "state-readback", evidence: "EV-s1-002" }],
      evidence: (id) => ({
        ok: true,
        record: { build: BUILD, kind: id === "EV-s1-005" ? "pointer-sweep" : id === "EV-s1-003" ? "pointer-sample" : "run" },
      }),
    });
    const run = (r: MechanismRule) =>
      evaluatePointers(intakeOf(repoCalls({ mechanism: RULE }), mechPointer(), native), { rules: [r], issues: [], sha256: "x" }, ctx);

    const sampled = run(nat({ domain: { name: "L08 classes", count: 4140, build: BUILD, rows: [METHOD] } }));
    expect(sampled.issues.map((i) => i.message).join("\n")).toContain("a native body needs a sweep, not a sample");
    expect(sampled.facts.get(METHOD)?.t5).toBeUndefined();

    const outside = run(nat({ check: sweep, domain: { name: "other classes", count: 1, build: BUILD, rows: ["api:Other"] } }));
    expect(outside.facts.get(METHOD)?.path).toBeDefined();
    expect(outside.facts.get(METHOD)?.t5).toBeUndefined();

    const everything = run(nat({ check: sweep, domain: "all" }));
    expect(everything.issues.map((i) => i.message).join("\n")).toContain("domain");
    expect(everything.facts.get(METHOD)?.t5).toBeUndefined();

    const inside = run(nat({ check: sweep, domain: { name: "L08 classes", count: 1, build: BUILD, rows: [METHOD] } }));
    expect(inside.issues.map((i) => i.message)).toEqual([]);
    expect(inside.facts.get(METHOD)?.t5?.proof).toBe("pointer");
  });

  it("item 18: a sample below 59 or with a failure sends the group back to per-row proof", () => {
    const fx = tracer();
    provenByRule(fx, { cap: 100 });
    // 1 member: n 1 passes. Raise the members by excluding nothing and failing the draw.
    writeMechanisms(fx, [rule({ check: { mode: "sample", evidence: "EV-s1-003", build: BUILD, n: 1, seed: 7, failures: [{ row: METHOD, cause: "effect differs" }] } })]);
    expect(rowOf(fx).tier).toBe("T4");
    expect(g11(fx).offenders.map((o) => o.message).join("\n")).toContain("sample has 1 failure(s)");
    writeMechanisms(fx, [rule({ check: { mode: "sample", evidence: "EV-s1-003", build: BUILD, n: 1, seed: null, failures: [] } })]);
    expect(g11(fx).offenders.map((o) => o.message).join("\n")).toContain("a sample needs its integer seed");
    expect(upperBound95(0, 59)).toBeLessThan(0.05);
    expect(upperBound95(0, 30)).toBeGreaterThan(0.05);
    expect(upperBound95(1, 59)).toBeGreaterThan(0.05);
  });

  it("3.3: a rule lacking a live proof for a value type (owed), or with a weak oracle (fails), proves nothing", () => {
    const fx = tracer();
    provenByRule(fx, { value_types: ["int", "string"] });
    expect(rowOf(fx).tier).toBe("T4");
    // A proof not yet run is owed (DEC-124 item 24): the rule lifts nothing and G11 does not fail.
    expect(g11(fx).status).toBe("PASS");
    const status = (buildLedger(fx.paths).meta.pointers as { mechanisms: MechanismStatus[] }).mechanisms[0];
    expect(status).toMatchObject({ ok: false, state: "declared, check owed" });
    expect(status.owed).toContain(`a live proof for value type string on build ${BUILD}`);
    writeMechanisms(fx, [rule({ proofs: [{ value_type: "int", build: BUILD, test: "live-mech-1", evidence: "EV-s1-002", oracle: "returned-true-only" }] })]);
    expect(rowOf(fx).tier).toBe("T4");
    expect(g11(fx).offenders.map((o) => o.message).join("\n")).toContain("proof of int has the weak oracle");
  });

  it("3.2: a rule with no basis is not read", () => {
    const fx = tracer();
    provenByRule(fx);
    const { basis: _b, ...noBasis } = rule();
    writeMechanisms(fx, [noBasis]);
    expect(rowOf(fx).tier).toBe("T4");
    expect(g11(fx).offenders.map((o) => o.message).join("\n")).toContain("has no basis; not read");
  });

  it("4.4: a row on the per-row list never takes T5 by rule", () => {
    const fx = tracer();
    provenByRule(fx, { per_row_excluded: [METHOD] });
    expect(rowOf(fx).tier).toBe("T4");
  });

  it("criterion 4: a generic control takes T5 only by its own locator, reported as accepts input", () => {
    const control = mkRow({
      id: "ui:WorldEditor/control/Snap",
      dim: "ui",
      kind: "control",
      chosen_path: "gui-automation",
      paths: [{ path: "gui-automation", status: "candidate" }],
      locator: { automationId: "snap", controlType: "CheckBox", build: BUILD },
    });
    const noLocator = mkRow({ ...control, id: "ui:WorldEditor/control/Grid", locator: undefined });
    const gui = rule({ row_claims: ["locator"], selector: { dim: ["ui"], kind: ["control"] }, value_types: ["toggle"], proofs: [
      { value_type: "toggle", build: BUILD, test: "live-gui-1", evidence: "EV-s1-002", oracle: "state-readback" },
    ] });
    const ctx = unitCtx([control, noLocator], {
      liveResults: [{ test: "live-gui-1", rows: [control.id], verdict: "pass", oracle: "state-readback", evidence: "EV-s1-002" }],
      evidence: (id) => ({ ok: true, record: id === "EV-s1-003" ? { kind: "pointer-sample", build: BUILD } : { build: BUILD } }),
      guiRowsEnabled: new Set([control.id, noLocator.id]),
    });
    const ev = evaluatePointers(intakeOf(mechPointer()), { rules: [gui], issues: [], sha256: "x" }, ctx);
    expect(ev.facts.get(control.id)?.t5).toEqual({ proof: "mechanism", ref: `locator@${BUILD} ${RULE} EV-s1-003` });
    expect(ev.facts.get(noLocator.id)).toBeUndefined();
    // Not in policy gui.rows_enabled (R12): nothing.
    const off = evaluatePointers(intakeOf(mechPointer()), { rules: [gui], issues: [], sha256: "x" }, { ...ctx, guiRowsEnabled: new Set() });
    expect(off.facts.get(control.id)).toBeUndefined();
  });
});

describe("DEC-124 item 23: a repo chain from a registered tool action is the drive link", () => {
  it("gives the drive link from an unguarded V chain, with no link on the row", () => {
    const row = mkRow({ id: METHOD, mcp: [] });
    const ev = evaluatePointers(intakeOf(repoCalls()), NO_RULES, unitCtx([row]));
    expect(ev.facts.get(METHOD)?.drive).toEqual({ action: ACTION, ref: repoCalls().id });
    expect(ev.facts.get(METHOD)?.path).toBe(repoCalls().id);
    expect(ev.issues).toEqual([]);
  });

  it("needs branch evidence for a guarded chain, a V chain, a registered action and a row claim", () => {
    const row = mkRow({ id: METHOD, mcp: [] });
    const guard = { cond: "req.action == \"get\"", at: `${ENTRY}#guard`, side: "then" };
    const guarded = repoCalls({ chain: [hop(ENTRY, { guards: [guard] })] });
    expect(evaluatePointers(intakeOf(guarded), NO_RULES, unitCtx([row])).facts.get(METHOD)?.drive).toBeUndefined();
    const live = [{ test: "live-get", rows: [ACTION], verdict: "pass" as const, oracle: "state-readback" as const, evidence: "EV-s1-009" }];
    const shown = evaluatePointers(intakeOf(guarded), NO_RULES, unitCtx([row], {
      liveResults: live,
      evidence: () => ({ ok: true, record: { branches: [`${guard.at}|then`] } }),
    }));
    expect(shown.facts.get(METHOD)?.drive).toEqual({ action: ACTION, ref: `${guarded.id} branch live-get EV-s1-009` });
    // The weak oracle does not show the branch.
    const weak = evaluatePointers(intakeOf(guarded), NO_RULES, unitCtx([row], {
      liveResults: [{ ...live[0], oracle: "returned-true-only" as "state-readback" }],
      evidence: () => ({ ok: true, record: { branches: [`${guard.at}|then`] } }),
    }));
    expect(weak.facts.get(METHOD)?.drive).toBeUndefined();
    // Confidence I, a virtual hop, an action that is not a registered tool action: nothing.
    const lead = repoCalls({ confidence: "I", chain: [hop(ENTRY, { confidence: "I" })] });
    expect(evaluatePointers(intakeOf(lead), NO_RULES, unitCtx([row])).facts.get(METHOD)?.drive).toBeUndefined();
    const virt = repoCalls({ chain: [hop(ENTRY, { via: "virtual" })] });
    expect(evaluatePointers(intakeOf(virt), NO_RULES, unitCtx([row])).facts.get(METHOD)?.drive).toBeUndefined();
    const unregistered = evaluatePointers(intakeOf(repoCalls()), NO_RULES, unitCtx([row], { mcpActions: new Set() }));
    expect(unregistered.facts.get(METHOD)?.drive).toBeUndefined();
    expect(unregistered.issues.map((i) => i.message).join("\n")).toContain("is not an mcp-action row");
    // A closed row takes no drive link.
    const closed = mkRow({ id: METHOD, mcp: [], disposition: { kind: "blocked", ref: "x", why: "x", evidence: "EV-s1-001" } } as Partial<Row> & { id: string });
    expect(evaluatePointers(intakeOf(repoCalls()), NO_RULES, unitCtx([closed])).facts.get(METHOD)?.drive).toBeUndefined();
  });

  it("serves the T3 link and the T4 drive link, never the contract test", () => {
    const fx = makeCensus(BUILD);
    writeObservations(fx, "E02", BUILD, [
      apiClass("WorldEditorAPI", { children_count: 1 }),
      apiMethod("WorldEditorAPI", "GetSelectedEntity", 1),
    ]);
    writeE11(fx);
    writeEvidence(fx, "EV-s1-001");
    writeRepoFile(fx, "tests/tools/wb-world.test.ts", `// census:${METHOD}\n`);
    writeRepoFile(fx, HANDLER, LINES.join("\n") + "\n");
    promote(fx, [
      "--test",
      "wb-world-read:tests/tools/wb-world.test.ts:contract",
      "--chosen-path",
      "net-api-handler",
      "--confirm-risk",
      "safe",
    ]);
    linkHandlerAction(fx);
    expect(rowOf(fx).tier).toBe("T2");
    writePointers(fx, "repo-handlers", BUILD, [repoCalls()]);
    const row = rowOf(fx);
    expect(row.mcp).toEqual([]);
    expect(row.tier).toBe("T4");
    const id = repoCalls().id;
    expect(row.tier_evidence.find((e) => e.tier === "T3")).toEqual({
      tier: "T3",
      proof: "pointer",
      ref: `${ACTION} pointer:${id} wb-world-read`,
    });
    expect(row.tier_evidence.find((e) => e.tier === "T4")).toEqual({
      tier: "T4",
      proof: "pointer",
      ref: `${ACTION} drive-pointer:${id} net-api-handler pointer:${id}`,
    });
    expect(g11(fx).status).toBe("PASS");
  });

  it("computeTier: a pointer drive link to an action that does not resolve gives no T3", () => {
    const row = mkRow({
      id: METHOD,
      mcp: [],
      what: "x",
      tests: [{ id: "c", file: "t.ts", kind: "contract" }],
    } as Partial<Row> & { id: string });
    const base = {
      build: BUILD,
      buildObservers: new Set(["E02"]),
      sourceResolves: () => true,
      sourceProvisional: () => false,
      testNamesRow: () => true,
      liveResults: [],
      weakOracle: "returned-true-only",
    };
    const drive = { drive: { action: ACTION, ref: "abc" } };
    expect(computeTier(row, { ...base, mcpActionExists: () => false, pointers: drive }).tier).toBe("T2");
    expect(computeTier(row, { ...base, mcpActionExists: () => true, pointers: drive }).tier).toBe("T3");
    expect(computeTier(row, { ...base, mcpActionExists: () => true }).tier).toBe("T2");
  });
});

describe("DEC-124 item 24: rules declared on a pointer basis, check owed", () => {
  /** A dispatch row on the handler's dispatch line, entering from another handler's GetResponse. */
  const OTHER = "api:EMCP_WB_World.Dispatch/1";
  const otherEntry = `${HANDLER}#${SHA[0]}@EMCP_WB_Other.GetResponse`;
  const otherHandler = { class: "EMCP_WB_Other", method: "GetResponse" };
  /** The other handler's one action, which the ledger links to ACTION. */
  const otherAction = mkRow({ id: "mcp:handler-action/EMCP_WB_Other.run", dim: "mcp", kind: "handler-action", mcp: [{ action: ACTION, role: "drive" }] });
  const dispatchPtr = (over: Record<string, unknown> = {}): PointerRecord =>
    repoCalls({ row: OTHER, claim: "dispatches", line: 4, text_sha256: SHA[3], symbol: "Dispatch", receiver_type: undefined, callee: undefined, ...over });
  const dispatcherRule = (over: Partial<DeclaredRule> = {}): DeclaredRule => ({
    ...rule({ anchors: [], row_claims: ["calls", "dispatches"], proofs: [], check: null }),
    basis_pointers: [repoCalls({ mechanism: RULE }).id],
    ...over,
  });
  const provenCtx = (rows: Row[]): PointerContext =>
    unitCtx(rows, {
      liveResults: [{ test: "live-mech-1", rows: [METHOD], verdict: "pass", oracle: "state-readback", evidence: "EV-s1-002" }],
      evidence: (id) => ({ ok: true, record: { build: BUILD, kind: id === "EV-s1-003" ? "pointer-sample" : "run" } }),
    });
  const proofs = rule().proofs;
  const check = rule().check;

  it("hopFunction names the function of a hop, the line left out", () => {
    expect(hopFunction(ENTRY)).toBe(`${HANDLER}@EMCP_WB_World.GetResponse`);
    expect(hopFunction(`${IMG}+0x140002000+0x0140000F00`)).toBe(`${IMG}+0x140000f00`);
    expect(hopFunction(`${HANDLER}#${SHA[0]}`)).toBeNull();
  });

  it("is not read with no pointer basis at all", () => {
    const fx = tracer();
    writePointers(fx, "repo-handlers", BUILD, [repoCalls({ mechanism: RULE })]);
    writeMechanisms(fx, [rule({ anchors: [] })]);
    expect(g11(fx).offenders.map((o) => o.message).join("\n")).toContain("has no pointer basis (anchors or basis_pointers); not read");
  });

  it("an unproven rule on one dispatcher is declared, check owed: lifts nothing, G11 passes", () => {
    const fx = tracer();
    writePointers(fx, "repo-handlers", BUILD, [repoCalls({ mechanism: RULE })]);
    writeMechanisms(fx, [dispatcherRule()]);
    expect(rowOf(fx).tier).toBe("T4");
    expect(g11(fx).status).toBe("PASS");
    const status = (buildLedger(fx.paths).meta.pointers as { mechanisms: MechanismStatus[] }).mechanisms[0];
    expect(status).toMatchObject({
      id: RULE,
      ok: false,
      state: "declared, check owed",
      dispatcher: `${HANDLER}@EMCP_WB_World.GetResponse`,
      served: 1,
    });
    expect(status.owed).toEqual([`a live proof for value type int on build ${BUILD}`, `a sweep or sample on build ${BUILD}`]);
    // A check of another build is owed too, not a failure.
    const stale = evaluatePointers(
      intakeOf(repoCalls({ mechanism: RULE })),
      { rules: [dispatcherRule({ proofs, check: { ...(check as NonNullable<typeof check>), build: "0.0.0.1" } })], issues: [], sha256: "x" },
      provenCtx([mkRow({ id: METHOD })]),
    );
    expect(stale.issues).toEqual([]);
    expect(stale.mechanisms[0].state).toBe("declared, check owed");
    expect(stale.facts.get(METHOD)?.t5).toBeUndefined();
  });

  it("a proven dispatcher rule lifts its members, and only those entering through its dispatcher", () => {
    const rows = [mkRow({ id: METHOD }), mkRow({ id: OTHER }), otherAction];
    const own = repoCalls({ mechanism: RULE });
    const other = dispatchPtr({ mechanism: RULE, handler: otherHandler, chain: [hop(otherEntry)] });
    const ev = evaluatePointers(intakeOf(own, other), { rules: [dispatcherRule({ proofs, check })], issues: [], sha256: "x" }, provenCtx(rows));
    expect(ev.issues).toEqual([]);
    expect(ev.mechanisms[0]).toMatchObject({ state: "passes", ok: true, served: 1 });
    expect(ev.facts.get(METHOD)?.t5).toEqual({ proof: "pointer", ref: `${own.id} ${RULE} EV-s1-003` });
    // The other row's chain starts in another function: its own path and drive link stay, no T5.
    expect(ev.facts.get(OTHER)?.path).toBe(other.id);
    expect(ev.facts.get(OTHER)?.t5).toBeUndefined();
  });

  it("fails G11 when the basis pointers leave more than one function, or are not member row pointers", () => {
    const rows = [mkRow({ id: METHOD }), mkRow({ id: OTHER }), otherAction];
    const own = repoCalls({ mechanism: RULE });
    const other = dispatchPtr({ handler: otherHandler, chain: [hop(otherEntry)] });
    const two = evaluatePointers(intakeOf(own, other), { rules: [dispatcherRule({ basis_pointers: [own.id, other.id] })], issues: [], sha256: "x" }, provenCtx(rows));
    expect(two.mechanisms[0].state).toBe("fails");
    expect(two.issues.map((i) => i.message).join("\n")).toContain("basis pointers leave 2 functions, not one dispatcher");
    const declares = repoCalls({ row: "mcp:action/wb_world.getSelection", claim: "declares", chain: [], handler: undefined, receiver_type: undefined, callee: undefined, symbol: "GetResponse", line: 2, text_sha256: SHA[1] });
    const mech = mechPointer();
    const offSelector = dispatchPtr({ chain: [hop(ENTRY)] });
    const actionRow = mkRow({ id: "mcp:action/wb_world.getSelection", dim: "mcp", kind: "mcp-action" });
    const cases: [PointerRecord, string, Partial<DeclaredRule>][] = [
      [declares, "claims declares, not a row claim of the rule", {}],
      [mech, "is not a row pointer", {}],
      [offSelector, "is outside the rule's selector", { selector: { dim: ["api"], kind: ["class"] } }],
      [repoCalls({ mechanism: "M-other-1" }), "names mechanism M-other-1", {}],
      [repoCalls({ chain: [hop(ENTRY, { via: "virtual" })] }), "does not leave a named function by a direct or table hop", {}],
    ];
    for (const [p, msg, over] of cases) {
      const ev = evaluatePointers(intakeOf(p), { rules: [dispatcherRule({ basis_pointers: [p.id], ...over })], issues: [], sha256: "x" }, provenCtx([...rows, actionRow]));
      expect(ev.mechanisms[0].state, msg).toBe("fails");
      expect(ev.issues.map((i) => i.message).join("\n")).toContain(msg);
    }
    const missing = evaluatePointers(intakeOf(own), { rules: [dispatcherRule({ basis_pointers: ["ffffffffffffffff"] })], issues: [], sha256: "x" }, provenCtx(rows));
    expect(missing.issues.map((i) => i.message).join("\n")).toContain("basis pointer ffffffffffffffff is not a valid pointer of this build");
  });

  it("a native rule owes its native-body anchor without failing; a stated check that fails still fails", () => {
    const rows = [mkRow({ id: METHOD })];
    const own = repoCalls({ mechanism: RULE });
    const domain = { name: "L08 classes", count: 1, build: BUILD, rows: [METHOD] };
    const sweep = { mode: "sweep" as const, evidence: "EV-s1-005", build: BUILD, n: 1, failures: [] };
    const owedNative = evaluatePointers(intakeOf(own), { rules: [dispatcherRule({ native_body: true, domain, proofs, check: sweep })], issues: [], sha256: "x" }, provenCtx(rows));
    expect(owedNative.issues).toEqual([]);
    expect(owedNative.mechanisms[0]).toMatchObject({ state: "declared, check owed", owed: ["a native-body pointer among its anchors (2.8)"] });
    expect(owedNative.facts.get(METHOD)?.t5).toBeUndefined();
    const sampled = evaluatePointers(intakeOf(own), { rules: [dispatcherRule({ native_body: true, domain, proofs, check })], issues: [], sha256: "x" }, provenCtx(rows));
    expect(sampled.mechanisms[0].state).toBe("fails");
    expect(sampled.issues.map((i) => i.message).join("\n")).toContain("a native body needs a sweep, not a sample");
  });

  // The public export leaves out data/census/mechanisms.json (decision D2) and docs/v2; only a tree
  // without both is an export, so a rules file missing from the source tree still fails here.
  const exported = !["data/census/mechanisms.json", "docs/v2/PLAN.md"].some((p) => existsSync(join(process.cwd(), p)));
  it.skipIf(exported)("the declared rules file in data/census reads with no issue and every rule rests on one dispatcher", () => {
    const fx = makeCensus(BUILD);
    const real = JSON.parse(readFileSync(join(process.cwd(), "data", "census", "mechanisms.json"), "utf-8")) as unknown[];
    writeMechanisms(fx, real);
    const intake = readMechanisms(fx.paths);
    expect(intake.issues).toEqual([]);
    expect(intake.rules.length).toBe(real.length);
    for (const r of intake.rules) expect(r.basis_pointers?.length ?? r.anchors.length).toBeGreaterThan(0);
  });
});

describe("adversarial review of the repo pointers: handler, handler action and dispatcher", () => {
  const msgs = (ev: { issues: { message: string }[] }): string => ev.issues.map((i) => i.message).join("\n");
  const SELECT = "mcp:action/wb_entity_select.clear";
  const other = mkRow({ id: "mcp:handler-action/EMCP_WB_Other.run", dim: "mcp", kind: "handler-action", mcp: [{ action: ACTION, role: "drive" }] });

  it("defect 1: a wrong handler fails G11 (chain not at its GetResponse) and lifts nothing", () => {
    const p = repoCalls({ handler: { class: "EMCP_WB_Other", method: "GetResponse" } });
    const ev = evaluatePointers(intakeOf(p), NO_RULES, unitCtx([mkRow({ id: METHOD, mcp: [] }), other]));
    expect(ev.valid).toBe(0);
    expect(msgs(ev)).toContain("not EMCP_WB_Other.GetResponse (handler EMCP_WB_Other)");
    expect(ev.facts.get(METHOD)?.drive).toBeUndefined();
    // The same pointer with its own handler passes.
    expect(evaluatePointers(intakeOf(repoCalls()), NO_RULES, unitCtx([mkRow({ id: METHOD, mcp: [] })])).issues).toEqual([]);
  });

  it("defect 1: a registered action of another tool fails G11: the action must be a link of the handler-action row", () => {
    const ctx = unitCtx([mkRow({ id: METHOD, mcp: [] })], { mcpActions: new Set([ACTION, SELECT]) });
    const p = repoCalls({ mcp_action: SELECT });
    const ev = evaluatePointers(intakeOf(p), NO_RULES, ctx);
    expect(msgs(ev)).toContain(`mcp_action ${SELECT} is not among the links of ${HA}`);
    expect(ev.facts.get(METHOD)?.drive).toBeUndefined();
    // The action a guarded chain takes picks the row (f0bf8335, 055c6d9e: E11 linked every action of the tool).
    const guard = { cond: "req.action == \"selection\"", at: ENTRY, side: "then" };
    const rows = [
      mkRow({ id: METHOD, mcp: [] }),
      mkRow({ id: "mcp:handler-action/EMCP_WB_World.selection", dim: "mcp", kind: "handler-action", mcp: [{ action: ACTION, role: "drive" }] }),
      mkRow({ id: "mcp:handler-action/EMCP_WB_World.select", dim: "mcp", kind: "handler-action", mcp: [{ action: SELECT, role: "drive" }] }),
    ];
    const guarded = (a: string) => repoCalls({ mcp_action: a, chain: [hop(ENTRY, { guards: [guard] })] });
    const wrong = evaluatePointers(intakeOf(guarded(SELECT)), NO_RULES, unitCtx(rows, { mcpActions: new Set([ACTION, SELECT]) }));
    expect(msgs(wrong)).toContain("is not among the links of mcp:handler-action/EMCP_WB_World.selection");
    const right = evaluatePointers(intakeOf(guarded(ACTION)), NO_RULES, unitCtx(rows, { mcpActions: new Set([ACTION, SELECT]) }));
    expect(right.issues).toEqual([]);
    // A branch line naming two actions runs for both: no single handler action, refused.
    const two = { ...guard, cond: "req.action == \"selection\" || req.action == \"select\"" };
    const both = evaluatePointers(intakeOf(repoCalls({ chain: [hop(ENTRY, { guards: [two] })] })), NO_RULES, unitCtx(rows));
    expect(msgs(both)).toContain("chain takes 2 action branches of EMCP_WB_World: select, selection");
  });

  it("defect 1: a mech pointer moved onto a non-dispatcher function (FilterRows) fails G11", () => {
    const own = repoCalls({ mechanism: RULE });
    const ruleOf: DeclaredRule = { ...rule({ anchors: [], row_claims: ["calls", "dispatches"], proofs: [], check: null }), basis_pointers: [own.id] };
    const at = `${HANDLER}#${SHA[3]}@EMCP_WB_World.FilterRows`;
    const moved = mechPointer({ enclosing: { class: "EMCP_WB_World", member: "FilterRows", visibility: "public" }, chain: [hop(at)] });
    const ev = evaluatePointers(intakeOf(own, moved), { rules: [ruleOf], issues: [], sha256: "x" }, unitCtx([mkRow({ id: METHOD })]));
    expect(msgs(ev)).toContain(`chain starts at ${HANDLER}@EMCP_WB_World.FilterRows, not its rule's dispatcher ${HANDLER}@EMCP_WB_World.GetResponse`);
    // Kept at the dispatcher, the mech pointer passes.
    expect(evaluatePointers(intakeOf(own, mechPointer()), { rules: [ruleOf], issues: [], sha256: "x" }, unitCtx([mkRow({ id: METHOD })])).issues).toEqual([]);
    // A rule whose what names another handler's GetResponse fails on its own basis.
    const named = { ...ruleOf, what: "EMCP_WB_Other.GetResponse dispatches on req.action to the action method." };
    const ev2 = evaluatePointers(intakeOf(own), { rules: [named], issues: [], sha256: "x" }, unitCtx([mkRow({ id: METHOD })]));
    expect(msgs(ev2)).toContain("not the EMCP_WB_Other.GetResponse its what names");
  });

  it("defect 3: the G11 summary counts only passing rules; apply prints an owed rule as declared, check owed", () => {
    const fx = tracer();
    writePointers(fx, "repo-handlers", BUILD, [repoCalls({ mechanism: RULE })]);
    writeMechanisms(fx, [{ ...rule({ anchors: [], row_claims: ["calls", "dispatches"], proofs: [], check: null }), basis_pointers: [repoCalls({ mechanism: RULE }).id] }]);
    const g = g11(fx);
    expect(g.status).toBe("PASS");
    expect(g.summary).toContain("0 mechanism rule(s) pass, 1 declared with check owed, 0 fail");
    const out = runIn(fx, runApply, []);
    expect(out.stdout).toContain(`rule ${RULE}: declared, check owed, 1 member(s)`);
    expect(out.stdout).not.toContain("FAILS");
  });
});

describe("gate G11", () => {
  it("fails on a stale repo pointer, and the row drops back", () => {
    const fx = tracer();
    writePointers(fx, "repo-handlers", BUILD, [repoCalls()]);
    expect(rowOf(fx).tier).toBe("T4");
    writeRepoFile(fx, HANDLER, LINES.map((l, i) => (i === 2 ? "    IEntity e = api.GetSelectedEntity(1);" : l)).join("\n") + "\n");
    const g = g11(fx);
    expect(g.status).toBe("FAIL");
    expect(g.offenders[0].message).toContain("stale: mod/Scripts/EMCP_WB_World.c:3 text hash differs");
    expect(rowOf(fx).tier).toBe("T3");
  });

  it("fails when script anchors cannot be re-read, and checks them against the pak text", () => {
    const fx = tracer();
    const row = "api:WorldEditorAPI.GetSelectedEntity/1";
    const line = "    IEntity e = api.GetSelectedEntity(0);";
    const decl = scriptPtr({ row, claim: "declares", chain: [], symbol: "GetSelectedEntity", text_sha256: lineSha256(line), line: 2, receiver_type: undefined, callee: undefined, enclosing: { class: "WorldEditorAPI", member: "GetSelectedEntity", visibility: "public" } });
    writePointers(fx, "script-calls", BUILD, [decl]);
    expect(g11(fx).offenders[0].message).toContain("script anchor(s) not re-read");
    const pass = runGates(fx.paths, { gates: ["G11"], pointerSources: { readPak: () => `x\n${line}\n` } }).gates[0];
    expect(pass.status).toBe("PASS");
    const stale = runGates(fx.paths, { gates: ["G11"], pointerSources: { readPak: () => "x\n    other();\n" } }).gates[0];
    expect(stale.offenders[0].message).toContain("text hash differs");
  });

  it("checks an exe signature matches exactly once in the image", () => {
    const image = Buffer.from([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 0, 1, 2, 3]);
    const sig = (bytes: number[]): string => bytes.map((b) => (b < 0 ? "??" : b.toString(16).padStart(2, "0"))).join(" ");
    expect(signatureMatches(image, sig([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17]))).toBe(1);
    expect(signatureMatches(image, sig([2, -1, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17]))).toBe(1);
    expect(signatureMatches(image, sig([9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9, 9]))).toBe(0);
    const twice = Buffer.concat([image, image]);
    expect(signatureMatches(twice, sig([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17]))).toBe(2);
  });

  it("fails on an undeclared mechanism named by a pointer, but keeps the pointer's own T4", () => {
    const fx = tracer();
    writePointers(fx, "repo-handlers", BUILD, [repoCalls({ mechanism: "M-api-call-9" })]);
    expect(rowOf(fx).tier).toBe("T4");
    expect(g11(fx).offenders[0].message).toContain("mechanism M-api-call-9 is not declared");
  });
});

describe("criteria 1 to 4", () => {
  it("counts closed rows apart and never as open (review defects 1 and 12)", () => {
    const rows = [
      mkRow({ id: "a", tier: "T5", tier_evidence: [{ tier: "T5", ref: "live" }] }),
      mkRow({ id: "b", tier: "T5", tier_evidence: [{ tier: "T5", proof: "pointer", ref: "p M e" }] }),
      mkRow({ id: "c", disposition: { kind: "duplicate-of", ref: "a", why: "x", evidence: "EV-s1-001" } }),
      mkRow({ id: "d" }),
      mkRow({ id: "e", paths: [{ path: "none-known", status: "candidate", reason: "r" }], chosen_path: undefined }),
      mkRow({ id: "f", dim: "ui", kind: "control", chosen_path: "gui-automation", tier: "T5", tier_evidence: [{ tier: "T5", proof: "mechanism", ref: "l M e" }] }),
    ];
    const c = computeCriteria(rows, { n: 59, failures: 0 });
    expect(c.c3).toEqual({ rows: 5, closed: 1, live: 1, static: 0, pointer: 1, rule: 0, owed: 1, none: 1 });
    expect(c.c4).toEqual({ rows: 1, closed: 0, live: 0, static: 0, pointer: 0, rule: 1, owed: 0, none: 0 });
    // A closed row already at T2 is closed, never live (adversarial review defect 2).
    expect(c.c2).toMatchObject({ rows: 6, closed: 1, live: 5 });
    expect(c.pooled.upper).toBeLessThan(0.05);
  });

  it("closes a disposed row before reading its tier, even at T5 (review defect 2)", () => {
    const row = mkRow({
      id: "x",
      tier: "T5",
      tier_evidence: [{ tier: "T5", ref: "live" }],
      disposition: { kind: "excluded-policy", ref: "risk_overrides.credential", why: "x", evidence: "EV-s1-001" },
    });
    expect(criterionClass(row, "T5")).toBe("closed");
    expect(criterionClass(row, "T2")).toBe("closed");
  });

  it("counts E05 and E20 T2 as static image evidence, apart from live (review defect 3)", () => {
    const at = (id: string, ref: string): Row =>
      mkRow({ id, dim: "cli", kind: "cli-switch", target_tier: "T2", tier_evidence: [{ tier: "T2", ref }] });
    const rows = [
      at("cli:-a", `E20@${BUILD}`),
      at("cli:-b", `E05@${BUILD}`),
      at("cli:-c", `E02@${BUILD}`),
      at("cli:-d", `E05@1.8.0.13 carried to ${BUILD}`),
    ];
    expect(criterionClass(rows[0], "T2")).toBe("static");
    const c = computeCriteria(rows);
    expect(c.c1).toMatchObject({ rows: 4, static: 3, live: 1 });
    expect(c.c2).toMatchObject({ rows: 4, static: 3, live: 1 });
  });
});
