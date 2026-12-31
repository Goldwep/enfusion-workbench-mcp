import { afterAll, describe, expect, it } from "vitest";
import {
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
  mkdirSync,
  copyFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { WindowInfo } from "../../scripts/live/s-c-natives.js";
import { checkPlan } from "../../scripts/live/dry-run.js";
import { loadPolicy } from "../../scripts/live/policy.js";
import {
  EXIT,
  buildWalkerQueue,
  deriveId,
  runWalkerSteps,
  validateLine,
  type WalkerDeps,
} from "../../scripts/census/live/common.js";
import { run as runNormalise } from "../../scripts/census/live/normalise.js";
import {
  DIAG_READ_HAZARDS,
  E14_PATH,
  PROBE_API,
  e14PathFor,
  buildSteps,
  debugPanelLines,
  indexE14,
  makeDef,
  sha256,
  walkResultFrom,
  INFLIGHT_API,
  INFLIGHT_MAX_WALKS,
  INFLIGHT_PROBE,
  buildInflightSteps,
  inflightVerdict,
  inflightVerdictOf,
  makeInflightDef,
  selectDef,
  type InflightKernel,
  type InflightTimes,
  type WalkResult,
  type L15Kernel,
  type ProbeAnswer,
  type WalkNode,
} from "../../scripts/census/live/L15-diag.js";

const TMP = mkdtempSync(join(tmpdir(), "emcp-p4-l15-"));
afterAll(() => rmSync(TMP, { recursive: true, force: true }));

const FIX = join(__dirname, "fixtures", "live");
const WALK = JSON.parse(readFileSync(join(FIX, "L15-we-walk.json"), "utf-8")) as {
  tree: WalkNode;
};
const READS = JSON.parse(readFileSync(join(FIX, "L15-diag-reads.json"), "utf-8")) as {
  responses: Record<string, unknown>;
};
const E14_TEXT = readFileSync(E14_PATH, "utf-8");
/** The script options of the census build's E14 file (201 at 1.8.0.13, 204 at 1.9.0.37). */
const SCRIPT_N = indexE14(E14_TEXT).script.length;
const E14_IDS = new Set(
  E14_TEXT.split("\n")
    .filter((l) => l.trim() && !l.startsWith('{"$header"'))
    .map((l) => deriveId(JSON.parse(l))),
);

const win = (title: string, hwnd: number, cls = "Qt683QWindowIcon", owner = 0): WindowInfo => ({
  hwnd,
  pid: 4242,
  className: cls,
  title,
  owner,
  enabled: true,
  rect: [0, 0, 1, 1],
  monitor: [0, 0, 1, 1],
  primary: true,
});

interface FakeKernel extends L15Kernel {
  probes: Array<Record<string, string>>;
  walks: number;
  artifacts: Map<string, string>;
}

function fakeKernel(
  over: { tree?: WalkNode; probe?: (enumName: string) => ProbeAnswer | Promise<ProbeAnswer> } = {},
): FakeKernel {
  const k: FakeKernel = {
    probes: [],
    walks: 0,
    artifacts: new Map(),
    e14Text: () => E14_TEXT,
    walk: async (_ctx, outPath) => {
      k.walks++;
      const text = JSON.stringify({ tree: over.tree ?? WALK.tree });
      k.artifacts.set(outPath, text);
      return { doc: { tree: over.tree ?? WALK.tree }, path: outPath, sha256: sha256(text) };
    },
    probe: async (params) => {
      k.probes.push(params);
      if (over.probe) return over.probe(params.diagEnum);
      const r = READS.responses[params.diagEnum];
      return r
        ? { ok: true, response: r }
        : { ok: true, response: { status: "error", message: "not in the fixture" } };
    },
    writeArtifact: (path, text) => {
      k.artifacts.set(path, text);
      return sha256(text);
    },
  };
  return k;
}

function deps(runDir: string, windows: () => WindowInfo[] = () => []): WalkerDeps {
  return {
    windows: async () => windows(),
    sleep: async () => undefined,
    now: () => 1_760_000_000_000,
    recordedPid: () => 4242,
    processImage: () => "ArmaReforgerWorkbenchSteamDiag.exe",
    heartbeat: () => undefined,
    exists: (p) => {
      try {
        readFileSync(p);
        return true;
      } catch {
        return false;
      }
    },
    writeFile: (p, t, exclusive) => {
      mkdirSync(runDir, { recursive: true });
      writeFileSync(p, t, { flag: exclusive ? "wx" : "w" });
    },
    appendFile: (p, t) => {
      mkdirSync(runDir, { recursive: true });
      writeFileSync(p, t, { flag: "a" });
    },
    log: () => undefined,
  };
}

const opts = (runDir: string, mode: "edit" | "play" = "edit") => ({
  enumerator: "L15",
  script: "scripts/census/live/L15-diag.ts",
  session: "P4-1",
  runDir,
  module: "WorldEditor",
  state: mode === "edit" ? { mode, selection: "none" as const } : { mode },
  allowOwned: false,
  evidenceDir: null,
  ph: { v2: "/nowhere" },
  build: "test",
});
const SEL = {
  module: "WorldEditor",
  state: { mode: "edit" as const, selection: "none" as const },
  allowOwned: false,
};

describe("E14 index", () => {
  const E14_DIR = join(__dirname, "..", "..", "data", "census", "observations", "E14");
  it("names the 201 SCR_DebugMenuID options of 1.8.0.13 (7 more ids are menus), the fixture's three among them", () => {
    const ix = indexE14(readFileSync(join(E14_DIR, "1.8.0.13.jsonl"), "utf-8"));
    expect(ix.script.length).toBe(201);
    expect(ix.menus).toBe(154);
    for (const e of Object.keys(READS.responses))
      expect(ix.script.map((o) => o.enumName)).toContain(e);
  });
  it("names 204 at 1.9.0.37, the three new options among them (P4-5: the walk had read 1.8.0.13)", () => {
    const ix = indexE14(readFileSync(join(E14_DIR, "1.9.0.37.jsonl"), "utf-8"));
    expect(ix.script.length).toBe(204);
    const names = ix.script.map((o) => o.enumName);
    for (const e of [
      "DEBUGUI_CHARACTER_HYDRATION_STAMINA_BOOST",
      "DEBUGUI_VEHICLES_SOUNDIMPACT_DIAG",
      "DEBUGUI_AMBIENT_VEHICLE_SPAWNER",
    ])
      expect(names).toContain(e);
  });
  it("reads the census build's E14 file, not a pinned build", () => {
    const data = join(TMP, "e14-build");
    mkdirSync(data, { recursive: true });
    writeFileSync(join(data, "current-build.json"), JSON.stringify({ tag: "9.9.9.9" }));
    expect(e14PathFor(data)).toBe(join(data, "observations", "E14", "9.9.9.9.jsonl"));
    const tag = (
      JSON.parse(
        readFileSync(join(__dirname, "..", "..", "data", "census", "current-build.json"), "utf-8"),
      ) as { tag: string }
    ).tag;
    expect(E14_PATH).toBe(join(E14_DIR, `${tag}.jsonl`));
  });
});

describe("plan (plan 5.3)", () => {
  const steps = buildSteps(SEL, fakeKernel());
  const plan = steps.flatMap((s) => s.plan(SEL));
  it("passes checkPlan and holds only a passive read and diagRead net-calls", () => {
    expect(checkPlan(plan, loadPolicy(), { script: "scripts/census/live/L15-diag.ts" }).ok).toBe(
      true,
    );
    expect(steps.map((s) => s.id)).toEqual(["p4-l15-edit-walk", "p4-l15-edit-diag"]);
    expect(new Set(plan.map((a) => a.kind))).toEqual(new Set(["uia-read", "net-call"]));
    for (const a of plan) {
      expect([
        "key",
        "invoke",
        "menu-open",
        "execute-action",
        "uia-menu",
        "uia-context",
        "uia-dialog-cancel",
      ]).not.toContain(a.kind);
      if (a.kind === "uia-read") expect(a.readOnly).toBe(true);
      if (a.kind === "net-call") {
        expect(a.target).toBe(PROBE_API);
        expect(Object.keys(a.params as object).sort()).toEqual(["action", "diagEnum"]);
        expect((a.params as Record<string, string>).action).toBe("diagRead");
      }
    }
    const text = JSON.stringify(plan);
    for (const bad of [
      "diagSet",
      "diagMenu",
      "engine",
      "Enter",
      "ParticleEditor",
      'allowOwned":true',
    ])
      expect(text).not.toContain(bad);
  });
  it("keeps play mode out of the default queue; mode=play is its own block", () => {
    const def = makeDef(fakeKernel());
    const q = buildWalkerQueue(def, def.steps(SEL)) as {
      probes: Array<{ id: string; risk_class: string; side_effects: string[] }>;
    };
    expect(q.probes.map((p) => p.id)).toEqual(["p4-l15-edit-walk", "p4-l15-edit-diag"]);
    expect(q.probes.every((p) => p.risk_class === "read-only" && p.side_effects.length === 0)).toBe(
      true,
    );
    const play = def.steps({ ...SEL, state: { mode: "play" } });
    expect(play.map((s) => s.id)).toEqual(["p4-l15-play-walk", "p4-l15-play-diag"]);
  });
});

describe("run on fakes", () => {
  it("walks then reads, in order; lines validate, key onto E14 rows, and normalise", async () => {
    const runDir = join(TMP, "ok");
    const k = fakeKernel();
    const r = await runWalkerSteps(buildSteps(SEL, k), deps(runDir), opts(runDir));
    expect(r.exit).toBe(EXIT.done);
    expect(r.records.map((x) => [x.step, x.status])).toEqual([
      ["p4-l15-edit-walk", "observed"],
      ["p4-l15-edit-diag", "observed"],
    ]);
    expect(r.records[0].summary).toMatch(/0 diag\/debug node\(s\).*WorldRenderWindowQt.*0 child/);
    expect(r.records[1].summary).toMatch(new RegExp(`^3 of ${SCRIPT_N} `));
    expect(k.walks).toBe(1);
    expect(k.probes.length).toBe(SCRIPT_N - DIAG_READ_HAZARDS.length);
    expect(k.probes.some((p) => DIAG_READ_HAZARDS.includes(p.diagEnum))).toBe(false);
    expect(k.probes.every((p) => p.action === "diagRead" && Object.keys(p).length === 2)).toBe(
      true,
    );
    const files = readdirSync(runDir);
    expect(files).toContain("p4-l15-edit-walk.started");
    expect(files).toContain("p4-l15-edit-diag.started");
    const obs = join(runDir, "L15-WorldEditor-edit-none.obs.jsonl");
    const lines = readFileSync(obs, "utf-8")
      .trim()
      .split("\n")
      .map((l) => JSON.parse(l));
    expect(lines.length).toBe(3);
    for (const l of lines) {
      expect(validateLine(l, "L15")).toEqual([]);
      expect(E14_IDS.has(deriveId(l))).toBe(true);
      expect(l.observed_state).toEqual({ mode: "edit" });
    }
    const rec = JSON.parse([...k.artifacts.entries()].find(([p]) => p.includes("reconcile"))![1]);
    expect(rec.read_ok).toBe(3);
    expect(rec.not_answered.length).toBe(SCRIPT_N - 3 - DIAG_READ_HAZARDS.length);
    expect(rec.hazard_not_read).toEqual([...DIAG_READ_HAZARDS]);
    // normalise: merge into a scratch data dir, then --check finds it current
    const data = join(TMP, "data");
    mkdirSync(data, { recursive: true });
    copyFileSync(
      join(__dirname, "..", "..", "data", "census", "universes.json"),
      join(data, "universes.json"),
    );
    const io = { out: () => undefined, err: () => undefined };
    expect(
      runNormalise(
        ["--enumerator", "L15", "--build", "1.8.0.13", "--data", data, "--fresh", obs],
        io,
      ),
    ).toBe(0);
    expect(
      runNormalise(
        ["--enumerator", "L15", "--build", "1.8.0.13", "--data", data, "--fresh", "--check", obs],
        io,
      ),
    ).toBe(0);
  });
  it("a step never runs twice in a run folder", async () => {
    const runDir = join(TMP, "twice");
    const k = fakeKernel();
    await runWalkerSteps(buildSteps(SEL, k).slice(0, 1), deps(runDir), opts(runDir));
    const r = await runWalkerSteps(buildSteps(SEL, k).slice(0, 1), deps(runDir), opts(runDir));
    expect(r.exit).toBe(EXIT.refused);
    expect(k.walks).toBe(1);
  });
  it("a new window stops; a dialog-like window hands off; nothing is emitted", async () => {
    for (const [w, exit] of [
      [win("Stray", 9), EXIT.stopped],
      [win("Script Authorization Required", 10, "#32770"), EXIT.handoff],
    ] as const) {
      const runDir = join(TMP, `win-${exit}`);
      let n = 0;
      const r = await runWalkerSteps(
        buildSteps(SEL, fakeKernel()),
        deps(runDir, () => (n++ > 0 ? [w] : [])),
        opts(runDir),
      );
      expect(r.exit).toBe(exit);
      expect(r.stoppedAt).toBe("p4-l15-edit-walk");
      expect(readdirSync(runDir).some((f) => f.endsWith(".obs.jsonl"))).toBe(false);
    }
  });
  it("a probe timeout stops the step with no retry", async () => {
    const runDir = join(TMP, "timeout");
    const k = fakeKernel({ probe: () => ({ ok: false, timedOut: true, error: "timeout" }) });
    const r = await runWalkerSteps(buildSteps(SEL, k).slice(1), deps(runDir), opts(runDir));
    expect(r.exit).toBe(EXIT.stopped);
    expect(k.probes.length).toBe(1);
  });
  it("a message box after a read stops the diag step: no further read, the read named (P4-1 2026-10-12)", async () => {
    const runDir = join(TMP, "modal");
    const k = fakeKernel();
    const box = win("Enfusion engine", 77, "#32770");
    // the box shows after the 3rd read; the 2 s poller never fires (sleep never resolves)
    const d = deps(runDir, () => (k.probes.length >= 3 ? [box] : []));
    d.sleep = () => new Promise(() => undefined);
    const r = await runWalkerSteps(buildSteps(SEL, k).slice(1), d, opts(runDir));
    expect(r.exit).toBe(EXIT.handoff);
    expect(k.probes.length).toBe(3);
    const third = k.probes[2].diagEnum;
    expect(r.records[0].summary).toContain(`after diagRead ${third}`);
    expect(r.records[0].summary).toContain('#32770 "Enfusion engine"');
    expect(r.records[0].calls.at(-2)).toMatchObject({ call: `diagRead ${third}`, ok: true });
  });
  it("a step stopped while a call is out records that call as inFlight", async () => {
    const runDir = join(TMP, "inflight");
    const k = fakeKernel({ probe: () => new Promise<ProbeAnswer>(() => undefined) });
    const d = deps(runDir, () =>
      k.probes.length > 0 ? [win("Enfusion engine", 78, "#32770")] : [],
    );
    const r = await runWalkerSteps(buildSteps(SEL, k).slice(1), d, opts(runDir));
    expect(r.exit).toBe(EXIT.handoff);
    expect(k.probes.length).toBe(1);
    expect(r.records[0].inFlight).toBe(`diagRead ${k.probes[0].diagEnum}`);
  });
  it("play mode writes mode=play lines to its own obs file", async () => {
    const runDir = join(TMP, "play");
    const sel = { ...SEL, state: { mode: "play" as const } };
    const r = await runWalkerSteps(
      buildSteps(sel, fakeKernel()),
      deps(runDir),
      opts(runDir, "play"),
    );
    expect(r.exit).toBe(EXIT.done);
    const lines = readFileSync(join(runDir, "L15-WorldEditor-play.obs.jsonl"), "utf-8")
      .trim()
      .split("\n");
    expect(lines.every((l) => JSON.parse(l).observed_state.mode === "play")).toBe(true);
  });
});

describe("NET-in-flight UIA read (C25, runbook G-8)", () => {
  const T: InflightTimes = { spawnAt: 0, sendAt: 1500, answerAt: 3700, walkEndAt: 6500 };
  const doc = (over: Partial<WalkResult["doc"]> = {}): WalkResult["doc"] => ({
    tree: WALK.tree,
    completed: true,
    partial: false,
    elapsed_ms: 5500,
    attach_ms: 300,
    uia_calls: { count: 900, max_ms: 120, timeouts: 0, errors: 0 },
    hung: { samples: 6, true: 0 },
    ...over,
  });

  it("verdict: the proven overlap is the call window inside the walk's sure window", () => {
    const v = inflightVerdict(T, doc());
    // walker surely walking in [6500-5500, 0+5500] = [1000, 5500]; call in [1500, 3700]
    expect(v.overlapMs).toBe(2200);
    expect(v.verdict).toBe("answered");
  });
  it("verdict: a UIA timeout, a hung sample or a slow call as long as the overlap is blocked", () => {
    expect(inflightVerdict(T, doc({ uia_calls: { max_ms: 2000, timeouts: 1 } })).verdict).toBe(
      "blocked",
    );
    expect(inflightVerdict(T, doc({ hung: { samples: 6, true: 2 } })).verdict).toBe("blocked");
    expect(inflightVerdict(T, doc({ uia_calls: { max_ms: 1900, timeouts: 0 } })).verdict).toBe(
      "blocked",
    );
  });
  it("verdict: too little proven overlap, no elapsed_ms, a middling call or a partial walk is inconclusive", () => {
    // the walk ended long after the call: its sure window starts after the answer
    const late = inflightVerdict({ ...T, walkEndAt: 12_000 }, doc());
    expect(late.verdict).toBe("inconclusive");
    expect(late.reason).toMatch(/under 500 ms/);
    expect(inflightVerdict(T, doc({ elapsed_ms: null })).verdict).toBe("inconclusive");
    expect(inflightVerdict(T, doc({ uia_calls: { max_ms: 1400, timeouts: 0 } })).verdict).toBe(
      "inconclusive",
    );
    expect(inflightVerdict(T, doc({ partial: true })).verdict).toBe("inconclusive");
    expect(inflightVerdict(T, doc({ uia_calls: null })).verdict).toBe("inconclusive");
  });

  it("verdict: walker-clock spans override the harness bracket; the overlaps of several walks add up", () => {
    // F4 2026-12-19 live run: a 668 ms walk 780 ms after its spawn, the call sent 1,513 ms after
    // the spawn. On the old bracket the overlap is negative; on one clock the walk sits outside.
    const live = inflightVerdict(
      { spawnAt: 0, sendAt: 1513, answerAt: 3760, walkEndAt: 1450 },
      doc({ elapsed_ms: 668, attach_ms: 20, uia_calls: { max_ms: 40, timeouts: 0 } }),
    );
    expect(live.verdict).toBe("inconclusive");
    expect(live.reason).toMatch(/under 500 ms/);
    // The new order: two walks inside a 2,247 ms call, 668 ms of walking each.
    const two = [
      {
        spawnAt: 2,
        walkEndAt: 1452,
        doc: doc({
          uia_started_epoch_ms: 782,
          uia_ended_epoch_ms: 1450,
          elapsed_ms: 668,
          attach_ms: 20,
          uia_calls: { max_ms: 40, timeouts: 0 },
        }),
      },
      {
        spawnAt: 1452,
        walkEndAt: 2902,
        doc: doc({
          uia_started_epoch_ms: 2232,
          uia_ended_epoch_ms: 2900,
          elapsed_ms: 668,
          attach_ms: 20,
          uia_calls: { max_ms: 40, timeouts: 0 },
        }),
      },
    ];
    const v = inflightVerdictOf({ sendAt: 0, answerAt: 2247 }, two);
    expect(v.walks!.map((w) => [w.source, w.overlapMs, w.judged])).toEqual([
      ["walker-clock", 668, "answered"],
      ["walker-clock", 15, "unclear"],
    ]);
    expect(v).toMatchObject({ verdict: "answered", overlapMs: 683 });
  });
  it("verdict: a walk under 500 ms inside the call is inconclusive alone, answered when repeated walks cover it", () => {
    const short = (s: number) => ({
      spawnAt: s - 780,
      walkEndAt: s + 302,
      doc: doc({
        uia_started_epoch_ms: s,
        uia_ended_epoch_ms: s + 300,
        elapsed_ms: 300,
        attach_ms: 10,
        uia_calls: { max_ms: 30, timeouts: 0 },
      }),
    });
    const one = inflightVerdictOf({ sendAt: 0, answerAt: 1500 }, [short(780)]);
    expect(one.verdict).toBe("inconclusive");
    expect(one.overlapMs).toBe(300);
    const many = inflightVerdictOf({ sendAt: 0, answerAt: 4000 }, [
      short(780),
      short(1862),
      short(2944),
    ]);
    expect(many).toMatchObject({ verdict: "answered", overlapMs: 900 });
    // A slow call only in a walk with a short overlap is not "blocked" by itself; a timeout is.
    const slowTail = inflightVerdictOf({ sendAt: 0, answerAt: 4000 }, [
      short(780),
      short(1862),
      { ...short(3900), doc: { ...short(3900).doc, uia_calls: { max_ms: 90, timeouts: 0 } } },
    ]);
    expect(slowTail.verdict).toBe("answered");
    const timedOut = inflightVerdictOf({ sendAt: 0, answerAt: 4000 }, [
      short(780),
      { ...short(1862), doc: { ...short(1862).doc, uia_calls: { max_ms: 2000, timeouts: 1 } } },
    ]);
    expect(timedOut.verdict).toBe("blocked");
  });
  it("verdict: a UI held by the call shows as one long attach inside it", () => {
    // The walk spawned right after the send attaches at 780 ms and waits for the answer at 2,247.
    const held = inflightVerdictOf({ sendAt: 0, answerAt: 2247 }, [
      {
        spawnAt: 2,
        walkEndAt: 2700,
        doc: doc({
          uia_started_epoch_ms: 780,
          uia_ended_epoch_ms: 2690,
          elapsed_ms: 1910,
          attach_ms: 1470,
          uia_calls: { max_ms: 60, timeouts: 0 },
        }),
      },
    ]);
    expect(held.verdict).toBe("blocked");
  });

  interface FakeInflight extends InflightKernel {
    order: string[];
    nets: Array<{ api: string; params: Record<string, string> }>;
    artifacts: Map<string, string>;
  }
  /**
   * A fake on one clock: the call is sent at 0 and answers at `callMs`; each walk takes
   * `startupMs` of start-up, then `walkMs` of UIA work (its walker-clock span), then 2 ms to exit.
   * The answer resolves at its own time, inside whatever walk is running.
   */
  function inflightKernel(
    over: {
      doc?: Partial<WalkResult["doc"]>;
      net?: () => ProbeAnswer;
      callMs?: number;
      startupMs?: number;
      walkMs?: number;
      walkerClock?: boolean;
    } = {},
  ): FakeInflight {
    const callMs = over.callMs ?? 2247;
    const startupMs = over.startupMs ?? 780;
    const walkMs = over.walkMs ?? 668;
    let clock = 0;
    let release: (() => void) | null = null;
    let answerTime = Number.POSITIVE_INFINITY;
    const advance = async (ms: number): Promise<void> => {
      const target = clock + ms;
      if (release && answerTime <= target) {
        clock = answerTime;
        const r = release;
        release = null;
        r();
        // Let the step take its answer time now (microtasks only: the walker's fake sleep
        // resolves at once, so its poller would starve any macrotask).
        for (let i = 0; i < 10; i++) await Promise.resolve();
      }
      clock = target;
    };
    const k: FakeInflight = {
      order: [],
      nets: [],
      artifacts: new Map(),
      walk: async (_ctx, outPath) => {
        k.order.push("walk");
        await advance(startupMs);
        const s = clock;
        await advance(walkMs);
        const e = clock;
        await advance(2);
        const d: WalkResult["doc"] = doc({
          elapsed_ms: walkMs,
          attach_ms: 20,
          uia_calls: { count: 300, max_ms: 40, timeouts: 0, errors: 0 },
          ...(over.walkerClock === false ? {} : { uia_started_epoch_ms: s, uia_ended_epoch_ms: e }),
          ...over.doc,
        });
        const text = JSON.stringify(d);
        k.artifacts.set(outPath, text);
        return { doc: d, path: outPath, sha256: sha256(text) };
      },
      net: (api, params) => {
        k.order.push("net");
        k.nets.push({ api, params });
        const answer = over.net ? over.net() : { ok: true, response: { status: "Ok" } };
        answerTime = clock + callMs;
        return new Promise((res) => (release = () => res(answer)));
      },
      now: () => clock,
      writeArtifact: (path, text) => {
        k.artifacts.set(path, text);
        return sha256(text);
      },
    };
    return k;
  }

  it("plan: the ValidateScripts net-call tagged with the probe, then the passive read; passes checkPlan", () => {
    for (const mode of ["edit", "play"] as const) {
      const sel = { ...SEL, state: mode === "edit" ? SEL.state : { mode } };
      const steps = buildInflightSteps(sel, inflightKernel());
      expect(steps.map((s) => s.id)).toEqual([`p4-l15-${mode}-net-inflight`]);
      const plan = steps.flatMap((s) => s.plan(sel));
      expect(plan.map((a) => a.kind)).toEqual(["net-call", "uia-read"]);
      expect(plan[1].readOnly).toBe(true);
      expect(plan[1].note).toContain("right after the call is sent");
      expect(plan[1].note).toContain(`at most ${INFLIGHT_MAX_WALKS}`);
      expect(plan[0]).toMatchObject({
        target: INFLIGHT_API,
        params: { Configuration: "WORKBENCH" },
        probes: [INFLIGHT_PROBE],
      });
      expect(checkPlan(plan, loadPolicy(), { script: "scripts/census/live/L15-diag.ts" }).ok).toBe(
        true,
      );
    }
  });
  it("side effects: 'nothing written' only for edit mode (S-C U3); play mode is unmeasured and kill-gated", () => {
    const [edit] = buildInflightSteps(SEL, inflightKernel());
    expect(edit.side_effects.join(" ")).toContain("S-C U3: nothing written");
    expect(edit.kill_criterion).not.toContain(INFLIGHT_API);
    const [play] = buildInflightSteps({ ...SEL, state: { mode: "play" } }, inflightKernel());
    expect(play.side_effects.join(" ")).not.toContain("nothing written");
    expect(play.side_effects.join(" ")).toContain("unmeasured");
    expect(play.kill_criterion).toContain(`the ${INFLIGHT_API} call itself`);
  });
  it("is its own block: the default def and the P4-1 queue never hold it; --net-inflight picks it and is stripped", () => {
    expect(
      makeDef(fakeKernel())
        .steps(SEL)
        .map((s) => s.id),
    ).not.toContain("p4-l15-edit-net-inflight");
    const plain = makeDef(fakeKernel());
    const inflight = makeInflightDef(inflightKernel());
    const a = selectDef(["--really", "--net-inflight", "--id", "x"], {
      plain: () => plain,
      inflight: () => inflight,
    });
    expect(a.def).toBe(inflight);
    expect(a.argv).toEqual(["--really", "--id", "x"]);
    expect(selectDef(["--really"], { plain: () => plain, inflight: () => inflight }).def).toBe(
      plain,
    );
  });
  it("run: the call goes out first, walks follow back to back until it answers, the timing file holds the verdict", async () => {
    const runDir = join(TMP, "inflight-ok");
    const k = inflightKernel();
    const r = await runWalkerSteps(buildInflightSteps(SEL, k), deps(runDir), opts(runDir));
    expect(r.exit).toBe(EXIT.done);
    expect(r.records[0].status).toBe("observed");
    expect(r.records[0].summary).toMatch(/^answered: /);
    // Answer at 2,247: walk 1 spans [780, 1448], walk 2 starts at 2,230 and is running at the answer.
    expect(k.order).toEqual(["net", "walk", "walk"]);
    expect(k.nets).toEqual([{ api: INFLIGHT_API, params: { Configuration: "WORKBENCH" } }]);
    const rec = JSON.parse(
      [...k.artifacts.entries()].find(([p]) => /L15-net-inflight-[^w]/.test(p))![1],
    );
    expect(rec.probe).toBe(INFLIGHT_PROBE);
    expect(rec.verdict).toMatchObject({ verdict: "answered", overlapMs: 685 });
    expect(rec.call).toMatchObject({ ok: true, status: "Ok", durationMs: 2247 });
    expect(
      rec.walks.map(
        (w: {
          spawnAfterSendMs: number;
          uiaStartAfterSendMs: number;
          uiaEndAfterSendMs: number;
          exitAfterSendMs: number;
        }) => [w.spawnAfterSendMs, w.uiaStartAfterSendMs, w.uiaEndAfterSendMs, w.exitAfterSendMs],
      ),
    ).toEqual([
      [0, 780, 1448, 1450],
      [1450, 2230, 2898, 2900],
    ]);
    expect(rec.walks[1].overlap).toMatchObject({ overlapMs: 17, judged: "unclear" });
    expect(r.records[0].artifacts.length).toBe(3);
  });
  it("run: a blocked UI is an observed answer too", async () => {
    const runDir = join(TMP, "inflight-blocked");
    const k = inflightKernel({ doc: { uia_calls: { max_ms: 2000, timeouts: 2 } } });
    const r = await runWalkerSteps(buildInflightSteps(SEL, k), deps(runDir), opts(runDir));
    expect(r.records[0].status).toBe("observed");
    expect(r.records[0].summary).toMatch(/^blocked: /);
  });
  it("run: one short walk inside the call is inconclusive and fails the step (a rerun takes a new run folder)", async () => {
    const runDir = join(TMP, "inflight-inconclusive");
    // 300 ms of walking, then the answer during the next walk's start-up.
    const k = inflightKernel({ walkMs: 300, callMs: 1500 });
    const r = await runWalkerSteps(buildInflightSteps(SEL, k), deps(runDir), opts(runDir));
    expect(k.order).toEqual(["net", "walk", "walk"]);
    expect(r.records[0].status).toBe("fail");
    expect(r.records[0].summary).toMatch(/^inconclusive: proven overlap 300 ms is under 500 ms/);
  });
  it("run: short walks repeated over a longer call cover it together", async () => {
    const runDir = join(TMP, "inflight-repeated");
    const k = inflightKernel({ walkMs: 300, callMs: 4000 });
    const r = await runWalkerSteps(buildInflightSteps(SEL, k), deps(runDir), opts(runDir));
    expect(k.order.filter((x) => x === "walk").length).toBe(4);
    expect(r.records[0].status).toBe("observed");
    expect(r.records[0].summary).toMatch(
      /^answered: UIA answered throughout 900 ms .* over 3 walk/,
    );
  });
  it("run: a walker without its own clock falls back to the harness bracket", async () => {
    const runDir = join(TMP, "inflight-bracket");
    const k = inflightKernel({ walkerClock: false });
    const r = await runWalkerSteps(buildInflightSteps(SEL, k), deps(runDir), opts(runDir));
    const rec = JSON.parse(
      [...k.artifacts.entries()].find(([p]) => /L15-net-inflight-[^w]/.test(p))![1],
    );
    expect(rec.walks[0].overlap.source).toBe("harness-bracket");
    expect(rec.walks[0].uiaStartAfterSendMs).toBeNull();
    // Bracket of walk 1: [1450 - 668, 0 + 668] is empty; walk 2: [2900 - 668, 1450 + 668] ends before 2232.
    expect(r.records[0].summary).toMatch(/^inconclusive: /);
  });
  it("run: the call timing out stops with no retry", async () => {
    const runDir = join(TMP, "inflight-timeout");
    const k = inflightKernel({ net: () => ({ ok: false, timedOut: true, error: "timeout" }) });
    const r = await runWalkerSteps(buildInflightSteps(SEL, k), deps(runDir), opts(runDir));
    expect(r.exit).toBe(EXIT.stopped);
    expect(k.nets.length).toBe(1);
    expect(r.records[0].summary).toMatch(/unanswered.*no retry/);
  });
  it("run: a message box after the call hands off", async () => {
    const runDir = join(TMP, "inflight-modal");
    const k = inflightKernel();
    const box = win("Enfusion engine", 79, "#32770");
    const r = await runWalkerSteps(
      buildInflightSteps(SEL, k),
      deps(runDir, () => (k.nets.length > 0 ? [box] : [])),
      opts(runDir),
    );
    expect(r.exit).toBe(EXIT.handoff);
    expect(k.nets.length).toBe(1);
  });
});

describe("debug-panel lines", () => {
  it("a node naming debug becomes a valid debug-panel line under worldEditorMain", () => {
    const tree: WalkNode = {
      ...WALK.tree,
      children: [
        ...(WALK.tree.children ?? []),
        {
          controlType: "Window",
          name: "Debug Panel",
          automationId: "Arma4WorkbenchApp.worldEditorMain.debugDock",
          className: "QDockWidget",
          children: [],
        },
      ],
    };
    const r = debugPanelLines(
      { doc: { tree }, path: "x", sha256: "a".repeat(64) },
      { mode: "edit" },
    );
    expect(r.lines.length).toBe(1);
    expect(validateLine(r.lines[0], "L15")).toEqual([]);
    expect(deriveId(r.lines[0])).toBe("ui:WorldEditor/debug-panel/#debugDock");
  });
});

describe("walk read-back (P4-1 2026-10-12 crash)", () => {
  const last = JSON.stringify({ out: "%LOCALAPPDATA%/x/L15-we-walk.json", sha256: "a".repeat(64) });
  it("reads the step's own outPath, never the placeholdered summary.out", () => {
    const seen: string[] = [];
    const r = walkResultFrom(
      0,
      ["log", last, ""].join(String.fromCharCode(10)),
      "C:/real/L15-we-walk.json",
      (p) => {
        seen.push(p);
        return JSON.stringify({ tree: WALK.tree });
      },
    );
    expect(seen).toEqual(["C:/real/L15-we-walk.json"]);
    expect(r.path).toBe("C:/real/L15-we-walk.json");
  });
  it("a file that does not read back throws (the caller rejects), never escapes", () => {
    expect(() =>
      walkResultFrom(0, last, "C:/real/x.json", () => {
        throw new Error("ENOENT");
      }),
    ).toThrow(/does not read back/);
  });
});
