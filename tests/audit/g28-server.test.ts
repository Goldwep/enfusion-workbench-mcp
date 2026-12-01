/**
 * Audit group 28: server_launch (A108, A110, A253) and the server.json redactor (A107, A147).
 * spawn and checkRunningServer are mocked; no process is started.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { EventEmitter } from "node:events";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { Config } from "../../src/config.js";

const spawnMock = vi.hoisted(() => vi.fn());
const runningMock = vi.hoisted(() => ({ value: null as unknown }));
vi.mock("node:child_process", async (importOriginal) => {
  const actual = await importOriginal<typeof import("node:child_process")>();
  return { ...actual, spawn: spawnMock };
});
vi.mock("../../src/server-mgmt/launch.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../src/server-mgmt/launch.js")>();
  return {
    ...actual,
    probeServerExe: () => ({ path: "C:\\fake\\ArmaReforgerServer.exe", exists: true }),
    checkRunningServer: (opts: { pidFilePath: string }) =>
      runningMock.value ?? actual.checkRunningServer(opts),
  };
});

import { registerServerLaunch, LAUNCH_SETTLE_MS } from "../../src/tools/server-launch.js";
import { PID_FILE_NAME } from "../../src/server-mgmt/launch.js";
import { redactServerConfig, stringifyRedacted, type ServerConfig } from "../../src/tools/server-redact.js";
import { buildModListReport } from "../../src/server-mgmt/mod-list.js";

type ToolHandler = (args: Record<string, unknown>) => Promise<{
  content: Array<{ type: string; text: string }>;
  isError?: boolean;
}>;

function captureTool(): ToolHandler {
  let handler: ToolHandler | null = null;
  const fake = {
    registerTool: (_n: string, _d: unknown, h: ToolHandler) => {
      handler = h;
    },
  } as unknown as McpServer;
  registerServerLaunch(fake, {} as Config);
  return handler as unknown as ToolHandler;
}

class FakeChild extends EventEmitter {
  pid: number | undefined;
  unref = vi.fn();
  constructor(pid: number | undefined) {
    super();
    this.pid = pid;
  }
}

const TEST_DIR = resolve(import.meta.dirname, "../../tmp-test-g28-server");
const SCENARIO = "{ABCD1234DEAD5678}Missions/M.conf";
const OLD = {
  pid: 4242,
  started_at: "2026-11-01T00:00:00.000Z",
  server_config_path: "x",
  scenario_id: SCENARIO,
  argv: [],
};

function writeServerJson(body?: unknown): string {
  rmSync(TEST_DIR, { recursive: true, force: true });
  mkdirSync(TEST_DIR, { recursive: true });
  const p = join(TEST_DIR, "server.json");
  writeFileSync(
    p,
    JSON.stringify(
      body ?? {
        bindAddress: "0.0.0.0",
        bindPort: 2001,
        a2s: { address: "0.0.0.0", port: 17777 },
        game: { name: "t", password: "", scenarioId: SCENARIO, maxPlayers: 8, visible: true, gameProperties: {}, mods: [] },
      },
    ),
  );
  return p;
}
const pidPath = (): string => join(TEST_DIR, PID_FILE_NAME);

beforeEach(() => {
  spawnMock.mockReset();
  runningMock.value = null;
});
afterEach(() => rmSync(TEST_DIR, { recursive: true, force: true }));

describe("A110: a server that exits during startup", () => {
  it("is reported as isError with its exit code and no PID file", async () => {
    const configPath = writeServerJson();
    const child = new FakeChild(777);
    spawnMock.mockImplementation(() => {
      setImmediate(() => child.emit("spawn"));
      setTimeout(() => child.emit("exit", 1, null), 20);
      return child;
    });
    const out = await captureTool()({ server_config_path: configPath, dry_run: false, force: false });
    expect(out.isError).toBe(true);
    expect(out.content[0].text).toMatch(/exited during startup/);
    expect(out.content[0].text).toMatch(/code 1/);
    expect(out.content[0].text).not.toMatch(/still running/);
    expect(existsSync(pidPath())).toBe(false);
  });

  it("a server still up after the settle period is reported spawned", async () => {
    const configPath = writeServerJson();
    const child = new FakeChild(778);
    spawnMock.mockImplementation(() => {
      setImmediate(() => child.emit("spawn"));
      return child;
    });
    const out = await captureTool()({ server_config_path: configPath, dry_run: false, force: false });
    expect(out.isError).toBeUndefined();
    expect(out.content[0].text).toContain(`still running ${LAUNCH_SETTLE_MS} ms later`);
    expect(existsSync(pidPath())).toBe(true);
  });
});

describe("A108/A253: force over a live server", () => {
  it("a failed spawn keeps the live server's PID file and does not claim nothing runs", async () => {
    const configPath = writeServerJson();
    writeFileSync(pidPath(), JSON.stringify(OLD));
    runningMock.value = { state: "alive", contents: OLD };
    const child = new FakeChild(undefined);
    spawnMock.mockImplementation(() => {
      setImmediate(() => child.emit("error", Object.assign(new Error("spawn EACCES"), { code: "EACCES" })));
      return child;
    });
    const out = await captureTool()({ server_config_path: configPath, dry_run: false, force: true });
    expect(out.isError).toBe(true);
    expect(existsSync(pidPath())).toBe(true);
    expect(JSON.parse(readFileSync(pidPath(), "utf8")).pid).toBe(4242);
    expect(out.content[0].text).not.toMatch(/No server process is running/);
    expect(out.content[0].text).toMatch(/PID 4242/);
  });

  it("a successful spawn names the superseded PID", async () => {
    const configPath = writeServerJson();
    writeFileSync(pidPath(), JSON.stringify(OLD));
    runningMock.value = { state: "alive", contents: OLD };
    const child = new FakeChild(9001);
    spawnMock.mockImplementation(() => {
      setImmediate(() => child.emit("spawn"));
      return child;
    });
    const out = await captureTool()({ server_config_path: configPath, dry_run: false, force: true });
    expect(out.isError).toBeUndefined();
    expect(out.content[0].text).toMatch(/Superseded PID:\*\* 4242/);
    expect(JSON.parse(readFileSync(pidPath(), "utf8")).pid).toBe(9001);
  });
});

describe("A107: server.json without a game block", () => {
  it("redacts to an empty game block instead of throwing", () => {
    const r = redactServerConfig({ bindAddress: "0.0.0.0", bindPort: 1 } as unknown as ServerConfig);
    expect(r.game.scenarioId).toBeUndefined();
    expect(stringifyRedacted(r)).not.toContain("password");
  });

  it("names a non-object root", () => {
    expect(() => redactServerConfig(null as unknown as ServerConfig)).toThrow(/not a JSON object/);
    expect(() => redactServerConfig([] as unknown as ServerConfig)).toThrow(/not a JSON object/);
  });

  it("server_launch reaches its own 'no game.scenarioId' message", async () => {
    const configPath = writeServerJson({ bindAddress: "0.0.0.0", bindPort: 2001 });
    const out = await captureTool()({ server_config_path: configPath, dry_run: true, force: false });
    expect(out.isError).toBe(true);
    expect(out.content[0].text).not.toMatch(/Cannot read properties/);
    expect(out.content[0].text).toMatch(/scenarioId/);
  });

  it("server_mod_list reports no mods instead of a TypeError", () => {
    const configPath = writeServerJson({ bindAddress: "0.0.0.0", bindPort: 2001 });
    const report = buildModListReport(configPath, { resolveGuid: () => null } as never);
    expect(report).toMatch(/has no `game\.mods\[\]` entries/);
  });
});

describe("A147: persistence credentials", () => {
  const base = (db: Record<string, unknown>, location?: string): ServerConfig =>
    ({
      bindAddress: "0.0.0.0",
      bindPort: 1,
      a2s: { address: "0.0.0.0", port: 2 },
      game: { name: "t", password: "", scenarioId: SCENARIO, maxPlayers: 1, visible: true, gameProperties: {}, mods: [] },
      persistence: { driver: "rest", location, databases: [db] },
    }) as unknown as ServerConfig;

  it("redacts the password in a uri / location userinfo, keeps the user name", () => {
    const r = redactServerConfig(
      base({ type: "mongo", name: "m", uri: "mongodb://admin:s3cretPw@host:27017/db" }, "https://u:tok3n@h/x"),
    );
    const json = stringifyRedacted(r);
    expect(json).not.toContain("s3cretPw");
    expect(json).not.toContain("tok3n");
    expect(r.persistence?.databases?.[0]?.uri).toBe("mongodb://admin:<redacted>@host:27017/db");
    expect(r.persistence?.location).toBe("https://u:<redacted>@h/x");
  });

  it("redacts string and object options other than headers; numbers and booleans pass", () => {
    const r = redactServerConfig(
      base({ type: "pg", name: "p", options: { apiToken: "abc123secret", nested: { k: "v" }, timeoutMs: 5, tls: true } }),
    );
    const opts = r.persistence?.databases?.[0]?.options as Record<string, unknown>;
    expect(stringifyRedacted(r)).not.toContain("abc123secret");
    expect(opts.apiToken).toBe("<redacted>");
    expect(opts.nested).toBe("<redacted>");
    expect(opts.timeoutMs).toBe(5);
    expect(opts.tls).toBe(true);
  });
});
