/**
 * Audit A260: the faction walker must see vehicle (and other subclass)
 * affiliation components and entities placed in .layer files.
 */
import { afterAll, describe, expect, it } from "vitest";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { walkFactionCatalog } from "../../src/faction/catalog-walker.js";

const root = mkdtempSync(join(tmpdir(), "g13-faction-"));
afterAll(() => rmSync(root, { recursive: true, force: true }));

mkdirSync(join(root, "Prefabs"), { recursive: true });
mkdirSync(join(root, "worlds", "W_Layers"), { recursive: true });
writeFileSync(
  join(root, "Prefabs", "Char.et"),
  'GenericEntity {\n components {\n  FactionAffiliationComponent "{1111111111111111}" {\n   "faction affiliation" "US"\n  }\n }\n}\n',
);
writeFileSync(
  join(root, "Prefabs", "Truck.et"),
  'Vehicle {\n components {\n  SCR_VehicleFactionAffiliationComponent "{2222222222222222}" {\n   "faction affiliation" "USSR"\n  }\n }\n}\n',
);
writeFileSync(
  join(root, "worlds", "W_Layers", "Bases.layer"),
  'SCR_CampaignMilitaryBaseComponentEntity Base1 : "{3333333333333333}Prefabs/Base.et" {\n' +
    ' components {\n  SCR_FactionAffiliationComponent "{4444444444444444}" {\n   "faction affiliation" "FIA"\n  }\n }\n' +
    ' coords 1 2 3\n}\n' +
    'GenericEntity : "{5555555555555555}Prefabs/Other.et" {\n' +
    ' components {\n  SCR_FactionAffiliationComponent "{6666666666666666}" {\n   "faction affiliation" "US"\n  }\n }\n}\n',
);

describe("walkFactionCatalog (A260)", () => {
  const walk = walkFactionCatalog(root);
  const keys = walk.units.map((u) => `${u.file}:${u.factionKey}`).sort();

  it("finds a vehicle affiliation component", () => {
    expect(keys).toContain("Prefabs/Truck.et:USSR");
  });

  it("finds every entity placed in a .layer file", () => {
    expect(keys).toContain("worlds/W_Layers/Bases.layer:FIA");
    expect(keys).toContain("worlds/W_Layers/Bases.layer:US");
  });

  it("still finds the base component and reports no parse errors", () => {
    expect(keys).toContain("Prefabs/Char.et:US");
    expect(walk.parseErrors).toEqual([]);
    expect(walk.units).toHaveLength(4);
  });
});
