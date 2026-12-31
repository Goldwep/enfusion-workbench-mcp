/**
 * Audit A095 — scenario_inspect follows the header's World ref to the world's
 * `<World>_Layers` folder and counts the entities that live there.
 */
import { describe, it, expect, afterAll } from "vitest";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { captureTool, textOf, makeConfig } from "../tools/_tool-harness.js";
import { registerScenarioInspect, formatScenarioSummary, extractScenarioSummary, scanLayerTexts } from "../../src/tools/scenario-inspect.js";
import { parse } from "../../src/formats/enfusion-text.js";

const dirs: string[] = [];
afterAll(() => {
  for (const d of dirs) rmSync(d, { recursive: true, force: true });
});

const DEFAULT_LAYER = `SCR_GameModeCampaign GameMode1 : "{0000000000000001}Prefabs/GM.et" {
 ID "AAAAAAAAAAAAAAAA"
 coords 0 0 0
}
SCR_CampaignFactionManager CampaignFactionManager1 : "{0000000000000002}Prefabs/FM.et" {
 ID "BBBBBBBBBBBBBBBB"
}
`;
const BASES_LAYER = `$grp GenericEntity : "{0000000000000003}Prefabs/Base.et" {
 BaseA {
  components {
   SCR_CampaignMilitaryBaseComponent "{0000000000000004}" {
    m_sBaseName "BaseA"
   }
  }
  coords 1 0 1
 }
 BaseB {
  components {
   SCR_CampaignMilitaryBaseComponent "{0000000000000004}" {
    m_sBaseName "BaseB"
   }
  }
  coords 2 0 2
 }
}
`;
const CAH_LAYER = `SCR_CaptureAndHoldArea Area1 : "{0000000000000005}Prefabs/CAH.et" {
 coords 0 0 0
}
`;

describe("A095 scenario_inspect reads the linked world's layers", () => {
  it("finds layers by the World ref when the world name differs from the .conf name", async () => {
    const root = mkdtempSync(join(tmpdir(), "g27-scn-"));
    dirs.push(root);
    mkdirSync(join(root, "Missions"), { recursive: true });
    mkdirSync(join(root, "Worlds", "MyWorld_Layers"), { recursive: true });
    writeFileSync(
      join(root, "Missions", "Header.conf"),
      "SCR_MissionHeaderCampaign {\n World \"{1234567890ABCDEF}Worlds/MyWorld.ent\"\n m_sName \"X\"\n}\n",
    );
    writeFileSync(join(root, "Worlds", "MyWorld.ent"), "SubScene {\n}\n");
    writeFileSync(join(root, "Worlds", "MyWorld_Layers", "default.layer"), DEFAULT_LAYER);
    writeFileSync(join(root, "Worlds", "MyWorld_Layers", "Bases.layer"), BASES_LAYER);
    writeFileSync(join(root, "Worlds", "MyWorld_Layers", "CAH.layer"), CAH_LAYER);

    const tool = captureTool((s) => registerScenarioInspect(s, makeConfig({ projectPath: root })));
    const r = await tool({ scenario_path: "Missions/Header.conf" });
    const text = textOf(r);
    expect(r.isError).toBeFalsy();
    expect(text).toContain("**Layer files**: 3 (Bases.layer, CAH.layer, default.layer)");
    expect(text).toContain("game-mode entities SCR_GameModeCampaign");
    expect(text).toContain("faction managers 1");
    expect(text).toContain("bases/spawn points 2");
    expect(text).toContain("capture-and-hold areas 1");
    expect(text).not.toContain("(no className)");
  });

  it("does not list game-mode components overridden inside the game-mode entity", () => {
    const layer = [
      'SCR_GameModeCampaign GameMode1 : "{0000000000000001}Prefabs/GM.et" {',
      " components {",
      '  SCR_GameModeHealthSettings "{0000000000000009}" {',
      "   m_fRegenScale 2",
      "  }",
      '  SCR_GameModeSFManager "{000000000000000A}" {',
      "  }",
      " }",
      "}",
      "",
    ].join("\r\n");
    const scan = scanLayerTexts("L", [layer]);
    expect(scan.gameModeEntities).toEqual(["SCR_GameModeCampaign"]);
  });

  it("counts each child of a $grp block as one instance of the group type", () => {
    const layer = [
      '$grp SCR_CaptureAndHoldArea : "{0000000000000005}Prefabs/CAH.et" {',
      " ZoneA {",
      "  coords 0 0 0",
      " }",
      " ZoneB {",
      "  coords 1 0 1",
      " }",
      "}",
      "",
    ].join("\n");
    expect(scanLayerTexts("L", [layer]).objectiveEntities).toBe(2);
  });

  it("says the counts are header-only when no layers are found", () => {
    const s = extractScenarioSummary(parse("SCR_MissionHeader {\n}\n"));
    const out = formatScenarioSummary(s, "Empty.conf");
    expect(out).toContain("counts above come from the mission header only");
    expect(out).toContain("**Game mode**: SCR_MissionHeader");
  });
});
