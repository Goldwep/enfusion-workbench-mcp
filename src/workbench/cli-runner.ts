/**
 * Workbench CLI runner — shared spawn-and-capture helper for L3-7 wb-*
 * tools (wb_validate_scripts / wb_cli_run / wb_build_data).
 *
 * Spawns ArmaReforgerWorkbenchSteamDiag.exe with curated args; never
 * uses `shell:true`. Per security audit (SEC-004), path-style args are
 * rejected when they start with `-` so an LLM can't smuggle flags.
 *
 * Enfusion arg gotcha: the engine re-tokenizes the raw Windows command
 * line itself and only honors quotes around a standalone value token.
 * Pass path values as their own argv entry (`"-gproj", path` — Node then
 * quotes just the value) — never as a single `-flag=<path>` token, which
 * Node must whole-token-quote and the engine truncates at the first
 * space (live-verified 2026-08-20 with a flag that is not a Workbench
 * parameter: the value under `Documents\My Games\...` arrived cut at `My`).
 *
 * Refused switches (DEC-047 L7, plan 5.7): `runWorkbench` rejects an argv
 * that carries one of {@link REFUSED_SWITCHES} before anything is spawned.
 *
 * Timeouts (review 2026-09 H11): the default wall-clock budget is 100 s
 * so a call fits inside a typical MCP client window; tools expose
 * `timeout_seconds` for genuinely long builds, and `wb_build_data` also
 * offers `action:"start"` / `"poll"` (JobStore-backed) for runs that
 * should outlive one call. On timeout the WHOLE process tree is killed
 * (taskkill /T /F on win32) before the runner resolves, so no invisible
 * second Workbench outlives the call.
 */

import { spawn, spawnSync, execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, isAbsolute, join, win32 } from "node:path";
import { findGameAcrossSteamLibraries, steamRootOf } from "../utils/steam.js";
import { logger } from "../utils/logger.js";
import { checkLease, leaseBlocker, resolveLeasePath } from "./lease.js";
import { LEASE_SESSION } from "./client.js";
import type { Config } from "../config.js";

const WORKBENCH_EXE = "ArmaReforgerWorkbenchSteamDiag.exe";

/** Default wall-clock budget — fits a typical MCP client window (H11). */
export const DEFAULT_TIMEOUT_MS = 100 * 1000;
/** Grace period after a kill before we stop waiting for `close`. */
const KILL_GRACE_MS = 10 * 1000;

export interface RunResult {
  exitCode: number | null;
  signal: NodeJS.Signals | null;
  stdout: string;
  stderr: string;
  durationMs: number;
  /** True if the wall-clock timeout fired and we killed the process. */
  timedOut: boolean;
  /**
   * Non-null when `pollSignal.check` reported completion and we killed the
   * process early — holds whatever string `check` returned.
   */
  earlySignal: string | null;
}

export interface RunOptions {
  /**
   * Workbench install root. Used to resolve `ArmaReforgerWorkbenchSteamDiag.exe`
   * if `exePath` isn't set explicitly.
   */
  workbenchPath: string;
  /** Override the resolved exe path. Rarely needed. */
  exePath?: string;
  /** Curated argv. Each entry is passed as-is to spawn (no shell). */
  args: string[];
  /**
   * Working directory. Defaults to {@link resolveHeadlessCwd}: the GAME
   * install dir when it can be found (so `./addons/data` — the base-game
   * addon 58D0FB3206B6F859 — resolves), else workbenchPath/Workbench.
   */
  cwd?: string;
  /** Game install dir hint for the default cwd (config.gamePath). */
  gamePath?: string;
  /** Wall-clock timeout in ms. Default {@link DEFAULT_TIMEOUT_MS} (100 s). */
  timeoutMs?: number;
  /**
   * Process-tree killer used on timeout / early-signal. Defaults to
   * {@link killProcessTree}; injectable for tests.
   */
  killTree?: (pid: number) => Promise<void>;
  /** Cap stdout/stderr each at this many bytes. Default 1 MB. */
  maxOutputBytes?: number;
  /**
   * Optional early-completion probe for Workbench invocations that do their
   * work at startup and then idle in the GUI instead of exiting (e.g.
   * `-validate`, which never terminates on its own). `check` runs every
   * `intervalMs` (default 2000 ms) and receives the spawned pid; the first
   * non-null return kills the child and resolves the run with `earlySignal`
   * set to that value. `check` may be async (e.g. to probe the process's
   * windows) — ticks never overlap: while one invocation is in flight,
   * subsequent ticks are skipped.
   */
  pollSignal?: {
    intervalMs?: number;
    check: (ctx: { pid?: number }) => string | null | Promise<string | null>;
  };
}

const DEFAULT_MAX_OUTPUT_BYTES = 1 * 1024 * 1024;

/**
 * Injectable parts of {@link windowsShortPath}: the platform, a file-exists probe and the one
 * cmd.exe line it runs (a fake in tests).
 */
export interface ShortPathDeps {
  platform?: NodeJS.Platform;
  exists?: (path: string) => boolean;
  /** Runs `cmd.exe /d /s /c "<line>"` verbatim and returns stdout. */
  cmd?: (line: string) => string;
}

/** A function that answers a path's 8.3 short form, or null when there is none. */
export type ShortPathFn = (path: string) => string | null;

// windowsVerbatimArguments: Node's own quoting turns the inner quotes into \\" which cmd.exe
// does not read (checked on Windows 11 2026-12-01: only the verbatim form answers the short name).
const defaultCmd = (line: string): string => {
  const r = spawnSync("cmd.exe", ["/d", "/s", "/c", `"${line}"`], {
    encoding: "utf-8",
    windowsHide: true,
    windowsVerbatimArguments: true,
    timeout: 10_000,
  });
  if (r.error || r.status !== 0) throw r.error ?? new Error(`cmd.exe exited ${r.status}`);
  return r.stdout;
};

/**
 * The 8.3 short form of an existing absolute Windows path, by `cmd /c for %I in ("<path>") do
 * @echo %~sI` (no new dependency). Null when the platform is not win32, the path is relative,
 * has a character cmd.exe would act on inside the line (`"` `%` `^` `&` `|` `<` `>` `!`, a
 * control character), does not exist, the command fails, or the volume has no short names (the
 * answer still holds white space or equals the input). Injectable for tests.
 */
export function windowsShortPath(path: string, deps: ShortPathDeps = {}): string | null {
  const platform = deps.platform ?? process.platform;
  if (platform !== "win32") return null;
  // A drive letter or UNC root only: a root-relative "\dir" would be given the current drive.
  if (!/^(?:[A-Za-z]:[\\/]|\\\\(?![?.]))/.test(path) || /[\u0000-\u001f"%^&|<>!]/.test(path)) return null;
  const exists = deps.exists ?? existsSync;
  if (!exists(path)) return null;
  let out: string;
  try {
    out = (deps.cmd ?? defaultCmd)(`for %I in ("${path}") do @echo %~sI`);
  } catch {
    return null;
  }
  const short = out
    .split(/\r?\n/)
    .map((l) => l.trim())
    .find((l) => l.length > 0);
  if (!short || /\s/.test(short) || short === path || !win32.isAbsolute(short)) return null;
  // cmd.exe writes the OEM code page, read here as UTF-8: a garbled name would not exist.
  if (!exists(short)) return null;
  return short;
}

/**
 * A `-key=<path>` token value the engine will not cut: the engine splits the raw command line at
 * the first space of such a token and reads the rest as further switches (header). A value with
 * no white space passes unchanged; an absolute Windows path with white space is replaced by its
 * 8.3 short form (`from` names the original); anything else with white space answers null, the
 * caller's refusal. NUL and double quotes always answer null.
 */
export function spaceFreeArgValue(
  value: string,
  shortPath: ShortPathFn = (p) => windowsShortPath(p),
): { value: string; from?: string } | null {
  if (value.includes("\0") || value.includes('"')) return null;
  if (!/\s/.test(value)) return { value };
  // Only an absolute path has a short form: a relative value or free text is never handed over.
  if (!win32.isAbsolute(value) && !isAbsolute(value)) return null;
  const short = shortPath(value);
  return short && !/\s/.test(short) ? { value: short, from: value } : null;
}

/**
 * Build the win32 `taskkill` argv for a process tree. Pure — exported for
 * tests. The pid is validated as a positive safe integer so nothing
 * flag-shaped can ride in; the argv is passed to spawn without a shell.
 */
/**
 * Image name of the Workbench executable, used to detect an already-running
 * instance before a headless spawn.
 */
export const WORKBENCH_IMAGE = "ArmaReforgerWorkbenchSteamDiag.exe";

type ExecFn = (file: string, args: string[]) => string;
const defaultExec: ExecFn = (f, a) => execFileSync(f, a, { encoding: "utf-8", windowsHide: true });

/**
 * PIDs of running Workbench instances (win32 via `tasklist`, argv array, no
 * shell). Empty elsewhere; `null` when the process table could not be read
 * (tasklist missing from PATH, access denied). Injectable for tests.
 */
export function probeWorkbenchPids(exec: ExecFn = defaultExec): number[] | null {
  if (process.platform !== "win32") return [];
  try {
    const out = exec("tasklist", ["/FI", `IMAGENAME eq ${WORKBENCH_IMAGE}`, "/FO", "CSV", "/NH"]);
    const pids: number[] = [];
    for (const line of out.split(/\r?\n/)) {
      const m = /^"[^"]+","(\d+)"/.exec(line.trim());
      if (m) pids.push(Number(m[1]));
    }
    return pids;
  } catch {
    return null;
  }
}

/**
 * PIDs of running Workbench instances. Empty elsewhere or on error (use
 * {@link probeWorkbenchPids} to tell an unreadable process table apart).
 */
export function runningWorkbenchPids(exec: ExecFn = defaultExec): number[] {
  return probeWorkbenchPids(exec) ?? [];
}

/**
 * Headless Workbench runs (buildData / validate / cli) MUST NOT start while a
 * Workbench instance is already running: the Steam launcher stub forwards the
 * new arguments to the existing instance, which drops the live NET API
 * session and re-opens the launcher picker (live-observed 2026-09-03 — the
 * open editor session was lost and a different recent project was opened).
 * Returns a user-facing refusal message, or null when it is safe to spawn.
 * `pids === null` (process table unreadable) refuses: an unknown process
 * table is not "no Workbench running".
 */
export function headlessSpawnBlocker(
  pids: number[] | null = probeWorkbenchPids(),
  config?: Pick<Config, "leasePath">,
): string | null {
  // Plan 5.1: no headless launch while another session holds the Workbench lease.
  if (config) {
    // A stale lease (expired heartbeat, no running Workbench) blocks nobody.
    const who = leaseBlocker(checkLease(resolveLeasePath(config)), LEASE_SESSION);
    if (who !== null) {
      return (
        "Refusing to start a headless Workbench run: the Workbench lease is held by another " +
        `session (${who}). Wait for that session to end or ask the owner.`
      );
    }
  }
  if (pids === null) {
    return (
      "Refusing to start a headless Workbench run: could not read the process table " +
      `(tasklist failed), so it is unknown whether ${WORKBENCH_IMAGE} is already running. ` +
      "Steam's single-instance launcher would forward the arguments to an open Workbench. " +
      "Check that tasklist runs, close any open Workbench, then retry."
    );
  }
  if (pids.length === 0) return null;
  return (
    `Refusing to start a headless Workbench run: ${WORKBENCH_IMAGE} is already running ` +
    `(pid ${pids.join(", ")}). Steam's single-instance launcher would forward the arguments ` +
    "to the open Workbench, dropping the live session and re-opening the project picker. " +
    "Close Workbench by hand first (no tool closes it), then retry."
  );
}

/**
 * Working directory for a headless Workbench spawn. Same rule as the GUI
 * launch in client.ts: the engine resolves the base-game data addon
 * (58D0FB3206B6F859) via `./addons` relative to CWD, so a mod that depends on
 * the base game only loads when CWD is the GAME install — not the Tools.
 * Live 2026-09-03: a build spawned from the Workbench dir stalled at engine
 * creation on the Missing Addon modal. Order: gamePath (if it has addons/)
 * → Steam-library scan → the historical Workbench dir.
 */
export function resolveHeadlessCwd(workbenchPath: string, gamePath?: string): string {
  if (gamePath && existsSync(join(gamePath, "addons"))) return gamePath;
  const scanned = findGameAcrossSteamLibraries("Arma Reforger", [steamRootOf(workbenchPath)]);
  if (scanned) return scanned;
  return dirname(resolveWorkbenchExe(workbenchPath));
}

/**
 * Path of the Workbench exe under `workbenchPath`, which may be the Tools
 * root or its Workbench subdirectory (same candidates as the GUI launcher,
 * client.ts findWorkbenchExe). Returns the first existing candidate, else
 * the Tools-root form `<workbenchPath>/Workbench/<exe>`.
 */
export function resolveWorkbenchExe(workbenchPath: string): string {
  const sub = join(workbenchPath, "Workbench", WORKBENCH_EXE);
  if (existsSync(sub)) return sub;
  const root = join(workbenchPath, WORKBENCH_EXE);
  if (existsSync(root)) return root;
  return sub;
}

export function buildTaskkillArgv(pid: number): string[] {
  if (!Number.isSafeInteger(pid) || pid <= 0) {
    throw new Error(`Refusing to taskkill invalid pid ${String(pid)}`);
  }
  return ["/PID", String(pid), "/T", "/F"];
}

/**
 * Kill `pid` and every descendant. On win32 this runs
 * `taskkill /PID <pid> /T /F` (argv array, no shell) — `child.kill()`
 * alone only signals the launcher stub and leaves the real Workbench
 * process running. Elsewhere it falls back to SIGKILL on the pid.
 * Never throws; failures are logged at debug.
 */
export function killProcessTree(pid: number): Promise<void> {
  return new Promise<void>((resolve) => {
    let argv: string[];
    try {
      argv = buildTaskkillArgv(pid);
    } catch (e) {
      logger.debug(`[wb-cli] ${e instanceof Error ? e.message : String(e)}`);
      resolve();
      return;
    }
    if (process.platform !== "win32") {
      try {
        process.kill(pid, "SIGKILL");
      } catch (e) {
        logger.debug(`[wb-cli] kill ${pid} failed: ${e}`);
      }
      resolve();
      return;
    }
    try {
      const tk = spawn("taskkill", argv, { shell: false, stdio: "ignore", windowsHide: true });
      tk.on("error", (e) => {
        logger.debug(`[wb-cli] taskkill spawn failed: ${e.message}`);
        resolve();
      });
      tk.on("close", () => resolve());
    } catch (e) {
      logger.debug(`[wb-cli] taskkill threw: ${e}`);
      resolve();
    }
  });
}

/**
 * Switches no tool of this server passes to Workbench, lower case and without
 * the dash (so this file holds no switch literal): `wbprojectpath` is not a
 * Workbench parameter (KD-001, DEC-047 L7); `clearsettings` wipes the user's
 * registry settings. `scriptauthorizeall` left this list on 2026-11-06: every
 * launch carries it (the 2.0 release standard, `SCRIPT_AUTHORIZE_ALL` in client.ts).
 */
export const REFUSED_SWITCHES: readonly string[] = ["wbprojectpath", "clearsettings"];

/** Throws when an argv entry is a refused switch, in any letter case and with or without `=value`. */
export function assertNoRefusedSwitches(args: readonly string[]): void {
  for (const a of args) {
    const m = /^--?([A-Za-z][A-Za-z0-9]*)(=.*)?$/.exec(a);
    if (m && REFUSED_SWITCHES.includes(m[1].toLowerCase())) {
      throw new Error(`Refusing to pass '${a}' to Workbench: switch is on the refused list`);
    }
  }
}

/**
 * Validate that no positional argument looks like a smuggled flag.
 * Args starting with `-` are only allowed when explicitly listed in
 * `knownFlagPrefixes` (curated allow-list per tool).
 *
 * Each tool calls this with its own allow-list; the runner doesn't
 * know what flags are valid for which command.
 */
export function validateArgs(args: string[], knownFlagPrefixes: string[]): void {
  for (const a of args) {
    if (!a.startsWith("-")) continue;
    const allowed = knownFlagPrefixes.some((prefix) => a === prefix || a.startsWith(`${prefix}=`));
    if (!allowed) {
      throw new Error(
        `Refusing to pass unknown flag-shaped arg '${a}' to Workbench — only curated flags allowed`,
      );
    }
  }
}

/**
 * Run the Workbench binary with the supplied args. Captures stdout +
 * stderr (bounded), reports exit code, and applies a wall-clock timeout.
 */
export function runWorkbench(opts: RunOptions): Promise<RunResult> {
  try {
    assertNoRefusedSwitches(opts.args);
  } catch (e) {
    return Promise.reject(e);
  }
  const exePath = opts.exePath ?? resolveWorkbenchExe(opts.workbenchPath);
  if (!existsSync(exePath)) {
    return Promise.reject(
      new Error(
        `Workbench exe not found at ${exePath}. Set ENFUSION_WORKBENCH_PATH or install Arma Reforger Tools.`,
      ),
    );
  }

  const timeoutMs = opts.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const maxOutputBytes = opts.maxOutputBytes ?? DEFAULT_MAX_OUTPUT_BYTES;
  const cwd = opts.cwd ?? resolveHeadlessCwd(opts.workbenchPath, opts.gamePath);
  const killTree = opts.killTree ?? killProcessTree;
  const startedAt = Date.now();

  return new Promise<RunResult>((resolve, reject) => {
    let stdout = "";
    let stderr = "";
    let stdoutOverflow = false;
    let stderrOverflow = false;
    let timedOut = false;
    let earlySignal: string | null = null;
    let settled = false;
    let closed = false;
    let closeInfo: { code: number | null; signal: NodeJS.Signals | null } = {
      code: null,
      signal: null,
    };
    let signalTimer: NodeJS.Timeout | undefined;
    let graceTimer: NodeJS.Timeout | undefined;

    logger.debug(`[wb-cli] spawn ${exePath} ${opts.args.join(" ")}`);
    const child = spawn(exePath, opts.args, { cwd, shell: false });

    const finish = (): void => {
      if (settled) return;
      settled = true;
      clearTimeout(killTimer);
      if (signalTimer) clearInterval(signalTimer);
      if (graceTimer) clearTimeout(graceTimer);
      if (stdoutOverflow) stdout += `\n[truncated — exceeded ${maxOutputBytes} bytes]`;
      if (stderrOverflow) stderr += `\n[truncated — exceeded ${maxOutputBytes} bytes]`;
      resolve({
        exitCode: closeInfo.code,
        signal: closeInfo.signal,
        stdout,
        stderr,
        durationMs: Date.now() - startedAt,
        timedOut,
        earlySignal,
      });
    };

    /**
     * Kill the whole tree, then wait for `close` (bounded by the grace
     * period) so the caller never resolves while a Workbench survives.
     */
    const killAndFinish = (why: string): void => {
      if (signalTimer) clearInterval(signalTimer);
      const pid = child.pid;
      const treeKill = typeof pid === "number" ? killTree(pid) : Promise.resolve();
      treeKill
        .catch((e) => logger.debug(`[wb-cli] ${why} tree-kill failed: ${e}`))
        .then(() => {
          try {
            child.kill("SIGKILL");
          } catch (e) {
            logger.debug(`[wb-cli] ${why} kill failed: ${e}`);
          }
          if (closed) {
            finish();
            return;
          }
          graceTimer = setTimeout(() => {
            logger.debug(`[wb-cli] ${why}: no close within ${KILL_GRACE_MS} ms after kill`);
            finish();
          }, KILL_GRACE_MS);
        });
    };

    const killTimer = setTimeout(() => {
      timedOut = true;
      killAndFinish("timeout");
    }, timeoutMs);

    if (opts.pollSignal) {
      const { check, intervalMs } = opts.pollSignal;
      let checking = false;
      signalTimer = setInterval(() => {
        if (checking || earlySignal !== null) return;
        checking = true;
        Promise.resolve()
          .then(() => check({ pid: child.pid }))
          .catch((e) => {
            logger.debug(`[wb-cli] pollSignal check threw: ${e}`);
            return null;
          })
          .then((verdict) => {
            checking = false;
            if (verdict === null || verdict === undefined || earlySignal !== null) return;
            earlySignal = verdict;
            killAndFinish("early-signal");
          });
      }, intervalMs ?? 2000);
    }

    child.stdout.on("data", (chunk: Buffer) => {
      if (stdout.length < maxOutputBytes) {
        const remaining = maxOutputBytes - stdout.length;
        stdout +=
          chunk.length <= remaining
            ? chunk.toString("utf-8")
            : chunk.subarray(0, remaining).toString("utf-8");
        if (chunk.length > remaining) stdoutOverflow = true;
      }
    });
    child.stderr.on("data", (chunk: Buffer) => {
      if (stderr.length < maxOutputBytes) {
        const remaining = maxOutputBytes - stderr.length;
        stderr +=
          chunk.length <= remaining
            ? chunk.toString("utf-8")
            : chunk.subarray(0, remaining).toString("utf-8");
        if (chunk.length > remaining) stderrOverflow = true;
      }
    });

    child.on("error", (err: Error) => {
      if (settled) return;
      settled = true;
      clearTimeout(killTimer);
      if (signalTimer) clearInterval(signalTimer);
      if (graceTimer) clearTimeout(graceTimer);
      reject(err);
    });

    child.on("close", (code: number | null, signal: NodeJS.Signals | null) => {
      closed = true;
      closeInfo = { code, signal };
      // A kill is in flight (timeout / early signal): killAndFinish
      // resolves once the tree-kill has completed — unless it already
      // reached its grace wait, in which case finish now.
      if (timedOut || earlySignal !== null) {
        if (graceTimer) {
          clearTimeout(graceTimer);
          finish();
        }
        return;
      }
      finish();
    });
  });
}

// ── Outcome derivation (review 2026-09 H10) ─────────────────────────────────

export type RunOutcomeStatus =
  | "ok"
  | "timeout"
  | "stuck"
  | "failed-verdict"
  | "nonzero-exit"
  | "no-artefacts";

export interface RunOutcome {
  /** True only when the run succeeded AND the artefact check passed. */
  ok: boolean;
  status: RunOutcomeStatus;
  /** Human-readable reason when `ok` is false; null otherwise. */
  reason: string | null;
}

export interface ArtefactCheckResult {
  ok: boolean;
  /** Short note surfaced in the report either way (e.g. file counts). */
  detail?: string;
}

/**
 * Derive success from the run's evidence rather than from process state.
 * Order of precedence: launcher-stuck signal → timeout → failed verdict →
 * non-zero / signal exit (only when no verdict was reached — a verdict
 * run is killed on purpose) → artefact check. `artefactCheck` runs only
 * when the process side looks fine; it should be cheap and must not throw
 * (a throw is reported as a failed check).
 */
export function finishRun(
  result: RunResult,
  artefactCheck?: () => ArtefactCheckResult,
): RunOutcome {
  const secs = (result.durationMs / 1000).toFixed(1);
  if (result.earlySignal !== null && result.earlySignal.startsWith("stuck:")) {
    return { ok: false, status: "stuck", reason: `launch blocked (${result.earlySignal})` };
  }
  if (result.timedOut && result.earlySignal === null) {
    return { ok: false, status: "timeout", reason: `TIMEOUT after ${secs}s — process tree killed` };
  }
  if (result.earlySignal === "failed") {
    return { ok: false, status: "failed-verdict", reason: "verdict: failed" };
  }
  if (result.earlySignal === null && result.exitCode !== 0) {
    const how =
      result.exitCode === null
        ? `killed by signal ${result.signal ?? "(unknown)"}`
        : `exit code ${result.exitCode}`;
    return { ok: false, status: "nonzero-exit", reason: how };
  }
  if (artefactCheck) {
    let check: ArtefactCheckResult;
    try {
      check = artefactCheck();
    } catch (e) {
      check = {
        ok: false,
        detail: `artefact check threw: ${e instanceof Error ? e.message : String(e)}`,
      };
    }
    if (!check.ok) {
      const exitNote = result.earlySignal
        ? `signal ${result.earlySignal}`
        : `exit ${result.exitCode ?? 0}`;
      return {
        ok: false,
        status: "no-artefacts",
        reason: `${exitNote} but no output produced${check.detail ? ` (${check.detail})` : ""}`,
      };
    }
  }
  return { ok: true, status: "ok", reason: null };
}

/**
 * Helper: extract the last N lines from a captured output buffer for
 * concise tool output. Trims trailing whitespace.
 */
export function tailLines(text: string, n: number): string {
  const lines = text.split(/\r?\n/);
  const tail = lines.slice(-n);
  return tail.join("\n").trimEnd();
}
