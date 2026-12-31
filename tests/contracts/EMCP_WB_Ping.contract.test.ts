/**
 * The ping contract's mode note names exactly the mode strings EMCP_WB_Ping.c assigns
 * (audit item 176: the handler answers play and no_world, never game).
 */

import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { loadContract } from "../../src/manifest/contract.js";

const contract = loadContract(join("contracts", "EMCP_WB_Ping.json"));
const src = readFileSync(join("mod", "Scripts", "WorkbenchGame", "EnfusionMCP", "EMCP_WB_Ping.c"), "utf-8");

describe("EMCP_WB_Ping contract", () => {
  it("lists the handler's mode values in the mode note", () => {
    const assigned = [...src.matchAll(/resp\.mode\s*=\s*"([a-z_]+)"/g)].map((m) => m[1]).sort();
    expect(assigned.length).toBeGreaterThan(0);
    const note = contract.actions[0].response.find((r) => r.key === "mode")?.note ?? "";
    const named = note.split(/,\s*|\s+or\s+/).map((s) => s.trim()).filter(Boolean).sort();
    expect(named).toEqual(assigned);
  });
});
