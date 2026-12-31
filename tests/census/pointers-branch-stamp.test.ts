/**
 * Branch evidence and the handler build stamp (PROOF-RULES.md 2.5; src/census/pointers.ts
 * `branchEvidence`): trace keys hold only under the stamp of the handler set that marked them, so
 * an evidence record whose `handler_stamp` is not the bundle digest of this tree's handlers shows
 * no branch. A record without a stamp is read for request-decided keys only: it shows no key of a
 * handler chain that only a trace can show.
 */
import { describe, it, expect } from "vitest";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  HANDLER_DIR,
  evaluatePointers,
  lineSha256,
  pointerAnchor,
  pointerId,
  traceOnlyKeys,
  type MechanismIntake,
  type PointerContext,
  type PointerIntake,
} from "../../src/census/pointers.js";
import type { LiveResult, PointerRecord, Row } from "../../src/census/schemas.js";
import { bundleDigest } from "../../src/workbench/client.js";

const BUILD = "1.0.0.1";
const METHOD = "api:WorldEditorAPI.GetSelectedEntity/1";
const ACTION = "mcp:action/wb_world.getSelection";
const HA = "mcp:handler-action/EMCP_WB_World.getSelection";
const HANDLER = "mod/Scripts/EMCP_WB_World.c";
const LINES = [
  "class EMCP_WB_World {",
  "  override void GetResponse() {",
  "    IEntity e = api.GetSelectedEntity(0);",
  "    return Dispatch(req);",
  "  }",
];
const SHA = LINES.map(lineSha256);
const ENTRY = `${HANDLER}#${SHA[1]}@EMCP_WB_World.GetResponse`;
const GUARD = { cond: 'req.action == "getSelection"', at: `${ENTRY}#guard`, side: "then" as const };
const KEY = `${GUARD.at}|then`;
const NO_RULES: MechanismIntake = { rules: [], issues: [], sha256: null };
const EV = "EV-s1-009";
const LIVE: LiveResult[] = [
  { test: "branches:x", rows: [ACTION], verdict: "pass", oracle: "state-readback", evidence: EV },
];

function guarded(): PointerRecord {
  const r = {
    id: "0000000000000000",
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
    chain: [{ at: ENTRY, to: ENTRY, via: "direct", guards: [GUARD], confidence: "V" }],
    mechanism: null,
    confidence: "V",
    generator: { name: "repo-handlers", version: "1.0.0", commit: "abcdef1" },
    generated: "2026-12-18T12:00:00Z",
  } as unknown as PointerRecord;
  return { ...r, id: pointerId(r.row, r.claim, pointerAnchor(r)) };
}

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
    mcp: [],
    mcp_proposed: [],
    tests: [],
    unverified: [],
    chosen_path: "net-api-handler",
    ...over,
  } as Row;
}

function intakeOf(p: PointerRecord): PointerIntake {
  return {
    files: [],
    otherBuilds: [],
    issues: [],
    entries: null,
    pointers: [{ p, file: "pointers/t/1.0.0.1.jsonl", line: 1, anchor: pointerAnchor(p) }],
  };
}

/** A repository holding the handler file the pointer cites and, optionally, an EMCP handler set. */
function repoWith(handlerSet: boolean): string {
  const repo = mkdtempSync(join(tmpdir(), "ptr-stamp-"));
  mkdirSync(join(repo, "mod", "Scripts"), { recursive: true });
  writeFileSync(join(repo, HANDLER), LINES.join("\n") + "\n");
  if (handlerSet) {
    mkdirSync(join(repo, HANDLER_DIR), { recursive: true });
    writeFileSync(join(repo, HANDLER_DIR, "EMCP_WB_Ping.c"), "class EMCP_WB_Ping {}\n");
  }
  return repo;
}

function ctxOf(
  repo: string,
  record: Record<string, unknown>,
  extra: Partial<PointerContext> = {},
): PointerContext {
  const ha = mkRow({
    id: HA,
    dim: "mcp",
    kind: "handler-action",
    mcp: [{ action: ACTION, role: "drive" }],
  });
  return {
    build: BUILD,
    repo,
    rows: [mkRow({ id: METHOD }), ha],
    terminal: new Set(["excluded-policy", "blocked"]),
    mcpActions: new Set([ACTION]),
    liveResults: LIVE,
    weakOracle: "returned-true-only",
    evidence: (id) => (id === EV ? { ok: true, record } : { ok: false, message: "missing" }),
    l08: null,
    image: null,
    guiRowsEnabled: new Set(),
    ...extra,
  };
}

const driveOf = (ctx: PointerContext) =>
  evaluatePointers(intakeOf(guarded()), NO_RULES, ctx).facts.get(METHOD)?.drive;

describe("branch evidence under the handler build stamp (2.5)", () => {
  const repo = repoWith(false);

  it("reads a record stamped with the current digest", () => {
    expect(
      driveOf(ctxOf(repo, { branches: [KEY], handler_stamp: "abc" }, { handlerStamp: "abc" })),
    ).toEqual({
      action: ACTION,
      ref: `${guarded().id} branch branches:x ${EV}`,
    });
  });

  it("refuses a record stamped by another handler set", () => {
    expect(
      driveOf(ctxOf(repo, { branches: [KEY], handler_stamp: "old" }, { handlerStamp: "abc" })),
    ).toBeUndefined();
  });

  it("refuses every stamped record when there is no current digest", () => {
    expect(
      driveOf(ctxOf(repo, { branches: [KEY], handler_stamp: "abc" }, { handlerStamp: null })),
    ).toBeUndefined();
  });

  it("reads an unstamped record (request-decided keys) as before", () => {
    expect(driveOf(ctxOf(repo, { branches: [KEY] }, { handlerStamp: "abc" }))?.action).toBe(ACTION);
  });

  it("takes no trace-only key from an unstamped record; a stamped one may carry it", () => {
    const state = { cond: "found != null", at: `${ENTRY}#state`, side: "then" as const };
    const p0 = guarded();
    const traced = { ...p0, chain: [{ ...p0.chain[0], guards: [GUARD, state] }] } as PointerRecord;
    const p = {
      ...traced,
      id: pointerId(traced.row, traced.claim, pointerAnchor(traced)),
    } as PointerRecord;
    const keys = [KEY, `${state.at}|then`];
    expect(traceOnlyKeys(p)).toEqual(new Set([`${state.at}|then`]));
    const drive = (record: Record<string, unknown>) =>
      evaluatePointers(
        intakeOf(p),
        NO_RULES,
        ctxOf(repo, record, { handlerStamp: "abc" }),
      ).facts.get(METHOD)?.drive;
    expect(drive({ branches: keys })).toBeUndefined();
    expect(drive({ branches: keys, handler_stamp: "abc" })?.action).toBe(ACTION);
    // A script chain has no handler trace: its keys are not trace-only.
    expect(traceOnlyKeys({ ...p, kind: "script" } as PointerRecord).size).toBe(0);
  });

  it("defaults the current stamp to the digest of the repository's handler folder", () => {
    const withSet = repoWith(true);
    const digest = bundleDigest(join(withSet, HANDLER_DIR));
    expect(digest).toMatch(/^[0-9a-f]{40}$/);
    expect(driveOf(ctxOf(withSet, { branches: [KEY], handler_stamp: digest }))?.action).toBe(
      ACTION,
    );
    expect(
      driveOf(ctxOf(withSet, { branches: [KEY], handler_stamp: "0".repeat(40) })),
    ).toBeUndefined();
    // No handler folder: no digest, so a stamped record is refused.
    expect(driveOf(ctxOf(repo, { branches: [KEY], handler_stamp: digest }))).toBeUndefined();
  });
});
