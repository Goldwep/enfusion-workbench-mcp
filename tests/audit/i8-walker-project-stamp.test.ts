import { afterAll, describe, expect, it } from "vitest";
import { appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import {
  EXIT,
  runWalker,
  type RunWalkerOverrides,
  type WalkerDef,
  type WalkerDeps,
} from "../../scripts/census/live/common.js";

// A278: a walker drives only the Workbench the lease records on the sandbox project.
// A277: it stops unless EMCP_WB_Ping's buildStamp equals the bundle digest, and records the stamp.
const TMP = mkdtempSync(join(tmpdir(), "emcp-i8-walker-"));
afterAll(() => rmSync(TMP, { recursive: true, force: true }));
const SANDBOX = join(TMP, "EMCP2_sandbox");
const GPROJ = join(SANDBOX, "EMCP2_sandbox.gproj");

const DEF: WalkerDef = {
  enumerator: "L02",
  script: "scripts/census/live/L02-menus.ts",
  session: "P4-1",
  defaultModule: "WorldEditor",
  steps: () => [
    {
      id: "s1",
      title: "a step that passes",
      risk: "read-only",
      timeout_ms: 1000,
      expected: "nothing",
      kill_criterion: "any new window",
      side_effects: [],
      rollback: "none",
      plan: () => [],
      run: async () => ({ status: "pass", summary: "ok" }),
    },
  ],
};

const live = (runDir: string): string[] => [
  "--really", "--only", "s1", "--id", "lane", "--module", "WorldEditor",
  "--run-dir", runDir, "--sandbox", SANDBOX, "--build", "1.9.0.42",
];

function realFsDeps(): WalkerDeps {
  return {
    windows: async () => [],
    sleep: async () => undefined,
    now: () => 1_760_000_000_000,
    recordedPid: () => 4242,
    processImage: () => "ArmaReforgerWorkbenchSteamDiag.exe",
    heartbeat: () => undefined,
    exists: existsSync,
    writeFile: (p, t, exclusive) => {
      mkdirSync(dirname(p), { recursive: true });
      writeFileSync(p, t, { encoding: "utf-8", flag: exclusive ? "wx" : "w" });
    },
    appendFile: (p, t) => {
      mkdirSync(dirname(p), { recursive: true });
      appendFileSync(p, t, "utf-8");
    },
    log: () => undefined,
  };
}

const over = (said: string[], extra: Partial<RunWalkerOverrides>, evidenceDir: string | null = null): RunWalkerOverrides => ({
  out: (l) => said.push(l),
  platform: "win32",
  leaseHeld: true,
  artifactsRoot: join(TMP, "art"),
  deps: realFsDeps(),
  evidenceDir,
  ...extra,
});

describe("runWalker refuses a lease on another project (A278)", () => {
  it("refuses no project and another project, before the run folder is made", async () => {
    for (const [dir, project] of [["p-none", null], ["p-other", join(TMP, "Other", "Other.gproj")]] as const) {
      const said: string[] = [];
      const runDir = join(TMP, "art", dir);
      const code = await runWalker(DEF, live(runDir), over(said, { recordedProject: () => project }));
      expect(code).toBe(EXIT.refused);
      expect(said.join("\n")).toMatch(/lease records/);
      expect(existsSync(runDir)).toBe(false);
    }
  });

  it("accepts the sandbox .gproj in any case", async () => {
    const said: string[] = [];
    const runDir = join(TMP, "art", "p-ok");
    const code = await runWalker(DEF, live(runDir), over(said, { recordedProject: () => GPROJ.toUpperCase() }));
    expect(code).toBe(EXIT.done);
  });
});

describe("runWalker checks the handler build stamp (A277)", () => {
  it("stops when the stamp is absent or differs from the bundle digest", async () => {
    for (const [dir, stamp] of [["s-none", null], ["s-diff", "bbb"]] as const) {
      const said: string[] = [];
      const code = await runWalker(
        DEF,
        live(join(TMP, "art", dir)),
        over(said, { handlerStamp: async () => stamp, bundleDigest: () => "aaa" }),
      );
      expect(code).toBe(EXIT.stopped);
      expect(said.join("\n")).toMatch(/does not match the bundle digest/);
    }
  });

  it("writes the matching stamp into each evidence record", async () => {
    const ev = join(TMP, "ev");
    const said: string[] = [];
    const code = await runWalker(
      DEF,
      live(join(TMP, "art", "s-ok")),
      over(said, { handlerStamp: async () => "aaa", bundleDigest: () => "aaa", recordedProject: () => GPROJ }, ev),
    );
    expect(code).toBe(EXIT.done);
    const files = readdirSync(ev);
    expect(files.length).toBe(1);
    const rec = JSON.parse(readFileSync(join(ev, files[0]), "utf-8")) as { handler_stamp?: string; build: string };
    expect(rec.handler_stamp).toBe("aaa");
    expect(rec.build).toBe("1.9.0.42");
  });
});
