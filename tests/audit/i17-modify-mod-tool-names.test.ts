import { describe, expect, it } from "vitest";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerModifyModPrompt } from "../../src/prompts/modify-mod.js";
import { TIERS, CORE_TOOLS } from "../../src/manifest/tiers.js";

type PromptCb = (args: Record<string, unknown>) => {
  messages: { content: { type: string; text: string } }[];
};

function body(): string {
  let cb: PromptCb | undefined;
  const fake = {
    registerPrompt: (name: string, _meta: unknown, fn: PromptCb) => {
      if (name === "modify-mod") cb = fn;
    },
  } as unknown as McpServer;
  registerModifyModPrompt(fake);
  return cb!({ projectPath: "C:/addons/Test", task: "fix a bug" })
    .messages.map((m) => m.content.text)
    .join("\n");
}

/** Same extraction as tests/audit/g17-prompt-tool-names.test.ts. */
function namedTools(text: string): Set<string> {
  const names = new Set<string>();
  for (const m of text.matchAll(/\*\*`?([a-z][a-z0-9_]*)`?\*\*/g)) {
    if (m[1].includes("_") || ["mod", "prefab", "project"].includes(m[1])) names.add(m[1]);
  }
  return names;
}

// A097/A124/A151: modify-mod named unregistered 1.x tools.
describe("i17: modify-mod names only registered tools", () => {
  const text = body();
  const CORE = new Set<string>(CORE_TOOLS);

  it("every named tool is in the tiers table", () => {
    expect([...namedTools(text)].filter((t) => !(t in TIERS))).toEqual([]);
  });

  it("names ENFUSION_TOOLSET when it relies on a non-core tool", () => {
    const nonCore = [...namedTools(text)].filter((t) => !CORE.has(t));
    expect(nonCore.length).toBeGreaterThan(0);
    expect(text).toContain("ENFUSION_TOOLSET");
  });

  it("drops the 1.x names", () => {
    expect(text).not.toMatch(
      /project_browse|project_read|project_write|prefab_create|mod_validate|wb_play|wb_stop|wb_reload|wb_resources/,
    );
  });
});
