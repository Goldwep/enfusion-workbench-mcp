import { describe, it, expect, vi, beforeEach, afterAll } from "vitest";
import { existsSync, mkdtempSync, mkdirSync, rmdirSync, rmSync, symlinkSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { Config } from "../../src/config.js";
import type { RunOptions, RunResult } from "../../src/workbench/cli-runner.js";

// Mock only the spawn side; finishRun / tailLines stay real.
vi.mock("../../src/workbench/cli-runner.js", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../../src/workbench/cli-runner.js")>();
  // headlessSpawnBlocker consults tasklist for a real Workbench; a dev box may
  // legitimately have one open, so neutralise the guard for these unit tests.
  return { ...actual, runWorkbench: vi.fn(), headlessSpawnBlocker: () => null };
});
vi.mock("../../src/workbench/wb-deps.js", () => ({
  checkWorkbenchVisibleDeps: () => ({
    gprojPath: "",
    wbAddonsDir: "",
    workshopDir: null,
    findings: [],
    allWbVisible: true,
    scannedRoots: [],
  }),
}));

import { runWorkbench } from "../../src/workbench/cli-runner.js";
import {
  BUILD_PLATFORMS,
  DEFAULT_BUILD_TIMEOUT_S,
  buildBuildDataArgs,
  buildDataOptionsOf,
  filterTagsError,
  normalizeTypeList,
  buildDataArtefactCheck,
  countOutputFiles,
  registerWbBuildData,
  buildOutDirRefusal,
  executeBuildData,
} from "../../src/tools/wb-build-data.js";

const mockedRun = vi.mocked(runWorkbench);

function baseResult(over: Partial<RunResult> = {}): RunResult {
  return {
    exitCode: 0,
    signal: null,
    stdout: "building...\ndone\n",
    stderr: "",
    durationMs: 3210,
    timedOut: false,
    earlySignal: null,
    ...over,
  };
}

const root = mkdtempSync(join(tmpdir(), "wb-build-data-test-"));
const gproj = join(root, "addon.gproj");
writeFileSync(gproj, "GameProject {\n ID \"addon\"\n}\n");
mkdirSync(join(root, "logs"), { recursive: true });
afterAll(() => rmSync(root, { recursive: true, force: true }));

const config = {
  workbenchPath: root,
  projectPath: root,
  gamePath: root,
  dataDir: root,
  patternsDir: root,
  workbenchHost: "127.0.0.1",
  workbenchPort: 5775,
  projectIndexPath: join(root, "idx.db"),
  corePath: root,
  logsPath: join(root, "logs"),
} as unknown as Config;

type Handler = (args: Record<string, unknown>) => Promise<{
  content: { type: "text"; text: string }[];
  isError?: boolean;
}>;

function captureTool(): { schema: z.ZodObject<z.ZodRawShape>; call: Handler } {
  let captured: { def: { inputSchema: z.ZodRawShape }; handler: Handler } | null = null;
  const server = {
    registerTool: (_name: string, def: { inputSchema: z.ZodRawShape }, handler: Handler) => {
      captured = { def, handler };
    },
  } as unknown as McpServer;
  registerWbBuildData(server, config);
  if (!captured) throw new Error("tool not registered");
  const { def, handler } = captured as { def: { inputSchema: z.ZodRawShape }; handler: Handler };
  const schema = z.object(def.inputSchema);
  return { schema, call: (args) => handler(schema.parse(args)) };
}

beforeEach(() => {
  mockedRun.mockReset();
});

describe("wb_build_data: argv (H9)", () => {
  it("uses the lower-case -builddata switch with positional platform, out dir and addon ID (EV-F4-CLI-001)", () => {
    const out = "C:\\Data\\PC Data";
    const gp = "C:\\Users\\<you>\\Documents\\My Games\\addon.gproj";
    const args = buildBuildDataArgs("PC", out, gp, undefined, {}, "addon");
    expect(args.slice(0, 2)).toEqual(["-gproj", gp]);
    const i = args.indexOf("-wbModule=ResourceManager");
    expect(i).toBeGreaterThan(1);
    expect(args.slice(i, i + 5)).toEqual([
      "-wbModule=ResourceManager",
      "-builddata",
      "PC",
      out,
      "addon",
    ]);
    expect(args).not.toContain("-buildData");
    expect(args.join(" ").toLowerCase()).not.toContain("wbprojectpath");
    expect(args).not.toContain("-noPause");
    // Without an addon ID the third positional is left out.
    const noId = buildBuildDataArgs("PC", out, gp);
    expect(noId.slice(i, i + 4)).toEqual(["-wbModule=ResourceManager", "-builddata", "PC", out]);
  });

  it("the handler passes that argv as an array to runWorkbench (no shell)", async () => {
    const outDir = join(root, "out-argv");
    mockedRun.mockImplementation(async (opts: RunOptions) => {
      writeFileSync(join(outDir, "resourceDatabase.rdb"), "x");
      return baseResult();
    });
    const { call } = captureTool();
    const res = await call({ gproj_path: gproj, out_dir: outDir });
    expect(res.isError).toBeUndefined();
    const opts = mockedRun.mock.calls[0][0];
    expect(Array.isArray(opts.args)).toBe(true);
    expect(opts.args.slice(0, 2)).toEqual(["-gproj", gproj]);
    const at = opts.args.indexOf("-builddata");
    expect(opts.args.slice(at, at + 4)).toEqual(["-builddata", "PC", outDir, "addon"]);
    expect((opts as unknown as Record<string, unknown>).shell).toBeUndefined();
    expect(opts.timeoutMs).toBe(DEFAULT_BUILD_TIMEOUT_S * 1000);
  });

  it("filter_path is in the schema and a relative one is read against the .gproj folder", async () => {
    const outDir = join(root, "out-filter");
    mockedRun.mockImplementation(async () => {
      writeFileSync(join(outDir, "resourceDatabase.rdb"), "x");
      return baseResult();
    });
    const { call } = captureTool();
    const res = await call({ gproj_path: gproj, out_dir: outDir, filter_path: "worlds/A" });
    expect(res.isError).toBeUndefined();
    const args = mockedRun.mock.calls[0][0].args;
    const i = args.indexOf("-filterPath");
    expect(i).toBeGreaterThan(-1);
    expect(args[i + 1]).toBe(join(root, "worlds", "A"));
  });

  it("the five P-W2-23 options reach the argv as BIKI writes them (runbook G-16)", () => {
    const args = buildBuildDataArgs("PC", "C:/out", "C:/p/addon.gproj", undefined, {
      includeTypes: ["edds", "xob", "emat"],
      excludeTypes: ["nmn", "ent"],
      filterTags: "(!wbOnly & !testOnly) | alwaysIncluded",
      metaFiles: true,
      loadBuiltData: true,
    });
    const after = (s: string) => args[args.indexOf(s) + 1];
    expect(after("-includeTypes")).toBe("edds,xob,emat");
    expect(after("-excludeTypes")).toBe("nmn,ent");
    expect(after("-filterTags")).toBe("(!wbOnly & !testOnly) | alwaysIncluded");
    expect(args).toContain("-metaFiles");
    expect(args).toContain("-loadBuiltData");
    // the positional platform and out dir stay right after -builddata
    const at = args.indexOf("-builddata");
    expect(args.slice(at, at + 3)).toEqual(["-builddata", "PC", "C:/out"]);
    // nothing extra without options; false booleans add nothing
    const plain = buildBuildDataArgs("PC", "C:/out", "C:/p/addon.gproj");
    expect(
      buildBuildDataArgs("PC", "C:/out", "C:/p/addon.gproj", undefined, {
        metaFiles: false,
        loadBuiltData: false,
      }),
    ).toEqual(plain);
    for (const s of [
      "-includeTypes",
      "-excludeTypes",
      "-filterTags",
      "-metaFiles",
      "-loadBuiltData",
    ])
      expect(plain).not.toContain(s);
  });

  it("type lists: a leading dot drops, duplicates fold, anything else is refused", () => {
    expect(normalizeTypeList("include_types", [".edds", "xob", "edds"])).toEqual({
      value: ["edds", "xob"],
    });
    for (const bad of [[], ["-gproj"], ["a,b"], ["x y"], ['x"'], [""]])
      expect("error" in normalizeTypeList("include_types", bad), JSON.stringify(bad)).toBe(true);
  });

  it("filter_tags: the BIKI grammar passes; switches, quotes and unbalanced parentheses are refused", () => {
    for (const ok of [
      "wbOnly",
      "!wbOnly & !testOnly & !consolesOnly",
      "wbOnly | testOnly",
      "(!wbOnly & !testOnly) | alwaysIncluded",
    ])
      expect(filterTagsError(ok), ok).toBeNull();
    for (const bad of ["-gproj x", 'a" -x', "(a", "a)", "& |", "", "a;b", "x".repeat(513)])
      expect(filterTagsError(bad), bad).not.toBeNull();
  });

  it("the handler passes the options and names them in the report; a bad one spawns nothing", async () => {
    const outDir = join(root, "out-options");
    mockedRun.mockImplementation(async () => {
      writeFileSync(join(outDir, "resourceDatabase.rdb"), "x");
      return baseResult();
    });
    const { call } = captureTool();
    const res = await call({
      gproj_path: gproj,
      out_dir: outDir,
      include_types: ["edds"],
      filter_tags: "!wbOnly",
      meta_files: true,
    });
    expect(res.isError).toBeUndefined();
    const args = mockedRun.mock.calls[0][0].args;
    expect(args[args.indexOf("-includeTypes") + 1]).toBe("edds");
    expect(args[args.indexOf("-filterTags") + 1]).toBe("!wbOnly");
    expect(args).toContain("-metaFiles");
    expect(args).not.toContain("-loadBuiltData");
    expect(res.content[0].text).toContain(
      'Options: -includeTypes edds -filterTags "!wbOnly" -metaFiles',
    );
    expect(res.content[0].text).toContain("P-W2-23");
    mockedRun.mockClear();
    for (const bad of [
      { include_types: ["-x"] },
      { filter_tags: "-gproj other" },
      { include_types: ["edds"], exclude_types: ["edds"] },
    ]) {
      for (const action of ["run", "start"]) {
        const r = await call({ action, gproj_path: gproj, out_dir: outDir, ...bad });
        expect(r.isError, JSON.stringify(bad)).toBe(true);
      }
    }
    expect(mockedRun).not.toHaveBeenCalled();
    expect(buildDataOptionsOf({ include_types: ["edds"], exclude_types: ["edds", "xob"] })).toEqual(
      { error: "include_types and exclude_types both name edds" },
    );
  });

  it("the option descriptions say what 1.9.0.42 did, and an exclude_types build says its filter is not shown (EV-F4-CLI-001)", async () => {
    const { schema, call } = captureTool();
    const text = (k: string) => String((schema.shape[k] as { description?: string }).description);
    for (const k of ["include_types", "exclude_types", "filter_tags", "meta_files", "load_built_data"]) {
      expect(text(k), k).not.toContain("Unmeasured");
      expect(text(k), k).toContain("1.9.0.42");
    }
    expect(text("exclude_types")).toContain("still built the .ent");
    expect(text("load_built_data")).toContain("no effect seen");
    const outDir = join(root, "out-exclude");
    mockedRun.mockImplementation(async () => {
      writeFileSync(join(outDir, "resourceDatabase.rdb"), "x");
      return baseResult();
    });
    const note = "-excludeTypes is not shown to filter";
    const base = { gproj_path: gproj, out_dir: outDir };
    expect((await call({ ...base, exclude_types: ["ent"] })).content[0].text).toContain(note);
    expect((await call({ ...base, include_types: ["ent"] })).content[0].text).not.toContain(note);
  });

  it("default timeout fits an MCP client window (H11)", () => {
    expect(DEFAULT_BUILD_TIMEOUT_S).toBeLessThanOrEqual(110);
    const { schema } = captureTool();
    expect(schema.parse({}).timeout_seconds).toBe(DEFAULT_BUILD_TIMEOUT_S);
    expect(BUILD_PLATFORMS).toContain("PC");
  });
});

describe("wb_build_data: artefact check (H10)", () => {
  it("countOutputFiles distinguishes fresh from stale files", () => {
    const d = join(root, "count");
    mkdirSync(join(d, "sub"), { recursive: true });
    writeFileSync(join(d, "sub", "a.pak"), "a");
    const before = countOutputFiles(d, Date.now() + 60_000);
    expect(before.total).toBe(1);
    expect(before.fresh).toBe(0);
    expect(before.capped).toBe(false);
    const now = countOutputFiles(d, Date.now() - 60_000);
    expect(now.fresh).toBe(1);
    expect(countOutputFiles(join(root, "missing"), 0)).toEqual({
      total: 0,
      fresh: 0,
      capped: false,
    });
  });

  it("buildDataArtefactCheck fails on an empty out_dir", () => {
    const d = join(root, "empty");
    mkdirSync(d, { recursive: true });
    const c = buildDataArtefactCheck(d, Date.now() - 1000);
    expect(c.ok).toBe(false);
    expect(c.detail).toContain("0 files written");
  });

  it("buildDataArtefactCheck accepts a fresh resourceDatabase.rdb with no fresh file seen", () => {
    const d = join(root, "rdb-only");
    mkdirSync(d, { recursive: true });
    writeFileSync(join(d, "resourceDatabase.rdb"), "x");
    const c = buildDataArtefactCheck(d, Date.now() - 60_000);
    expect(c.ok).toBe(true);
    expect(c.detail).toContain("resourceDatabase.rdb was written this run");
  });

  it("exit 0 with an empty out_dir is isError with the tail", async () => {
    const outDir = join(root, "out-empty");
    mockedRun.mockResolvedValue(baseResult({ stdout: "GUI booted\nnothing built\n" }));
    const { call } = captureTool();
    const res = await call({ gproj_path: gproj, out_dir: outDir });
    expect(res.isError).toBe(true);
    expect(res.content[0].text).toContain("exit 0 but no output produced");
    expect(res.content[0].text).toContain("nothing built");
  });

  it("exit 0 with a file written during the run is success", async () => {
    const outDir = join(root, "out-ok");
    mockedRun.mockImplementation(async () => {
      writeFileSync(join(outDir, "resourceDatabase.rdb"), "x");
      return baseResult();
    });
    const { call } = captureTool();
    const res = await call({ gproj_path: gproj, out_dir: outDir });
    expect(res.isError).toBeUndefined();
    expect(res.content[0].text).toContain("✅ Build complete");
    expect(res.content[0].text).toContain("1 written this run");
  });

  it("non-zero exit is isError even if stale files exist", async () => {
    const outDir = join(root, "out-nonzero");
    mkdirSync(outDir, { recursive: true });
    writeFileSync(join(outDir, "old.pak"), "x");
    mockedRun.mockResolvedValue(baseResult({ exitCode: 2, stderr: "fatal: pak writer\n" }));
    const { call } = captureTool();
    const res = await call({ gproj_path: gproj, out_dir: outDir });
    expect(res.isError).toBe(true);
    expect(res.content[0].text).toContain("exit code 2");
    expect(res.content[0].text).toContain("fatal: pak writer");
  });

  it("timeout is isError and points at timeout_seconds / action:start", async () => {
    const outDir = join(root, "out-timeout");
    mockedRun.mockResolvedValue(
      baseResult({ exitCode: null, signal: "SIGKILL", timedOut: true, durationMs: 100_000 }),
    );
    const { call } = captureTool();
    const res = await call({ gproj_path: gproj, out_dir: outDir });
    expect(res.isError).toBe(true);
    expect(res.content[0].text).toContain("TIMEOUT");
    expect(res.content[0].text).toContain("process tree killed");
    expect(res.content[0].text).toContain('action:"start"');
  });
});

describe("wb_build_data: start / poll (H11 async)", () => {
  it("start returns a job id immediately; poll reports running then the final report", async () => {
    const outDir = join(root, "out-job");
    let release!: () => void;
    const gate = new Promise<void>((r) => (release = r));
    mockedRun.mockImplementation(async () => {
      await gate;
      writeFileSync(join(outDir, "resourceDatabase.rdb"), "x");
      return baseResult();
    });
    const { call } = captureTool();
    const started = await call({ action: "start", gproj_path: gproj, out_dir: outDir });
    expect(started.isError).toBeUndefined();
    const id = /job_id: ([0-9a-f]{16})/.exec(started.content[0].text)?.[1];
    expect(id).toBeDefined();

    // Let the JobStore's setImmediate fire and the workFn reach the gate.
    await new Promise((r) => setTimeout(r, 20));
    const mid = await call({ action: "poll", job_id: id });
    expect(mid.isError).toBeUndefined();
    expect(mid.content[0].text).toMatch(/Status: (queued|running)/);

    release();
    let done = mid;
    for (let i = 0; i < 100 && !/Status: done/.test(done.content[0].text); i++) {
      await new Promise((r) => setTimeout(r, 10));
      done = await call({ action: "poll", job_id: id });
    }
    expect(done.content[0].text).toContain("Status: done");
    expect(done.isError).toBeUndefined();
    expect(done.content[0].text).toContain("✅ Build complete");
  });

  it("a build that fails inside the job surfaces isError on poll", async () => {
    const outDir = join(root, "out-job-fail");
    mockedRun.mockResolvedValue(baseResult({ exitCode: 1 }));
    const { call } = captureTool();
    const started = await call({ action: "start", gproj_path: gproj, out_dir: outDir });
    const id = /job_id: ([0-9a-f]{16})/.exec(started.content[0].text)![1];
    let res = await call({ action: "poll", job_id: id });
    for (let i = 0; i < 100 && !/Status: done/.test(res.content[0].text); i++) {
      await new Promise((r) => setTimeout(r, 10));
      res = await call({ action: "poll", job_id: id });
    }
    expect(res.isError).toBe(true);
    expect(res.content[0].text).toContain("exit code 1");
  });

  it("poll without job_id, unknown job_id, and start without paths are errors", async () => {
    const { call } = captureTool();
    expect((await call({ action: "poll" })).isError).toBe(true);
    const unknown = await call({ action: "poll", job_id: "deadbeefdeadbeef" });
    expect(unknown.isError).toBe(true);
    expect(unknown.content[0].text).toContain("Unknown job_id");
    expect((await call({ action: "start", gproj_path: gproj })).isError).toBe(true);
    expect((await call({})).isError).toBe(true);
    expect(mockedRun).not.toHaveBeenCalled();
  });
});

describe("wb_build_data: input guards", () => {
  it("rejects flag-shaped or quoted paths before spawning", async () => {
    const { call } = captureTool();
    expect((await call({ gproj_path: "-wbModule=x", out_dir: root })).isError).toBe(true);
    expect((await call({ gproj_path: gproj, out_dir: 'a"b' })).isError).toBe(true);
    expect((await call({ gproj_path: join(root, "nope.gproj"), out_dir: root })).isError).toBe(
      true,
    );
    expect(mockedRun).not.toHaveBeenCalled();
  });

  it("A141: refuses an out_dir outside the project and the artifacts folder, and creates nothing", async () => {
    const elsewhere = mkdtempSync(join(tmpdir(), "wb-build-data-outside-"));
    try {
      const target = join(elsewhere, "x", "y");
      const { call } = captureTool();
      for (const action of ["run", "start"] as const) {
        const res = await call({ action, gproj_path: gproj, out_dir: target });
        expect(res.isError).toBe(true);
        expect(res.content[0].text).toContain("must lie inside the project folder");
      }
      // A dot-dot escape from the project folder is caught after resolve().
      const escape = await call({ gproj_path: gproj, out_dir: join(root, "..", "escaped") });
      expect(escape.isError).toBe(true);
      expect(existsSync(join(elsewhere, "x"))).toBe(false);
      expect(mockedRun).not.toHaveBeenCalled();
    } finally {
      rmSync(elsewhere, { recursive: true, force: true });
    }
  });

  it("A141: buildOutDirRefusal accepts the project folder and the artifacts folder only", () => {
    const art = join(tmpdir(), "emcp-a141-artifacts");
    expect(buildOutDirRefusal(join(root, "out"), gproj, art)).toBeNull();
    expect(buildOutDirRefusal(root, gproj, art)).toBeNull();
    expect(buildOutDirRefusal(join(art, "build", "PC"), gproj, art)).toBeNull();
    expect(buildOutDirRefusal(join(art + "-sibling", "PC"), gproj, art)).toMatch(/artifacts folder/);
    expect(buildOutDirRefusal(join(root, "..", "elsewhere"), gproj, art)).not.toBeNull();
  });

  it("A141: refuses a gproj_path that is a directory or not a .gproj file", async () => {
    const art = join(tmpdir(), "emcp-a141-artifacts");
    const dirGproj = join(root, "folder.gproj");
    mkdirSync(dirGproj, { recursive: true });
    const notGproj = join(root, "addon.txt");
    writeFileSync(notGproj, "GameProject {}\n");
    // A directory named like a .gproj, a plain directory, and a non-.gproj file.
    expect(buildOutDirRefusal(join(root, "out"), dirGproj, art)).toMatch(/not a regular file/);
    expect(buildOutDirRefusal(join(root, "out"), root, art)).toMatch(/must name a \.gproj/);
    expect(buildOutDirRefusal(join(root, "out"), notGproj, art)).toMatch(/must name a \.gproj/);
    // Case-insensitive extension.
    const upper = join(root, "UPPER.GPROJ");
    writeFileSync(upper, "GameProject {}\n");
    expect(buildOutDirRefusal(join(root, "out"), upper, art)).toBeNull();
    // Through the tool: a caller cannot widen the allowed root with a non-.gproj path.
    const { call } = captureTool();
    const res = await call({ gproj_path: tmpdir(), out_dir: join(tmpdir(), "a141-widen") });
    expect(res.isError).toBe(true);
    expect(existsSync(join(tmpdir(), "a141-widen"))).toBe(false);
    expect(mockedRun).not.toHaveBeenCalled();
  });

  it("A141: refuses an out_dir reached through a junction that leads out of the project", async () => {
    const outside = mkdtempSync(join(tmpdir(), "wb-build-data-junction-"));
    const link = join(root, "LinkedOut");
    try {
      try {
        symlinkSync(outside, link, "junction");
      } catch {
        return; // no permission to link here
      }
      const art = join(tmpdir(), "emcp-a141-artifacts");
      expect(buildOutDirRefusal(join(link, "build"), gproj, art)).toMatch(/must lie inside/);
      const { call } = captureTool();
      const res = await call({ gproj_path: gproj, out_dir: join(link, "build") });
      expect(res.isError).toBe(true);
      expect(existsSync(join(outside, "build"))).toBe(false);
      expect(mockedRun).not.toHaveBeenCalled();
    } finally {
      // Remove the link itself, never recursing through it. A Windows junction is a
      // directory; elsewhere the "junction" type is ignored and the link is a plain
      // symlink, which rmdir refuses with ENOTDIR.
      if (existsSync(link)) (process.platform === "win32" ? rmdirSync : unlinkSync)(link);
      rmSync(outside, { recursive: true, force: true });
    }
  });

  it("A141: executeBuildData itself contains out_dir; allowed_out_dirs admits that folder exactly", async () => {
    const elsewhere = mkdtempSync(join(tmpdir(), "wb-build-data-allowed-"));
    try {
      const allowed = join(elsewhere, "output");
      const base = {
        gproj_path: gproj,
        platform: "PC" as const,
        timeout_seconds: DEFAULT_BUILD_TIMEOUT_S,
        launcher_nudge: false,
      };
      // No exemption: refused before anything is created or spawned.
      const refused = await executeBuildData({ ...base, out_dir: allowed }, config);
      expect(refused.isError).toBe(true);
      expect(refused.text).toContain("must lie inside the project folder");
      // A descendant of the exempt folder is not the folder itself.
      const child = await executeBuildData(
        { ...base, out_dir: join(allowed, "sub"), allowed_out_dirs: [allowed] },
        config,
      );
      expect(child.isError).toBe(true);
      expect(existsSync(allowed)).toBe(false);
      expect(mockedRun).not.toHaveBeenCalled();
      // The exempt folder itself builds.
      mockedRun.mockImplementation(async () => {
        writeFileSync(join(allowed, "resourceDatabase.rdb"), "x");
        return baseResult();
      });
      const ok = await executeBuildData({ ...base, out_dir: allowed, allowed_out_dirs: [allowed] }, config);
      expect(ok.isError).toBe(false);
      expect(mockedRun).toHaveBeenCalledTimes(1);
    } finally {
      rmSync(elsewhere, { recursive: true, force: true });
    }
  });
});
