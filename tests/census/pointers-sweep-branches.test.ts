/**
 * The `--branches` mode of scripts/census/pointers/sweep.ts (PROOF-RULES.md 2.5, DEC-124 item 23):
 * planning which guarded repo row pointers a branch-evidence run can show, and the run itself
 * against a fake NET client (no Workbench, no network), plus the read-back helpers rule runs use.
 */
import { describe, it, expect } from "vitest";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  branchPlanFile,
  fieldAt,
  guardShownBy,
  main as sweepMain,
  planBranches,
  readbackProblem,
  runBranches,
  runLive,
  traceMarks,
  type NetClient,
  type SweepPlan,
} from "../../scripts/census/pointers/sweep.js";
import type { NetCallResult } from "../../scripts/live/netcall.js";
import type { PointerRecord, Row } from "../../src/census/schemas.js";

const FILE = "mod/Scripts/WorkbenchGame/EnfusionMCP/EMCP_WB_X.c";
const at = (h: string, member = "EMCP_WB_X.GetResponse") =>
  `${FILE}#${h.repeat(64).slice(0, 64)}@${member}`;
const TOOL = "mcp:action/wb_x.get";
const HA = "mcp:handler-action/EMCP_WB_X.get";
const ACTION_GUARD = { cond: 'req.action == "get"', at: at("1"), side: "then" as const };
const PATH_GUARD = { cond: "!req.path", at: at("2"), side: "else" as const };
const STATE_GUARD = { cond: "found != null", at: at("a"), side: "then" as const };
const MARKS = new Set(["EMCP_WB_X.GetResponse#aaaaaaaa|then"]);
const DIGEST = "d".repeat(40);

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

function ptr(
  id: string,
  rowId: string,
  guards: Array<{ cond: string; at: string; side: "then" | "else" }>,
  over: Record<string, unknown> = {},
): PointerRecord {
  return {
    id,
    row: rowId,
    kind: "repo",
    claim: "calls",
    build: "B",
    file: FILE,
    line: 10,
    text_sha256: "a".repeat(64),
    symbol: "X",
    mcp_action: TOOL,
    handler: { class: "EMCP_WB_X", method: "GetResponse" },
    chain: [{ at: at("0"), to: at("9"), via: "direct", guards, confidence: "V" }],
    mechanism: null,
    confidence: "V",
    ...over,
  } as unknown as PointerRecord;
}

const parents = (tool = "safe", ha = "safe"): Row[] => [
  row(TOOL, { dim: "mcp", kind: "mcp-action", risk: tool, target_tier: "T3" } as never),
  row(HA, { dim: "mcp", kind: "handler-action", risk: ha, target_tier: "T3" } as never),
];

describe("guardShownBy", () => {
  it("decides request guards by the request and other guards by a trace mark of the needed side", () => {
    expect(guardShownBy(ACTION_GUARD, { action: "get" }, MARKS)).toBe("request");
    expect(guardShownBy(PATH_GUARD, { action: "get" }, MARKS)).toBe("params");
    expect(guardShownBy(PATH_GUARD, { action: "get", path: "x" }, MARKS)).toBe("request");
    expect(guardShownBy(STATE_GUARD, {}, MARKS)).toBe("trace");
    expect(guardShownBy({ ...STATE_GUARD, side: "else" }, {}, MARKS)).toBe("none");
    expect(guardShownBy(STATE_GUARD, {}, new Set())).toBe("none");
  });

  it("reads the trace marks of a handler folder", () => {
    const repo = mkdtempSync(join(tmpdir(), "marks-"));
    const dir = join(repo, "mod", "Scripts", "WorkbenchGame", "EnfusionMCP");
    mkdirSync(dir, { recursive: true });
    writeFileSync(
      join(dir, "EMCP_WB_X.c"),
      '\t\tEMCP_WB_Trace.Mark("EMCP_WB_X.GetResponse#aaaaaaaa|then");\n\t\tEMCP_WB_Trace.Mark("EMCP_WB_X.Other#0123abcd|else");\n',
    );
    expect([...traceMarks(repo)].sort()).toEqual([
      "EMCP_WB_X.GetResponse#aaaaaaaa|then",
      "EMCP_WB_X.Other#0123abcd|else",
    ]);
    expect(traceMarks(join(repo, "none")).size).toBe(0);
  });
});

describe("planBranches", () => {
  it("plans a safe row under a safe parent, with the keys expected and the request", () => {
    const rows = [row("api:A.a/0"), ...parents()];
    const p = ptr("0000000000000001", "api:A.a/0", [ACTION_GUARD, STATE_GUARD]);
    const plan = planBranches({ rows, pointers: [p], build: "B", marks: MARKS });
    expect(plan.population).toBe(1);
    expect(plan.runnable).toHaveLength(1);
    expect(plan.runnable[0]).toMatchObject({
      row: "api:A.a/0",
      action: TOOL,
      handler: "EMCP_WB_X",
      keys: [`${ACTION_GUARD.at}|then`, `${STATE_GUARD.at}|then`],
      params: { action: "get" },
    });
    const file = branchPlanFile(plan) as {
      counts: Record<string, number>;
      runnable: Array<Record<string, unknown>>;
    };
    expect(file.counts).toMatchObject({ population: 1, runnable: 1, params_needed: 0, held: 0 });
    expect(file.runnable[0]).toMatchObject({
      row: "api:A.a/0",
      tool_action: TOOL,
      handler: "EMCP_WB_X",
      params: { action: "get" },
    });
  });

  it("says params needed when the request leaves a request guard on the other side, and takes them from the params file", () => {
    const rows = [row("api:A.a/0"), ...parents()];
    const p = ptr("0000000000000001", "api:A.a/0", [ACTION_GUARD, PATH_GUARD]);
    const bare = planBranches({ rows, pointers: [p], build: "B", marks: MARKS });
    expect(bare.runnable).toEqual([]);
    expect(bare.paramsNeeded[0]).toMatchObject({
      params: "params needed",
      owed: ["!req.path -> else"],
    });
    const given = planBranches({
      rows,
      pointers: [p],
      build: "B",
      marks: MARKS,
      params: { "api:A.a/0": { path: "x.et" } },
    });
    expect(given.runnable[0].params).toEqual({ action: "get", path: "x.et" });
  });

  it("holds rows labelled mutating under a safe parent tool action, never running them", () => {
    const rows = [row("api:A.a/0", { risk: "mutating" }), ...parents()];
    const plan = planBranches({
      rows,
      pointers: [ptr("0000000000000001", "api:A.a/0", [ACTION_GUARD])],
      build: "B",
      marks: MARKS,
    });
    expect(plan.runnable).toEqual([]);
    expect(plan.held).toEqual([
      {
        row: "api:A.a/0",
        pointer: "0000000000000001",
        action: TOOL,
        risk: "mutating",
        why: `row labelled mutating under the safe ${TOOL}`,
      },
    ]);
    // A mutating handler action under the safe tool action is the same contradiction.
    const conflict = planBranches({
      rows: [row("api:A.a/0"), ...parents("safe", "mutating")],
      pointers: [ptr("0000000000000001", "api:A.a/0", [ACTION_GUARD])],
      build: "B",
      marks: MARKS,
    });
    expect(conflict.held[0].why).toBe(`${HA} is mutating under the safe ${TOOL}`);
  });

  it("lists a mutating parent without --sandbox, and a guard nothing can show", () => {
    const rows = [row("api:A.a/0"), row("api:A.b/0"), ...parents("mutating")];
    const plan = planBranches({
      rows,
      pointers: [ptr("0000000000000001", "api:A.a/0", [ACTION_GUARD])],
      build: "B",
      marks: MARKS,
    });
    expect(plan.mutatingParent).toEqual([
      {
        row: "api:A.a/0",
        action: TOOL,
        why: `the parent action ${TOOL} is mutating: runs only with --sandbox`,
      },
    ]);
    const none = planBranches({
      rows: [row("api:A.b/0"), ...parents()],
      pointers: [ptr("0000000000000002", "api:A.b/0", [STATE_GUARD])],
      build: "B",
      marks: new Set(),
    });
    expect(none.noCall).toEqual([
      { row: "api:A.b/0", why: "no request field or trace mark shows: found != null (then)" },
    ]);
  });

  it("leaves out closed, finished and lead rows; lists unguarded and per-row rows apart", () => {
    const rows = [
      row("api:A.a/0", { disposition: { kind: "blocked" } } as never),
      row("api:A.b/0", { tier: "T5" }),
      row("api:A.c/0"),
      row("api:A.d/0"),
      row("api:A.e/0", { modal: "opens" } as never),
      ...parents(),
    ];
    const pointers = [
      ptr("0000000000000001", "api:A.a/0", [ACTION_GUARD]),
      ptr("0000000000000002", "api:A.b/0", [ACTION_GUARD]),
      ptr("0000000000000003", "api:A.c/0", [ACTION_GUARD], { confidence: "I" }),
      ptr("0000000000000004", "api:A.d/0", []),
      ptr("0000000000000005", "api:A.e/0", [ACTION_GUARD]),
    ];
    const plan = planBranches({ rows, pointers, build: "B", marks: MARKS });
    expect(plan.population).toBe(2);
    expect(plan.unguarded).toEqual(["api:A.d/0"]);
    expect(plan.perRow).toEqual([{ row: "api:A.e/0", why: "modal opens" }]);
  });
});

function result(response: unknown, ok = true): NetCallResult {
  return {
    ok,
    response: ok ? response : undefined,
    error: ok ? undefined : "connection refused",
    timedOut: false,
    bytesSent: 0,
    bytesReceived: 0,
    durationMs: 0,
  };
}

function fakeClient(
  answer: (apiFunc: string, params: Record<string, unknown>) => NetCallResult,
): NetClient & { calls: string[] } {
  const calls: string[] = [];
  return {
    calls,
    call: async (f, p) => {
      calls.push(f);
      return answer(f, p);
    },
  };
}

describe("runBranches (fake client)", () => {
  const rows = [row("api:A.a/0"), ...parents()];
  const p = ptr("0000000000000001", "api:A.a/0", [ACTION_GUARD, STATE_GUARD]);
  const plan = planBranches({ rows, pointers: [p], build: "B", marks: MARKS });
  const pointers = new Map([[p.id, p]]);
  const dirs = () => {
    const base = mkdtempSync(join(tmpdir(), "branches-"));
    return { runDir: join(base, "run"), evidenceDir: join(base, "evidence") };
  };
  const quiet = async (f: () => Promise<number>): Promise<number> => {
    const [log, err] = [console.log, console.error];
    console.log = () => undefined;
    console.error = () => undefined;
    try {
      return await f();
    } finally {
      console.log = log;
      console.error = err;
    }
  };

  it("writes the row's keys under the current stamp and a pass line with no confirm_risk", async () => {
    const d = dirs();
    const client = fakeClient((f) =>
      f === "EMCP_WB_Ping"
        ? result({ buildStamp: DIGEST })
        : result({ status: "ok", trace: ["EMCP_WB_X.GetResponse#aaaaaaaa|then"] }),
    );
    expect(
      await quiet(() =>
        runBranches(plan, pointers, {
          client,
          digest: DIGEST,
          session: "T",
          oracle: "state-readback",
          ...d,
        }),
      ),
    ).toBe(0);
    expect(client.calls).toEqual(["EMCP_WB_Ping", "EMCP_WB_X", "EMCP_WB_Ping"]);
    const [ev] = readdirSync(d.evidenceDir);
    const rec = JSON.parse(readFileSync(join(d.evidenceDir, ev), "utf-8"));
    expect(rec.handler_stamp).toBe(DIGEST);
    expect(rec.branches).toEqual([`${ACTION_GUARD.at}|then`, `${STATE_GUARD.at}|then`]);
    const lines = readFileSync(join(d.runDir, "promote-batch.jsonl"), "utf-8")
      .trim()
      .split("\n")
      .map((l) => JSON.parse(l));
    expect(lines).toEqual([
      {
        live_result: {
          test: "branches:api:A.a/0",
          rows: [TOOL],
          verdict: "pass",
          oracle: "state-readback",
          evidence: rec.id,
        },
      },
    ]);
    expect(JSON.stringify(lines)).not.toContain("confirm_risk");
  });

  it("fails a row whose expected key the answer does not show, and never promotes it", async () => {
    const d = dirs();
    const client = fakeClient((f) =>
      f === "EMCP_WB_Ping" ? result({ buildStamp: DIGEST }) : result({ status: "ok", trace: [] }),
    );
    expect(
      await quiet(() =>
        runBranches(plan, pointers, {
          client,
          digest: DIGEST,
          session: "T",
          oracle: "state-readback",
          ...d,
        }),
      ),
    ).toBe(1);
    expect(existsSync(join(d.runDir, "promote-batch.jsonl"))).toBe(false);
    const run = JSON.parse(readFileSync(join(d.runDir, "branches-run.json"), "utf-8"));
    expect(run.outcomes[0]).toMatchObject({
      row: "api:A.a/0",
      verdict: "fail",
      cause: `branch not shown: ${STATE_GUARD.at}|then`,
    });
    // The record keeps no partial key set: one exchange must show the whole chain.
    const rec = JSON.parse(
      readFileSync(join(d.evidenceDir, readdirSync(d.evidenceDir)[0]), "utf-8"),
    );
    expect(rec.branches).toEqual([]);
  });

  it("fails on an error answer or a failed call", async () => {
    for (const answer of [
      result({ status: "error", trace: ["EMCP_WB_X.GetResponse#aaaaaaaa|then"] }),
      result(undefined, false),
    ]) {
      const d = dirs();
      const client = fakeClient((f) =>
        f === "EMCP_WB_Ping" ? result({ buildStamp: DIGEST }) : answer,
      );
      expect(
        await quiet(() =>
          runBranches(plan, pointers, {
            client,
            digest: DIGEST,
            session: "T",
            oracle: "state-readback",
            ...d,
          }),
        ),
      ).toBe(1);
      expect(existsSync(join(d.runDir, "promote-batch.jsonl"))).toBe(false);
    }
  });

  it("refuses to run when the Workbench's handler stamp is not this tree's digest", async () => {
    const d = dirs();
    const client = fakeClient(() =>
      result({
        buildStamp: "e".repeat(40),
        status: "ok",
        trace: ["EMCP_WB_X.GetResponse#aaaaaaaa|then"],
      }),
    );
    expect(
      await quiet(() =>
        runBranches(plan, pointers, {
          client,
          digest: DIGEST,
          session: "T",
          oracle: "state-readback",
          ...d,
        }),
      ),
    ).toBe(1);
    expect(client.calls).toEqual(["EMCP_WB_Ping"]);
    expect(existsSync(d.evidenceDir)).toBe(false);
    expect(
      await quiet(() =>
        runBranches(plan, pointers, {
          client,
          digest: null,
          session: "T",
          oracle: "state-readback",
          ...d,
        }),
      ),
    ).toBe(1);
  });

  it("fails every outcome and promotes nothing when the closing Ping answers another stamp", async () => {
    for (const closing of [
      result({ buildStamp: "e".repeat(40) }),
      result({}),
      result(undefined, false),
    ]) {
      const d = dirs();
      let pings = 0;
      const client = fakeClient((f) =>
        f === "EMCP_WB_Ping"
          ? pings++ === 0
            ? result({ buildStamp: DIGEST })
            : closing
          : result({ status: "ok", trace: ["EMCP_WB_X.GetResponse#aaaaaaaa|then"] }),
      );
      expect(
        await quiet(() =>
          runBranches(plan, pointers, {
            client,
            digest: DIGEST,
            session: "T",
            oracle: "state-readback",
            ...d,
          }),
        ),
      ).toBe(1);
      expect(client.calls).toEqual(["EMCP_WB_Ping", "EMCP_WB_X", "EMCP_WB_Ping"]);
      expect(existsSync(join(d.runDir, "promote-batch.jsonl"))).toBe(false);
      const run = JSON.parse(readFileSync(join(d.runDir, "branches-run.json"), "utf-8"));
      expect(run.outcomes[0]).toMatchObject({
        row: "api:A.a/0",
        verdict: "fail",
        cause: "handler stamp not confirmed after the run",
      });
    }
  });

  describe("mutating-parent fixture rows and the open project", () => {
    const fixturePlan = {
      ...plan,
      runnable: plan.runnable.map((r) => ({
        ...r,
        call: { ...r.call, fixture: { covered_by: ["P4-5 s1"], needs_params: false } },
      })),
    };
    const okClient = () =>
      fakeClient((f) =>
        f === "EMCP_WB_Ping"
          ? result({ buildStamp: DIGEST })
          : result({ status: "ok", trace: ["EMCP_WB_X.GetResponse#aaaaaaaa|then"] }),
      );

    it("refuses them, before any handler call, with no project read", async () => {
      const d = dirs();
      const client = okClient();
      const errs: string[] = [];
      const err = console.error;
      console.error = (m: unknown) => void errs.push(String(m));
      try {
        expect(
          await runBranches(fixturePlan, pointers, {
            client,
            digest: DIGEST,
            session: "T",
            oracle: "state-readback",
            ...d,
          }),
        ).toBe(1);
      } finally {
        console.error = err;
      }
      expect(client.calls).toEqual(["EMCP_WB_Ping"]);
      expect(errs.join("\n")).toContain(
        "no read of the project the Workbench has open: mutating parents are refused",
      );
      expect(existsSync(d.evidenceDir)).toBe(false);
    });

    it("refuses them when the project read is not the sandbox", async () => {
      const d = dirs();
      const client = okClient();
      const r = await quiet(() =>
        runBranches(fixturePlan, pointers, {
          client,
          digest: DIGEST,
          session: "T",
          oracle: "state-readback",
          projectRefusal: () => "refused: other project",
          ...d,
        }),
      );
      expect(r).toBe(1);
      expect(client.calls).toEqual(["EMCP_WB_Ping"]);
    });

    it("runs them when the project read is the sandbox; a plan without fixture rows needs no read", async () => {
      const d = dirs();
      const client = okClient();
      let asked = 0;
      const projectRefusal = () => (asked++, null);
      expect(
        await quiet(() =>
          runBranches(fixturePlan, pointers, {
            client,
            digest: DIGEST,
            session: "T",
            oracle: "state-readback",
            projectRefusal,
            ...d,
          }),
        ),
      ).toBe(0);
      expect(asked).toBe(1);
      expect(client.calls).toEqual(["EMCP_WB_Ping", "EMCP_WB_X", "EMCP_WB_Ping"]);
      const d2 = dirs();
      expect(
        await quiet(() =>
          runBranches(plan, pointers, {
            client: okClient(),
            digest: DIGEST,
            session: "T",
            oracle: "state-readback",
            projectRefusal,
            ...d2,
          }),
        ),
      ).toBe(0);
      expect(asked).toBe(1);
    });
  });
});

describe("runLive (rule sweep, fake client)", () => {
  const p = ptr("0000000000000001", "api:A.a/0", [ACTION_GUARD]);
  const sweepPlan: SweepPlan = {
    rule: "M-test-1",
    path: "net-api-handler",
    mode: "sweep",
    build: "B",
    population: 1,
    perRow: [],
    mutating: [],
    fixture: [],
    noPointer: [],
    noCall: [],
    runnable: [],
    strata: [],
    seed: null,
    runs: [
      {
        row: "api:A.a/0",
        pointer: p.id,
        pointerKind: "repo",
        stratum: "repo|static",
        call: { kind: "net", apiFunc: "EMCP_WB_X", params: { action: "get" }, parent: TOOL },
        needs: [`${ACTION_GUARD.at}|then`],
      },
    ],
  };
  const pointers = new Map([[p.id, p]]);
  const dirs = () => {
    const base = mkdtempSync(join(tmpdir(), "rulerun-"));
    return { runDir: join(base, "run"), evidenceDir: join(base, "evidence") };
  };
  const silenced = async (f: () => Promise<number>): Promise<{ code: number; errs: string[] }> => {
    const errs: string[] = [];
    const [log, err] = [console.log, console.error];
    console.log = () => undefined;
    console.error = (m: unknown) => void errs.push(String(m));
    try {
      return { code: await f(), errs };
    } finally {
      console.log = log;
      console.error = err;
    }
  };

  it("refuses to run unless the Ping buildStamp is this tree's digest", async () => {
    for (const ping of [result({ buildStamp: "e".repeat(40) }), result({})]) {
      const d = dirs();
      const client = fakeClient((f) => (f === "EMCP_WB_Ping" ? ping : result({ status: "ok" })));
      const { code, errs } = await silenced(() =>
        runLive(sweepPlan, pointers, { client, digest: DIGEST, session: "T", ...d }),
      );
      expect(code).toBe(1);
      expect(errs.join("\n")).toContain(`not this tree's bundle digest ${DIGEST}`);
      expect(client.calls).toEqual(["EMCP_WB_Ping"]);
      expect(existsSync(d.evidenceDir)).toBe(false);
      expect(existsSync(d.runDir)).toBe(false);
    }
    const client = fakeClient(() => result({ buildStamp: DIGEST }));
    expect(
      (
        await silenced(() =>
          runLive(sweepPlan, pointers, { client, digest: null, session: "T", ...dirs() }),
        )
      ).code,
    ).toBe(1);
    expect(client.calls).toEqual([]);
  });

  it("runs under the matching stamp and writes it on every record", async () => {
    const d = dirs();
    const client = fakeClient((f) =>
      f === "EMCP_WB_Ping" ? result({ buildStamp: DIGEST }) : result({ status: "ok" }),
    );
    expect(
      (
        await silenced(() =>
          runLive(sweepPlan, pointers, { client, digest: DIGEST, session: "T", ...d }),
        )
      ).code,
    ).toBe(0);
    expect(client.calls).toEqual(["EMCP_WB_Ping", "EMCP_WB_X"]);
    const recs = readdirSync(d.evidenceDir).map((f) =>
      JSON.parse(readFileSync(join(d.evidenceDir, f), "utf-8")),
    );
    const perRow = recs.filter((x) => x.kind !== "pointer-sweep");
    expect(perRow).toHaveLength(1);
    expect(perRow[0]).toMatchObject({
      handler_stamp: DIGEST,
      branches: [`${ACTION_GUARD.at}|then`],
    });
    expect(JSON.parse(readFileSync(join(d.runDir, "sweep-run.json"), "utf-8")).handler_stamp).toBe(
      DIGEST,
    );
  });
});

describe("read-back helpers", () => {
  it("reads a dotted field and compares it", () => {
    const answer = { status: "ok", meta: { guid: "{AB}", list: [1, 2] } };
    expect(fieldAt(answer, "meta.guid")).toBe("{AB}");
    expect(fieldAt(answer, "meta.list.1")).toBe(2);
    expect(fieldAt(answer, "meta.none.x")).toBeUndefined();
    expect(readbackProblem(answer, { field: "meta.guid" })).toBeNull();
    expect(readbackProblem(answer, { field: "meta.guid", equals: "{AB}" })).toBeNull();
    expect(readbackProblem(answer, { field: "meta.guid", equals: "{CD}" })).toBe(
      'read-back field meta.guid is "{AB}", not "{CD}"',
    );
    expect(readbackProblem(answer, { field: "meta.size" })).toBe(
      "read-back field meta.size is not in the answer",
    );
  });
});

describe("--branches CLI (repository data, dry run only)", () => {
  // The public export leaves out data/census/pointers/mechanisms.json (decision D2) and docs/v2; only
  // a tree without both is an export, so a rules file missing from the source tree still fails here.
  const exported = !["data/census/pointers/mechanisms.json", "docs/v2/PLAN.md"].some((p) =>
    existsSync(join(process.cwd(), p)),
  );
  it.skipIf(exported)("plans offline and refuses --really without an oracle label", async () => {
    const logs: string[] = [];
    const errs: string[] = [];
    const [log, err] = [console.log, console.error];
    console.log = (m: unknown) => void logs.push(String(m));
    console.error = (m: unknown) => void errs.push(String(m));
    try {
      const out = join(mkdtempSync(join(tmpdir(), "branches-cli-")), "plan.json");
      expect(await sweepMain(["--branches", "--dry-run", "--out", out])).toBe(0);
      expect(logs.join("\n")).toMatch(/^branches \(build [^)]+\): population \d+: runnable \d+/m);
      const file = JSON.parse(readFileSync(out, "utf-8"));
      expect(Object.keys(file.counts)).toEqual([
        "population",
        "runnable",
        "params_needed",
        "held",
        "mutating_parent",
        "per_row",
        "no_call",
        "unguarded",
      ]);
      expect(await sweepMain(["--branches", "--really"])).toBe(2);
      expect(errs.join("\n")).toContain("--oracle <label> is required");
      expect(await sweepMain(["--branches", "--really", "--oracle", "returned-true-only"])).toBe(2);
    } finally {
      console.log = log;
      console.error = err;
    }
  }, 120000);
});
