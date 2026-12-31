import { describe, expect, it } from "vitest";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerCreateModPrompt } from "../../src/prompts/create-mod.js";
import { registerMissionSetupPrompt } from "../../src/prompts/mission-setup.js";
import { registerCharacterAnimPipelineGuidePrompt } from "../../src/prompts/character-anim-pipeline-guide.js";
import { registerModifyModPrompt } from "../../src/prompts/modify-mod.js";
import { TIERS, CORE_TOOLS } from "../../src/manifest/tiers.js";
import type { PatternLibrary } from "../../src/patterns/loader.js";

type PromptCb = (args: Record<string, unknown>) => {
  messages: { content: { type: string; text: string } }[];
};

function capture(register: (s: McpServer) => void): Map<string, PromptCb> {
  const prompts = new Map<string, PromptCb>();
  const fake = {
    registerPrompt: (name: string, _meta: unknown, cb: PromptCb) => {
      prompts.set(name, cb);
    },
  } as unknown as McpServer;
  register(fake);
  return prompts;
}

function text(cb: PromptCb, args: Record<string, unknown>): string {
  return cb(args)
    .messages.map((m) => m.content.text)
    .join("\n");
}

/** Tool-like names the prompt tells the model to call: bold names and "tool": "x" in JSON samples. */
function namedTools(body: string): Set<string> {
  const names = new Set<string>();
  // Bold words without an underscore are emphasis or arguments ("not", "soldier"), except the
  // three one-word core tools.
  for (const m of body.matchAll(/\*\*`?([a-z][a-z0-9_]*)`?\*\*/g)) {
    if (m[1].includes("_") || ["mod", "prefab", "project"].includes(m[1])) names.add(m[1]);
  }
  for (const m of body.matchAll(/"tool":\s*"([a-z][a-z0-9_]*)"/g)) names.add(m[1]);
  return names;
}

// Bold template ids in mission_setup that are not tool names.
const NOT_TOOLS = new Set(["game_master", "combat_ops"]);
const CORE = new Set<string>(CORE_TOOLS);

function bodies(): Record<string, string> {
  const patterns = { getSummary: () => "(patterns)" } as unknown as PatternLibrary;
  const cm = capture((s) => registerCreateModPrompt(s, patterns)).get("create-mod")!;
  const ms = capture((s) => registerMissionSetupPrompt(s)).get("mission_setup")!;
  const ca = capture((s) => registerCharacterAnimPipelineGuidePrompt(s)).get(
    "character_anim_pipeline_guide",
  )!;
  const out: Record<string, string> = {
    "create-mod": text(cm, { description: "a test mod" }),
    character_expert: text(ca, { audience_level: "expert" }),
    "modify-mod": text(capture((s) => registerModifyModPrompt(s)).get("modify-mod")!, {
      projectPath: "C:/addons/Test",
      task: "fix a bug",
    }),
  };
  for (const template of ["conflict", "game_master", "combat_ops"]) {
    out[`mission_setup:${template}`] = text(ms, { mission_name: "Op Test", template });
  }
  return out;
}

describe("g17: prompts name only registered tools", () => {
  for (const [name, body] of Object.entries(bodies())) {
    it(`${name}: every named tool is in the tiers table`, () => {
      const unknown = [...namedTools(body)].filter((t) => !NOT_TOOLS.has(t) && !(t in TIERS));
      expect(unknown).toEqual([]);
    });

    it(`${name}: names ENFUSION_TOOLSET when it relies on a non-core tool`, () => {
      const nonCore = [...namedTools(body)].filter((t) => !NOT_TOOLS.has(t) && !CORE.has(t));
      if (nonCore.length > 0) expect(body).toContain("ENFUSION_TOOLSET");
    });
  }
});

// A097/A124/A151: modify-mod named unregistered 1.x tools (moved here from i17).
describe("g17: modify-mod drops the 1.x tool names", () => {
  it("relies on a non-core tool and names none of the 1.x tools", () => {
    const body = bodies()["modify-mod"];
    expect([...namedTools(body)].filter((t) => !CORE.has(t)).length).toBeGreaterThan(0);
    expect(body).not.toMatch(
      /project_browse|project_read|project_write|prefab_create|mod_validate|wb_play|wb_stop|wb_reload|wb_resources/,
    );
  });
});

describe("g17: mission_setup compile step uses the 2.0 contract (A150)", () => {
  it("no refused 1.x keys, no HEADLESS config, and a wb_scripts validate call", () => {
    const body = bodies()["mission_setup:conflict"];
    expect(body).not.toMatch(/gproj_path|timeout_seconds|HEADLESS|wb_validate_scripts/);
    expect(body).toContain('"tool": "wb_scripts", "args": { "action": "validate", "configuration": "PC" }');
  });
});

describe("g17: character_anim_pipeline_guide follows the KB (A257)", () => {
  it("defines ASI/AGR as the KB does and drops the invented blocks", () => {
    const body = bodies().character_expert;
    expect(body).toContain("Animation Set Instance");
    expect(body).toContain("Animation Set Template");
    expect(body).toContain("Animation Graph Resource");
    expect(body).toContain("DefaultRunNode");
    for (const bad of [
      "Animation State Index",
      "m_BoneRemap",
      "m_UpdateRate",
      "RandomClip",
      "Stance-Independent",
      "Procedural Aim Pose",
      "regenerate ASI",
    ]) {
      expect(body).not.toContain(bad);
    }
  });
});
