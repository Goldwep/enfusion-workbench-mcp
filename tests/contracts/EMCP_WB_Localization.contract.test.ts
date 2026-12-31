/**
 * The localization contract: every action whose `refuses` starts with GATED says so at the start of
 * its summary, so the generated tool description shows the gate (audit item A052 / 12). The
 * description stays within its budget.
 */

import { describe, expect, it } from "vitest";
import { join } from "node:path";
import { loadContract } from "../../src/manifest/contract.js";
import { checkedDescription } from "../../src/manifest/generate.js";

const contract = loadContract(join("contracts", "EMCP_WB_Localization.json"));

describe("EMCP_WB_Localization contract", () => {
  it("prefixes every GATED action's summary with 'GATED. '", () => {
    const gated = contract.actions.filter((a) => a.refuses?.startsWith("GATED"));
    expect(gated.map((a) => a.name).sort()).toEqual(["buildRuntime", "close"]);
    for (const a of gated) expect(a.summary.startsWith("GATED. "), a.name).toBe(true);
  });

  it("shows the gate in the checked description, within budget", () => {
    const d = checkedDescription(contract);
    expect(d).toContain("buildRuntime: GATED. ");
    expect(d).toContain("close: GATED. ");
  });
});
