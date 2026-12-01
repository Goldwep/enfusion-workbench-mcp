/**
 * Audit A269: validateFaction on a directory walks the whole directory for
 * SCR_Faction-rooted .conf files (not only <dir>/Configs/Factions), skips
 * other root types, and says so when there is no faction config at all.
 */
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { validateFaction } from "../../src/tools/project-validate-faction.js";

let base: string;

beforeEach(() => {
  base = mkdtempSync(join(tmpdir(), "g26-fac-"));
});

afterEach(() => {
  rmSync(base, { recursive: true, force: true });
});

const BAD_KEY = 'SCR_Faction {\n FactionKey "bad"\n FactionColor 0 0 1 1\n UIInfo SCR_FactionUIInfo {\n  Name "X"\n }\n}\n';

describe("validateFaction directory walk (A269)", () => {
  it("finds a faction config in an addons folder holding several mods", () => {
    mkdirSync(join(base, "ModA", "Configs", "Other"), { recursive: true });
    writeFileSync(join(base, "ModA", "Configs", "Other", "F.conf"), BAD_KEY);
    const f = validateFaction(base);
    expect(f.some((x) => x.severity === "error" && /must match/.test(x.message))).toBe(true);
  });

  it("does not flag a non-faction config in Configs/Factions", () => {
    mkdirSync(join(base, "Configs", "Factions"), { recursive: true });
    writeFileSync(join(base, "Configs", "Factions", "Mgr.conf"), "SCR_FactionManager {\n}\n");
    const f = validateFaction(base);
    expect(f.some((x) => /is not 'SCR_Faction'/.test(x.message))).toBe(false);
    expect(f).toHaveLength(1);
    expect(f[0].severity).toBe("info");
    expect(f[0].message).toMatch(/No SCR_Faction \.conf found/);
  });

  it("reports an info finding, not a clean pass, when nothing was validated", () => {
    const f = validateFaction(base);
    expect(f).toHaveLength(1);
    expect(f[0].severity).toBe("info");
  });
});
