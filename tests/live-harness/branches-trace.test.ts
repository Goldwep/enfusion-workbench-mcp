import { describe, it, expect } from "vitest";
import { branchesFromHandlerRun, traceSides } from "../../scripts/live/branches.js";
import type { PointerRecord } from "../../src/census/schemas.js";

const FILE = "mod/Scripts/WorkbenchGame/EnfusionMCP/EMCP_WB_X.c";
const hash = (h: string) => h.repeat(64).slice(0, 64);
const anchor = (h: string, member = "EMCP_WB_X.GetResponse") => `${FILE}#${hash(h)}@${member}`;

function ptr(guards: Array<{ cond: string; at: string; side: "then" | "else" }>): PointerRecord {
  return {
    id: "0000000000000001",
    row: "api:A.a/0",
    kind: "repo",
    claim: "calls",
    build: "1.9.0.42",
    chain: [{ at: anchor("1"), to: anchor("2"), via: "direct", guards, confidence: "V" }],
    mechanism: null,
    confidence: "V",
  } as unknown as PointerRecord;
}

describe("branches from the handler trace", () => {
  const p = ptr([
    { cond: "!req", at: anchor("3"), side: "else" },
    { cond: "!api", at: anchor("4"), side: "else" },
    { cond: "found.Count() == 0", at: anchor("5", "EMCP_WB_X.Lookup"), side: "then" },
    { cond: "!FindDoc(doc, resp)", at: anchor("6"), side: "else" },
  ]);

  it("decides the guards the trace marks, by member and hash prefix", () => {
    const r = branchesFromHandlerRun(p, {
      request: {},
      response: {
        status: "ok",
        trace: [
          `EMCP_WB_X.GetResponse#${hash("4").slice(0, 8)}|else`,
          `EMCP_WB_X.Lookup#${hash("5").slice(0, 8)}|then`,
          // Same hash, another member: decides nothing here.
          `EMCP_WB_X.Other#${hash("6").slice(0, 8)}|else`,
        ],
      },
    });
    expect(r.refused).toBeNull();
    expect(r.taken).toEqual(
      [
        `${anchor("3")}|else`,
        `${anchor("4")}|else`,
        `${anchor("5", "EMCP_WB_X.Lookup")}|then`,
      ].sort(),
    );
    expect(r.undecided).toEqual([`${anchor("6")}|else`]);
  });

  it("writes every side the trace shows, the chain's or not", () => {
    const r = branchesFromHandlerRun(p, {
      request: {},
      response: { status: "ok", trace: [`EMCP_WB_X.GetResponse#${hash("4").slice(0, 8)}|then`] },
    });
    expect(r.taken).toContain(`${anchor("4")}|then`);
    expect(r.taken).not.toContain(`${anchor("4")}|else`);
  });

  it("reads no trace from an error answer, and treats an answer without one as before", () => {
    const err = branchesFromHandlerRun(p, {
      request: {},
      response: { status: "error", trace: [`EMCP_WB_X.GetResponse#${hash("4").slice(0, 8)}|else`] },
    });
    expect(err.taken).toEqual([]);
    const old = branchesFromHandlerRun(p, { request: {}, response: { status: "ok" } });
    expect(old.taken).toEqual([`${anchor("3")}|else`]);
    expect(old.undecided).toHaveLength(3);
  });

  it("matches only repo anchors and well-formed entries", () => {
    const e = {
      member: "EMCP_WB_X.GetResponse",
      hash: hash("4").slice(0, 8),
      side: "else" as const,
    };
    expect(traceSides(anchor("4"), [e, e])).toEqual(["else"]);
    expect(traceSides("core/data.pak:scripts/a.c#x@A.b", [e])).toEqual([]);
    const bad = branchesFromHandlerRun(p, {
      request: {},
      response: {
        status: "ok",
        trace: ["not an entry", `EMCP_WB_X.GetResponse#${hash("4").slice(0, 8)}|maybe`],
      },
    });
    expect(bad.taken).toEqual([`${anchor("3")}|else`]);
  });
});
