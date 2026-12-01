import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it, vi } from "vitest";
import { loadConfig } from "../../src/config.js";
import { registerTools } from "../../src/server.js";

const tmp = mkdtempSync(join(tmpdir(), "g20-srv-"));
afterAll(() => {
  try {
    rmSync(tmp, { recursive: true, force: true });
  } catch {
    /* an open sqlite handle can pin the file on Windows */
  }
});

/** registerTools against a fake server; returns the listeners it added and removes them. */
function run(projectIndexPath: string): { added: Map<string, unknown[]>; tools: number } {
  vi.stubEnv("ENFUSION_TOOLSET", "all");
  vi.stubEnv("ENFUSION_TOOLS", "");
  let tools = 0;
  const fake = {
    registerTool: () => void (tools += 1),
    registerPrompt: () => undefined,
    registerResource: () => undefined,
  };
  const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
  const targets: [string, NodeJS.EventEmitter, string][] = [
    ["exit", process, "exit"],
    ["SIGTERM", process, "SIGTERM"],
    ["SIGINT", process, "SIGINT"],
    ["stdin:end", process.stdin, "end"],
    ["stdin:close", process.stdin, "close"],
  ];
  const before = new Map(targets.map(([k, em, ev]) => [k, em.listeners(ev)]));
  const added = new Map<string, unknown[]>();
  try {
    registerTools(fake as never, {
      ...loadConfig(),
      projectPath: join(tmp, "none-project"),
      corePath: join(tmp, "none-core"),
      workshopPath: undefined,
      projectIndexPath,
    });
  } finally {
    spy.mockRestore();
    for (const [k, em, ev] of targets) {
      const fresh = em.listeners(ev).filter((l) => !before.get(k)!.includes(l));
      added.set(k, fresh);
      for (const l of fresh) em.off(ev, l as (...a: unknown[]) => void);
    }
    vi.unstubAllEnvs();
  }
  return { added, tools };
}

describe("A128 project-index open failure does not abort registration", () => {
  it("registers the tools when the index path is a directory", () => {
    const r = run(tmp); // a directory: better-sqlite3 throws SQLITE_CANTOPEN_ISDIR
    expect(r.tools).toBeGreaterThan(100);
  });
});

describe("A127/A247 stdin EOF runs the shutdown path", () => {
  it("hooks stdin end and close to the same handler as SIGTERM", () => {
    const r = run(join(tmp, "index.db"));
    const sigterm = r.added.get("SIGTERM")!;
    expect(sigterm.length).toBe(1);
    expect(r.added.get("stdin:end")).toEqual(sigterm);
    expect(r.added.get("stdin:close")).toEqual(sigterm);
  });
});
