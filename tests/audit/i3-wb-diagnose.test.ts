import { describe, expect, it } from "vitest";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { formatNativeSection, registerWbDiagnose } from "../../src/tools/wb-diagnose.js";
import type { NativeReadiness } from "../../src/tools/wb-scripts.js";
import type { PingStatus, WorkbenchClient } from "../../src/workbench/client.js";
import type { LeaseCheck, WorkbenchLease } from "../../src/workbench/lease.js";

type Result = { content: { text: string }[] };

function run(over: {
  ping?: PingStatus;
  searched?: string[];
  check?: LeaseCheck;
  ours?: boolean;
}): Promise<string> {
  let handler: ((a: unknown) => Promise<Result>) | undefined;
  const client = {
    lastBuildCheck: null,
    async probe() {
      return { ScriptsCompiled: true };
    },
    async ping() {
      return over.ping?.kind === "up";
    },
    async pingStatus() {
      return over.ping ?? { kind: "up" };
    },
    async diagnose() {
      return {
        host: "127.0.0.1",
        port: 5775,
        workbenchExe: null,
        projectPath: null,
        defaultMod: null,
        bundledScripts: { path: "<bundle>", exists: true },
        standaloneAddon: { path: "<addon>", exists: false, fileCount: 0 },
        installedMods: [],
        installedModsSearched: over.searched,
        netApi: "up_no_handlers",
        lease: over.check
          ? { path: "<lease>", session: "me", ours: over.ours ?? false, check: over.check }
          : null,
        noAutolaunch: over.check ? { path: "<marker>", exists: false } : null,
      };
    },
  };
  registerWbDiagnose(
    {
      registerTool: (_n: string, _d: unknown, h: never) => {
        handler = h;
      },
    } as unknown as McpServer,
    client as unknown as WorkbenchClient,
  );
  return handler!({}).then((r) => r.content[0].text);
}

const base: NativeReadiness = {
  running: true,
  scriptsCompiled: true,
  handlersAnswer: false,
  buildStamp: null,
};

describe("wb_diagnose: Ping failure reason (A275)", () => {
  it("a timed-out Ping reads NO ANSWER, not NOT LOADED, and skips the compile checklist", () => {
    const text = formatNativeSection({
      ...base,
      pingFailure: { kind: "timeout", message: "t" },
    }).join("\n");
    expect(text).toContain("NO ANSWER — EMCP_WB_Ping did not answer: it did not answer within 3 s");
    expect(text).not.toContain("NOT LOADED");
    expect(text).not.toContain("were not compiled");
  });

  it("an error Ping reads NO ANSWER with the message", () => {
    const text = formatNativeSection({
      ...base,
      pingFailure: { kind: "error", message: "bad json" },
    }).join("\n");
    expect(text).toContain("NO ANSWER");
    expect(text).toContain("bad json");
  });

  it("no_handlers and an unclassified failure keep NOT LOADED with the checklist", () => {
    for (const r of [base, { ...base, pingFailure: { kind: "no_handlers" as const, message: "x" } }]) {
      const text = formatNativeSection(r).join("\n");
      expect(text).toContain("NOT LOADED");
      expect(text).toContain("Handler scripts were not compiled");
    }
  });

  it("a timeout does not raise the no-handlers problem; no_handlers does", async () => {
    const busy = await run({ ping: { kind: "timeout", message: "t" }, searched: ["<p>"] });
    expect(busy).not.toContain("no handler scripts were found");
    const none = await run({ ping: { kind: "no_handlers", message: "x" }, searched: ["<p>"] });
    expect(none).toContain("no handler scripts were found in the places searched");
    expect(none).toContain("failed to compile");
    expect(none).not.toContain("installed anywhere");
  });
});

describe("wb_diagnose: where installed handlers were searched (A268)", () => {
  it("names the places searched", async () => {
    const text = await run({ searched: ["C:/p and the addons directly under it", "D:/q (lease)"] });
    expect(text).toContain("none found under C:/p and the addons directly under it; D:/q (lease)");
    expect(text).not.toContain("not injected into any mod");
  });
});

describe("wb_diagnose: lease end cause (A001 review)", () => {
  const lease = {
    session: "other",
    pid: 1,
    wb_pid: 2,
    acquired_at: "2026-01-01T00:00:00Z",
    heartbeat: "2026-01-01T00:00:00Z",
  } as unknown as WorkbenchLease;

  it("stale with holder_exited says the server process exited", async () => {
    const text = await run({ check: { state: "stale", lease, path: "<l>", cause: "holder_exited" } });
    expect(text).toContain("STALE (its server process exited and no Workbench pid is running");
    expect(text).not.toContain("heartbeat expired");
  });

  it("stale with heartbeat_expired keeps the heartbeat wording", async () => {
    const text = await run({ check: { state: "stale", lease, path: "<l>", cause: "heartbeat_expired" } });
    expect(text).toContain("STALE (heartbeat expired, Workbench pid gone");
  });

  it("orphaned (not ours) with holder_exited says the server process exited", async () => {
    const text = await run({ check: { state: "orphaned", lease, path: "<l>", cause: "holder_exited" } });
    expect(text).toContain("ORPHANED (its server process exited but its Workbench pid is still running");
  });

  it("orphaned without a cause keeps the heartbeat wording", async () => {
    const text = await run({ check: { state: "orphaned", lease, path: "<l>" } });
    expect(text).toContain("ORPHANED (heartbeat expired but its Workbench pid is still running");
  });
});
