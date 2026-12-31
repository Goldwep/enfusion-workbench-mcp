// registerTools wiring: the startup crawl uses the yielding crawler (A126) and
// script_lint receives the server config (S53).
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it, vi } from "vitest";

vi.mock("../../src/project-index/crawler.js", async (importOriginal) => {
  const real = await importOriginal<typeof import("../../src/project-index/crawler.js")>();
  return { ...real, crawl: vi.fn(real.crawl), crawlAsync: vi.fn(real.crawlAsync) };
});
vi.mock("../../src/tools/script-lint.js", async (importOriginal) => {
  const real = await importOriginal<typeof import("../../src/tools/script-lint.js")>();
  return { ...real, registerScriptLint: vi.fn() };
});
// No file watchers in a unit test: they would hold the process open.
vi.mock("../../src/watch/project-watcher.js", () => ({
  ProjectWatcher: class {
    start(): void {}
    stop(): Promise<void> {
      return Promise.resolve();
    }
  },
}));

import { loadConfig, type Config } from "../../src/config.js";
import { crawl, crawlAsync } from "../../src/project-index/crawler.js";
import { registerScriptLint } from "../../src/tools/script-lint.js";
import { registerTools } from "../../src/server.js";

const tmp = mkdtempSync(join(tmpdir(), "g16-wire-"));
afterAll(() => {
  try {
    rmSync(tmp, { recursive: true, force: true });
  } catch {
    /* an open sqlite handle can pin the file on Windows */
  }
});

function run(): Config {
  vi.stubEnv("ENFUSION_TOOLSET", "all");
  vi.stubEnv("ENFUSION_TOOLS", "");
  const fake = {
    registerTool: () => undefined,
    registerPrompt: () => undefined,
    registerResource: () => undefined,
  };
  const projectPath = join(tmp, "project");
  mkdirSync(projectPath, { recursive: true });
  const config: Config = {
    ...loadConfig(),
    projectPath,
    corePath: join(tmp, "none-core"),
    workshopPath: undefined,
    projectIndexPath: ":memory:",
  };
  const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
  const targets: [NodeJS.EventEmitter, string][] = [
    [process, "exit"],
    [process, "SIGTERM"],
    [process, "SIGINT"],
    [process.stdin, "end"],
    [process.stdin, "close"],
  ];
  const before = targets.map(([em, ev]) => em.listeners(ev));
  try {
    registerTools(fake as never, config);
  } finally {
    spy.mockRestore();
    targets.forEach(([em, ev], i) => {
      for (const l of em.listeners(ev)) {
        if (!before[i].includes(l)) em.off(ev, l as (...a: unknown[]) => void);
      }
    });
    vi.unstubAllEnvs();
  }
  return config;
}

describe("registerTools wiring", () => {
  it("A126: the startup crawl runs through crawlAsync, not the blocking crawl", async () => {
    run();
    await vi.waitFor(() => expect(vi.mocked(crawlAsync)).toHaveBeenCalled());
    // Let the deferred crawl finish so nothing runs after the test.
    await vi.mocked(crawlAsync).mock.results[0].value;
    expect(vi.mocked(crawlAsync).mock.calls[0][1]).toEqual([
      { path: join(tmp, "project"), kind: "user" },
    ]);
    expect(vi.mocked(crawl)).not.toHaveBeenCalled();
  });

  it("S53: script_lint is registered with the server config", () => {
    vi.mocked(registerScriptLint).mockClear();
    const config = run();
    expect(vi.mocked(registerScriptLint)).toHaveBeenCalledTimes(1);
    expect(vi.mocked(registerScriptLint).mock.calls[0][1]).toBe(config);
  });
});
