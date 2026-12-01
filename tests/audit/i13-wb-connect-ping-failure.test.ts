import { describe, expect, it } from "vitest";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { registerWbConnect } from "../../src/tools/wb-connect.js";
import type { PingStatus, WorkbenchClient } from "../../src/workbench/client.js";

type Result = { content: { text: string }[]; isError?: boolean };

function connectHandler(client: unknown): (a: unknown) => Promise<Result> {
  let h: ((a: unknown) => Promise<Result>) | undefined;
  registerWbConnect(
    {
      registerTool: (_n: string, _d: unknown, handler: never) => {
        h = handler;
      },
    } as unknown as McpServer,
    client as WorkbenchClient,
  );
  return h!;
}

function fakeClient(status: PingStatus) {
  const sent: string[] = [];
  return {
    sent,
    state: { connected: true, mode: "edit", lastUpdated: 0 },
    lastBuildCheck: null,
    holdsLease: () => true,
    queue: { inFlight: () => null, depth: 0 },
    async probe(fn: string) {
      sent.push(`probe:${fn}`);
      return { ScriptsCompiled: true };
    },
    async ping() {
      return status.kind === "up";
    },
    async pingStatus() {
      return status;
    },
  };
}

describe("wb_connect words a Ping failure by its kind (A275)", () => {
  it("a timeout does not claim the handlers are not loaded", async () => {
    const text = (await connectHandler(fakeClient({ kind: "timeout", message: "t" }))({}))
      .content[0].text;
    expect(text).not.toContain("NOT loaded");
    expect(text).toContain("EMCP_WB_Ping did not answer: it did not answer within 3 s");
    expect(text).toContain("retry wb_connect once Workbench is idle");
  });

  it("an error names the unusable answer", async () => {
    const text = (await connectHandler(fakeClient({ kind: "error", message: "bad json" }))({}))
      .content[0].text;
    expect(text).not.toContain("NOT loaded");
    expect(text).toContain("its answer was not usable (bad json)");
    expect(text).toContain("wb_scripts status");
  });

  it("no handlers still says NOT loaded", async () => {
    const text = (await connectHandler(fakeClient({ kind: "no_handlers", message: "n" }))({}))
      .content[0].text;
    expect(text).toContain("NOT loaded (EMCP_WB_Ping did not answer)");
  });
});
