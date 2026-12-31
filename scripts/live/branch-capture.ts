/**
 * Branch capture for the batteries (PROOF-RULES.md 2.5): records each NET exchange an in-process
 * WorkbenchClient makes, with the handler's answer as Workbench sent it (its `trace` included,
 * before `withoutHandlerTrace` drops it for the tools), and works out from those exchanges the
 * branch keys an evidence record may carry.
 *
 * Nothing in the served code or the batteries changes. The tap observes the client's socket: a
 * battery run under `tsx --import ./scripts/live/branch-capture-hook.ts` gets the tap on the
 * Workbench port, and `writeEvidence` (evidence.ts) asks the active capture for the keys of the
 * exchanges made since the previous record, when its caller gave none.
 *
 * Which keys are written:
 *   - Only repo row pointers (calls, dispatches) of this build whose `handler.class` is the
 *     exchange's APIFunc are read, each with `branchesFromHandlerRun` (scripts/live/branches.ts).
 *   - A pointer's keys are written only when one exchange alone shows every key its chain needs
 *     (`branchKeys`). Keys never combine across exchanges, so two calls that each took half of a
 *     chain do not add up to a proof of the whole. Because a record's keys are read as one set,
 *     a record whose keys would cover a pointer that no single exchange showed whole gets none.
 *   - Trace keys count only under the handler stamp they were marked with: an exchange's trace is
 *     read only when the last Ping answer before it gave a buildStamp equal to the bundle digest of
 *     this tree's handlers; otherwise only the request decides (the trace is dropped). The record
 *     then carries that stamp as `handler_stamp`.
 *   - An error answer, or no answer, gives no key (branches.ts `answerRefusal`).
 * Old records are never back-filled: the step tables hold MCP arguments, not handler requests.
 */

import net from "node:net";
import { censusPaths } from "../../src/census/ledger-io.js";
import { branchKeys, readPointerFiles } from "../../src/census/pointers.js";
import type { PointerRecord } from "../../src/census/schemas.js";
import { HANDLER_TRACE_KEY, decodeInt32LE, decodePascalString, decodeResponse } from "../../src/workbench/protocol.js";
import { branchesFromHandlerRun } from "./branches.js";

/** One NET exchange as the client sent it and Workbench answered it. */
export interface CapturedAnswer {
  apiFunc: string;
  /** The request fields (APIFunc aside). */
  params: Record<string, unknown>;
  /** The decoded answer with its trace, or undefined when it did not decode (an error status). */
  response: unknown;
  /** buildStamp of the last Ping answer before this exchange, or null. */
  stamp: string | null;
}

/** The request a client wrote: `[int32 version][pascal clientId][pascal contentType][pascal JSON]`. */
export function decodeRequestBuffer(buf: Buffer): { apiFunc: string; params: Record<string, unknown> } | null {
  try {
    let at = decodeInt32LE(buf, 0).bytesRead;
    at += decodePascalString(buf, at).bytesRead;
    at += decodePascalString(buf, at).bytesRead;
    const payload = JSON.parse(decodePascalString(buf, at).value) as unknown;
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) return null;
    const { APIFunc, ...params } = payload as Record<string, unknown>;
    return typeof APIFunc === "string" ? { apiFunc: APIFunc, params } : null;
  } catch {
    return null;
  }
}

/** A recorder of exchanges, drained once per evidence record. */
export class BranchCapture {
  private pending: CapturedAnswer[] = [];
  private lastStamp: string | null = null;

  /** `onRecord` sees each exchange as it is recorded (the hook's answer log); its faults are swallowed. */
  constructor(private readonly onRecord?: (a: CapturedAnswer) => void) {}

  /** Record one exchange; a Ping answer's buildStamp becomes the stamp of the exchanges after it. */
  record(apiFunc: string, params: Record<string, unknown>, response: unknown): void {
    const pingStamp =
      apiFunc === "EMCP_WB_Ping" && response && typeof response === "object"
        ? (response as { buildStamp?: unknown }).buildStamp
        : undefined;
    if (typeof pingStamp === "string" && pingStamp) this.lastStamp = pingStamp;
    const entry = { apiFunc, params, response, stamp: this.lastStamp };
    this.pending.push(entry);
    try {
      this.onRecord?.(entry);
    } catch {
      /* the log never stops the capture */
    }
  }

  /** Record one exchange from the raw request and answer bytes. */
  recordRaw(request: Buffer, answer: Buffer): void {
    const req = decodeRequestBuffer(request);
    if (!req) return;
    let response: unknown;
    try {
      response = answer.length ? decodeResponse(answer, { allowEmptyPayload: true }) : undefined;
    } catch {
      response = undefined;
    }
    this.record(req.apiFunc, req.params, response);
  }

  /** The exchanges since the last drain, and forget them. */
  drain(): CapturedAnswer[] {
    const out = this.pending;
    this.pending = [];
    return out;
  }

  get stamp(): string | null {
    return this.lastStamp;
  }
}

/** The answer without its trace (for an exchange whose stamp is not the trusted one). */
function withoutTrace(response: unknown): unknown {
  if (!response || typeof response !== "object" || Array.isArray(response)) return response;
  if (!(HANDLER_TRACE_KEY in response)) return response;
  const copy = { ...(response as Record<string, unknown>) };
  delete copy[HANDLER_TRACE_KEY];
  return copy;
}

export interface BranchesForOptions {
  /** Only pointers whose mcp_action is in this set; null or absent reads every pointer. */
  liveRows?: ReadonlySet<string> | null;
  /** The stamp whose traces are read (the bundle digest); null reads no trace. */
  trustedStamp: string | null;
}

export interface BranchesForResult {
  branches: string[];
  /** Pointer ids whose full key set one exchange showed. */
  pointers: string[];
  /** Whether any written key came from an exchange whose trace was read. */
  traceRead: boolean;
  /** Pointers the union of the keys would cover though no one exchange showed them (keys withheld). */
  withheld: string[];
}

/** The branch keys `answers` show, under the rules in the module notes. */
export function branchesFor(
  answers: readonly CapturedAnswer[],
  pointers: readonly PointerRecord[],
  opts: BranchesForOptions,
): BranchesForResult {
  const byClass = new Map<string, PointerRecord[]>();
  for (const p of pointers) {
    if (p.kind !== "repo" || (p.claim !== "calls" && p.claim !== "dispatches")) continue;
    if (opts.liveRows && !opts.liveRows.has(p.mcp_action)) continue;
    const cls = p.handler?.class;
    if (!cls) continue;
    const list = byClass.get(cls) ?? [];
    list.push(p);
    byClass.set(cls, list);
  }
  const keys = new Set<string>();
  const used = new Set<string>();
  let traceRead = false;
  for (const a of answers) {
    const list = byClass.get(a.apiFunc);
    if (!list) continue;
    const trusted = opts.trustedStamp !== null && a.stamp === opts.trustedStamp;
    const response = trusted ? a.response : withoutTrace(a.response);
    for (const p of list) {
      const need = branchKeys(p);
      if (need.length === 0) continue;
      const reading = branchesFromHandlerRun(p, { request: a.params, response });
      if (reading.refused) continue;
      if (!need.every((k) => reading.taken.includes(k))) continue;
      for (const k of need) keys.add(k);
      used.add(p.id);
      if (trusted) traceRead = true;
    }
  }
  // The record's keys are read as one set (pointers.ts branchEvidence): a pointer that no single
  // exchange showed whole must not find every key it needs in the union of the others. When one
  // would, the record gets no key at all.
  const withheld = pointers
    .filter((p) => !used.has(p.id))
    .filter((p) => {
      const need = branchKeys(p);
      return need.length > 0 && need.every((k) => keys.has(k));
    })
    .map((p) => p.id);
  if (withheld.length) return { branches: [], pointers: [], traceRead: false, withheld: withheld.sort() };
  return { branches: [...keys].sort(), pointers: [...used].sort(), traceRead, withheld: [] };
}

/**
 * Tap every socket this process connects to `host:port`: the bytes it writes and the bytes it
 * reads are recorded into `capture` when the exchange ends. The socket's own behaviour is not
 * touched (no byte, event or error changes; a fault in the tap is swallowed). Returns the undo.
 */
export function tapSockets(capture: BranchCapture, target: { host: string; port: number }): () => void {
  const proto = net.Socket.prototype as unknown as { connect: (...args: unknown[]) => unknown };
  const original = proto.connect;
  const matches = (args: unknown[]): boolean => {
    let port: unknown;
    let host: unknown;
    const first = args[0];
    const opts = Array.isArray(first) ? first[0] : first;
    if (opts && typeof opts === "object") {
      port = (opts as { port?: unknown }).port;
      host = (opts as { host?: unknown }).host;
    } else {
      port = first;
      host = typeof args[1] === "string" ? args[1] : undefined;
    }
    return Number(port) === target.port && (host === undefined || host === target.host || (target.host === "127.0.0.1" && host === "localhost"));
  };
  proto.connect = function tapped(this: net.Socket, ...args: unknown[]): unknown {
    try {
      if (!(this as unknown as { __emcpTapped?: boolean }).__emcpTapped && matches(args)) observe(this, capture);
    } catch {
      /* the tap never changes the connection */
    }
    return original.apply(this, args);
  };
  return () => {
    proto.connect = original;
  };
}

function observe(socket: net.Socket, capture: BranchCapture): void {
  (socket as unknown as { __emcpTapped?: boolean }).__emcpTapped = true;
  const sent: Buffer[] = [];
  const got: Buffer[] = [];
  let done = false;
  const wrap = (name: "write" | "end"): void => {
    const orig = socket[name] as (...a: unknown[]) => unknown;
    (socket as unknown as Record<string, unknown>)[name] = function (this: net.Socket, ...a: unknown[]): unknown {
      try {
        if (Buffer.isBuffer(a[0])) sent.push(a[0]);
      } catch {
        /* ignore */
      }
      return orig.apply(this, a);
    };
  };
  wrap("write");
  wrap("end");
  const finish = (): void => {
    if (done) return;
    done = true;
    try {
      if (sent.length) capture.recordRaw(Buffer.concat(sent), Buffer.concat(got));
    } catch {
      /* ignore */
    }
  };
  socket.on("data", (c: Buffer) => {
    if (!done) got.push(c);
  });
  socket.on("end", finish);
  socket.on("close", finish);
}

/** The process-wide capture the hook installs and `writeEvidence` reads (by symbol, no import). */
export const ACTIVE_CAPTURE = Symbol.for("emcp.live.branchCapture");

/** What `writeEvidence` adds to a record: the keys and, when a trace was read, its stamp. */
export interface RecordBranches {
  branches: string[];
  handler_stamp?: string;
}

/** The global the hook sets: one call per evidence record. */
export interface ActiveCapture {
  forRecord(build: string, callerStamp?: string): RecordBranches | null;
}

export function setActiveCapture(a: ActiveCapture | null): void {
  (globalThis as Record<symbol, unknown>)[ACTIVE_CAPTURE] = a ?? undefined;
}

export function activeCapture(): ActiveCapture | null {
  return ((globalThis as Record<symbol, unknown>)[ACTIVE_CAPTURE] as ActiveCapture | undefined) ?? null;
}

/** Repo row pointers of `build` from the census pointer files. */
export function loadRepoPointers(build: string, root?: string): PointerRecord[] {
  return readPointerFiles(censusPaths(root), build)
    .pointers.map((lp) => lp.p)
    .filter((p) => p.kind === "repo");
}

/**
 * An ActiveCapture over `capture`: each record takes the exchanges since the last one. Null when
 * the record is of another build or the exchanges show no complete chain. A caller's own
 * handler_stamp that differs from the trusted one turns trace reading off for that record.
 */
export function captureForRecords(
  capture: BranchCapture,
  build: string,
  trustedStamp: () => string | null,
  pointers: () => readonly PointerRecord[],
): ActiveCapture {
  return {
    forRecord(recordBuild: string, callerStamp?: string): RecordBranches | null {
      const answers = capture.drain();
      if (recordBuild !== build || answers.length === 0) return null;
      let stamp = trustedStamp();
      if (callerStamp !== undefined && callerStamp !== stamp) stamp = null;
      const res = branchesFor(answers, pointers(), { trustedStamp: stamp });
      if (res.branches.length === 0) return null;
      return { branches: res.branches, ...(res.traceRead && stamp ? { handler_stamp: stamp } : {}) };
    },
  };
}
