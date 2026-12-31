/**
 * `wb_build_data` — wrap `-wbModule=ResourceManager -builddata <platform>
 * <outDir> <addon ID>` for CI / pack automation (L3-7).
 *
 * Produces packed `.pak` output from a project's resources. The Workbench
 * does the pak compression; this tool just orchestrates and surfaces any
 * errors.
 *
 * Argv form (EV-F4-CLI-001, P-W2-23, on 1.9.0.42; BIKI "Workbench -
 * ResourceManager Module → buildData", data/wiki/export.xml ~line 100620):
 *   ArmaReforgerWorkbenchSteamDiag.exe -wbModule=ResourceManager -builddata PC "C:\Data\PCData" ArmaReforger
 * Module arguments match case-sensitively on 1.9.0.42, so the switch is
 * lower-case `-builddata`; the platform, an existing out_dir and the addon ID
 * (the .gproj's `ID`) are positional values. The old `-buildData=<dir>` and
 * `-buildData PC <dir>` forms are ignored and idle (DEC-047 L7 stall). The
 * process must start from the game folder (runWorkbench's default cwd does).
 * The Workbench exits by itself when the build completes, so process exit IS
 * the completion signal here (unlike `-validate`); the four pre-build errors
 * do not exit, so the timeout still applies.
 *
 * Success is derived from artefacts, not process state (H10): after exit
 * the out_dir must contain at least one file written during the run
 * (the doc guarantees `resourceDatabase.rdb` on every completed build).
 *
 * Long builds (H11): the default `timeout_seconds` fits one MCP call;
 * for anything bigger use `action:"start"` (returns a job id at once)
 * and `action:"poll"` — the build then runs under the in-process
 * JobStore and outlives the originating call.
 *
 * Launch hardening (2026-08-31): runs under the shared LaunchWatchdog —
 * a launcher picker hold is auto-confirmed (restore + Enter), a genuine
 * block reports a diagnosis with dependency remedies instead of a bare
 * timeout, and the warn-only dep pre-flight annotates the output.
 */

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, extname, join, resolve } from "node:path";
import type { Config } from "../config.js";
import {
  finishRun,
  runWorkbench,
  tailLines,
  type ArtefactCheckResult,
  headlessSpawnBlocker,
} from "../workbench/cli-runner.js";
import { withScriptAuthorizeAll } from "../workbench/client.js";
import { LaunchWatchdog } from "../workbench/launch-watchdog.js";
import { inspectProcessWindows, nudgeEnfusionLauncher } from "../workbench/launcher-nudge.js";
import { WorkbenchLaunchTracker, snapshotSessionDirs } from "../workbench/launch-tracker.js";
import {
  buildPreflightNote,
  buildStuckReport,
  buildTimeoutDiagnostics,
} from "../workbench/launch-reports.js";
import { checkWorkbenchVisibleDeps, type WbDepsCheck } from "../workbench/wb-deps.js";
import { JobStore } from "../runtime/job.js";
import { defaultArtifactsDir } from "../census/source-index.js";
import { isPathInsideRoot } from "../utils/path-guard.js";

/**
 * Audit A141 (FINISH-PLAN R11 "Contain", DEC-123): the build's out_dir must lie
 * inside the .gproj's folder or under the artifacts folder, or be one of
 * `extraAllowed` exactly (mod build's own default output folder). gproj_path
 * must name an existing regular `.gproj` file, since its folder is the allowed
 * root. Containment canonicalises both sides (isPathInsideRoot), so a junction
 * or symlink inside the project folder that leads out of it is refused.
 * Null when allowed; else the refusal. Reads the file system, writes nothing.
 */
export function buildOutDirRefusal(
  outDir: string,
  gprojPath: string,
  artifactsDir: string,
  extraAllowed: readonly string[] = [],
): string | null {
  const gprojFull = resolve(gprojPath);
  if (extname(gprojFull).toLowerCase() !== ".gproj") {
    return `gproj_path must name a .gproj file: ${gprojFull}`;
  }
  let isFile: boolean;
  try {
    isFile = statSync(gprojFull).isFile();
  } catch {
    return `.gproj not found: ${gprojFull}`;
  }
  if (!isFile) return `gproj_path is not a regular file: ${gprojFull}`;
  const outFull = resolve(outDir);
  const projectDir = dirname(gprojFull);
  if (isPathInsideRoot(outFull, projectDir) || isPathInsideRoot(outFull, artifactsDir)) return null;
  // Mutual containment = the same folder after canonicalisation.
  if (extraAllowed.some((a) => isPathInsideRoot(outFull, a) && isPathInsideRoot(a, outFull))) {
    return null;
  }
  return (
    `out_dir ${outFull} must lie inside the project folder (${projectDir}) ` +
    `or under the artifacts folder (${artifactsDir})`
  );
}

/** buildOutDirRefusal against the configured artifacts folder; its config error is the refusal. */
export function outDirRefusalFor(
  params: Pick<BuildDataParams, "gproj_path" | "out_dir" | "allowed_out_dirs">,
): string | null {
  let artifactsDir: string;
  try {
    artifactsDir = defaultArtifactsDir();
  } catch (e) {
    return e instanceof Error ? e.message : String(e);
  }
  return buildOutDirRefusal(
    params.out_dir,
    params.gproj_path,
    artifactsDir,
    params.allowed_out_dirs ?? [],
  );
}

export const BUILD_PLATFORMS = ["PC", "XBOX_ONE", "XBOX_SERIES", "PS4", "PS5"] as const;
export type BuildPlatform = (typeof BUILD_PLATFORMS)[number];

/** Default wall-clock budget in seconds — fits one MCP call (H11). */
export const DEFAULT_BUILD_TIMEOUT_S = 100;

/**
 * Build the -builddata argv (EV-F4-CLI-001, P-W2-23): `-gproj <path>`
 * (and `-scriptAuthorizeAll` when enabled), then the lower-case module switch
 * `-wbModule=ResourceManager -builddata <platform> <outDir> [addon ID]` with
 * positional values, then any BIKI options. The addon ID is the .gproj's `ID`;
 * without one the positional value is left out. The old `-buildData` spelling
 * is ignored by 1.9.0.42 (module arguments match case-sensitively).
 */
export function buildBuildDataArgs(
  platform: BuildPlatform,
  outDirFull: string,
  gprojFull: string,
  filterPathFull?: string,
  options: BuildDataOptions = {},
  addonId?: string,
): string[] {
  const args = withScriptAuthorizeAll(["-gproj", gprojFull]);
  args.push("-wbModule=ResourceManager", "-builddata", platform, outDirFull);
  if (addonId !== undefined) args.push(addonId);
  // BIKI "ResourceManager Module → filterPath" (data/wiki/export.xml ~line 100661): optional with
  // -builddata, limits the build to one folder or file; a separate entry like -gproj.
  // EVERY option below was measured to run and exit 0 with the positional form (EV-F4-CLI-001);
  // -filterPath, -includeTypes and -filterTags showed their filter effect there and -metaFiles added
  // 2 .meta files; -excludeTypes ent still built the .ent, and -loadBuiltData showed no effect of its
  // own (docs/v2/inbox/2026-12-19-triage/g9-reopen.dispose.jsonl).
  if (filterPathFull !== undefined) args.push("-filterPath", filterPathFull);
  // BIKI ResourceManager Module (data/wiki/export.xml ~lines 100634-100696): the type lists are one
  // comma-joined value and the tag expression one value, each its own entry after its switch (the
  // engine honours quotes only around a standalone value, cli-runner.ts); -metaFiles and
  // -loadBuiltData are bare switches.
  if (options.includeTypes?.length) args.push("-includeTypes", options.includeTypes.join(","));
  if (options.excludeTypes?.length) args.push("-excludeTypes", options.excludeTypes.join(","));
  if (options.filterTags !== undefined) args.push("-filterTags", options.filterTags);
  if (options.metaFiles === true) args.push("-metaFiles");
  if (options.loadBuiltData === true) args.push("-loadBuiltData");
  return args;
}

/** The `ID "<id>"` a .gproj declares, or null when absent or unreadable. */
export function gprojAddonId(gprojFull: string): string | null {
  try {
    const m = /\bID\s+"([^"]*)"/.exec(readFileSync(gprojFull, "utf-8"));
    return m && m[1]!.trim() !== "" && !m[1]!.startsWith("-") ? m[1]! : null;
  } catch {
    return null;
  }
}

/** The optional -builddata switches of the BIKI ResourceManager section (P-W2-23, runbook G-16). */
export interface BuildDataOptions {
  includeTypes?: readonly string[];
  excludeTypes?: readonly string[];
  filterTags?: string;
  metaFiles?: boolean;
  loadBuiltData?: boolean;
}

/**
 * A file-type list for -includeTypes / -excludeTypes: extensions such as `edds`, `xob`, `emat`
 * (BIKI examples), a leading dot dropped. Letters, digits and underscore only, so nothing can
 * close the value or start a switch. Pure.
 */
export function normalizeTypeList(
  name: string,
  list: readonly string[],
): { value: string[] } | { error: string } {
  if (list.length === 0) return { error: `${name} must name at least one file type` };
  const out: string[] = [];
  for (const raw of list) {
    const t = raw.trim().replace(/^\./, "");
    if (!/^[A-Za-z0-9_]+$/.test(t)) {
      return {
        error: `${name} entry '${raw}' is not a file extension (letters, digits, underscore)`,
      };
    }
    if (!out.includes(t)) out.push(t);
  }
  return { value: out };
}

/**
 * A -filterTags expression (BIKI: string tags with `&`, `|`, `!` and parentheses, e.g.
 * `(!wbOnly & !testOnly) | alwaysIncluded`): only those characters and spaces, at least one tag,
 * balanced parentheses, at most 512 characters. Null when it passes, else the refusal. Pure.
 */
export function filterTagsError(expr: string): string | null {
  if (expr.length > 512) return "filter_tags is longer than 512 characters";
  if (!/^[A-Za-z0-9_&|!() ]+$/.test(expr)) {
    return "filter_tags may hold only tag names (letters, digits, underscore), &, |, !, parentheses and spaces";
  }
  if (!/[A-Za-z0-9_]/.test(expr)) return "filter_tags names no tag";
  let depth = 0;
  for (const c of expr) {
    if (c === "(") depth += 1;
    else if (c === ")" && --depth < 0) return "filter_tags has an unbalanced ')'";
  }
  return depth === 0 ? null : "filter_tags has an unclosed '('";
}

/** Bounded recursive walk — enough to answer "did the build write anything?". */
const MAX_WALK_ENTRIES = 20_000;

/**
 * Count files under `dir`, and how many were modified at/after `sinceMs`.
 * Pure fs read; never throws on a missing dir (reports zero).
 */
export function countOutputFiles(
  dir: string,
  sinceMs: number,
): { total: number; fresh: number; capped: boolean } {
  let total = 0;
  let fresh = 0;
  let visited = 0;
  let capped = false;
  const stack = [dir];
  while (stack.length > 0 && visited < MAX_WALK_ENTRIES) {
    const cur = stack.pop()!;
    let entries: string[];
    try {
      entries = readdirSync(cur);
    } catch {
      continue;
    }
    for (const name of entries) {
      if (++visited > MAX_WALK_ENTRIES) {
        capped = true;
        break;
      }
      const full = join(cur, name);
      let st;
      try {
        st = statSync(full);
      } catch {
        continue;
      }
      if (st.isDirectory()) {
        stack.push(full);
      } else if (st.isFile()) {
        total += 1;
        // 2 s slack: FAT/NTFS mtime granularity + clock skew on the run start.
        if (st.mtimeMs >= sinceMs - 2000) fresh += 1;
      }
    }
  }
  if (stack.length > 0) capped = true;
  return { total, fresh, capped };
}

/** True when `outDir/resourceDatabase.rdb` exists and was written at or after `sinceMs`. */
function resourceDbFresh(outDir: string, sinceMs: number): boolean {
  try {
    const st = statSync(join(outDir, "resourceDatabase.rdb"));
    return st.isFile() && st.mtimeMs >= sinceMs - 2000;
  } catch {
    return false;
  }
}

/**
 * Artefact check for finishRun: at least one file written during the run, or the guaranteed
 * build output `resourceDatabase.rdb` written this run (A046: a large out_dir can exhaust the
 * bounded walk before it reaches a fresh file).
 */
export function buildDataArtefactCheck(outDir: string, startedAtMs: number): ArtefactCheckResult {
  const { total, fresh, capped } = countOutputFiles(outDir, startedAtMs);
  const rdbFresh = resourceDbFresh(outDir, startedAtMs);
  const ok = fresh > 0 || rdbFresh;
  const parts = [
    `${fresh} file${fresh === 1 ? "" : "s"} written this run, ${total} total under ${outDir}`,
  ];
  if (rdbFresh) parts.push("resourceDatabase.rdb was written this run");
  if (capped) parts.push(`the folder walk stopped at ${MAX_WALK_ENTRIES} entries`);
  return { ok, detail: parts.join("; ") };
}

export interface BuildDataParams {
  gproj_path: string;
  out_dir: string;
  platform: BuildPlatform;
  timeout_seconds: number;
  launcher_nudge: boolean;
  /**
   * Limit the build to one folder or file (`-filterPath`); the whole project when absent.
   * A relative path is read against the .gproj's folder, not the server's cwd.
   */
  filter_path?: string;
  /** `-includeTypes`: only these file types (extensions). */
  include_types?: string[];
  /** `-excludeTypes`: leave these file types out. */
  exclude_types?: string[];
  /** `-filterTags`: a Build Tags expression. */
  filter_tags?: string;
  /** `-metaFiles`: copy `.meta` files into the built data. */
  meta_files?: boolean;
  /** `-loadBuiltData`: load each built resource and log its errors. */
  load_built_data?: boolean;
  /**
   * Internal, not a tool input: out_dir values allowed beyond the project and
   * artifacts folders (A141). mod build passes its own default output folder.
   */
  allowed_out_dirs?: string[];
}

/** The options as the report names them, or "" when none is set. Pure. */
export function optionsLine(o: BuildDataOptions): string {
  const parts: string[] = [];
  if (o.includeTypes?.length) parts.push(`-includeTypes ${o.includeTypes.join(",")}`);
  if (o.excludeTypes?.length) parts.push(`-excludeTypes ${o.excludeTypes.join(",")}`);
  if (o.filterTags !== undefined) parts.push(`-filterTags "${o.filterTags}"`);
  if (o.metaFiles) parts.push("-metaFiles");
  if (o.loadBuiltData) parts.push("-loadBuiltData");
  return parts.join(" ");
}

/** The -buildData options of `params`, checked; or the refusal text. Pure. */
export function buildDataOptionsOf(
  params: Pick<
    BuildDataParams,
    "include_types" | "exclude_types" | "filter_tags" | "meta_files" | "load_built_data"
  >,
): { options: BuildDataOptions } | { error: string } {
  const options: BuildDataOptions = {};
  if (params.include_types !== undefined) {
    const r = normalizeTypeList("include_types", params.include_types);
    if ("error" in r) return r;
    options.includeTypes = r.value;
  }
  if (params.exclude_types !== undefined) {
    const r = normalizeTypeList("exclude_types", params.exclude_types);
    if ("error" in r) return r;
    options.excludeTypes = r.value;
  }
  if (options.includeTypes && options.excludeTypes) {
    const both = options.includeTypes.filter((t) => options.excludeTypes!.includes(t));
    if (both.length)
      return { error: `include_types and exclude_types both name ${both.join(", ")}` };
  }
  if (params.filter_tags !== undefined) {
    const e = filterTagsError(params.filter_tags);
    if (e) return { error: e };
    options.filterTags = params.filter_tags;
  }
  if (params.meta_files === true) options.metaFiles = true;
  if (params.load_built_data === true) options.loadBuiltData = true;
  return { options };
}

export interface BuildDataOutcome {
  text: string;
  isError: boolean;
}

/**
 * The build itself — shared by the synchronous `run` action and the
 * JobStore-backed `start` action. Never throws: every failure is a
 * `{ isError:true }` outcome so the job status stays "done" with a
 * readable report rather than "failed" with a bare message.
 */
export async function executeBuildData(
  params: BuildDataParams,
  config: Config,
  log: (line: string) => void = () => {},
): Promise<BuildDataOutcome> {
  const { gproj_path, out_dir, platform, timeout_seconds, launcher_nudge, filter_path } = params;
  try {
    const opt = buildDataOptionsOf(params);
    if ("error" in opt) return { text: opt.error, isError: true };
    const options = opt.options;
    // Audit-fix L3 B1: flag-smuggle guard MUST run on raw user input,
    // BEFORE resolve() prepends cwd and masks the leading dash.
    for (const p of filter_path === undefined
      ? [gproj_path, out_dir]
      : [gproj_path, out_dir, filter_path]) {
      if (p.startsWith("-") || p.includes("\0") || p.includes('"')) {
        return {
          text: `Path may not start with '-' or contain NULL bytes or double quotes: ${p}`,
          isError: true,
        };
      }
    }
    const gprojFull = resolve(gproj_path);
    const outFull = resolve(out_dir);
    const filterFull =
      filter_path === undefined ? undefined : resolve(dirname(gprojFull), filter_path);
    if (!existsSync(gprojFull)) {
      return { text: `.gproj not found: ${gprojFull}`, isError: true };
    }
    // Post-resolve defense-in-depth (rare but possible if path includes
    // dot-traversal that resolves into a leading dash).
    const resolved =
      filterFull === undefined ? [gprojFull, outFull] : [gprojFull, outFull, filterFull];
    for (const p of resolved) {
      if (p.startsWith("-")) {
        return { text: `Path may not start with '-': ${p}`, isError: true };
      }
    }
    // A141: contain out_dir before anything creates it (every caller).
    const outRefusal = outDirRefusalFor(params);
    if (outRefusal) return { text: outRefusal, isError: true };
    try {
      mkdirSync(outFull, { recursive: true });
    } catch (e) {
      return {
        text: `Cannot create out_dir ${outFull}: ${e instanceof Error ? e.message : String(e)}`,
        isError: true,
      };
    }

    // Warn-only dependency pre-flight (see wb-validate-scripts.ts for
    // the rationale).
    let depCheck: WbDepsCheck | null = null;
    let depCheckError: string | undefined;
    try {
      depCheck = checkWorkbenchVisibleDeps(gprojFull, config);
    } catch (e) {
      depCheckError = e instanceof Error ? e.message : String(e);
    }

    const blocker = headlessSpawnBlocker(undefined, config);
    if (blocker) return { text: blocker, isError: true };

    const args = buildBuildDataArgs(
      platform,
      outFull,
      gprojFull,
      filterFull,
      options,
      gprojAddonId(gprojFull) ?? undefined,
    );
    const logsRoot = config.logsPath;
    const tracker = new WorkbenchLaunchTracker(logsRoot, snapshotSessionDirs(logsRoot));
    if (launcher_nudge) {
      tracker.watchdog = new LaunchWatchdog({
        readConsoleLog: tracker.readConsoleLog,
        nudge: nudgeEnfusionLauncher,
        inspectWindows: inspectProcessWindows,
      });
    }
    const startedAt = Date.now();
    log(`spawn: ${args.join(" ")}`);
    const result = await runWorkbench({
      workbenchPath: config.workbenchPath,
      gamePath: config.gamePath,
      args,
      timeoutMs: timeout_seconds * 1000,
      pollSignal: { intervalMs: 2000, check: tracker.check },
    });
    log(
      `exit: code=${result.exitCode ?? "(killed)"} timedOut=${result.timedOut} ${(result.durationMs / 1000).toFixed(1)}s`,
    );

    const consoleTail = tailLines(tracker.readConsoleLog(), 15);

    if (
      result.earlySignal === "stuck:launcher-picker" ||
      result.earlySignal === "stuck:missing-deps"
    ) {
      return {
        text: buildStuckReport(result.earlySignal, {
          toolLabel: "wb_build_data",
          gprojPath: gprojFull,
          durationMs: result.durationMs,
          sessionDir: tracker.sessionDir,
          logsRoot,
          watchdog: tracker.watchdog!,
          consoleTail,
          depCheck,
          depCheckError,
        }),
        isError: true,
      };
    }

    const outcome = finishRun(result, () => buildDataArtefactCheck(outFull, startedAt));
    const artefacts = countOutputFiles(outFull, startedAt);

    const lines: string[] = [];
    lines.push(`## wb_build_data: ${platform} → ${outFull}`);
    lines.push("");
    lines.push(`Source: ${gprojFull}`);
    if (filterFull !== undefined) lines.push(`Filter: ${filterFull} (-filterPath)`);
    const optionText = optionsLine(options);
    if (optionText) {
      lines.push(
        `Options: ${optionText} (measured to run and exit 0 on 1.9.0.42, P-W2-23; check the out_dir contents against them)`,
      );
    }
    if (options.excludeTypes?.length) {
      lines.push(
        "Note: -excludeTypes is not shown to filter: on 1.9.0.42 '-excludeTypes ent' still built the .ent (P-W2-23).",
      );
    }
    lines.push(
      "Note: argv is the form 1.9.0.42 reads (-wbModule=ResourceManager -builddata <platform> <outDir> <addon ID>); the verified evidence is the fresh file in out_dir, not the exit code.",
    );
    lines.push(
      `Exit code: ${result.exitCode ?? "(killed)"}${result.timedOut ? " — TIMEOUT (process tree killed)" : ""}`,
    );
    lines.push(`Duration: ${(result.durationMs / 1000).toFixed(1)}s`);
    lines.push(
      `Output files: ${artefacts.fresh} written this run (${artefacts.total} total under out_dir)` +
        (artefacts.capped ? ` — walk stopped at ${MAX_WALK_ENTRIES} entries` : ""),
    );
    if (tracker.watchdog?.nudgeOutcome?.enterPosted) {
      lines.push(
        "ℹ️ Launcher project picker was auto-confirmed (launcher window restored, Enter posted on the preselected Open).",
      );
    }
    const preflightNote = buildPreflightNote(depCheck);
    if (preflightNote && tracker.watchdog?.cliParamsSeen) {
      lines.push(preflightNote);
    }
    if (tracker.sessionDir) {
      lines.push(`Log session: ${tracker.sessionDir}`);
    }
    lines.push("");
    if (outcome.ok) {
      lines.push("✅ Build complete — output verified in out_dir.");
    } else if (outcome.status === "no-artefacts") {
      lines.push(`❌ Build reported ${outcome.reason}. Tail follows.`);
    } else if (outcome.status === "timeout") {
      lines.push(
        `❌ ${outcome.reason}. Large project? Re-run with a bigger timeout_seconds, or use action:"start" + action:"poll" to run it as a background job.`,
      );
    } else {
      lines.push(`❌ Build failed (${outcome.reason}). Tail follows.`);
    }
    lines.push("");
    if (result.timedOut) {
      lines.push(
        ...buildTimeoutDiagnostics({
          watchdog: tracker.watchdog,
          consoleTail,
          depCheck,
          depCheckError,
        }),
      );
      lines.push("");
    } else if (!outcome.ok && consoleTail.trim().length > 0) {
      lines.push("### console.log tail");
      lines.push("```");
      lines.push(consoleTail);
      lines.push("```");
      lines.push("");
    }
    lines.push("### Last 40 lines (stdout)");
    lines.push("```");
    lines.push(tailLines(result.stdout, 40));
    lines.push("```");
    if (result.stderr.trim().length > 0) {
      lines.push("");
      lines.push("### Last 15 lines (stderr)");
      lines.push("```");
      lines.push(tailLines(result.stderr, 15));
      lines.push("```");
    }
    return { text: lines.join("\n"), isError: !outcome.ok };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return { text: `Error running buildData: ${msg}`, isError: true };
  }
}

/** Format a JobStore snapshot for the `poll` action. */
export function formatBuildJobStatus(
  jobId: string,
  info: ReturnType<JobStore["status"]>,
): BuildDataOutcome {
  if (!info) {
    return {
      text: `Unknown job_id ${jobId} — it was never started, already evicted (store keeps the last 50), or the server restarted (jobs are in-memory).`,
      isError: true,
    };
  }
  const elapsedMs = info.startedAt === null ? 0 : (info.completedAt ?? Date.now()) - info.startedAt;
  const head =
    `## wb_build_data job ${info.id}\n\n` +
    `Status: ${info.status}\n` +
    `Elapsed: ${(elapsedMs / 1000).toFixed(1)}s\n`;
  if (info.status === "queued" || info.status === "running") {
    const logTail = info.logs.slice(-10).join("\n");
    return {
      text:
        head +
        `\nStill ${info.status} — poll again with action:"poll", job_id:"${info.id}".` +
        (logTail ? `\n\n### Job log\n\`\`\`\n${logTail}\n\`\`\`` : ""),
      isError: false,
    };
  }
  if (info.status === "failed") {
    return { text: head + `\n❌ Job failed: ${info.error ?? "(no message)"}`, isError: true };
  }
  if (info.status === "cancelled") {
    return { text: head + "\nJob was cancelled.", isError: true };
  }
  const outcome = info.result as BuildDataOutcome | undefined;
  if (!outcome) {
    return { text: head + "\n❌ Job finished without a report.", isError: true };
  }
  return { text: head + "\n" + outcome.text, isError: outcome.isError };
}

/** Module-level store: jobs are in-memory and die with the server. */
const buildJobs = new JobStore();

/** Test seam — returns the store backing `action:"start"`/`"poll"`. */
export function getBuildJobStore(): JobStore {
  return buildJobs;
}

export function registerWbBuildData(server: McpServer, config: Config): void {
  server.registerTool(
    "wb_build_data",
    {
      description:
        "Build packed .pak data for a project: -wbModule=ResourceManager -builddata <platform> <outDir> <addon ID> (lower-case module switch, positional values; measured on 1.9.0.42, P-W2-23).\n" +
        "Mutating: spawns its own Workbench, refused while one runs; writes out_dir; success needs a fresh file there.",
      inputSchema: {
        action: z
          .enum(["run", "start", "poll"])
          .default("run")
          .describe(
            "`run` (default): build and report. `start`: background job, returns its job_id. `poll`: a job's status.",
          ),
        job_id: z
          .string()
          .optional()
          .describe("Job id from `start`; required for `poll`"),
        gproj_path: z
          .string()
          .optional()
          .describe("Path to the .gproj (absolute or repo-relative). Required for `run`/`start`."),
        out_dir: z
          .string()
          .optional()
          .describe(
            "Output directory (created if missing), inside the .gproj's folder or under the artifacts folder. Required for `run`/`start`.",
          ),
        platform: z.enum(BUILD_PLATFORMS).default("PC").describe("Target platform for pak output"),
        timeout_seconds: z
          .number()
          .min(10)
          .max(1800)
          .default(DEFAULT_BUILD_TIMEOUT_S)
          .describe(
            `Wall-clock timeout in seconds (10-1800, default ${DEFAULT_BUILD_TIMEOUT_S}). Raise it for big builds, or use action:"start".`,
          ),
        launcher_nudge: z
          .boolean()
          .default(true)
          .describe(
            "Auto-confirm the launcher's project picker (Windows only)",
          ),
        filter_path: z
          .string()
          .optional()
          .describe(
            "Build only this folder or file (relative to the .gproj).",
          ),
        include_types: z
          .array(z.string())
          .optional()
          .describe('-includeTypes: only these file types, e.g. ["edds","xob"]. Filtered on 1.9.0.42.'),
        exclude_types: z
          .array(z.string())
          .optional()
          .describe("-excludeTypes: file types to leave out. Effect not shown: on 1.9.0.42 ent still built the .ent."),
        filter_tags: z
          .string()
          .optional()
          .describe("-filterTags: a Build Tags expression of tags, & | ! and (). Filtered on 1.9.0.42."),
        meta_files: z
          .boolean()
          .optional()
          .describe("-metaFiles: copy .meta files into the built data. Worked on 1.9.0.42."),
        load_built_data: z
          .boolean()
          .optional()
          .describe("-loadBuiltData: load each built resource and log its errors. Ran on 1.9.0.42, no effect seen."),
      },
    },
    async ({
      action,
      job_id,
      gproj_path,
      out_dir,
      platform,
      timeout_seconds,
      launcher_nudge,
      filter_path,
      include_types,
      exclude_types,
      filter_tags,
      meta_files,
      load_built_data,
    }) => {
      const wrap = (o: BuildDataOutcome) => ({
        content: [{ type: "text" as const, text: o.text }],
        ...(o.isError ? { isError: true as const } : {}),
      });

      if (action === "poll") {
        if (!job_id) {
          return wrap({ text: 'action:"poll" requires job_id', isError: true });
        }
        return wrap(formatBuildJobStatus(job_id, buildJobs.status(job_id)));
      }

      if (!gproj_path || !out_dir) {
        return wrap({
          text: `action:"${action}" requires gproj_path and out_dir`,
          isError: true,
        });
      }
      const params: BuildDataParams = {
        gproj_path,
        out_dir,
        platform,
        timeout_seconds,
        launcher_nudge,
        ...(filter_path !== undefined && { filter_path }),
        ...(include_types !== undefined && { include_types }),
        ...(exclude_types !== undefined && { exclude_types }),
        ...(filter_tags !== undefined && { filter_tags }),
        ...(meta_files !== undefined && { meta_files }),
        ...(load_built_data !== undefined && { load_built_data }),
      };
      // Refuse a bad option at once, not only when a background job reaches it.
      const opt = buildDataOptionsOf(params);
      if ("error" in opt) return wrap({ text: opt.error, isError: true });
      // A141: refuse at once too, not only when a background job reaches
      // executeBuildData's own check.
      const outRefusal = outDirRefusalFor(params);
      if (outRefusal) return wrap({ text: outRefusal, isError: true });

      if (action === "start") {
        const id = buildJobs.spawn<BuildDataOutcome>(
          (ctx) => executeBuildData(params, config, ctx.log),
          "build-data",
        );
        return wrap({
          text:
            "## wb_build_data job started\n\n" +
            `job_id: ${id}\n` +
            `Platform: ${platform}\nSource: ${resolve(gproj_path)}\nOut dir: ${resolve(out_dir)}\n` +
            `Timeout: ${timeout_seconds}s (process tree killed when exceeded)\n\n` +
            `Poll with action:"poll", job_id:"${id}". Jobs are in-memory and do not survive a server restart.`,
          isError: false,
        });
      }

      return wrap(await executeBuildData(params, config));
    },
  );
}
