/**
 * Planning logic of the mechanism sweep runner (scripts/census/pointers/sweep.ts) and the branch
 * reading of a handler run (scripts/live/branches.ts). No Workbench, no files.
 */
import { describe, it, expect } from "vitest";
import { existsSync } from "node:fs";
import { join } from "node:path";
import {
  SAMPLE_N,
  batteryCoverage,
  callFor,
  declaredHandlerRules,
  main as sweepMain,
  planText,
  type BatteryStep,
  drawRows,
  isLogLine,
  l13Command,
  planSweep,
  populationOf,
  sighted,
  type ProposedRule,
} from "../../scripts/census/pointers/sweep.js";
import { branchesFromHandlerRun, guardSide, requestDecidable } from "../../scripts/live/branches.js";
import type { PointerRecord, Row } from "../../src/census/schemas.js";

const FILE = "mod/Scripts/WorkbenchGame/EnfusionMCP/EMCP_WB_X.c";
const anchor = (h: string) => `${FILE}#${h.repeat(64).slice(0, 64)}@EMCP_WB_X.GetResponse`;

function row(id: string, over: Partial<Row> = {}): Row {
  return {
    id,
    dim: "api",
    kind: "method",
    module: "WorldEditor",
    label: id,
    risk: "safe",
    target_tier: "T5",
    tier: "T2",
    aggregate: false,
    provisional: false,
    paths: [{ path: "net-api-handler", status: "candidate" }],
    mcp: [],
    tier_evidence: [],
    ...over,
  } as unknown as Row;
}

function repoPtr(id: string, rowId: string, guards: Array<{ cond: string; side: "then" | "else" }>): PointerRecord {
  return {
    id,
    row: rowId,
    kind: "repo",
    claim: "calls",
    build: "B",
    file: FILE,
    line: 10,
    commit: "abcdef1",
    text_sha256: "a".repeat(64),
    symbol: "X",
    mcp_action: "mcp:action/wb_x.get",
    handler: { class: "EMCP_WB_X", method: "GetResponse" },
    chain: [
      {
        at: anchor("1"),
        to: anchor("2"),
        via: "direct",
        guards: guards.map((g, i) => ({ ...g, at: anchor(String(i + 3)) })),
        confidence: "V",
      },
    ],
    mechanism: null,
    confidence: "V",
    generator: { name: "repo", version: "1.0.0", commit: "abcdef1" },
    generated: "2026-12-18T00:00:00Z",
  } as unknown as PointerRecord;
}

function exePtr(rowId: string, value: "presence" | "value", observable: string | null): PointerRecord {
  return {
    id: `e${rowId.length}`.padEnd(16, "0"),
    row: rowId,
    kind: "exe",
    claim: "reads-switch",
    parser: "engine",
    value,
    observable,
    chain: [],
    confidence: "V",
  } as unknown as PointerRecord;
}

const netRule = {
  id: "M-net-api-handler-1",
  path: "net-api-handler",
  native_body: false,
  selector: { dim: ["api", "mcp"], claim: ["calls", "dispatches"] },
  row_claims: ["calls", "dispatches"],
  per_row_excluded: [],
  skip_mutating: true,
} as unknown as ProposedRule;

const cliRule = {
  ...netRule,
  id: "M-cli-engine-switch-1",
  path: "cli",
  native_body: true,
  selector: { dim: ["cli"], kind: ["cli-switch"], claim: ["reads-switch"] },
  row_claims: ["reads-switch"],
  skip_mutating: false,
} as unknown as ProposedRule;

describe("populationOf", () => {
  it("keeps open target-T5 rows below T5 on the rule's path and selector", () => {
    const rows = [
      row("api:A.a/0"),
      row("api:A.b/0", { disposition: { kind: "excluded-policy" } } as never),
      row("api:A.c/0", { tier: "T5" }),
      row("api:A.d/0", { target_tier: "T4" }),
      row("api:A.e/0", { provisional: true }),
      row("api:A.f/0", { paths: [{ path: "plugin-run", status: "candidate" }] } as never),
      row("cli:-g", { dim: "cli", kind: "cli-switch" }),
    ];
    expect(populationOf(netRule, rows).map((r) => r.id)).toEqual(["api:A.a/0"]);
  });
});

describe("planSweep", () => {
  it("lists mutating rows, rows with no pointer and rows with no call apart", () => {
    const rows = [
      row("api:A.a/0"),
      row("api:A.b/0", { risk: "mutating" }),
      row("api:A.c/0"),
      row("mcp:action/wb_x.get"),
    ];
    const pointers = [repoPtr("0000000000000001", "api:A.a/0", [{ cond: "!req", side: "else" }])];
    const plan = planSweep({ rule: netRule, rows, pointers, build: "B" });
    expect(plan.mutating).toEqual(["api:A.b/0"]);
    expect(plan.noPointer).toEqual(["api:A.c/0", "mcp:action/wb_x.get"]);
    expect(plan.runs.map((r) => r.row)).toEqual(["api:A.a/0"]);
    expect(plan.runs[0].call).toEqual({ kind: "net", apiFunc: "EMCP_WB_X", params: { action: "get" }, parent: "mcp:action/wb_x.get" });
    expect(plan.runs[0].stratum).toBe("repo|plain");
  });

  it("refuses a call whose parent action is not safe", () => {
    const rows = [row("api:A.a/0"), row("mcp:action/wb_x.get", { risk: "mutating" })];
    const p = repoPtr("0000000000000001", "api:A.a/0", []);
    const byId = new Map(rows.map((r) => [r.id, r]));
    expect(callFor(netRule, rows[0], p, byId, {})).toBe("the parent action is mutating");
  });

  it("draws 59 per stratum with a seed, and the whole stratum when smaller", () => {
    const rows: Row[] = [];
    const pointers: PointerRecord[] = [];
    for (let i = 0; i < 100; i++) {
      const id = `api:A.m${String(i).padStart(3, "0")}/0`;
      rows.push(row(id));
      const guards = i < 10 ? [{ cond: "!api", side: "else" as const }] : [{ cond: 'req.action == "get"', side: "then" as const }];
      pointers.push(repoPtr(i.toString(16).padStart(16, "0"), id, guards));
    }
    const a = planSweep({ rule: netRule, rows, pointers, build: "B", seed: 7 });
    expect(a.mode).toBe("sample");
    expect(a.strata).toEqual([
      { name: "repo|plain", size: 90, n: SAMPLE_N },
      { name: "repo|state", size: 10, n: 10 },
    ]);
    expect(a.runs).toHaveLength(SAMPLE_N + 10);
    const b = planSweep({ rule: netRule, rows, pointers, build: "B", seed: 7 });
    expect(b.runs.map((r) => r.row)).toEqual(a.runs.map((r) => r.row));
    const c = planSweep({ rule: netRule, rows, pointers, build: "B", seed: 8 });
    expect(c.runs.map((r) => r.row)).not.toEqual(a.runs.map((r) => r.row));
  });

  it("sweeps the whole runnable population of a native body and plans bare switches only", () => {
    const rows = [
      row("cli:-alpha", { dim: "cli", kind: "cli-switch", risk: "mutating", paths: [{ path: "cli", status: "candidate" }] } as never),
      row("cli:-beta", { dim: "cli", kind: "cli-switch", paths: [{ path: "cli", status: "candidate" }] } as never),
      row("cli:-gamma", { dim: "cli", kind: "cli-switch", paths: [{ path: "cli", status: "candidate" }] } as never),
      row("cli:-delta", { dim: "cli", kind: "cli-switch", paths: [{ path: "cli", status: "candidate" }] } as never),
    ];
    const pointers = [
      exePtr("cli:-alpha", "presence", "Alpha enabled"),
      exePtr("cli:-beta", "value", "Beta set"),
      exePtr("cli:-gamma", "presence", "process exits with code 0"),
      exePtr("cli:-delta", "presence", null),
    ];
    const plan = planSweep({ rule: cliRule, rows, pointers, build: "B" });
    expect(plan.mode).toBe("sweep");
    expect(plan.mutating).toEqual([]);
    expect(plan.runs.map((r) => r.row)).toEqual(["cli:-alpha"]);
    expect(plan.noCall.map((x) => x.why).sort()).toEqual([
      "a value switch: L13 passes bare switches only",
      "the observable is a described effect, not a log line",
      "the pointer predicts no observable",
    ]);
    expect(l13Command(plan)).toContain("--switch -alpha ");
  });
});

describe("--sandbox: mutating members covered by a battery", () => {
  const step = (action: string, params: Record<string, unknown> | null = null): BatteryStep => ({
    battery: params ? "P4-5" : "FINAL-editors",
    step: `s-${action}`,
    action,
    risk: "mutating",
    params,
  });
  const coverage = new Map<string, BatteryStep[]>([["mcp:action/wb_x.get", [step("mcp:action/wb_x.get")]]]);
  const rows = [
    row("api:A.a/0", { risk: "mutating" }),
    row("api:A.b/0", { risk: "destructive" }),
    row("mcp:action/wb_x.get", { risk: "mutating", target_tier: "T3" }),
  ];
  const pointers = [
    repoPtr("0000000000000001", "api:A.a/0", []),
    repoPtr("0000000000000002", "api:A.b/0", []),
  ];

  it("skips them without --sandbox, as before", () => {
    const plan = planSweep({ rule: netRule, rows, pointers, build: "B", coverage });
    expect(plan.mutating).toEqual(["api:A.a/0"]);
    expect(plan.perRow).toEqual(["api:A.b/0"]); // destructive: the per-row list (4.4)
    expect(plan.fixture).toEqual([]);
  });

  it("runs a mutating member in its own stratum and names the covering battery steps", () => {
    const plan = planSweep({ rule: netRule, rows, pointers, build: "B", coverage, sandbox: "C:/addons" });
    expect(plan.mutating).toEqual([]);
    expect(plan.perRow).toEqual(["api:A.b/0"]); // destructive never runs
    expect(plan.fixture).toEqual([{ row: "api:A.a/0", parent: "mcp:action/wb_x.get", covered_by: ["FINAL-editors s-mcp:action/wb_x.get"] }]);
    expect(plan.runs[0].stratum).toBe("repo|plain|fixture");
    expect(plan.runs[0].call).toMatchObject({ kind: "net", fixture: { needs_params: true } });
    expect(planText(plan)).toContain("battery FINAL-editors covers 1 member(s)");
  });

  it("does not run a mutating parent no battery covers", () => {
    const plan = planSweep({ rule: netRule, rows, pointers, build: "B", coverage: new Map(), sandbox: "C:/addons" });
    expect(plan.fixture).toEqual([]);
    expect(plan.mutating).toEqual(["api:A.a/0"]);
  });

  it("takes request fields from a NET battery step (handler action id) and keeps the pointer's action", () => {
    const cov = new Map([["mcp:handler-action/EMCP_WB_X.get", [step("mcp:handler-action/EMCP_WB_X.get", { action: "other", name: "Probe" })]]]);
    const c = callFor(netRule, rows[0], pointers[0], new Map(rows.map((r) => [r.id, r])), { coverage: cov, sandbox: "C:/addons" });
    expect(c).toMatchObject({ params: { name: "Probe", action: "get" }, fixture: { needs_params: false } });
  });

  it("prefers a read-only call over a fixture call for a safe row", () => {
    const safeRows = [row("api:A.c/0"), row("mcp:action/wb_x.get", { risk: "mutating", target_tier: "T3" }), row("mcp:action/wb_y.get", { target_tier: "T3" })];
    const ps = [repoPtr("0000000000000003", "api:A.c/0", []), { ...repoPtr("0000000000000004", "api:A.c/0", []), mcp_action: "mcp:action/wb_y.get" } as PointerRecord];
    const plan = planSweep({ rule: netRule, rows: safeRows, pointers: ps, build: "B", coverage, sandbox: "C:/addons" });
    expect(plan.runs.map((r) => r.pointer)).toEqual(["0000000000000004"]);
    expect(plan.fixture).toEqual([]);
  });

  it("builds coverage from the real battery tables: non-read-only steps only", () => {
    const cov = batteryCoverage();
    expect(cov.size).toBeGreaterThan(0);
    for (const [id, steps] of cov) {
      expect(id).toMatch(/^mcp:(action|handler-action)\//);
      for (const s of steps) expect(["reversible", "mutating"]).toContain(s.risk);
    }
    expect(cov.get("mcp:handler-action/EMCP_WB_CreateEntity.run")?.[0]?.battery).toBe("P4-5");
  });
});

describe("helpers", () => {
  it("drawRows is deterministic, without replacement and capped", () => {
    const ids = Array.from({ length: 20 }, (_, i) => `r${i}`);
    const d = drawRows(ids, 5, 1);
    expect(new Set(d).size).toBe(5);
    expect(drawRows(ids, 5, 1)).toEqual(d);
    expect(drawRows(ids, 50, 1)).toHaveLength(20);
  });

  it("tells log lines from described effects and finds a sighting", () => {
    expect(isLogLine("FORCED Local Storage...")).toBe(true);
    expect(isLogLine("process exit code 0 after a build")).toBe(false);
    expect(sighted("x\nFORCED Local Storage enabled\n", "FORCED Local Storage...")).toBe(true);
    expect(sighted("nothing here", "FORCED Local Storage...")).toBe(false);
  });
});

describe("branchesFromHandlerRun", () => {
  const p = repoPtr("0000000000000001", "api:A.a/0", [
    { cond: "!req", side: "else" },
    { cond: 'req.action == "list"', side: "else" },
    { cond: 'req.action == "get"', side: "then" },
    { cond: "!api", side: "else" },
  ]);

  it("records the guards the request decides, and leaves editor-state guards undecided", () => {
    const r = branchesFromHandlerRun(p, { request: { action: "get" }, response: { status: "ok", action: "get" } });
    expect(r.refused).toBeNull();
    expect(r.taken).toEqual([`${anchor("3")}|else`, `${anchor("4")}|else`, `${anchor("5")}|then`].sort());
    expect(r.undecided).toEqual([`${anchor("6")}|else`]);
  });

  it("records the side actually taken, even when it is not the chain's", () => {
    const r = branchesFromHandlerRun(p, { request: { action: "list" }, response: { status: "ok" } });
    expect(r.taken).toContain(`${anchor("4")}|then`);
    expect(r.taken).toContain(`${anchor("5")}|else`);
  });

  it("reads nothing from an error answer or a failed call", () => {
    expect(branchesFromHandlerRun(p, { request: { action: "get" }, response: { status: "error" } }).taken).toEqual([]);
    expect(branchesFromHandlerRun(p, { request: { action: "get" }, response: undefined }).refused).toBe("no answer");
  });

  it("classifies guard conditions", () => {
    expect(requestDecidable("!req")).toBe(true);
    expect(requestDecidable('req.action == "x"')).toBe(true);
    expect(requestDecidable("!req.confirm")).toBe(true);
    expect(requestDecidable("found.Count() == 0")).toBe(false);
    expect(guardSide("!req.confirm", { confirm: true })).toBe("else");
    expect(guardSide('req.mode != "a"', { mode: "a" })).toBe("else");
  });
});

describe("writeEvidence branch fields", () => {
  it("writes branches sorted and unique, sightings and detail only when given", async () => {
    const { mkdtempSync, readFileSync } = await import("node:fs");
    const { tmpdir } = await import("node:os");
    const { join } = await import("node:path");
    const { writeEvidence } = await import("../../scripts/live/evidence.js");
    const dir = mkdtempSync(join(tmpdir(), "ev-"));
    const a = writeEvidence(dir, "T", { ran: "r", build: "B", result_summary: "s", branches: ["b|then", "a|else", "b|then"] }, {});
    expect(JSON.parse(readFileSync(a.path, "utf-8")).branches).toEqual(["a|else", "b|then"]);
    const b = writeEvidence(dir, "T", { ran: "r", build: "B", result_summary: "s" }, {});
    const rec = JSON.parse(readFileSync(b.path, "utf-8"));
    expect("branches" in rec || "sightings" in rec || "detail" in rec).toBe(false);
  });
});

describe("per-handler rules of mechanisms.json (review defect 4)", () => {
  const proposals = { note: "", build: "B", rules: [netRule, cliRule], withheld: [] } as never;
  const declared = [
    { id: "M-net-api-x-1", what: "EMCP_WB_X.GetResponse dispatches on req.action to the action method.", anchors: [], basis_pointers: ["0000000000000001"], selector: netRule.selector, row_claims: netRule.row_claims, per_row_excluded: [], native_body: false },
    { id: "M-cli-engine-switch-1", what: "The engine command-line parser looks each switch up.", anchors: [], selector: cliRule.selector, row_claims: cliRule.row_claims },
  ];

  it("reads the rules naming a handler's GetResponse, with the handler path's mutating policy", () => {
    const rules = declaredHandlerRules(declared, proposals);
    expect(rules.map((r) => [r.id, r.path, r.skip_mutating, r.dispatcher])).toEqual([["M-net-api-x-1", "net-api-handler", true, "EMCP_WB_X"]]);
  });

  it("plans only the rows whose pointer chain starts at that handler's GetResponse", () => {
    const [rule] = declaredHandlerRules(declared, proposals);
    const rows = [row("api:A.a/0"), row("api:A.b/0"), row("api:A.c/0")];
    const other = repoPtr("0000000000000002", "api:A.b/0", []);
    const moved = { ...other, handler: { class: "EMCP_WB_Y", method: "GetResponse" }, chain: other.chain.map((h) => ({ ...h, at: h.at.replace("@EMCP_WB_X.", "@EMCP_WB_Y.") })) } as PointerRecord;
    const plan = planSweep({ rule, rows, pointers: [repoPtr("0000000000000001", "api:A.a/0", []), moved], build: "B" });
    expect(plan.rule).toBe("M-net-api-x-1");
    expect(plan.population).toBe(1);
    expect(plan.runs.map((r) => r.row)).toEqual(["api:A.a/0"]);
    expect(plan.noPointer).toEqual([]);
  });

  // The public export leaves out both mechanisms.json files (decision D2) and docs/v2; only a tree
  // without all three is an export, so a rules file missing from the source tree still fails here.
  const exported = !["data/census/mechanisms.json", "data/census/pointers/mechanisms.json", "docs/v2/PLAN.md"].some((p) => existsSync(join(process.cwd(), p)));
  it.skipIf(exported)("the CLI accepts a declared per-handler rule id and --handlers (dry run on the repository data)", async () => {
    const logs: string[] = [];
    const errs: string[] = [];
    const log = console.log;
    const err = console.error;
    console.log = (m: unknown) => void logs.push(String(m));
    console.error = (m: unknown) => void errs.push(String(m));
    try {
      expect(await sweepMain(["M-net-api-anim-1", "--dry-run"])).toBe(0);
      expect(logs.join("\n")).toContain("rule M-net-api-anim-1 (path net-api-handler");
      logs.length = 0;
      expect(await sweepMain(["--handlers", "--dry-run"])).toBe(0);
      expect(logs.filter((l) => /^rule M-net-api-/.test(l)).length).toBeGreaterThan(1);
      expect(await sweepMain(["M-net-api-nope-1", "--dry-run"])).toBe(2);
      expect(errs.join("\n")).toContain("is not a proposed rule or a per-handler rule");
    } finally {
      console.log = log;
      console.error = err;
    }
  }, 120000);
});
