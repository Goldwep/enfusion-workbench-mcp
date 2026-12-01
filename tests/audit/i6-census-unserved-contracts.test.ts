import { describe, it, expect } from "vitest";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { censusPaths, loadLedger } from "../../src/census/ledger-io.js";
import {
  UNSERVED_CONTRACT_HANDLERS,
  howto,
  registeredActions,
} from "../../src/tools/wb-census.js";
import { REAL_CENSUS } from "../census/helpers.js";

// A304/A305: contracts no registered tool serves must not feed wb_census howto.
describe("registeredActions skips unserved contracts", () => {
  it("leaves out wb_ping, wb_editor and the Info contract's wb_diagnose", () => {
    const reg = registeredActions();
    expect(reg.size).toBeGreaterThan(0);
    expect(reg.has("wb_ping")).toBe(false);
    expect(reg.has("wb_editor")).toBe(false);
    expect(reg.has("wb_diagnose")).toBe(false);
    expect(reg.get("wb_world")).toContain("state");
    expect([...UNSERVED_CONTRACT_HANDLERS]).toEqual([
      "EMCP_WB_Info",
      "EMCP_WB_Ping",
      "EMCP_WB_EditorControl",
    ]);
  });
});

describe.skipIf(!existsSync(join(REAL_CENSUS, "ledger.jsonl")))(
  "howto on the shipped ledger",
  () => {
    const ledger = loadLedger(censusPaths(REAL_CENSUS));

    // Neither name is answered as a tool any more. The text still reaches the ledger rows
    // of the handlers themselves, which name the real tools (wb_connect, wb_play, ...).
    it("does not advertise wb_ping or wb_editor as tools", () => {
      for (const name of ["wb_ping", "wb_editor"]) {
        const r = howto(ledger, [], name);
        expect(r.reverse).toBeUndefined();
        expect(r.tool).not.toBe(name);
        expect(r.text).not.toContain(`${name}:`);
        expect(r.text).not.toMatch(new RegExp(`Use: ${name}\\b`));
      }
    });

    it("gives wb_diagnose.run no 'no registered action' warning", () => {
      const r = howto(ledger, [], "wb_diagnose.run");
      expect(r.text).not.toContain("no registered action");
      expect(r.registered).not.toBe(false);
    });
  },
);
