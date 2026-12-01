/**
 * Audit group 12 regressions: behavior-tree property keys (A122), the G1
 * append-only check (A285), requireEvidence without a build (A289), and the
 * census root resolving from the module, not the cwd (A133/A175).
 */
import { execFileSync } from "node:child_process";
import { rmSync, unlinkSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, describe, expect, it } from "vitest";
import { emitBt, parseBt } from "../../src/behavior-tree/model.js";
import { applyOp, buildBt } from "../../src/behavior-tree/tree.js";
import { runGates } from "../../src/census/gates.js";
import { DEFAULT_CENSUS_ROOT } from "../../src/census/ledger-io.js";
import { requireEvidence } from "../../src/census/writers.js";
import { makeCensus, writeEvidence, writeLiveResults, type Fixture } from "../census/helpers.js";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

describe("A122: behavior-tree property keys must be identifiers", () => {
  const tree = () => buildBt({ path: "AI/BehaviorTrees/T.bt", root: { type: "Sequence" } });

  it("set_property refuses a key that would not parse back", () => {
    for (const key of ["Foo {", "}", "A B", "X\nY", ""]) {
      const doc = tree();
      expect(() => applyOp(doc, { op: "set_property", node: "0", key, value: 1 })).toThrow(
        /must be an identifier/,
      );
    }
  });

  it("set_property still writes an identifier key that round-trips", () => {
    const doc = tree();
    applyOp(doc, { op: "set_property", node: "0", key: "Period", value: 2 });
    expect(() => parseBt(emitBt(doc))).not.toThrow();
  });

  it("the builder refuses a bad props or vars key", () => {
    expect(() =>
      buildBt({ path: "a.bt", root: { type: "Sequence", props: { "Foo {": 1 } } }),
    ).toThrow(/must be an identifier/);
    expect(() =>
      buildBt({ path: "a.bt", root: { type: "Sequence", vars: { "InFoo {": null } } }),
    ).toThrow(/must be an identifier/);
  });

  it("connect refuses a bad inline-variable key", () => {
    const doc = buildBt({
      path: "a.bt",
      variables: [{ name: "v", type: "Integer" }],
      root: { type: "Sequence" },
    });
    expect(() =>
      applyOp(doc, { op: "connect", node: "0", port: "InFoo }", variable: "v" }),
    ).toThrow(/must be an identifier/);
  });
});

const fixtures: Fixture[] = [];
afterEach(() => {
  for (const f of fixtures.splice(0)) rmSync(f.repo, { recursive: true, force: true });
});
function census(): Fixture {
  const fx = makeCensus();
  fixtures.push(fx);
  return fx;
}
function git(fx: Fixture, ...args: string[]): void {
  execFileSync("git", ["-C", fx.repo, ...args], { stdio: "ignore" });
}

describe("A285: G1 append-only check", () => {
  it("says the check did not run when git cannot list HEAD", () => {
    const fx = census();
    writeLiveResults(fx, "1.0.0.1", [{ a: 1 }]);
    const g1 = runGates(fx.paths, { gates: ["G1"] }).gates[0];
    expect(g1.summary).toMatch(/append-only NOT checked/);
    expect(g1.summary).toContain("state.jsonl");
  });

  it("fails when a committed live-results file was deleted from the tree", () => {
    const fx = census();
    writeLiveResults(fx, "1.0.0.1", [{ a: 1 }]);
    git(fx, "init", "-q");
    git(fx, "add", "-A");
    git(fx, "-c", "user.name=t", "-c", "user.email=t@t", "commit", "-q", "-m", "c");
    unlinkSync(join(fx.root, "live-results", "1.0.0.1.jsonl"));
    const g1 = runGates(fx.paths, { gates: ["G1"] }).gates[0];
    expect(g1.status).toBe("FAIL");
    expect(g1.offenders.map((o) => o.message)).toContain(
      "live-results/1.0.0.1.jsonl is append-only: the committed file was deleted",
    );
    expect(g1.summary).not.toMatch(/NOT checked/);
  });

  it("still fails a rewritten committed state.jsonl and ignores an untracked file", () => {
    const fx = census();
    writeFileSync(fx.paths.state, '{"x":1}\n');
    git(fx, "init", "-q");
    git(fx, "add", "-A");
    git(fx, "-c", "user.name=t", "-c", "user.email=t@t", "commit", "-q", "-m", "c");
    writeFileSync(fx.paths.state, '{"x":2}\n');
    writeLiveResults(fx, "9.9.9.9", [{ a: 1 }]);
    const msgs = runGates(fx.paths, { gates: ["G1"] }).gates[0].offenders.map((o) => o.message);
    expect(msgs.some((m) => m.startsWith("state.jsonl is append-only"))).toBe(true);
    expect(msgs.some((m) => m.includes("9.9.9.9"))).toBe(false);
  });
});

describe("A289: requireEvidence needs a build", () => {
  it("refuses a record that names no build", () => {
    const fx = census();
    writeEvidence(fx, "EV-x-001", { build: undefined });
    expect(() => requireEvidence(fx.paths, "EV-x-001")).toThrow(/names no build/);
  });

  it("accepts a record of the current build", () => {
    const fx = census();
    writeEvidence(fx, "EV-x-002");
    expect(requireEvidence(fx.paths, "EV-x-002")).toBe("x");
  });
});

describe("A133/A175: census root comes from the module path", () => {
  it("is <repo>/data/census whatever the cwd", () => {
    expect(DEFAULT_CENSUS_ROOT).toBe(join(REPO, "data", "census"));
  });
});
