import { describe, it, expect, afterEach } from "vitest";
import { createServer, type Server, type Socket } from "node:net";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  BranchCapture,
  branchesFor,
  captureForRecords,
  decodeRequestBuffer,
  setActiveCapture,
  tapSockets,
} from "../../scripts/live/branch-capture.js";
import { writeEvidence } from "../../scripts/live/evidence.js";
import { defaultPlaceholderContext } from "../../scripts/live/paths.js";
import type { PointerRecord } from "../../src/census/schemas.js";
import { WorkbenchClient, bundleDigest } from "../../src/workbench/client.js";
import { encodePascalString, encodeRequest } from "../../src/workbench/protocol.js";

const FILE = "mod/Scripts/WorkbenchGame/EnfusionMCP/EMCP_WB_Meta.c";
const H = "08b09da8" + "0".repeat(56);
const at = (h: string, member = "EMCP_WB_Meta.GetMeta") => `${FILE}#${h}@${member}`;
const STAMP = "6eece175" + "a".repeat(32);
const ACTION_GUARD = { cond: 'req.action == "get"', at: at("1".repeat(64), "EMCP_WB_Meta.GetResponse"), side: "then" as const };
const TRACE_GUARD = { cond: "meta != null", at: at(H), side: "then" as const };

function ptr(over: Partial<Record<string, unknown>> = {}, guards: { cond: string; at: string; side: "then" | "else" }[] = [ACTION_GUARD, TRACE_GUARD]): PointerRecord {
  return {
    id: "00000000000000a1",
    row: "api:MetaFile.GetResourceID/0",
    kind: "repo",
    claim: "calls",
    build: "1.9.0.42",
    mcp_action: "mcp:action/wb_meta.get",
    handler: { class: "EMCP_WB_Meta", method: "GetResponse" },
    chain: [
      { at: at("2".repeat(64), "EMCP_WB_Meta.GetResponse"), to: at("3".repeat(64)), via: "direct", guards, confidence: "V" },
    ],
    mechanism: "M-net-api-meta-1",
    confidence: "V",
    ...over,
  } as unknown as PointerRecord;
}

const answer = (response: unknown, stamp: string | null = STAMP, params: Record<string, unknown> = { action: "get" }) => ({
  apiFunc: "EMCP_WB_Meta",
  params,
  response,
  stamp,
});
const TRACED = { status: "ok", trace: ["EMCP_WB_Meta.GetMeta#08b09da8|then"] };

describe("branchesFor", () => {
  it("writes the chain's keys from the request and a trace under the trusted stamp", () => {
    const r = branchesFor([answer(TRACED)], [ptr()], { trustedStamp: STAMP });
    expect(r.branches).toEqual([`${ACTION_GUARD.at}|then`, `${TRACE_GUARD.at}|then`].sort());
    expect(r.traceRead).toBe(true);
    expect(r.pointers).toEqual(["00000000000000a1"]);
  });

  it("reads no trace under another stamp, or with no trusted stamp", () => {
    expect(branchesFor([answer(TRACED, "ffffffff")], [ptr()], { trustedStamp: STAMP }).branches).toEqual([]);
    expect(branchesFor([answer(TRACED)], [ptr()], { trustedStamp: null }).branches).toEqual([]);
    // A chain the request alone decides still counts, without the trace.
    const reqOnly = branchesFor([answer({ status: "ok" }, null)], [ptr({}, [ACTION_GUARD])], { trustedStamp: null });
    expect(reqOnly).toMatchObject({ branches: [`${ACTION_GUARD.at}|then`], traceRead: false });
  });

  it("gives no key for an error answer or no answer", () => {
    expect(branchesFor([answer({ status: "error", trace: TRACED.trace })], [ptr()], { trustedStamp: STAMP }).branches).toEqual([]);
    expect(branchesFor([answer(undefined)], [ptr()], { trustedStamp: STAMP }).branches).toEqual([]);
  });

  it("never adds keys up across exchanges", () => {
    // One call takes the action guard only (other action); another shows the trace guard only.
    const a1 = answer({ status: "ok" }, STAMP, { action: "get" });
    const a2 = answer(TRACED, STAMP, { action: "list" });
    expect(branchesFor([a1, a2], [ptr()], { trustedStamp: STAMP }).branches).toEqual([]);
  });

  it("withholds a record's keys when their union covers a pointer no single exchange showed", () => {
    const g1 = { cond: "a != null", at: at(H), side: "then" as const };
    const g2 = { cond: "b != null", at: at("aaaaaaaa" + "0".repeat(56)), side: "else" as const };
    const p1 = ptr({ id: "00000000000000b1" }, [ACTION_GUARD, g1]);
    const p2 = ptr({ id: "00000000000000b2" }, [ACTION_GUARD, g2]);
    const p3 = ptr({ id: "00000000000000b3" }, [ACTION_GUARD, g1, g2]);
    const e1 = answer({ status: "ok", trace: ["EMCP_WB_Meta.GetMeta#08b09da8|then", "EMCP_WB_Meta.GetMeta#aaaaaaaa|then"] });
    const e2 = answer({ status: "ok", trace: ["EMCP_WB_Meta.GetMeta#08b09da8|else", "EMCP_WB_Meta.GetMeta#aaaaaaaa|else"] });
    // Each exchange alone shows p1 or p2 whole; together their keys would cover p3, which neither ran.
    expect(branchesFor([e1], [p1, p2, p3], { trustedStamp: STAMP }).branches).toHaveLength(2);
    expect(branchesFor([e1, e2], [p1, p2, p3], { trustedStamp: STAMP })).toMatchObject({
      branches: [],
      withheld: ["00000000000000b3"],
    });
    // One exchange that ran p3's path shows all three, and nothing is withheld.
    const e3 = answer({ status: "ok", trace: ["EMCP_WB_Meta.GetMeta#08b09da8|then", "EMCP_WB_Meta.GetMeta#aaaaaaaa|else"] });
    expect(branchesFor([e3], [p1, p2, p3], { trustedStamp: STAMP })).toMatchObject({
      pointers: ["00000000000000b1", "00000000000000b2", "00000000000000b3"],
      withheld: [],
    });
  });

  it("reads only pointers of the answering handler, and of the live rows when given", () => {
    const other = ptr({ handler: { class: "EMCP_WB_Other", method: "GetResponse" } });
    expect(branchesFor([answer(TRACED)], [other], { trustedStamp: STAMP }).branches).toEqual([]);
    expect(branchesFor([answer(TRACED)], [ptr()], { trustedStamp: STAMP, liveRows: new Set(["mcp:action/wb_x.y"]) }).branches).toEqual([]);
    expect(branchesFor([answer(TRACED)], [ptr()], { trustedStamp: STAMP, liveRows: new Set(["mcp:action/wb_meta.get"]) }).branches).toHaveLength(2);
  });
});

describe("BranchCapture", () => {
  it("stamps exchanges with the last Ping, hands each to onRecord, and survives its faults", () => {
    const seen: string[] = [];
    const c = new BranchCapture((a) => {
      seen.push(`${a.apiFunc}:${a.stamp}`);
      throw new Error("log fault");
    });
    c.record("EMCP_WB_Meta", {}, { status: "ok" });
    c.record("EMCP_WB_Ping", {}, { status: "ok", buildStamp: "s1" });
    c.record("EMCP_WB_Meta", {}, { status: "ok" });
    expect(seen).toEqual(["EMCP_WB_Meta:null", "EMCP_WB_Ping:s1", "EMCP_WB_Meta:s1"]);
    expect(c.drain()).toHaveLength(3);
    expect(c.drain()).toHaveLength(0);
  });
});

describe("decodeRequestBuffer", () => {
  it("reads the APIFunc and the fields a client wrote", () => {
    expect(decodeRequestBuffer(encodeRequest("ClaudeMCP", "EMCP_WB_Meta", { action: "get", path: "x" }))).toEqual({
      apiFunc: "EMCP_WB_Meta",
      params: { action: "get", path: "x" },
    });
    expect(decodeRequestBuffer(Buffer.from([1, 2]))).toBeNull();
  });
});

describe("socket tap with the real client", () => {
  // The client pings first and refuses a stamp other than this tree's bundle digest.
  const DIGEST = bundleDigest()!;
  let server: Server | null = null;
  let untap: (() => void) | null = null;
  afterEach(async () => {
    untap?.();
    untap = null;
    setActiveCapture(null);
    if (server) await new Promise<void>((r) => server!.close(() => r()));
    server = null;
  });

  async function serve(reply: (apiFunc: string) => unknown): Promise<number> {
    server = createServer((socket: Socket) => {
      const chunks: Buffer[] = [];
      socket.on("error", () => {});
      socket.on("data", (c) => chunks.push(c));
      socket.on("end", () => {
        const req = decodeRequestBuffer(Buffer.concat(chunks))!;
        socket.end(Buffer.concat([encodePascalString("Ok"), encodePascalString(JSON.stringify(reply(req.apiFunc)))]));
      });
    });
    await new Promise<void>((r) => server!.listen(0, "127.0.0.1", () => r()));
    const a = server.address();
    return a && typeof a !== "string" ? a.port : 0;
  }

  it("records the answer with its trace while the client still sees it without", async () => {
    const port = await serve((f) => (f === "EMCP_WB_Ping" ? { status: "ok", buildStamp: DIGEST } : TRACED));
    const capture = new BranchCapture();
    untap = tapSockets(capture, { host: "127.0.0.1", port });
    const client = new WorkbenchClient("127.0.0.1", port);
    const seen = await client.call<Record<string, unknown>>("EMCP_WB_Meta", { action: "get" });
    expect(seen.trace).toBeUndefined();
    const got = capture.drain();
    const meta = got.filter((a) => a.apiFunc === "EMCP_WB_Meta");
    expect(meta).toHaveLength(1);
    expect(meta[0].params).toEqual({ action: "get" });
    expect((meta[0].response as { trace?: unknown }).trace).toEqual(TRACED.trace);
  });

  it("puts the keys and the stamp on the next evidence record, once", async () => {
    const port = await serve((f) => (f === "EMCP_WB_Ping" ? { status: "ok", buildStamp: DIGEST } : TRACED));
    const capture = new BranchCapture();
    untap = tapSockets(capture, { host: "127.0.0.1", port });
    setActiveCapture(captureForRecords(capture, "1.9.0.42", () => DIGEST, () => [ptr()]));
    const client = new WorkbenchClient("127.0.0.1", port);
    await client.call("EMCP_WB_Ping", {});
    await client.call("EMCP_WB_Meta", { action: "get" });
    const dir = mkdtempSync(join(tmpdir(), "bc-ev-"));
    try {
      const ctx = defaultPlaceholderContext();
      const first = writeEvidence(dir, "bc1", { ran: "step 1", build: "1.9.0.42", result_summary: "ok" }, ctx).record;
      expect(first.branches).toEqual([`${ACTION_GUARD.at}|then`, `${TRACE_GUARD.at}|then`].sort());
      expect(first.handler_stamp).toBe(DIGEST);
      // Drained: the next record has no exchange of its own and gets nothing.
      const second = writeEvidence(dir, "bc1", { ran: "step 2", build: "1.9.0.42", result_summary: "ok" }, ctx).record;
      expect(second.branches).toBeUndefined();
      // A caller's own branches are kept as given.
      await client.call("EMCP_WB_Meta", { action: "get" });
      const third = writeEvidence(dir, "bc1", { ran: "step 3", build: "1.9.0.42", result_summary: "ok", branches: [] }, ctx).record;
      expect(third.branches).toEqual([]);
      // A caller stamp other than the trusted one turns trace reading off.
      await client.call("EMCP_WB_Meta", { action: "get" });
      const fourth = writeEvidence(dir, "bc1", { ran: "step 4", build: "1.9.0.42", result_summary: "ok", handler_stamp: "old" }, ctx).record;
      expect(fourth.branches).toBeUndefined();
      expect(JSON.parse(readFileSync(join(dir, `${first.id}.json`), "utf8")).branches).toHaveLength(2);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("drains the capture on every record, so one step's exchanges never reach the next", async () => {
    const port = await serve((f) => (f === "EMCP_WB_Ping" ? { status: "ok", buildStamp: DIGEST } : TRACED));
    const capture = new BranchCapture();
    untap = tapSockets(capture, { host: "127.0.0.1", port });
    setActiveCapture(captureForRecords(capture, "1.9.0.42", () => DIGEST, () => [ptr()]));
    const client = new WorkbenchClient("127.0.0.1", port);
    await client.call("EMCP_WB_Ping", {});
    const dir = mkdtempSync(join(tmpdir(), "bc-drain-"));
    try {
      const ctx = defaultPlaceholderContext();
      const base = { build: "1.9.0.42", result_summary: "ok" };
      // A caller's own branches: kept as given, and the step's exchanges are still drained.
      await client.call("EMCP_WB_Meta", { action: "get" });
      const given = writeEvidence(dir, "bc2", { ...base, ran: "step 1", branches: ["given"] }, ctx).record;
      expect(given.branches).toEqual(["given"]);
      const afterGiven = writeEvidence(dir, "bc2", { ...base, ran: "step 2" }, ctx).record;
      expect(afterGiven.branches).toBeUndefined();
      // A record of another kind takes no keys, and drains them too.
      await client.call("EMCP_WB_Meta", { action: "get" });
      const other = writeEvidence(dir, "bc2", { ...base, ran: "step 3", kind: "offline-review" }, ctx).record;
      expect(other.branches).toBeUndefined();
      const afterOther = writeEvidence(dir, "bc2", { ...base, ran: "step 4" }, ctx).record;
      expect(afterOther.branches).toBeUndefined();
      // The capture still works for the next live-session record of its own.
      await client.call("EMCP_WB_Meta", { action: "get" });
      const own = writeEvidence(dir, "bc2", { ...base, ran: "step 5" }, ctx).record;
      expect(own.branches).toEqual([`${ACTION_GUARD.at}|then`, `${TRACE_GUARD.at}|then`].sort());
      expect(capture.drain()).toEqual([]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
