/**
 * One-shot Windows PowerShell runner for the harness, in the same shape as
 * `src/workbench/launcher-nudge.ts`: the script travels as -EncodedCommand
 * (base64 UTF-16LE) so no command-line quoting is involved, and values the
 * caller supplies travel as environment variables, never interpolated into
 * the script text.
 *
 * Callers decide whether a real run is allowed (the live gate in cli.ts);
 * this module refuses outright on any platform other than win32.
 */

import { execFile } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export interface PowerShellResult {
  ok: boolean;
  stdout: string;
  stderr: string;
  /** Non-null when PowerShell could not run or exited non-zero. */
  error: string | null;
}

/** Full path of Windows PowerShell 5.1 when present, else the bare name. */
export function powershellExe(env: NodeJS.ProcessEnv = process.env): string {
  const sysRoot = env.SystemRoot ?? "C:\\Windows";
  const full = join(sysRoot, "System32", "WindowsPowerShell", "v1.0", "powershell.exe");
  return existsSync(full) ? full : "powershell.exe";
}

/** The argv PowerShell is started with for `script`. Exported for tests and dry runs. */
export function powershellArgs(script: string): string[] {
  const encoded = Buffer.from(script, "utf16le").toString("base64");
  return ["-NoProfile", "-NonInteractive", "-EncodedCommand", encoded];
}

/**
 * Prepended by `runPowerShell` to every script, the same line as
 * `src/gui/uia.ts` UTF8_OUTPUT_PRELUDE: without it PowerShell writes stdout in
 * the OEM code page while Node decodes UTF-8, so non-ASCII window titles and
 * names come back corrupted (audit A203). UTF-8 without a BOM.
 */
export const UTF8_OUTPUT_PRELUDE =
  "try { [Console]::OutputEncoding = New-Object System.Text.UTF8Encoding $false } catch {}";

/**
 * Longest script text sent as -EncodedCommand. Windows caps a command line at 32,767 characters and
 * base64 of UTF-16 takes 8 characters for every 3 of script, so a script past about 12,000 characters
 * fails to start with ENAMETOOLONG (seen live on 2026-12-01 once the prelude was added). Longer
 * scripts are written to a temp file and run by a short bootstrap that reads the file as a script
 * block: the same trust as -EncodedCommand, and no execution-policy change.
 */
export const MAX_ENCODED_SCRIPT_CHARS = 10_000;

/** Environment variable the bootstrap reads the script path from. */
export const SCRIPT_FILE_ENV = "ENFUSION_PS_SCRIPT_FILE";

/** The bootstrap run in place of a script that is too long for the command line. */
export const FILE_BOOTSTRAP =
  `. ([scriptblock]::Create([System.IO.File]::ReadAllText($env:${SCRIPT_FILE_ENV}, [System.Text.Encoding]::UTF8)))`;

/** Run `script` once. `env` entries are added to the child's environment. */
export function runPowerShell(
  script: string,
  opts: { timeoutMs?: number; env?: Record<string, string> } = {},
): Promise<PowerShellResult> {
  if (process.platform !== "win32") {
    return Promise.resolve({
      ok: false,
      stdout: "",
      stderr: "",
      error: "PowerShell steps are Windows-only",
    });
  }
  const full = `${UTF8_OUTPUT_PRELUDE}\n${script}`;
  let dir: string | null = null;
  let args: string[];
  const extraEnv: Record<string, string> = {};
  if (full.length <= MAX_ENCODED_SCRIPT_CHARS) {
    args = powershellArgs(full);
  } else {
    try {
      dir = mkdtempSync(join(tmpdir(), "emcp-ps-"));
      const file = join(dir, "script.ps1");
      writeFileSync(file, full, "utf-8");
      extraEnv[SCRIPT_FILE_ENV] = file;
    } catch {
      try {
        if (dir) rmSync(dir, { recursive: true, force: true });
      } catch {
        // a leftover temp folder holds no caller value
      }
      return Promise.resolve({
        ok: false,
        stdout: "",
        stderr: "",
        error: "could not write the script to the temp folder",
      });
    }
    args = powershellArgs(FILE_BOOTSTRAP);
  }
  // rmSync's force flag ignores only ENOENT: an EBUSY or EPERM here must not throw out of the
  // execFile callback, or the promise never settles and the exception ends the harness.
  const cleanup = (): void => {
    try {
      if (dir) rmSync(dir, { recursive: true, force: true });
    } catch {
      // a leftover temp script holds no caller value
    }
  };
  return new Promise((resolvePromise) => {
    execFile(
      powershellExe(),
      args,
      {
        timeout: opts.timeoutMs ?? 30_000,
        windowsHide: true,
        maxBuffer: 4 * 1024 * 1024,
        env: { ...process.env, ...(opts.env ?? {}), ...extraEnv },
      },
      (err, stdout, stderr) => {
        cleanup();
        resolvePromise({
          ok: !err,
          stdout: String(stdout),
          stderr: String(stderr),
          error: err ? err.message : null,
        });
      },
    );
  });
}

/** Last non-empty line of PowerShell output (where the scripts print their JSON). */
export function lastLine(text: string): string | null {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  return lines.length > 0 ? lines[lines.length - 1] : null;
}
