import { describe, expect, it } from "vitest";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  batchText,
  reprove,
  run,
  type EvidenceRec,
  type ResultFile,
} from "../../scripts/census/reprove.js";
import type { LiveResult } from "../../src/census/schemas.js";
import { makeCensus, runIn, writeEvidence, writeLiveResults } from "./helpers.js";

const NEW = "2.0";
const SCRIPT = "tests/live/w1.live.ts";

function old(test: string, rows: string[], extra: Partial<LiveResult> = {}): LiveResult {
  return {
    test,
    rows,
    verdict: "pass",
    oracle: "state-readback",
    evidence: "EV-W1-001",
    date: "2026-01-01",
    ...extra,
  };
}

function result(steps: ResultFile["steps"], build = NEW): ResultFile {
  return { session: "W1", script: SCRIPT, build, steps };
}

function ev(id: string, step: string, at: string, extra: Partial<EvidenceRec> = {}): EvidenceRec {
  return {
    id,
    ran: `${SCRIPT} ${step}`,
    build: NEW,
    result_summary: `${step}: PASS - ok`,
    written_at: at,
    ...extra,
  };
}

const LEDGER = new Set(["r:a", "r:b", "r:c"]);

describe("reprove core", () => {
  it("emits a passing step with its newest current-build evidence, the old oracle and the new date", () => {
    const out = reprove({
      oldLines: [old("w1-10", ["r:a", "r:b"], { oracle: "file-diff" })],
      results: [result([{ id: "w1-10", status: "PASS" }])],
      evidence: [
        ev("EV-W1-500", "w1-10", "2026-12-01T10:00:00Z"),
        ev("EV-W1-502", "w1-10", "2026-12-02T09:00:00Z"),
        ev("EV-W1-501", "w1-10", "2026-12-01T11:00:00Z"),
        ev("EV-W1-900", "w1-10", "2026-12-09T00:00:00Z", { build: "1.0" }),
      ],
      ledgerIds: LEDGER,
      currentBuild: NEW,
    });
    expect(out.lines).toEqual([
      {
        test: "w1-10",
        rows: ["r:a", "r:b"],
        verdict: "pass",
        oracle: "file-diff",
        evidence: "EV-W1-502",
        date: "2026-12-02",
      },
    ]);
    expect(out.evidenceUsed).toEqual(["EV-W1-502"]);
    expect(out.notEmitted).toEqual([]);
  });

  it("filters rows to the ledger and reports the dropped ids; all dropped is not emitted", () => {
    const out = reprove({
      oldLines: [old("w1-10", ["r:a", "r:gone"]), old("w1-11", ["r:gone2"])],
      results: [
        result([
          { id: "w1-10", status: "PASS" },
          { id: "w1-11", status: "PASS" },
        ]),
      ],
      evidence: [ev("EV-W1-500", "w1-10", "t1"), ev("EV-W1-501", "w1-11", "t2")],
      ledgerIds: LEDGER,
      currentBuild: NEW,
    });
    expect(out.lines.map((l) => [l.test, l.rows])).toEqual([["w1-10", ["r:a"]]]);
    expect(out.droppedRows).toEqual([{ test: "w1-10", rows: ["r:gone"] }]);
    expect(out.notEmitted.map((n) => [n.test, n.reason])).toEqual([["w1-11", "no-rows"]]);
  });

  it("does not emit a non-pass step, a step with no current-build evidence, or an absent step", () => {
    const out = reprove({
      oldLines: [
        old("w1-10", ["r:a"]),
        old("w1-11", ["r:a"]),
        old("w1-12", ["r:a"]),
        old("w1-13", ["r:a"]),
        old("w9-01", ["r:a"]),
      ],
      results: [
        result([
          { id: "w1-10", status: "FAIL", detail: "readback differs" },
          { id: "w1-11", status: "PASS" },
          { id: "w1-13", status: "PASS" },
        ]),
      ],
      evidence: [
        ev("EV-W1-400", "w1-11", "t0", { build: "1.0" }),
        ev("EV-W1-500", "w1-13", "t1", { result_summary: "w1-13: FAIL - no" }),
      ],
      ledgerIds: LEDGER,
      currentBuild: NEW,
    });
    expect(out.lines).toEqual([]);
    expect(out.notEmitted.map((n) => [n.test, n.reason, n.detail])).toEqual([
      ["w1-10", "not-pass", "FAIL: readback differs"],
      ["w1-11", "no-evidence", `no evidence record of ${SCRIPT} w1-11 on build ${NEW}`],
      ["w1-12", "absent", "no step w1-12 in the W1 result file"],
      ["w1-13", "no-evidence", "newest record EV-W1-500 does not record a pass: w1-13: FAIL - no"],
    ]);
    expect(out.outOfScope).toBe(1);
    expect(out.inScope).toBe(4);
  });

  it("refuses a result file of another build", () => {
    const out = reprove({
      oldLines: [old("w1-10", ["r:a"])],
      results: [result([{ id: "w1-10", status: "PASS" }], "1.0")],
      evidence: [ev("EV-W1-500", "w1-10", "t1")],
      ledgerIds: LEDGER,
      currentBuild: NEW,
    });
    expect(out.lines).toEqual([]);
    expect(out.notEmitted[0].reason).toBe("wrong-build");
  });

  it("lists non-pass verdicts as skipped and collapses identical lines", () => {
    const out = reprove({
      oldLines: [
        old("w1-10", ["r:a", "r:b"]),
        old("w1-10", ["r:b", "r:a"], { evidence: "EV-W1-002" }),
        old("w1-10", ["r:c"], { oracle: "returned-true-only" }),
        old("w1-11", ["r:a"], { verdict: "fail" }),
      ],
      results: [
        result([
          { id: "w1-10", status: "PASS" },
          { id: "w1-11", status: "PASS" },
        ]),
      ],
      evidence: [ev("EV-W1-500", "w1-10", "t1"), ev("EV-W1-501", "w1-11", "t2")],
      ledgerIds: LEDGER,
      currentBuild: NEW,
    });
    expect(out.lines.map((l) => l.oracle)).toEqual(["state-readback", "returned-true-only"]);
    expect(out.duplicates).toBe(1);
    expect(out.skipped).toEqual([{ test: "w1-11", verdict: "fail" }]);
  });

  it("does not treat w10 steps as W1 lines", () => {
    const out = reprove({
      oldLines: [old("w10-20", ["r:a"])],
      results: [result([])],
      evidence: [],
      ledgerIds: LEDGER,
      currentBuild: NEW,
    });
    expect(out.outOfScope).toBe(1);
    expect(out.notEmitted).toEqual([]);
  });

  it("writes promote --batch live_result lines", () => {
    expect(batchText([old("w1-10", ["r:a"])])).toBe(
      JSON.stringify({ live_result: old("w1-10", ["r:a"]) }) + "\n",
    );
  });
});

describe("reprove CLI", () => {
  it("reads the old live results, evidence and ledger, writes the batch and prints the promote command", () => {
    const fx = makeCensus(NEW);
    writeFileSync(join(fx.root, "ledger.jsonl"), '{"id":"r:a"}\n{"id":"r:b"}\n');
    writeLiveResults(fx, "1.0", [old("w1-10", ["r:a", "r:x"]), old("w1-11", ["r:b"])]);
    writeEvidence(fx, "EV-W1-005", {
      ran: `${SCRIPT} w1-10`,
      build: NEW,
      result_summary: "w1-10: PASS - ok",
      written_at: "2026-12-01T10:00:00.000Z",
    });
    const scratch = mkdtempSync(join(tmpdir(), "reprove-test-"));
    const resultFile = join(scratch, "w1-result.json");
    writeFileSync(
      resultFile,
      JSON.stringify(
        result([
          { id: "w1-10", status: "PASS" },
          { id: "w1-11", status: "NOT-RUN", detail: "no record in this sitting" },
        ]),
      ),
    );
    const outFile = join(scratch, "batch.jsonl");
    const r = runIn(fx, run, ["--from-build", "1.0", "--result", resultFile, "--out", outFile]);
    expect(r.code).toBe(0);
    expect(r.stdout).toContain("2 line(s) in, 2 in scope, 1 emitted");
    expect(r.stdout).toContain("not emitted w1-11 [state-readback] not-pass: NOT-RUN: no record");
    expect(r.stdout).toContain("dropped from w1-10: r:x");
    expect(r.stdout).toContain(`--batch ${outFile} --evidence EV-W1-005`);
    expect(JSON.parse(readFileSync(outFile, "utf-8"))).toEqual({
      live_result: {
        test: "w1-10",
        rows: ["r:a"],
        verdict: "pass",
        oracle: "state-readback",
        evidence: "EV-W1-005",
        date: "2026-12-01",
      },
    });
  });

  it("refuses --out inside the census data directory and --from-build equal to the current build", () => {
    const fx = makeCensus(NEW);
    writeLiveResults(fx, "1.0", [old("w1-10", ["r:a"])]);
    const scratch = mkdtempSync(join(tmpdir(), "reprove-test-"));
    const resultFile = join(scratch, "w1-result.json");
    writeFileSync(resultFile, JSON.stringify(result([])));
    const inside = runIn(fx, run, [
      "--from-build",
      "1.0",
      "--result",
      resultFile,
      "--out",
      join(fx.root, "live-results", "x.jsonl"),
    ]);
    expect(inside.code).toBe(1);
    expect(inside.stderr).toContain("may not point inside");
    const same = runIn(fx, run, ["--from-build", NEW, "--result", resultFile]);
    expect(same.code).toBe(1);
    const usage = runIn(fx, run, ["--from-build", "1.0"]);
    expect(usage.code).toBe(2);
  });
});
