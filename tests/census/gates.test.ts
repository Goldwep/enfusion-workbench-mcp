/**
 * Gate holes found in round 4 of the F4 triage: a schedule line after a
 * deferred outcome (G6, R4-probes F10) and owner-signoff dispositions that
 * nobody has signed (G2, G5, G9; EXECUTION.md section 4, R3).
 */
import { describe, it, expect } from "vitest";
import { writeFileSync } from "node:fs";
import { runGates, type GateId, type GateResult } from "../../src/census/gates.js";
import { foldProbes } from "../../src/census/state.js";
import { run as runBuild } from "../../scripts/census/build.js";
import { run as runDispose } from "../../scripts/census/dispose.js";
import {
  apiClass,
  apiMethod,
  makeCensus,
  runIn,
  uiItem,
  writeEvidence,
  writeObservations,
  type Fixture,
} from "./helpers.js";

const BUILD = "1.0.0.1";
const METHOD = "api:WorldEditorAPI.GetSelectedEntity/1";
const EV = "EV-s1-001";
const OWNER = "EV-own-001";
const SIGNOFF = "disposition awaits owner sign-off";

function gate(fx: Fixture, g: GateId): GateResult {
  expect(runIn(fx, runBuild, []).code).toBe(0);
  return runGates(fx.paths, { gates: [g], phase: "4" }).gates[0];
}

function dispose(fx: Fixture, args: string[]): void {
  const r = runIn(fx, runDispose, args);
  expect(r.code, r.stderr).toBe(0);
}

function notAutomatable(fx: Fixture, id: string): void {
  dispose(fx, [id, "--as", "not-automatable", "--why", "needs a hand", "--evidence", EV]);
}

function signOff(fx: Fixture, id: string): void {
  dispose(fx, ["--signoff-batch", OWNER, "--rows", id]);
}

function base(): Fixture {
  const fx = makeCensus(BUILD);
  writeEvidence(fx, EV);
  writeEvidence(fx, OWNER, { kind: "owner-signoff" });
  return fx;
}

describe("G6: a schedule line after a deferred outcome", () => {
  const P = "P-E01-x-L1";
  const line = (seq: number, extra: object) =>
    JSON.stringify({ seq, id: P, by: "test", ...extra }) + "\n";
  const open = line(1, {
    op: "open",
    source: "recon",
    question: "Does x answer?",
    status: "scheduled",
    scheduled_session: "W1",
  });
  const deferred = line(2, { op: "outcome", outcome: "partial", status: "deferred", evidence: EV });
  const reschedule = line(3, { op: "schedule", status: "scheduled", scheduled_session: "W2" });

  function census(probes: string): Fixture {
    const fx = base();
    writeObservations(fx, "E02", BUILD, [apiClass("Foo")]);
    writeFileSync(fx.paths.probes, probes);
    return fx;
  }

  it("keeps the deferral in the fold", () => {
    const p = foldProbes(census(open + deferred + reschedule).paths).probes.get(P);
    expect(p?.status).toBe("scheduled");
    expect(p?.deferred_outcome).toBe(true);
  });

  it("still fails G6 at phase 4", () => {
    const g6 = gate(census(open + deferred + reschedule), "G6");
    expect(g6.offenders.map((o) => o.message)).toContain(
      `${P}: deferred outcome without an owner-accepted deferral`,
    );
  });

  it("passes once a later outcome resolves the probe", () => {
    const resolved = line(4, { op: "outcome", outcome: "yes", status: "resolved", evidence: EV });
    const fx = census(open + deferred + reschedule + resolved);
    expect(foldProbes(fx.paths).probes.get(P)?.deferred_outcome).toBe(false);
    expect(gate(fx, "G6").offenders.filter((o) => o.id === P)).toEqual([]);
  });

  it("passes once the owner accepts the deferral", () => {
    const accepted = line(4, {
      op: "outcome",
      outcome: "partial",
      status: "deferred",
      deferral_accepted_by_owner: true,
      evidence: EV,
    });
    const fx = census(open + deferred + reschedule + accepted);
    expect(gate(fx, "G6").offenders.filter((o) => o.id === P)).toEqual([]);
  });

  it("does not carry an earlier acceptance to a later deferred outcome", () => {
    const accepted = line(2, {
      op: "outcome",
      outcome: "partial",
      status: "deferred",
      deferral_accepted_by_owner: true,
      evidence: EV,
    });
    const resolved = line(3, { op: "outcome", outcome: "yes", status: "resolved", evidence: EV });
    const again = line(4, { op: "outcome", outcome: "no", status: "deferred", evidence: EV });
    const fx = census(open + accepted + resolved + again);
    expect(foldProbes(fx.paths).probes.get(P)?.deferral_accepted_by_owner).toBe(false);
    expect(gate(fx, "G6").offenders.map((o) => o.message)).toContain(
      `${P}: deferred outcome without an owner-accepted deferral`,
    );
  });
});

describe("R3: an unsigned owner-signoff disposition fails", () => {
  it("G9 reports it even when the row carries a work item, until signed", () => {
    const fx = base();
    writeObservations(fx, "E02", BUILD, [
      apiClass("WorldEditorAPI", { children_count: 1 }),
      apiMethod("WorldEditorAPI", "GetSelectedEntity", 1),
    ]);
    notAutomatable(fx, METHOD);
    dispose(fx, [METHOD, "--work-item", "W1", "--reason", "wave W1", "--evidence", EV]);
    const mine = (g: GateResult) => g.offenders.filter((o) => o.id === METHOD);
    const before = gate(fx, "G9");
    expect(before.status).toBe("FAIL");
    expect(mine(before)).toEqual([
      { id: METHOD, message: `${METHOD}: not-automatable ${SIGNOFF}` },
    ]);
    signOff(fx, METHOD);
    expect(mine(gate(fx, "G9"))).toEqual([]);
  });

  it("G2 reports an uncorroborated row as hard, not as a work item, until signed", () => {
    const fx = base();
    const sw = (name: string, ref: string) => ({
      dim: "cli",
      kind: "cli-switch",
      module: "none",
      key: { switch: name },
      origin: "vanilla",
      ref,
      confidence: "high",
    });
    writeObservations(fx, "E05", BUILD, [sw("gproj", "exe:0x10"), sw("lsp", "exe:0x20")]);
    writeObservations(fx, "L13", BUILD, [sw("gproj", "ev:EV-s1-001")]);
    notAutomatable(fx, "cli:-lsp");
    dispose(fx, ["cli:-lsp", "--work-item", "W1", "--reason", "wave W1", "--evidence", EV]);
    const before = gate(fx, "G2");
    expect(before.status).toBe("FAIL");
    const mine = before.offenders.filter((o) => o.id === "cli:-lsp");
    expect(mine).toHaveLength(1);
    expect(mine[0].message).toContain(SIGNOFF);
    expect(mine[0].message).not.toContain("carries work item");
    expect(mine[0].message).not.toContain("awaits L");
    signOff(fx, "cli:-lsp");
    const after = gate(fx, "G2");
    expect(after.status).toBe("PASS");
    expect(after.offenders).toEqual([]);
  });

  it("G5 fails on an unlocated E05 label until signed", () => {
    const fx = base();
    const ID = "ui:WorldEditor/menu-item/File/Save World";
    writeObservations(fx, "E05", BUILD, [
      uiItem("WorldEditor", "menu-item", ["File", "Save World"], { ref: "exe:0x30" }),
    ]);
    notAutomatable(fx, ID);
    const before = gate(fx, "G5");
    expect(before.status).toBe("FAIL");
    expect(before.offenders).toEqual([{ id: ID, message: `${ID}: unlocated; ${SIGNOFF}` }]);
    expect(before.summary).not.toContain("not a hard gate");
    signOff(fx, ID);
    const after = gate(fx, "G5");
    expect(after.status).toBe("SOFT");
    expect(after.offenders).toEqual([]);
  });

  it("G3 reports it instead of skipping the row, until signed", () => {
    const fx = base();
    writeObservations(fx, "E02", BUILD, [
      apiClass("WorldEditorAPI", { children_count: 1 }),
      apiMethod("WorldEditorAPI", "GetSelectedEntity", 1),
    ]);
    notAutomatable(fx, METHOD);
    const mine = (g: GateResult) => g.offenders.filter((o) => o.id === METHOD);
    expect(mine(gate(fx, "G3"))).toEqual([{ id: METHOD, message: `${METHOD}: ${SIGNOFF}` }]);
    signOff(fx, METHOD);
    expect(mine(gate(fx, "G3"))).toEqual([]);
  });

  it("a sign-off does not survive a change of disposition", () => {
    const fx = base();
    writeObservations(fx, "E02", BUILD, [
      apiClass("WorldEditorAPI", { children_count: 1 }),
      apiMethod("WorldEditorAPI", "GetSelectedEntity", 1),
    ]);
    notAutomatable(fx, METHOD);
    signOff(fx, METHOD);
    const mine = (g: GateResult) => g.offenders.filter((o) => o.id === METHOD);
    // The same disposition written again keeps the sign-off.
    notAutomatable(fx, METHOD);
    expect(mine(gate(fx, "G3"))).toEqual([]);
    // A new why drops it: the owner signed the reason too.
    dispose(fx, [METHOD, "--as", "not-automatable", "--why", "reworded", "--evidence", EV]);
    expect(mine(gate(fx, "G3"))).toEqual([{ id: METHOD, message: `${METHOD}: ${SIGNOFF}` }]);
    signOff(fx, METHOD);
    // A new kind or reference drops it.
    const policy = "excluded-policy:deny_lists.never_called_on_live_instance";
    dispose(fx, [METHOD, "--as", policy, "--why", "policy", "--evidence", EV]);
    expect(mine(gate(fx, "G3"))).toEqual([{ id: METHOD, message: `${METHOD}: ${SIGNOFF}` }]);
    signOff(fx, METHOD);
    expect(mine(gate(fx, "G3"))).toEqual([]);
    // A clear drops it too, so the same disposition written again needs a new one.
    const file = `${fx.root}/batch.jsonl`;
    writeFileSync(
      file,
      [
        { id: METHOD, work_item: "W1", reason: "wave W1" },
        { id: METHOD, clear: ["disposition"], why: "re-routed" },
      ]
        .map((x) => JSON.stringify(x))
        .join("\n") + "\n",
    );
    dispose(fx, ["--batch", file, "--evidence", EV]);
    dispose(fx, [METHOD, "--as", policy, "--why", "policy", "--evidence", EV]);
    // G3 skips a row with a work item; G9 still reports it unsigned.
    expect(mine(gate(fx, "G9"))).toEqual([
      { id: METHOD, message: `${METHOD}: excluded-policy ${SIGNOFF}` },
    ]);
  });

  it("G6 reports a provisional recon row instead of taking it as explained, until signed", () => {
    const fx = base();
    writeObservations(fx, "E01", BUILD, [
      { ...apiClass("Foo"), ref: "<repo>/docs/v2/recon/world-editor.md#L3", confidence: "high" },
    ]);
    notAutomatable(fx, "api:Foo");
    const mine = (g: GateResult) => g.offenders.filter((o) => o.id === "api:Foo");
    const before = gate(fx, "G6");
    expect(before.status).toBe("FAIL");
    expect(mine(before)).toEqual([
      { id: "api:Foo", message: `api:Foo: recon row; ${SIGNOFF}` },
    ]);
    signOff(fx, "api:Foo");
    expect(mine(gate(fx, "G6"))).toEqual([]);
  });
});

describe("G2: a named single-source rule (DEC-123 item 20)", () => {
  const pak = (n: number) => `pak:Prefabs/x.et#L${n}`;
  const live = (path: string) => `artifact:${"b".repeat(64)}#${path}`;
  const cls = (c: string, ref: string) => ({
    confidence: "high",
    dim: "schema",
    key: { class: c },
    kind: "schema-class",
    module: "WorldEditor",
    origin: "vanilla",
    quote: c,
    ref,
  });
  const key = (c: string, k: string, ref: string) => ({
    confidence: "high",
    dim: "schema",
    key: { class: c, key: k },
    kind: "schema-key",
    module: "WorldEditor",
    origin: "vanilla",
    parent_key: { dim: "schema", key: { class: c }, kind: "schema-class", module: "WorldEditor" },
    quote: k,
    ref,
  });

  it("accepts a key only L08 read, counts it in the summary, and keeps an E10-only key hard", () => {
    const fx = base();
    writeObservations(fx, "E10", BUILD, [
      cls("Foo", pak(1)),
      key("Foo", "Both", pak(2)),
      key("Foo", "FileOnly", pak(3)),
    ]);
    writeObservations(fx, "L08", BUILD, [
      cls("Foo", live("class/Foo")),
      key("Foo", "Both", live("class/Foo/var/Both")),
      key("Foo", "LiveOnly", live("class/Foo/var/LiveOnly")),
      key("Foo", "LiveOnly2", live("class/Foo/var/LiveOnly2")),
    ]);
    const g2 = gate(fx, "G2");
    expect(g2.status).toBe("FAIL");
    expect(g2.offenders.map((o) => o.id)).toEqual(["schema:Foo.FileOnly"]);
    expect(g2.offenders[0].message).toContain("seen only by E10");
    expect(g2.summary).toContain("2 rows accepted on a single source by rule (live-engine-read 2)");
  });

  it("passes when every uncorroborated row is a live read", () => {
    const fx = base();
    writeObservations(fx, "E10", BUILD, [cls("Foo", pak(1)), key("Foo", "Both", pak(2))]);
    writeObservations(fx, "L08", BUILD, [
      cls("Foo", live("class/Foo")),
      key("Foo", "Both", live("class/Foo/var/Both")),
      key("Foo", "LiveOnly", live("class/Foo/var/LiveOnly")),
    ]);
    const g2 = gate(fx, "G2");
    expect(g2.status).toBe("PASS");
    expect(g2.summary).toMatch(/clean; 1 row accepted on a single source by rule \(live-engine-read 1\)$/);
  });
});
