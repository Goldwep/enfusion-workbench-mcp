import { afterAll, describe, expect, it } from "vitest";
import { existsSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { EXIT, runWalker, type WalkerDef, type WalkerDeps } from "../../scripts/census/live/common.js";

// A277: a census walker run with --really and no --build wrote evidence with build "unrecorded".
const TMP = mkdtempSync(join(tmpdir(), "emcp-g9-walker-"));
afterAll(() => rmSync(TMP, { recursive: true, force: true }));

const DEF: WalkerDef = {
  enumerator: "L02",
  script: "scripts/census/live/L02-menus.ts",
  session: "P4-1",
  defaultModule: "WorldEditor",
  steps: () => [
    {
      id: "s1",
      title: "never run here",
      risk: "read-only",
      timeout_ms: 1000,
      expected: "nothing",
      kill_criterion: "any new window",
      side_effects: [],
      rollback: "none",
      plan: () => [],
      run: async () => ({ status: "pass", summary: "" }),
    },
  ],
};

const live = (runDir: string): string[] => [
  "--really",
  "--only",
  "s1",
  "--id",
  "lane",
  "--module",
  "WorldEditor",
  "--run-dir",
  runDir,
  "--sandbox",
  join(TMP, "EMCP2_sandbox"),
];

const over = (evidenceDir: string | null, said: string[]) => ({
  out: (l: string) => said.push(l),
  platform: "win32" as const,
  leaseHeld: true,
  artifactsRoot: join(TMP, "art"),
  deps: {} as WalkerDeps,
  evidenceDir,
});

describe("runWalker --really needs --build when it writes evidence", () => {
  it("refuses with usage before the run folder is made when evidence is on and --build is absent", async () => {
    const said: string[] = [];
    const runDir = join(TMP, "art", "run-a");
    const code = await runWalker(DEF, live(runDir), over(join(TMP, "evidence"), said));
    expect(code).toBe(EXIT.usage);
    expect(said.join("\n")).toMatch(/needs --build/);
    expect(existsSync(runDir)).toBe(false);
    expect(existsSync(join(TMP, "evidence")) ? readdirSync(join(TMP, "evidence")) : []).toEqual([]);
  });

  it("passes the check with --build, and without it when no evidence is written", async () => {
    // The fake deps are empty, so the run itself fails after the check; the run folder (made right
    // after the check) shows the check let it through.
    for (const [dir, args, ev] of [
      ["run-b", ["--build", "1.9.0.42"], join(TMP, "ev2")],
      ["run-c", [], null],
    ] as const) {
      const said: string[] = [];
      const runDir = join(TMP, "art", dir);
      await runWalker(DEF, [...live(runDir), ...args], over(ev, said)).catch(() => undefined);
      expect(said.join(" ")).not.toMatch(/needs --build/);
      expect(existsSync(runDir)).toBe(true);
    }
  });
});
