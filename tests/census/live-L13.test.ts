import { afterAll, describe, expect, it } from "vitest";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { acquireLease } from "../../src/workbench/lease.js";
import type { WbDepsCheck } from "../../src/workbench/wb-deps.js";
import { observationHeaderSchema } from "../../src/census/schemas.js";
import { checkPlan } from "../../scripts/live/dry-run.js";
import { Lane } from "../../scripts/live/lane.js";
import { REPO_ROOT } from "../../scripts/live/paths.js";
import { loadPolicy } from "../../scripts/live/policy.js";
import { validateQueue } from "../../scripts/live/preflight.js";
import { takeSnapshot } from "../../scripts/live/snapshot.js";
import {
  NODE_FILE_OPS,
  localMsOfDay,
  type ProcessExit,
  type SessionConfig,
  type SessionDeps,
  type StepRecord,
} from "../../scripts/live/s-a-headless.js";
import {
  OBS_FILE,
  SCRIPT,
  VERB,
  argvCandidates,
  buildQueue,
  cliIdOf,
  gateCandidates,
  l13Steps,
  lineProblems,
  mergeObservations,
  observationFileText,
  observationOf,
  queueMismatch,
  readLedgerCliRows,
  reconOnlyCandidates,
  refusalLines,
  registrationOf,
  runL13,
  runObservations,
  staticNamesFromText,
  switchLogCheck,
  switchNameOf,
  takesValue,
  verdictOf,
  type Candidate,
  type EnumeratorRegistration,
  type LedgerCliRow,
  type StaticIndex,
} from "../../scripts/census/live/L13-cli.js";

const TMP = mkdtempSync(join(tmpdir(), "emcp-l13-"));
afterAll(() => rmSync(TMP, { recursive: true, force: true }));

const policy = loadPolicy();
const DATA = join(REPO_ROOT, "data", "census");
/** The real L13 registration, with this script as its generator (the change C7 proposes). */
const REG: EnumeratorRegistration = { ...registrationOf(DATA)!, generator: SCRIPT };
const SHA = "c".repeat(64);
const PH = { sandbox: join(TMP, "EMCP2_sandbox"), localAppData: TMP };

const row = (id: string, label: string, enumerators: string[], extra = {}): LedgerCliRow => ({
  id,
  dim: "cli",
  kind: "cli-switch",
  label,
  status: "active",
  sources: enumerators.map((e) => ({ enumerator: e })),
  ...extra,
});

const ROWS: LedgerCliRow[] = [
  row("cli:-nopause", "-noPause", ["E01"]),
  row("cli:-logcrc", "-logCRC", ["E01"]),
  row("cli:cli-switch/Backend login", "Backend login", ["E01"]),
  row("cli:-a2sport", "a2sPort", ["E07", "E08"], { signature: "-a2sPort PORT" }),
  row("cli:-gone", "-gone", ["E01"], { status: "retired" }),
];

const fullIndex = (names: string[], complete = true): StaticIndex => ({
  build: "1.9.0.42",
  names: new Set(names.map((n) => n.toLowerCase())),
  complete,
  files: complete ? ["cli-candidates.tsv", "ascii.tsv"] : ["cli-candidates.tsv"],
  missing: false,
});

// ── Candidates and gates ─────────────────────────────────────────────────────

describe("candidates", () => {
  it("reads one bare switch and nothing else", () => {
    expect(switchNameOf("-noPause")).toBe("noPause");
    expect(switchNameOf(" --logCRC ")).toBe("logCRC");
    expect(switchNameOf("-wbBackendLogin EMAIL PSW")).toBeNull();
    expect(switchNameOf("Backend login")).toBeNull();
    expect(switchNameOf("-a, -b")).toBeNull();
    expect(switchNameOf("-rpl-timeout-disable")).toBe("rpl-timeout-disable");
    expect(switchNameOf("--rpl-validation-scr-disable")).toBe("rpl-validation-scr-disable");
    expect(switchNameOf("-rpl-")).toBeNull();
    expect(switchNameOf("-rpl--x")).toBeNull();
    expect(switchNameOf("-1-x")).toBeNull();
    expect(cliIdOf("noPause")).toBe("cli:-nopause");
  });

  it("proposes the active recon-only bare switches and refuses recon prose", () => {
    const p = reconOnlyCandidates(ROWS);
    expect(p.candidates.map((c) => c.id)).toEqual(["cli:-nopause", "cli:-logcrc"]);
    expect(p.refused.map((r) => r.id)).toEqual(["cli:cli-switch/Backend login"]);
  });

  it("takes --switch values with the ledger signature and drops repeats", () => {
    const a = argvCandidates(["-a2sPort", "noPause", "-nopause", "-x y"], ROWS);
    expect(a.candidates).toEqual([
      { id: "cli:-a2sport", name: "a2sPort", origin: "argv", signature: "-a2sPort PORT" },
      { id: "cli:-nopause", name: "noPause", origin: "argv" },
    ]);
    expect(a.refused.map((r) => r.id)).toEqual(["-x y"]);
  });

  it("accepts hyphenated names and refuses a list", () => {
    const a = argvCandidates(["-rpl-timeout-disable", "-a, -b"], ROWS);
    expect(a.candidates.map((c) => c.name)).toEqual(["rpl-timeout-disable"]);
    expect(a.candidates[0].id).toBe("cli:-rpl-timeout-disable");
    expect(a.refused.map((r) => r.id)).toEqual(["-a, -b"]);
  });

  it("carries the ledger spelling when --switch differs only in case", () => {
    const a = argvCandidates(["-nopause", "-logCRC"], ROWS);
    expect(a.candidates[0]).toEqual({
      id: "cli:-nopause",
      name: "nopause",
      origin: "argv",
      ledgerName: "noPause",
    });
    expect(a.candidates[1].ledgerName).toBeUndefined();
  });

  it("the committed ledger proposes the one recon-only G6 C10 switch left", () => {
    // cli:-nopause left the recon-only set when E20 read it from the image (EV-ES-001); a sweep
    // names it with --switch instead.
    const p = reconOnlyCandidates(readLedgerCliRows(DATA));
    expect(p.candidates.map((c) => c.id).sort()).toEqual(["cli:-logcrc"]);
  });
});

describe("static index and gates", () => {
  it("reads names from cli-candidates.tsv and bare words from ascii.tsv", () => {
    const cli = "offset\tmethod\tname\texcluded\tquote\n0x1\tliteral\tloadAddons\t\t-loadAddons\n";
    const ascii = "0x4d\t!This program cannot be run\n0x32b9ef0\tnoPause\n0x10\t-logCRC\n";
    expect([...staticNamesFromText(cli, ascii)].sort()).toEqual([
      "loadaddons",
      "logcrc",
      "nopause",
    ]);
    expect(
      staticNamesFromText(null, "0x1\t-rpl-timeout-disable\n").has("rpl-timeout-disable"),
    ).toBe(true);
    expect(staticNamesFromText(null, null).size).toBe(0);
  });

  it("recognises a signature that takes a value", () => {
    expect(takesValue("-a2sPort PORT")).toBe(true);
    expect(takesValue("-x=<v>")).toBe(true);
    expect(takesValue("-noPause")).toBe(false);
    expect(takesValue("-rpl-timeout-disable")).toBe(false);
    expect(takesValue("-some-switch VALUE")).toBe(true);
    expect(takesValue(undefined)).toBe(false);
  });

  it("launches only a bare, allowed, static-confirmed switch and says why every other is refused", () => {
    const c = (name: string, signature?: string): Candidate => ({
      id: cliIdOf(name),
      name,
      origin: "argv",
      ...(signature ? { signature } : {}),
    });
    const g = gateCandidates(
      [
        c("noPause"),
        c("logCRC"),
        c("wbBackendLogin"),
        c("gproj"),
        c("a2sPort", "-a2sPort PORT"),
        c("exitAfterInit"),
      ],
      fullIndex(["noPause", "wbBackendLogin", "gproj", "a2sPort", "exitAfterInit"]),
      policy,
    );
    expect(g.run.map((x) => x.name)).toEqual(["noPause"]);
    const why = Object.fromEntries(g.refused.map((r) => [r.label, r.why]));
    expect(why["-logCRC"]).toMatch(/route absent-in-build/);
    expect(why["-wbBackendLogin"]).toMatch(/deny list/);
    expect(why["-gproj"]).toMatch(/change the project/);
    expect(why["-a2sPort"]).toMatch(/takes a value/);
    expect(why["-exitAfterInit"]).toMatch(/read-only verb itself/);
  });

  it("a miss is unknown, never absent, while ascii.tsv is not written", () => {
    const g = gateCandidates(
      [{ id: "cli:-logcrc", name: "logCRC", origin: "argv" }],
      fullIndex([], false),
      policy,
    );
    expect(g.run).toEqual([]);
    expect(g.refused[0].why).toMatch(/unknown until the E05 rerun/);
    const m = gateCandidates(
      [{ id: "cli:-logcrc", name: "logCRC", origin: "argv" }],
      { ...fullIndex([], false), files: [], missing: true },
      policy,
    );
    expect(m.refused[0].why).toMatch(/no E05 static index/);
  });
});

// ── The log check and the verdict ────────────────────────────────────────────

const LOG = [
  "08:00:00.100 ENGINE       : Workbench Create Engine took 900 ms",
  "08:00:00.200 ENGINE       : CLI Params: -gproj C:/x/EMCP2_sandbox.gproj -exitAfterInit -noPause",
  "08:00:03.000 ENGINE       : Workbench Init Engine",
  "08:00:04.000 DEFAULT      : noPause: pause on exit disabled",
  "08:00:05.000 DEFAULT      : Paused state cleared (nopausedata is another word)",
].join("\n");

describe("switchLogCheck", () => {
  it("reads the echo and the lines that name the switch as a whole word", () => {
    const c = switchLogCheck(LOG, "noPause");
    expect(c.echoed).toBe(true);
    expect(c.trace).toEqual(["08:00:04.000 DEFAULT      : noPause: pause on exit disabled"]);
    expect(c.rejected).toEqual([]);
  });

  it("flags a line that says the switch was not taken", () => {
    const c = switchLogCheck(
      `${LOG}\n08:00:06.000 ENGINE    (W): Unknown command line parameter -noPause`,
      "nopause",
    );
    expect(c.rejected).toHaveLength(1);
  });

  it("an echo without the switch is not echoed", () => {
    const c = switchLogCheck(LOG.replace(" -noPause", ""), "noPause");
    expect(c.echoed).toBe(false);
  });

  it("reads a hyphenated switch in the echo and in a trace line, and not its prefix", () => {
    const log = LOG.replace(" -noPause", " -rpl-timeout-disable").concat(
      "\n08:00:06.000 NETWORK      : -rpl-timeout-disable: replication timeout off",
    );
    const c = switchLogCheck(log, "rpl-timeout-disable");
    expect(c.echoed).toBe(true);
    expect(c.trace).toEqual([
      "08:00:06.000 NETWORK      : -rpl-timeout-disable: replication timeout off",
    ]);
    const p = switchLogCheck(log, "rpl-timeout");
    expect(p.echoed).toBe(false);
    expect(p.trace).toEqual([]);
  });
});

const PASSED = {
  outcome: "pass",
  assertion: "pass",
  session_log_match: "matched",
  redacted: null,
  exit: { by_itself: true },
  detail: "",
} as unknown as StepRecord;

describe("verdictOf", () => {
  const check = switchLogCheck(LOG, "noPause");
  it("observed on a passed launch whose echo carries the switch and a line of its own names it", () => {
    expect(verdictOf(PASSED, check).verdict).toBe("observed");
  });
  it("echo-only, not observed, when no line but the argv echo names the switch", () => {
    const echoOnly = switchLogCheck(LOG.split("\n").slice(0, 3).join("\n"), "noPause");
    expect(echoOnly.echoed).toBe(true);
    expect(verdictOf(PASSED, echoOnly).verdict).toBe("echo-only");
  });
  it("launch-failed on anything but a clean pass", () => {
    for (const over of [
      { outcome: "timeout" },
      { assertion: "fail" },
      { session_log_match: "echo-mismatch" },
      { redacted: "x" },
      { exit: { by_itself: false } },
    ])
      expect(verdictOf({ ...PASSED, ...over } as StepRecord, check).verdict).toBe("launch-failed");
    expect(verdictOf(PASSED, null).verdict).toBe("launch-failed");
  });
  it("rejected beats echoed; not-reached when the echo lacks it", () => {
    expect(verdictOf(PASSED, { ...check, rejected: ["x"] }).verdict).toBe("rejected");
    expect(verdictOf(PASSED, { ...check, echoed: false }).verdict).toBe("not-reached");
  });
});

// ── Observation lines and the committed file ─────────────────────────────────

describe("observation lines", () => {
  const cand: Candidate = { id: "cli:-nopause", name: "noPause", origin: "argv" };

  it("an observed switch with a trace is a high-confidence line the build accepts", () => {
    const o = observationOf(cand, switchLogCheck(LOG, "noPause"), SHA, PH);
    expect(lineProblems(o, REG)).toEqual([]);
    expect(o.confidence).toBe("high");
    expect(o.ref).toBe(`artifact:${SHA}#switch/noPause`);
    expect("unverified" in o).toBe(false);
  });

  it("an echo-only switch yields no observation line", () => {
    expect(() =>
      observationOf(
        cand,
        switchLogCheck(LOG.split("\n").slice(0, 3).join("\n"), "noPause"),
        SHA,
        PH,
      ),
    ).toThrow(/no trace line/);
  });

  it("a trace quote with an unmapped machine path is dropped; the line stays valid", () => {
    const o = observationOf(
      cand,
      switchLogCheck(`${LOG}\n08:00:07.000 DEFAULT      : noPause read from C:/x/cfg`, "noPause"),
      SHA,
      PH,
    );
    expect(o.quote).toBe("08:00:04.000 DEFAULT      : noPause: pause on exit disabled");
    const pathFirst = observationOf(
      cand,
      switchLogCheck(LOG.replace("noPause: pause", "noPause C:/x/ pause"), "noPause"),
      SHA,
      PH,
    );
    expect(pathFirst.quote).toBeUndefined();
    expect(lineProblems(pathFirst, REG)).toEqual([]);
  });

  it("the key and label take the ledger spelling, not the argv one", () => {
    const o = observationOf(
      { id: "cli:-nopause", name: "nopause", origin: "argv", ledgerName: "noPause" },
      switchLogCheck(LOG, "nopause"),
      SHA,
      PH,
    );
    expect(o).toMatchObject({ key: { switch: "noPause" }, label: "-noPause" });
    expect(lineProblems(o, REG)).toEqual([]);
  });

  it("merges later over earlier by id and writes a header the build schema accepts", () => {
    const a = observationOf(cand, switchLogCheck(LOG, "noPause"), SHA, PH);
    const b = { ...a, ref: `artifact:${"d".repeat(64)}#switch/noPause` };
    const m = mergeObservations(
      [
        { source: "one", text: JSON.stringify(a) + "\n" },
        { source: "two", text: JSON.stringify(b) + "\nnot json\n" },
      ],
      REG,
    );
    expect(m.replaced).toBe(1);
    expect(m.lines).toEqual([b]);
    expect(m.rejected).toEqual([{ source: "two", line: 2, reason: "not valid JSON" }]);
    const text = observationFileText(m.lines, "1.9.0.42", REG);
    const head = observationHeaderSchema.parse(JSON.parse(text.split("\n")[0]));
    expect(head).toMatchObject({ enumerator: "L13", generator: SCRIPT, row_count: 1 });
  });

  /** A temp data folder holding universes.json with L13's generator set to `generator`. */
  const dataWith = (name: string, generator: string): string => {
    const data = join(TMP, name);
    mkdirSync(data, { recursive: true });
    const u = JSON.parse(readFileSync(join(DATA, "universes.json"), "utf-8")) as {
      enumerators: Record<string, { generator: string }>;
    };
    u.enumerators.L13.generator = generator;
    writeFileSync(join(data, "universes.json"), JSON.stringify(u));
    return data;
  };
  const target = (data: string): string => join(data, "observations", "L13", "1.9.0.42.jsonl");

  it("the observations subcommand refuses while universes.json does not name this script", () => {
    const data = dataWith("data-old-gen", "not built: deferred to W1 (DEC-056 ruling 8)");
    const run = join(TMP, "obs-run-old");
    mkdirSync(run, { recursive: true });
    writeFileSync(
      join(run, OBS_FILE),
      JSON.stringify(observationOf(cand, switchLogCheck(LOG, "noPause"), SHA, PH)) + "\n",
    );
    const errs: string[] = [];
    const code = runObservations(["observations", "--build", "1.9.0.42", "--data", data, run], {
      out: () => {},
      err: (s) => errs.push(s),
    });
    expect(code).toBe(1);
    expect(errs.join("\n")).toMatch(/proposed\/C7\.md/);
    expect(existsSync(target(data))).toBe(false);
  });

  it("the observations subcommand writes no 0-row file: empty run folder, or a missing path", () => {
    const data = dataWith("data-empty", SCRIPT);
    const empty = join(TMP, "obs-run-empty");
    mkdirSync(empty, { recursive: true });
    const io = { out: () => {}, err: () => {} };
    expect(
      runObservations(["observations", "--build", "1.9.0.42", "--data", data, empty], io),
    ).toBe(1);
    expect(
      runObservations(
        ["observations", "--build", "1.9.0.42", "--data", data, join(TMP, "typo")],
        io,
      ),
    ).toBe(1);
    const blank = join(TMP, "obs-run-blank");
    mkdirSync(blank, { recursive: true });
    writeFileSync(join(blank, OBS_FILE), "\n");
    const errs: string[] = [];
    expect(
      runObservations(["observations", "--build", "1.9.0.42", "--data", data, "--fresh", blank], {
        out: () => {},
        err: (s) => errs.push(s),
      }),
    ).toBe(1);
    expect(errs.join("\n")).toMatch(/0-row file/);
    expect(existsSync(target(data))).toBe(false);
  });

  it("the observations subcommand writes and then checks equal in a data folder that registers it", () => {
    const data = dataWith("data", SCRIPT);
    const run = join(TMP, "obs-run");
    mkdirSync(run, { recursive: true });
    const o = observationOf(cand, switchLogCheck(LOG, "noPause"), SHA, PH);
    writeFileSync(join(run, OBS_FILE), JSON.stringify(o) + "\n");
    const io = { out: () => {}, err: () => {} };
    expect(runObservations(["observations", "--build", "1.9.0.42", "--data", data, run], io)).toBe(
      0,
    );
    const file = join(data, "observations", "L13", "1.9.0.42.jsonl");
    expect(readFileSync(file, "utf-8").split("\n")[1]).toContain('"switch":"noPause"');
    expect(
      runObservations(["observations", "--build", "1.9.0.42", "--data", data, "--check", run], io),
    ).toBe(0);
  });
});

// ── The sitting, with a scripted Workbench ───────────────────────────────────

const T0 = Date.parse("2020-01-01T08:00:00Z");
const BASE_ONLY = {
  gprojPath: "x",
  wbAddonsDir: "x",
  workshopDir: null,
  findings: [
    { guid: "58D0FB3206B6F859", status: "wb-visible", locationKind: "base-game", gprojPath: "g" },
  ],
  allWbVisible: true,
  scannedRoots: [],
} as WbDepsCheck;

function hhmmss(epochMs: number): string {
  const ms = localMsOfDay(epochMs);
  const p = (n: number, w = 2): string => String(n).padStart(w, "0");
  return `${p(Math.floor(ms / 3_600_000))}:${p(Math.floor(ms / 60_000) % 60)}:${p(Math.floor(ms / 1000) % 60)}.${p(ms % 1000, 3)}`;
}

interface Launch {
  pid: number;
  args: string[];
  at: number;
  extra: string[];
  exit: ProcessExit | null;
  resolve: (e: ProcessExit) => void;
}

/** Each launch opens the sandbox at 6 s and exits by itself at 9 s; `extra` lines follow the open. */
function world(extras: string[][]) {
  let t = T0;
  const launches: Launch[] = [];
  const lines: string[] = [];
  const cur = (): Launch | undefined => launches[launches.length - 1];
  const tick = (): void => {
    const l = cur();
    if (l && !l.exit && t - l.at >= 9_000) {
      l.exit = { code: 0, signal: null };
      l.resolve(l.exit);
    }
  };
  const logOf = (path: string): string => {
    const l = launches.find((x) => join("logs", `logs_${x.pid}`, "console.log") === path);
    if (!l) return "";
    const age = l.exit ? Number.POSITIVE_INFINITY : t - l.at;
    const at = (off: number): string => hhmmss(l.at + off);
    const out: string[] = [];
    if (age >= 100) out.push(`${at(100)} ENGINE       : Workbench Create Engine took 900 ms`);
    if (age >= 200) out.push(`${at(200)} ENGINE       : CLI Params: ${l.args.join(" ")}`);
    if (age >= 3_000) out.push(`${at(3_000)} ENGINE       : Workbench Init Engine`);
    if (age >= 6_000) {
      out.push(
        `${at(6_000)} DEFAULT      : Using autosave directory: C:/p/Projects/EMCP2_sandbox/autosaves`,
      );
      for (const e of l.extra) out.push(`${at(6_100)} DEFAULT      : ${e}`);
    }
    return out.join("\n") + "\n";
  };
  const deps = (sandboxGproj: string): SessionDeps => ({
    platform: "win32",
    now: () => t,
    sleep: async (ms) => {
      t += ms;
      tick();
    },
    exec: (file) => {
      throw new Error(`unexpected exec of ${file}`);
    },
    powershell: () => Promise.reject(new Error("unexpected PowerShell")),
    spawn: (_exe, args) => {
      const extra = extras[launches.length];
      if (!extra) throw new Error("unexpected launch");
      let resolve!: (e: ProcessExit) => void;
      const exited = new Promise<ProcessExit>((r) => (resolve = r));
      const l: Launch = { pid: 1001 + launches.length, args, at: t, extra, exit: null, resolve };
      launches.push(l);
      return { pid: l.pid, exited, release: () => {} };
    },
    windowsOfPid: async () => ({
      titles: [],
      launcher: false,
      missingDepsModal: false,
      error: null,
    }),
    childWorkbenchPids: async () => [],
    processTable: async () =>
      launches
        .filter((l) => !l.exit)
        .map((l) => ({
          pid: l.pid,
          ppid: 4,
          name: "ArmaReforgerWorkbenchSteamDiag.exe",
          created: l.at,
        })),
    listTopWindows: async () => [],
    captureDesktop: async (label, dir) => ({
      ok: true,
      skipped: false,
      path: join(dir, `${label}.png`),
      detail: "test",
    }),
    findSessionLog: (after) => {
      const l = cur();
      return l && l.at >= after ? join("logs", `logs_${l.pid}`, "console.log") : null;
    },
    newestSessionLog: () => {
      const l = cur();
      return l ? join("logs", `logs_${l.pid}`, "console.log") : null;
    },
    readLog: logOf,
    workbenchPids: () => {
      const l = cur();
      return l && !l.exit ? [l.pid] : [];
    },
    crashReporterPids: () => [],
    portListeners: () => [],
    imageOfPid: () => null,
    kill: () => Promise.reject(new Error("unexpected kill")),
    fs: NODE_FILE_OPS,
    checkDeps: () => BASE_ONLY,
    projectLists: () =>
      ["1874880", "1874910"].map((app) => ({
        app,
        readable: true,
        entries: [sandboxGproj],
        mtimeMs: T0,
      })),
    snapshot: (root, paths) => takeSnapshot(root, paths),
    // Step 7's effect only: load the queue file, as preflight.ts does, when one exists.
    preflight: async (ctx) => {
      if (ctx.queuePath && existsSync(ctx.queuePath))
        ctx.state.queue = validateQueue(JSON.parse(readFileSync(ctx.queuePath, "utf-8")), false);
      return { ok: true, results: [] };
    },
    log: (line) => lines.push(line),
  });
  return { launches, lines, deps };
}

function sessionCfg(
  name: string,
  over: Partial<SessionConfig> = {},
  holdLease = true,
): SessionConfig {
  const root = join(TMP, name);
  const sandbox = join(root, "EMCP2_sandbox");
  mkdirSync(sandbox, { recursive: true });
  writeFileSync(join(sandbox, "EMCP2_sandbox.gproj"), 'GameProject {\n ID "EMCP2_sandbox"\n}\n');
  const leasePath = join(root, "lease.json");
  if (holdLease) acquireLease(leasePath, { session: "v2-harness:l13", purpose: "test" });
  const runDir = join(root, "run");
  return {
    lane: new Lane({ id: "l13", leasePath, markerPath: join(root, "marker") }),
    really: true,
    workbenchPath: join(root, "tools"),
    gamePath: join(root, "game"),
    sandboxDir: sandbox,
    gproj: join(sandbox, "EMCP2_sandbox.gproj"),
    logsPath: join(root, "logs"),
    artifactsRoot: root,
    runDir,
    evidenceDir: join(runDir, "evidence"),
    decoyDir: join(root, "EMCP2_decoy"),
    lint: null,
    queuePath: join(root, "L13-queue.json"),
    ledgerMetaPath: join(root, "ledger.meta.json"),
    registryKey: null,
    validateConfig: "PC",
    bundledHandlerDir: join(root, "handlers"),
    launcherKnowsSandbox: true,
    port: 5775,
    build: "1.9.0.42",
    policy,
    ph: { sandbox, game: join(root, "game"), tools: join(root, "tools"), localAppData: root },
    ...over,
  };
}

const NOPAUSE: Candidate = { id: "cli:-nopause", name: "noPause", origin: "argv" };
const LOGCRC: Candidate = { id: "cli:-logcrc", name: "logCRC", origin: "argv" };

describe("steps, queue and plan", () => {
  it("one read-only new-form step per switch, the switch after the verb", () => {
    const s = l13Steps([NOPAUSE, LOGCRC]);
    expect(s.map((x) => x.id)).toEqual(["L13-01", "L13-02"]);
    expect(s[0].verb({ validateConfig: "PC", runDir: "r", sandboxDir: "s" })).toEqual([
      VERB,
      "-noPause",
    ]);
    expect(s.every((x) => x.form === "new" && !x.writes && x.risk === "read-only")).toBe(true);
  });

  it("the queue passes pre-flight's queue rules", () => {
    const q = buildQueue(l13Steps([NOPAUSE, LOGCRC]), [NOPAUSE, LOGCRC]);
    expect(validateQueue(q, false).map((p) => p.id)).toEqual(["L13-01", "L13-02"]);
  });

  it("writes no queue when no candidate passed, and groups a reason shared by many rows", async () => {
    const cfg = sessionCfg("emptyq", { really: false });
    const w = world([]);
    const q = join(TMP, "empty-queue.json");
    const refused = Array.from({ length: 5 }, (_, i) => ({
      id: `r${i}`,
      label: `r${i}`,
      why: "prose",
    }));
    const s = await runL13(
      { session: cfg, run: [], refused, explicit: true, staticLine: "test", emitQueue: q },
      w.deps(cfg.gproj),
    );
    expect(s.exitCode).toBe(1);
    expect(existsSync(q)).toBe(false);
    expect(refusalLines(refused)).toEqual(["refused 5 rows: prose (e.g. r0)"]);
    expect(refusalLines(refused.slice(0, 2))).toEqual([
      "refused r0 (r0): prose",
      "refused r1 (r1): prose",
    ]);
  });

  it("the dry run launches nothing and its plan passes the dry-run checker", async () => {
    const cfg = sessionCfg("dry", { really: false });
    const w = world([]);
    const out = join(TMP, "dry-plan.json");
    const s = await runL13(
      {
        session: { ...cfg, outPlan: out },
        run: [NOPAUSE],
        refused: [],
        explicit: false,
        staticLine: "test",
      },
      w.deps(cfg.gproj),
    );
    expect(s.mode).toBe("dry-run");
    expect(s.exitCode).toBe(0);
    expect(w.launches).toHaveLength(0);
    const plan = JSON.parse(readFileSync(out, "utf-8"));
    expect(checkPlan(plan, policy).ok).toBe(true);
    expect(plan[0].args.slice(-2)).toEqual([VERB, "-noPause"]);
    expect(plan[0].target.gproj).toContain("<sandbox>");
  });
});

describe("real run with a scripted Workbench", () => {
  it("launches each switch once, writes results, evidence and one line per observed switch", async () => {
    const cfg = sessionCfg("real");
    writeFileSync(
      cfg.queuePath!,
      JSON.stringify(buildQueue(l13Steps([NOPAUSE, LOGCRC]), [NOPAUSE, LOGCRC])),
    );
    const w = world([
      ["noPause: pause on exit disabled"],
      ["Unknown command line parameter -logCRC"],
    ]);
    const s = await runL13(
      { session: cfg, run: [NOPAUSE, LOGCRC], refused: [], explicit: true, staticLine: "test" },
      w.deps(cfg.gproj),
    );
    expect(s.stopped).toBeNull();
    expect(s.exitCode).toBe(0);
    expect(w.launches.map((l) => l.args.slice(-2))).toEqual([
      [VERB, "-noPause"],
      [VERB, "-logCRC"],
    ]);
    expect(s.records.map((r) => r.l13?.verdict)).toEqual(["observed", "rejected"]);
    const raw = readFileSync(join(cfg.runDir, OBS_FILE), "utf-8").trim().split("\n");
    expect(raw).toHaveLength(1);
    const line = JSON.parse(raw[0]);
    expect(lineProblems(line, REG)).toEqual([]);
    expect(line).toMatchObject({
      key: { switch: "noPause" },
      confidence: "high",
      label: "-noPause",
    });
    const rec = JSON.parse(readFileSync(join(cfg.runDir, "L13-01.json"), "utf-8"));
    expect(rec.l13).toMatchObject({ id: "cli:-nopause", verdict: "observed", echoed: true });
    expect(existsSync(join(cfg.evidenceDir, "EV-L13-001.json"))).toBe(true);
    expect(existsSync(join(cfg.evidenceDir, "EV-L13-002.json"))).toBe(true);
    expect(existsSync(join(cfg.runDir, "baseline.json"))).toBe(true);
  });

  it("an echo-only launch writes its record but no observation line", async () => {
    const cfg = sessionCfg("echoonly");
    writeFileSync(cfg.queuePath!, JSON.stringify(buildQueue(l13Steps([NOPAUSE]), [NOPAUSE])));
    const w = world([[]]);
    const s = await runL13(
      { session: cfg, run: [NOPAUSE], refused: [], explicit: true, staticLine: "test" },
      w.deps(cfg.gproj),
    );
    expect(s.exitCode).toBe(0);
    expect(s.records.map((r) => r.l13?.verdict)).toEqual(["echo-only"]);
    expect(s.observations).toEqual([]);
    expect(existsSync(join(cfg.runDir, OBS_FILE))).toBe(false);
  });

  it("refuses before any launch when the queue was emitted for other switches", async () => {
    const cfg = sessionCfg("wrongq");
    writeFileSync(cfg.queuePath!, JSON.stringify(buildQueue(l13Steps([NOPAUSE]), [NOPAUSE])));
    const w = world([]);
    const s = await runL13(
      { session: cfg, run: [LOGCRC], refused: [], explicit: true, staticLine: "test" },
      w.deps(cfg.gproj),
    );
    expect(s.stopped).toMatch(/queue lists -nopause but this run launches -logcrc/);
    expect(w.launches).toHaveLength(0);
    expect(queueMismatch(undefined, [LOGCRC])).toMatch(/no queue/);
    expect(queueMismatch([{ switch: "-noPause" }], [{ ...NOPAUSE, name: "NOPAUSE" }])).toBeNull();
  });

  it("refuses a real run whose switches were not named with --switch", async () => {
    const cfg = sessionCfg("implicit");
    const w = world([]);
    const s = await runL13(
      { session: cfg, run: [NOPAUSE], refused: [], explicit: false, staticLine: "test" },
      w.deps(cfg.gproj),
    );
    expect(s.stopped).toMatch(/--switch/);
    expect(w.launches).toHaveLength(0);
  });

  it("refuses without the lease, and reuses no run folder", async () => {
    const noLease = sessionCfg("nolease", {}, false);
    const w = world([]);
    const s = await runL13(
      { session: noLease, run: [NOPAUSE], refused: [], explicit: true, staticLine: "test" },
      w.deps(noLease.gproj),
    );
    expect(s.mode).toBe("refused");
    expect(s.stopped).toMatch(/lease/);
    const cfg = sessionCfg("reuse");
    mkdirSync(cfg.runDir, { recursive: true });
    writeFileSync(join(cfg.runDir, "baseline.json"), "{}");
    const w2 = world([]);
    const s2 = await runL13(
      { session: cfg, run: [NOPAUSE], refused: [], explicit: true, staticLine: "test" },
      w2.deps(cfg.gproj),
    );
    expect(s2.stopped).toMatch(/fresh run folder/);
    expect(w2.launches).toHaveLength(0);
  });

  it("refuses before any launch or evidence when the build is not recorded (A277)", async () => {
    const cfg = sessionCfg("nobuild", { build: "unknown" });
    const w = world([]);
    const s = await runL13(
      { session: cfg, run: [NOPAUSE], refused: [], explicit: true, staticLine: "test" },
      w.deps(cfg.gproj),
    );
    expect(s.stopped).toMatch(/build is not recorded/);
    expect(w.launches).toHaveLength(0);
    expect(existsSync(cfg.evidenceDir)).toBe(false);
  });
});
