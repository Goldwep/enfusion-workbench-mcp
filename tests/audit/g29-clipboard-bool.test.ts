import { describe, expect, it } from "vitest";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { WorkbenchClient } from "../../src/workbench/client.js";
import { registerWbClipboard } from "../../src/tools/wb-clipboard.js";

type ToolResult = { content: { type: string; text: string }[]; isError?: boolean };
type Handler = (args: Record<string, unknown>, extra: unknown) => Promise<ToolResult>;

async function hasCopied(result: unknown): Promise<ToolResult> {
  let handler: Handler | undefined;
  const server = {
    registerTool(_n: string, _m: unknown, h: Handler) {
      handler = h;
    },
  } as unknown as McpServer;
  const client = {
    state: { connected: true, mode: "edit", lastUpdated: Date.now() },
    lastLaunchNotes: [],
    call: async () => ({ status: "ok", result, message: "x" }),
  } as unknown as WorkbenchClient;
  registerWbClipboard(server, client);
  return handler!({ action: "hasCopied" }, {});
}

// A011: Enforce JSON writes a bool as 1/0; hasCopied must read 1 as "Has content".
describe("A011 wb_clipboard hasCopied reads the Enforce wire bool", () => {
  it("result: 1 is Has content", async () => {
    const r = await hasCopied(1);
    expect(r.isError).not.toBe(true);
    expect(r.content[0].text).toContain("Has content");
  });

  it("result: 0 is Empty and not an error", async () => {
    const r = await hasCopied(0);
    expect(r.isError).not.toBe(true);
    expect(r.content[0].text).toContain("Empty");
  });

  it("JSON true / false still work", async () => {
    expect((await hasCopied(true)).content[0].text).toContain("Has content");
    expect((await hasCopied(false)).content[0].text).toContain("Empty");
  });
});
