/**
 * Live verification for the wb_validate_scripts quoting + early-verdict fix
 * (2026-08-20). Drives the real runWorkbench/buildValidateArgs code path
 * against a .gproj whose path contains spaces, then reads the engine's
 * `CLI Params:` echo out of the new log session's console.log to prove the
 * full path survived tokenization, and reports the script.log verdict.
 *
 * Usage: npx tsx scripts/verify-validate-quoting.ts --really <path-to-EMCP2_sandbox.gproj>
 * No default target: it refuses any project but the 2.0 sandbox, refuses while
 * another session holds the Workbench lease or the no-autolaunch marker exists,
 * and takes the install and logs paths from loadConfig() (ENFUSION_* env).
 * Place the sandbox under a path with spaces to reproduce the quoting bug.
 */

import { existsSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { loadConfig } from "../src/config.js";
import { runWorkbench } from "../src/workbench/cli-runner.js";
import {
  checkLease,
  isNoAutolaunch,
  leaseBlocker,
  resolveLeasePath,
  resolveNoAutolaunchPath,
} from "../src/workbench/lease.js";
import {
  buildValidateArgs,
  findNewSessionDir,
  matchValidationVerdict,
  snapshotSessionDirs,
} from "../src/tools/wb-validate-scripts.js";

const config = loadConfig();
const WORKBENCH_PATH = config.workbenchPath;
const LOGS_ROOT = config.logsPath;
const SANDBOX_GPROJ = "EMCP2_sandbox.gproj";
const gproj = process.argv.slice(2).find((a) => !a.startsWith("--"));

// Gate before the launch: this starts the real Workbench, so it runs only when asked for,
// only on the 2.0 sandbox, only when no other session holds the Workbench lease and only
// when the no-autolaunch marker is absent.
if (!process.argv.includes("--really") || !gproj) {
  console.error(
    `usage: npx tsx scripts/verify-validate-quoting.ts --really <path-to-${SANDBOX_GPROJ}>` +
      " (launches Workbench)",
  );
  process.exit(2);
}
if (basename(gproj).toLowerCase() !== SANDBOX_GPROJ.toLowerCase()) {
  console.error(`REFUSED: target must be the 2.0 sandbox ${SANDBOX_GPROJ}, got ${gproj}`);
  process.exit(2);
}
if (!existsSync(gproj)) {
  console.error(`target .gproj not found: ${gproj}`);
  process.exit(1);
}
if (isNoAutolaunch(resolveNoAutolaunchPath(config))) {
  console.error(`REFUSED: no-autolaunch marker present at ${resolveNoAutolaunchPath(config)}`);
  process.exit(2);
}
const blocker = leaseBlocker(checkLease(resolveLeasePath(config)), "verify-validate-quoting");
if (blocker) {
  console.error(`REFUSED: Workbench lease: ${blocker}`);
  process.exit(2);
}
if (!gproj.includes(" ")) {
  console.warn("WARN: target path has no spaces — quoting bug would not reproduce anyway");
}

const args = buildValidateArgs(gproj, "PC");
console.log(`argv: ${JSON.stringify(args)}`);

const priorSessions = snapshotSessionDirs(LOGS_ROOT);
let sessionDir: string | null = null;

const result = await runWorkbench({
  workbenchPath: WORKBENCH_PATH,
  args,
  timeoutMs: 180_000,
  pollSignal: {
    intervalMs: 2000,
    check: () => {
      sessionDir ??= findNewSessionDir(LOGS_ROOT, priorSessions);
      if (!sessionDir) return null;
      const scriptLog = join(sessionDir, "script.log");
      if (!existsSync(scriptLog)) return null;
      return matchValidationVerdict(readFileSync(scriptLog, "utf-8"));
    },
  },
});

console.log(`earlySignal: ${result.earlySignal}`);
console.log(`timedOut: ${result.timedOut}  exitCode: ${result.exitCode}`);
console.log(`duration: ${(result.durationMs / 1000).toFixed(1)}s`);
console.log(`session: ${sessionDir}`);

if (!sessionDir) {
  console.error("FAIL: no new log session detected");
  process.exit(1);
}

const consoleLog = readFileSync(join(sessionDir, "console.log"), "utf-8");
const cliLine = consoleLog.split(/\r?\n/).find((l) => l.includes("CLI Params:"));
console.log(`engine echo: ${cliLine?.trim() ?? "(CLI Params line not found)"}`);

const pathParsedFully = cliLine?.includes(gproj) ?? false;
console.log(
  pathParsedFully
    ? "PASS: full spacey path survived engine tokenization"
    : "FAIL: engine echo does not contain the full gproj path",
);
if (!pathParsedFully || result.earlySignal === null) process.exit(1);
