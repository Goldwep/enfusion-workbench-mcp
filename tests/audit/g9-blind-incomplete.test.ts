import { afterAll, describe, expect, it } from "vitest";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkDraws, ledgerOf, main, runSubOf, type Draw, type ReadDoc } from "../../scripts/census/blind.js";

// A280: `blind.ts check` passed the gate on a partial sitting because unread draws left the
// denominator.
const TMP = mkdtempSync(join(tmpdir(), "emcp-g9-blind-"));
afterAll(() => rmSync(TMP, { recursive: true, force: true }));

const dialog = (id: string): Draw => ({
  id,
  module: "WorldEditor",
  state: "mode=edit,selection=none",
  kind: "dialog",
  open: { dialog: "Empty" },
  container_id: null,
});
const clean = { completed: true, tree: { controlType: "Window", name: "Empty", children: [] } } as ReadDoc;
const draws = [dialog("b-001"), dialog("b-002"), dialog("b-003")];
const plan = { draws, seed: 1, n_drawn: draws.length, ledger_build: "1.0.0.1" };
const ledger = ledgerOf([], "1.0.0.1");

describe("blind check refuses a partial sitting", () => {
  it("every draw checked clean: under and complete", () => {
    const r = checkDraws(plan, ledger, () => clean);
    expect(r.pooled.verdict).toBe("under");
    expect(r.incomplete).toEqual([]);
  });

  it("one draw read, two unread: the rate is under but the report is incomplete", () => {
    const r = checkDraws(plan, ledger, (d) => (d.id === "b-001" ? clean : null));
    expect(r.pooled.verdict).toBe("under");
    expect(r.incomplete.join("\n")).toMatch(/2 draw\(s\) with no read document: b-002, b-003/);
  });

  it("a container not seen live and a plan drawn against another build are incomplete", () => {
    const noTree = { completed: true } as ReadDoc;
    const r = checkDraws(plan, ledger, (d) => (d.id === "b-003" ? noTree : clean));
    expect(r.incomplete.join("\n")).toMatch(/1 draw\(s\) whose container was not seen live: b-003/);
    const other = checkDraws({ ...plan, ledger_build: "0.9.0.1" }, ledger, () => clean);
    expect(other.incomplete).toEqual(["draws drawn against ledger build 0.9.0.1, checked against 1.0.0.1"]);
  });

  it("check CLI exits 1 on the partial sitting, 0 on the full one", async () => {
    const reads = join(TMP, "reads");
    const put = (d: Draw): void => {
      mkdirSync(join(reads, runSubOf(d)), { recursive: true });
      writeFileSync(join(reads, runSubOf(d), `${d.id}-walk.json`), JSON.stringify(clean));
    };
    put(draws[0]);
    const planPath = join(TMP, "plan.json");
    writeFileSync(planPath, JSON.stringify({ ...plan, schema: "emcp-blind-draws/1" }));
    const out = join(TMP, "report.json");
    const logs: string[] = [];
    const o = { ledger, log: (l: string) => logs.push(l) };
    expect(await main(["check", "--draws", planPath, "--reads", reads, "--out", out], o)).toBe(1);
    expect(logs.join("\n")).toMatch(/INCOMPLETE: 2 draw\(s\) with no read document/);
    put(draws[1]);
    put(draws[2]);
    expect(await main(["check", "--draws", planPath, "--reads", reads, "--out", out], o)).toBe(0);
  });
});
