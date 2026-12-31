/**
 * Branch evidence from a NET API handler run (PROOF-RULES.md 2.5). A pointer chain into an EMCP
 * handler lists the guards between its hops with the side the anchor needs. This module works out,
 * from the request the harness sent and the answer the handler returned, which of those guards
 * the run shows on which side, as the keys `branchKeys` (src/census/pointers.ts) asks for:
 * `<guard at>|<side>`.
 *
 * Only guards the run decides are recorded, and only when the handler answered without an error
 * (an error answer may have returned before a later guard was reached). Two sources decide:
 *   - The request, for the guards it settles:
 *     - `!req`: the request object was read, so `else`.
 *     - `req.<field> == "<lit>"` / `!= "<lit>"`: the field the harness sent, compared as written.
 *     - `!req.<field>`: `then` when the field sent is missing, empty, false or 0.
 *   - The handler's own trace (FINISH-PLAN.md section 10): the answer's `trace` array, one entry
 *     `<Class>.<Method>#<8 hex>|<side>` per guard side that ran (EMCP_WB_Trace.Mark). An entry
 *     decides a guard whose anchor names the same `@<Class>.<Method>` and whose line hash starts
 *     with the 8 hex; every side seen is written, so a side the chain does not need shows as taken
 *     and the needed key stays absent.
 * A guard neither source decides (an answer without a trace, from a handler set built before it,
 * or a guard no Mark covers) is undecided and its key is never written.
 */

import { requestDecidable } from "../../src/census/pointers.js";
import type { PointerRecord } from "../../src/census/schemas.js";
import { handlerTrace, type HandlerTraceEntry } from "../../src/workbench/protocol.js";

export interface HandlerRun {
  /** The request fields sent (the `APIFunc` key aside). */
  request: Record<string, unknown>;
  /** The decoded handler answer, or undefined when the call failed. */
  response: unknown;
}

export interface BranchReading {
  /** Keys the run shows taken. */
  taken: string[];
  /** Guard keys (with the side the chain needs) the run cannot decide. */
  undecided: string[];
  /** Why nothing was read (an error answer, no answer), or null. */
  refused: string | null;
}

const FIELD_COMPARE = /^req\.([A-Za-z_]\w*)\s*(==|!=)\s*"((?:[^"\\]|\\.)*)"$/;
const FIELD_NOT = /^!\s*req\.([A-Za-z_]\w*)$/;
const NO_REQ = /^!\s*req$/;

/** Whether a guard condition is decided by the request alone (the classes listed above). */
export { requestDecidable };

/** The side a request-decidable guard took for `request`, or null when not decidable. */
export function guardSide(cond: string, request: Record<string, unknown>): "then" | "else" | null {
  const c = cond.trim();
  if (NO_REQ.test(c)) return "else";
  const cmp = FIELD_COMPARE.exec(c);
  if (cmp) {
    const sent = request[cmp[1]];
    const lit = JSON.parse(`"${cmp[3]}"`) as string;
    const equal = typeof sent === "string" && sent === lit;
    return (cmp[2] === "==") === equal ? "then" : "else";
  }
  const not = FIELD_NOT.exec(c);
  if (not) {
    const v = request[not[1]];
    return v === undefined || v === null || v === "" || v === false || v === 0 ? "then" : "else";
  }
  return null;
}

/** Why a handler answer cannot carry branch evidence, or null when it can. */
export function answerRefusal(response: unknown): string | null {
  if (response === undefined || response === null) return "no answer";
  if (typeof response !== "object" || Array.isArray(response)) return "the answer is not an object";
  const status = (response as { status?: unknown }).status;
  if (typeof status === "string" && status.toLowerCase() === "error") return "the handler answered an error";
  return null;
}

const REPO_GUARD_AT = /#([0-9a-f]{64})@([A-Za-z_]\w*\.[A-Za-z_]\w*)$/;

/** The sides `trace` shows for the guard anchored at `at` (a repo anchor), in trace order. */
export function traceSides(at: string, trace: readonly HandlerTraceEntry[]): ("then" | "else")[] {
  const m = REPO_GUARD_AT.exec(at);
  if (!m) return [];
  const sides: ("then" | "else")[] = [];
  for (const e of trace)
    if (e.member === m[2] && m[1].startsWith(e.hash) && !sides.includes(e.side)) sides.push(e.side);
  return sides;
}

/** The branch keys one handler run shows for `p`'s chain (see the module notes). */
export function branchesFromHandlerRun(p: PointerRecord, run: HandlerRun): BranchReading {
  const guards = p.chain.flatMap((h) => h.guards);
  const undecidedAll = [...new Set(guards.map((g) => `${g.at}|${g.side}`))];
  const refused = answerRefusal(run.response);
  if (refused) return { taken: [], undecided: undecidedAll, refused };
  const trace = handlerTrace(run.response) ?? [];
  const taken = new Set<string>();
  const undecided = new Set<string>();
  for (const g of guards) {
    const side = guardSide(g.cond, run.request);
    const seen = traceSides(g.at, trace);
    if (side !== null) taken.add(`${g.at}|${side}`);
    for (const s of seen) taken.add(`${g.at}|${s}`);
    if (side === null && seen.length === 0) undecided.add(`${g.at}|${g.side}`);
  }
  // A preprocessor guard is never decided by a handler answer.
  if (p.kind === "script") for (const d of p.ifdef) undecided.add(`ifdef:${d}`);
  return { taken: [...taken].sort(), undecided: [...undecided].sort(), refused: null };
}
