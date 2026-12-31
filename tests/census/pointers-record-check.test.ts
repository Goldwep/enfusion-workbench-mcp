/**
 * scripts/census/pointers/record-check.ts: whether a declared mechanism rule's check is met by its
 * sweep runs (PROOF-RULES.md 3.2, 4.2, 4.3) and what it may write into mechanisms.json. Fixture run
 * folders and evidence records only; no Workbench.
 */
import { describe, it, expect } from "vitest";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  decide,
  readRuns,
  ruleMembers,
  run as recordCheck,
  unsupportedRule,
  withCheck,
  type CheckContext,
} from "../../scripts/census/pointers/record-check.js";
import type { DeclaredRule } from "../../src/census/pointers.js";
import type { PointerRecord, Row } from "../../src/census/schemas.js";
import { makeCensus } from "./helpers.js";

const FILE = "mod/Scripts/WorkbenchGame/EnfusionMCP/EMCP_WB_X.c";
const at = (h: string, cls = "EMCP_WB_X") =>
  `${FILE}#${h.repeat(64).slice(0, 64)}@${cls}.GetResponse`;
const RULE_ID = "M-net-api-x-1";
const DIGEST = "d".repeat(40);
const CTX: CheckContext = { build: "B", digest: DIGEST, weakOracle: "returned-true-only" };
const TERMINAL = new Set(["blocked", "excluded-policy"]);

function row(id: string, over: Partial<Row> = {}): Row {
  return {
    id,
    dim: "api",
    kind: "method",
    module: "WorldEditor",
    risk: "safe",
    target_tier: "T5",
    tier: "T2",
    paths: [],
    mcp: [],
    ...over,
  } as unknown as Row;
}

function ptr(id: string, rowId: string, over: Record<string, unknown> = {}): PointerRecord {
  return {
    id,
    row: rowId,
    kind: "repo",
    claim: "calls",
    mcp_action: "mcp:action/wb_x.get",
    handler: { class: "EMCP_WB_X", method: "GetResponse" },
    chain: [{ at: at("0"), to: at("9"), via: "direct", guards: [], confidence: "V" }],
    mechanism: RULE_ID,
    confidence: "V",
    ...over,
  } as unknown as PointerRecord;
}

const RULE = {
  id: RULE_ID,
  what: "EMCP_WB_X.GetResponse dispatches on req.action to the action method that calls the row's API.",
  anchors: [],
  basis_pointers: ["0000000000000001"],
  native_body: false,
  value_types: ["handler-action"],
  domain: "all",
  selector: { dim: ["api"], claim: ["calls", "dispatches"] },
  row_claims: ["calls", "dispatches"],
  cap: 2,
  version: 1,
  proofs: [],
  check: null,
  per_row_excluded: ["api:A.c/0"],
  basis: "test rule",
} as unknown as DeclaredRule;

const ROWS = [
  row("api:A.a/0"),
  row("api:A.b/0"),
  row("api:A.c/0"),
  row("api:A.d/0"),
  row("api:A.e/0", { disposition: { kind: "blocked" } } as never),
  row("api:A.f/0"),
];
const POINTERS = [
  ptr("0000000000000001", "api:A.a/0"),
  ptr("0000000000000002", "api:A.b/0"),
  ptr("0000000000000003", "api:A.c/0"), // per_row_excluded
  ptr("0000000000000004", "api:A.d/0", { mechanism: null }), // names no rule
  ptr("0000000000000005", "api:A.e/0"), // closed
  ptr("0000000000000006", "api:A.f/0", {
    chain: [{ at: at("0", "EMCP_WB_Y"), to: at("9"), via: "direct", guards: [], confidence: "V" }],
  }), // another dispatcher
];

interface RunRow {
  row: string;
  verdict?: "pass" | "fail";
  stamp?: string;
  oracle?: string;
  extra?: Record<string, unknown>;
}

let seq = 0;
/** A run folder: batch lines, one evidence record per row, the check record and sweep-run.json. */
function runFolder(
  evidenceDir: string,
  rows: RunRow[],
  check: { mode?: string; n?: number; failures?: unknown[] } = {},
): string {
  const dir = mkdtempSync(join(tmpdir(), "rc-run-"));
  mkdirSync(evidenceDir, { recursive: true });
  const outcomes = rows.map((r) => {
    const id = `EV-T-${String(++seq).padStart(3, "0")}`;
    const rec = {
      id,
      kind: "live-session",
      ran: "sweep.ts",
      build: "B",
      handler_stamp: r.stamp ?? DIGEST,
      result_summary: `${r.row}: x`,
      artifacts: [],
      ...(r.extra ?? {}),
    };
    writeFileSync(join(evidenceDir, `${id}.json`), JSON.stringify(rec));
    return {
      row: r.row,
      verdict: r.verdict ?? "pass",
      evidence: id,
      oracle: r.oracle ?? "state-readback",
    };
  });
  writeFileSync(
    join(dir, "promote-batch.jsonl"),
    outcomes
      .map((o) =>
        JSON.stringify({
          live_result: {
            test: `sweep:${RULE_ID}:${o.row}`,
            rows: ["mcp:action/wb_x.get"],
            verdict: o.verdict,
            oracle: o.oracle,
            evidence: o.evidence,
          },
        }),
      )
      .join("\n") + "\n",
  );
  const checkId = `EV-T-${String(++seq).padStart(3, "0")}`;
  const failures =
    check.failures ??
    outcomes.filter((o) => o.verdict === "fail").map((o) => ({ row: o.row, cause: "x" }));
  writeFileSync(
    join(evidenceDir, `${checkId}.json`),
    JSON.stringify({
      id: checkId,
      kind: "pointer-sample",
      build: "B",
      detail: {
        rule: RULE_ID,
        mode: check.mode ?? "sample",
        seed: 7,
        n: check.n ?? outcomes.length,
        rows: outcomes,
        failures,
      },
    }),
  );
  writeFileSync(
    join(dir, "sweep-run.json"),
    JSON.stringify({
      rule: RULE_ID,
      build: "B",
      handler_stamp: DIGEST,
      session: "T",
      mode: "sample",
      seed: 7,
      check_evidence: checkId,
      outcomes,
    }),
  );
  return dir;
}

const members = () => ruleMembers(RULE, ROWS, POINTERS, TERMINAL);

describe("ruleMembers", () => {
  it("takes open rows naming the rule through its dispatcher, minus per_row_excluded", () => {
    expect(members().map((m) => m.row)).toEqual(["api:A.a/0", "api:A.b/0"]);
  });

  it("refuses a rule that serves rows through their locator (the resolver counts those members too)", () => {
    const gui = { ...RULE, row_claims: ["locator"] } as unknown as DeclaredRule;
    expect(unsupportedRule(gui)).toContain("row_claims holds locator");
    expect(unsupportedRule(RULE)).toBeNull();
    expect(() => ruleMembers(gui, ROWS, POINTERS, TERMINAL)).toThrow(/locator/);
  });
});

describe("decide", () => {
  it("meets the check when every member passed under the current stamp, from the run's own check record", () => {
    const ev = mkdtempSync(join(tmpdir(), "rc-ev-"));
    const dir = runFolder(ev, [{ row: "api:A.a/0" }, { row: "api:A.b/0" }]);
    const d = decide(RULE, members(), readRuns(RULE_ID, [dir], ev), CTX);
    expect(d.owed).toEqual([]);
    expect(d.met).toBe(true);
    expect(d.check).toMatchObject({ mode: "sample", build: "B", n: 2, seed: 7, failures: [] });
    // A read-only answer compared no named field: no proof, and never "state-readback".
    expect(d.proofs).toEqual([]);
    expect(d.proofsOwed[0]).toContain("compared no named read-back field");
  });

  it("is not met when a member has no run: a sample smaller than the members records nothing", () => {
    const ev = mkdtempSync(join(tmpdir(), "rc-ev-"));
    const d = decide(
      RULE,
      members(),
      readRuns(RULE_ID, [runFolder(ev, [{ row: "api:A.a/0" }])], ev),
      CTX,
    );
    expect(d.met).toBe(false);
    expect(d.check).toBeNull();
    expect(d.owed).toEqual([{ row: "api:A.b/0", why: "no run in the given folders" }]);
  });

  it("is not met under another handler stamp, or with a failed run", () => {
    const ev = mkdtempSync(join(tmpdir(), "rc-ev-"));
    const stale = decide(
      RULE,
      members(),
      readRuns(
        RULE_ID,
        [runFolder(ev, [{ row: "api:A.a/0" }, { row: "api:A.b/0", stamp: "old" }])],
        ev,
      ),
      CTX,
    );
    expect(stale.met).toBe(false);
    expect(stale.owed[0].why).toContain(`is under handler stamp old, not the current ${DIGEST}`);
    const failed = decide(
      RULE,
      members(),
      readRuns(
        RULE_ID,
        [runFolder(ev, [{ row: "api:A.a/0" }, { row: "api:A.b/0", verdict: "fail" }])],
        ev,
      ),
      CTX,
    );
    expect(failed.met).toBe(false);
    expect(failed.owed[0].why).toMatch(/failed: api:A.b\/0: x$/);
  });

  it("takes the latest run of a row and, when no one check record covers every member, asks for an aggregate sweep", () => {
    const ev = mkdtempSync(join(tmpdir(), "rc-ev-"));
    const first = runFolder(ev, [{ row: "api:A.a/0" }, { row: "api:A.b/0", verdict: "fail" }]);
    const rerun = runFolder(ev, [{ row: "api:A.b/0" }]);
    const d = decide(RULE, members(), readRuns(RULE_ID, [first, rerun], ev), CTX);
    expect(d.met).toBe(true);
    expect(d.check).toBe("aggregate");
    expect(d.notes.join("\n")).toContain("lists 1 failure(s): not recorded");
  });

  it("names the read-back field compared, and records no proof whose label the vocabulary lacks", () => {
    const ev = mkdtempSync(join(tmpdir(), "rc-ev-"));
    const readback = { detail: { readback: { field: "meta.guid", got: "{AB}" } } };
    const dir = runFolder(ev, [
      { row: "api:A.a/0", extra: readback },
      { row: "api:A.b/0", extra: readback },
    ]);
    const d = decide(RULE, members(), readRuns(RULE_ID, [dir], ev), CTX);
    expect(d.met).toBe(true);
    expect(d.proofs).toEqual([]);
    expect(d.proofsOwed[0]).toContain(
      'compared the answer field meta.guid, but "readback:meta.guid" is not an oracle label',
    );
  });

  it("records a log-line proof for a switch the run saw, owing the value type no member has", () => {
    const cli = {
      ...RULE,
      id: RULE_ID,
      basis_pointers: undefined,
      selector: { dim: ["cli"], claim: ["reads-switch"] },
      row_claims: ["reads-switch"],
      value_types: ["presence", "value"],
      per_row_excluded: [],
    } as unknown as DeclaredRule;
    const exe = {
      id: "00000000000000e1",
      row: "cli:-alpha",
      kind: "exe",
      claim: "reads-switch",
      value: "presence",
      chain: [
        {
          at: `${"c".repeat(64)}+-+0x140000f00`,
          to: `${"c".repeat(64)}+-+0x140000f00`,
          via: "direct",
          guards: [],
          confidence: "V",
        },
      ],
      mechanism: RULE_ID,
      confidence: "V",
    } as unknown as PointerRecord;
    const ms = ruleMembers(
      cli,
      [row("cli:-alpha", { dim: "cli", kind: "cli-switch" } as never)],
      [exe],
      TERMINAL,
    );
    expect(ms.map((m) => m.row)).toEqual(["cli:-alpha"]);
    const ev = mkdtempSync(join(tmpdir(), "rc-ev-"));
    const dir = runFolder(ev, [
      {
        row: "cli:-alpha",
        oracle: "log-line",
        stamp: undefined,
        extra: { sightings: [{ row: "cli:-alpha", line: "Alpha on", build: "B" }] },
      },
    ]);
    const d = decide(cli, ms, readRuns(RULE_ID, [dir], ev), { ...CTX, digest: null });
    expect(d.met).toBe(true);
    expect(d.proofs).toEqual([
      {
        value_type: "presence",
        build: "B",
        test: `sweep:${RULE_ID}:cli:-alpha`,
        evidence: expect.stringMatching(/^EV-T-/),
        oracle: "log-line",
      },
    ]);
    expect(d.proofsOwed).toEqual(["proof of value: no member of value type value"]);
  });

  it("validates the rule it writes", () => {
    expect(
      withCheck(
        RULE,
        { mode: "sample", evidence: "EV-T-001", build: "B", n: 2, seed: 7, failures: [] },
        [],
      ).check?.evidence,
    ).toBe("EV-T-001");
    expect(() =>
      withCheck(
        RULE,
        { mode: "sample", evidence: "not-an-id", build: "B", n: 2, seed: 7, failures: [] },
        [],
      ),
    ).toThrow();
  });
});

describe("record-check CLI", () => {
  function census(): { root: string; file: string; ev: string } {
    const fx = makeCensus("B");
    const file = join(fx.root, "mechanisms.json");
    writeFileSync(file, JSON.stringify([RULE], null, 2) + "\n");
    return { root: fx.root, file, ev: join(fx.root, "evidence") };
  }
  const io = () => {
    const lines: string[] = [];
    return {
      lines,
      out: (s: string) => void lines.push(s),
      err: (s: string) => void lines.push(s),
    };
  };

  it("writes nothing without --really, writes the check with it, and keeps an existing check unless --replace", () => {
    const c = census();
    const dir = runFolder(c.ev, [{ row: "api:A.a/0" }, { row: "api:A.b/0" }]);
    const deps = { digest: DIGEST, evidenceDir: c.ev, rows: ROWS, pointers: POINTERS };
    const before = readFileSync(c.file, "utf-8");
    const a = io();
    expect(
      recordCheck([RULE_ID, "--run", dir, "--build", "B", "--data", c.root], { ...deps, ...a }),
    ).toBe(0);
    expect(a.lines.join("\n")).toContain("dry run: pass --really");
    expect(readFileSync(c.file, "utf-8")).toBe(before);
    const b = io();
    expect(
      recordCheck([RULE_ID, "--run", dir, "--build", "B", "--data", c.root, "--really"], {
        ...deps,
        ...b,
      }),
    ).toBe(0);
    const written = JSON.parse(readFileSync(c.file, "utf-8"))[0];
    expect(written.check).toMatchObject({
      mode: "sample",
      build: "B",
      n: 2,
      seed: 7,
      failures: [],
    });
    expect(written.proofs).toEqual([]);
    const again = io();
    expect(
      recordCheck([RULE_ID, "--run", dir, "--build", "B", "--data", c.root, "--really"], {
        ...deps,
        ...again,
      }),
    ).toBe(1);
    expect(again.lines.join("\n")).toContain("already holds a check on B");
  });

  it("writes a pointer-sweep record over the member runs when several folders are needed", () => {
    const c = census();
    const first = runFolder(c.ev, [{ row: "api:A.a/0" }]);
    const second = runFolder(c.ev, [{ row: "api:A.b/0" }]);
    const before = new Set(readdirSync(c.ev));
    expect(
      recordCheck(
        [RULE_ID, "--run", first, "--run", second, "--build", "B", "--data", c.root, "--really"],
        { digest: DIGEST, evidenceDir: c.ev, rows: ROWS, pointers: POINTERS, ...io() },
      ),
    ).toBe(0);
    const added = readdirSync(c.ev).filter((f) => !before.has(f));
    expect(added).toHaveLength(1);
    const rec = JSON.parse(readFileSync(join(c.ev, added[0]), "utf-8"));
    expect(rec).toMatchObject({
      kind: "pointer-sweep",
      build: "B",
      handler_stamp: DIGEST,
      detail: { rule: RULE_ID, mode: "sweep", n: 2, failures: [] },
    });
    expect(JSON.parse(readFileSync(c.file, "utf-8"))[0].check).toMatchObject({
      mode: "sweep",
      evidence: rec.id,
      n: 2,
      seed: null,
    });
  });

  it("refuses an unmet check and an unknown rule", () => {
    const c = census();
    const dir = runFolder(c.ev, [{ row: "api:A.a/0" }]);
    const a = io();
    expect(
      recordCheck([RULE_ID, "--run", dir, "--build", "B", "--data", c.root, "--really"], {
        digest: DIGEST,
        evidenceDir: c.ev,
        rows: ROWS,
        pointers: POINTERS,
        ...a,
      }),
    ).toBe(1);
    expect(a.lines.join("\n")).toContain("owed api:A.b/0: no run in the given folders");
    expect(JSON.parse(readFileSync(c.file, "utf-8"))[0].check).toBeNull();
    expect(
      recordCheck(["M-net-api-none-1", "--run", dir, "--build", "B", "--data", c.root], {
        ...io(),
      }),
    ).toBe(2);
    expect(recordCheck([RULE_ID], { ...io() })).toBe(2);
  });

  it("refuses a locator rule before counting members, writing nothing", () => {
    const c = census();
    writeFileSync(
      c.file,
      JSON.stringify([{ ...RULE, row_claims: ["calls", "dispatches", "locator"] }], null, 2) + "\n",
    );
    const before = readFileSync(c.file, "utf-8");
    const dir = runFolder(c.ev, [{ row: "api:A.a/0" }, { row: "api:A.b/0" }]);
    const a = io();
    expect(
      recordCheck([RULE_ID, "--run", dir, "--build", "B", "--data", c.root, "--really"], {
        digest: DIGEST,
        evidenceDir: c.ev,
        rows: ROWS,
        pointers: POINTERS,
        ...a,
      }),
    ).toBe(2);
    expect(a.lines.join("\n")).toContain("row_claims holds locator");
    expect(readFileSync(c.file, "utf-8")).toBe(before);
  });
});
