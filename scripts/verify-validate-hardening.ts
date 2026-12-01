/**
 * Live verification of the wb_validate_scripts launch hardening
 * (2026-08-31) against the real Workbench: dependency pre-flight, the
 * ValidateRunTracker + LaunchWatchdog wiring (exactly as the tool wires
 * them), and the script.log verdict path.
 *
 * On a project the launcher already knows, this proves the watchdog
 * stays quiet on a healthy run; on a project new to the launcher it
 * exercises the restore+Enter auto-confirm live.
 *
 * Usage: npx tsx scripts/verify-validate-hardening.ts --really <path-to-EMCP2_sandbox.gproj>
 * No default target: it refuses any project but the 2.0 sandbox, refuses while
 * another session holds the Workbench lease or the no-autolaunch marker exists,
 * and takes the install, project and logs paths from loadConfig() (ENFUSION_* env).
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
import { LaunchWatchdog } from "../src/workbench/launch-watchdog.js";
import {
  inspectProcessWindows,
  nudgeEnfusionLauncher,
} from "../src/workbench/launcher-nudge.js";
import { checkWorkbenchVisibleDeps, formatDepFindings } from "../src/workbench/wb-deps.js";
import {
  ValidateRunTracker,
  buildStuckReport,
  buildValidateArgs,
  snapshotSessionDirs,
} from "../src/tools/wb-validate-scripts.js";

const config = loadConfig();
const WORKBENCH_PATH = config.workbenchPath;
const LOGS_ROOT = config.logsPath;
const SANDBOX_GPROJ = "EMCP2_sandbox.gproj";
const gproj = process.argv.slice(2).find((a) => !a.startsWith("--"));

// Gate before the launch: this starts the real Workbench and can post Enter into the
// launcher, so it runs only when asked for, only on the 2.0 sandbox, only when no other
// session holds the Workbench lease and only when the no-autolaunch marker is absent.
if (!process.argv.includes("--really") || !gproj) {
  console.error(
    `usage: npx tsx scripts/verify-validate-hardening.ts --really <path-to-${SANDBOX_GPROJ}>` +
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
const blocker = leaseBlocker(checkLease(resolveLeasePath(config)), "verify-validate-hardening");
if (blocker) {
  console.error(`REFUSED: Workbench lease: ${blocker}`);
  process.exit(2);
}

const depPaths = {
  projectPath: config.projectPath,
  corePath: config.corePath,
  gamePath: config.gamePath,
  workshopPath: config.workshopPath,
};

console.log("=== dependency pre-flight ===");
const depCheck = checkWorkbenchVisibleDeps(gproj, depPaths);
console.log(formatDepFindings(depCheck).join("\n"));
if (!depCheck.allWbVisible) {
  console.log("(non-visible deps noted — the tool warns and proceeds; the watchdog handles a real block)");
}

console.log("\n=== spawn + watchdog ===");
const args = buildValidateArgs(gproj, "PC");
console.log(`argv: ${JSON.stringify(args)}`);

const tracker = new ValidateRunTracker(LOGS_ROOT, snapshotSessionDirs(LOGS_ROOT));
tracker.watchdog = new LaunchWatchdog({
  readConsoleLog: tracker.readConsoleLog,
  nudge: nudgeEnfusionLauncher,
  inspectWindows: inspectProcessWindows,
});

const result = await runWorkbench({
  workbenchPath: WORKBENCH_PATH,
  args,
  timeoutMs: 180_000,
  pollSignal: { intervalMs: 2000, check: tracker.check },
});

console.log(`earlySignal: ${result.earlySignal}`);
console.log(`timedOut: ${result.timedOut}  exitCode: ${result.exitCode}`);
console.log(`duration: ${(result.durationMs / 1000).toFixed(1)}s`);
console.log(`session: ${tracker.sessionDir}`);
console.log(`watchdog: cliParamsSeen=${tracker.watchdog.cliParamsSeen}`);
if (tracker.watchdog.nudgeOutcome) {
  console.log(`watchdog nudge: ${JSON.stringify(tracker.watchdog.nudgeOutcome)}`);
}

if (result.earlySignal === "stuck:launcher-picker" || result.earlySignal === "stuck:missing-deps") {
  console.log("\n=== stuck report (as the tool would emit) ===");
  console.log(
    buildStuckReport(result.earlySignal, {
      gprojPath: gproj,
      platform: "PC",
      durationMs: result.durationMs,
      sessionDir: tracker.sessionDir,
      logsRoot: LOGS_ROOT,
      watchdog: tracker.watchdog,
      consoleTail: tracker.readConsoleLog().split(/\r?\n/).slice(-15).join("\n"),
      depCheck,
    }),
  );
  process.exit(1);
}

if (!tracker.sessionDir) {
  console.error("FAIL: no new log session detected");
  process.exit(1);
}

const consoleLog = readFileSync(join(tracker.sessionDir, "console.log"), "utf-8");
const cliLine = consoleLog.split(/\r?\n/).find((l) => l.includes("CLI Params:"));
console.log(`engine echo: ${cliLine?.trim() ?? "(CLI Params line not found)"}`);

const verdictReached = result.earlySignal === "successful" || result.earlySignal === "failed";
console.log(
  verdictReached
    ? `PASS: verdict '${result.earlySignal}' reached${tracker.watchdog.nudgeOutcome?.enterPosted ? " (launcher picker auto-confirmed live!)" : " (no nudge needed)"}`
    : "FAIL: no verdict reached",
);
process.exit(verdictReached ? 0 : 1);
