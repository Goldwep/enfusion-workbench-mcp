import { describe, expect, it } from "vitest";
import { renderIndex, renderToolPage, type DocInput } from "../../scripts/gen-tool-docs.js";

// A304: EMCP_WB_Info names wb_diagnose, which never calls it, so the docs must not publish it.
const input: DocInput = {
  tools: [
    {
      name: "wb_diagnose",
      description: "Readiness report.",
      inputSchema: { type: "object", properties: {} },
    },
  ],
  contracts: [
    {
      handler: "EMCP_WB_Info",
      tool: "wb_diagnose",
      purpose: "Bridge facts",
      actions: [
        {
          name: "info",
          summary: "Answer the bridge facts",
          mutating: false,
          projectOnly: false,
          params: [],
          paging: false,
        },
      ],
    },
  ],
  rows: [],
  kbTools: new Set(),
};

describe("gen-tool-docs skips unserved contracts (A304)", () => {
  it("does not publish EMCP_WB_Info or its info action on the wb_diagnose page", () => {
    const page = renderToolPage(input.tools[0], input);
    expect(page).not.toContain("EMCP_WB_Info");
    expect(page).not.toContain("`info`");
    expect(page).not.toContain("Handler contract");
  });

  it("does not count the unserved contract's actions in the index", () => {
    const index = renderIndex(input);
    const row = index.split("\n").find((l) => l.includes("[`wb_diagnose`]"));
    expect(row).toBeDefined();
    expect(row).not.toMatch(/\|\s*1\s*\|/);
  });
});
