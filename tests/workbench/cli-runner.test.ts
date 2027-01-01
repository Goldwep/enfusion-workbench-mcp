import { describe, it, expect } from "vitest";
import { tmpdir } from "node:os";
import { spawn } from "node:child_process";
import {
  DEFAULT_TIMEOUT_MS,
  REFUSED_SWITCHES,
  assertNoRefusedSwitches,
  buildTaskkillArgv,
  finishRun,
  killProcessTree,
  runWorkbench,
  runningWorkbenchPids,
  headlessSpawnBlocker,
  resolveHeadlessCwd,
  spaceFreeArgValue,
  windowsShortPath,
  type RunResult,
} from "../../src/workbench/cli-runner.js";
import { mkdtempSync, mkdirSync, rmSync, existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const IDLE_SCRIPT = "setInterval(() => {}, 1000)";

function result(over: Partial<RunResult>): RunResult {
  return {
    exitCode: 0,
    signal: null,
    stdout: "",
    stderr: "",
    durationMs: 1234,
    timedOut: false,
    earlySignal: null,
    ...over,
  };
}

describe("cli-runner: defaults (H11)", () => {
  it("default timeout fits inside a typical MCP client window", () => {
    expect(DEFAULT_TIMEOUT_MS).toBeLessThanOrEqual(110_000);
  });
});

describe("cli-runner: buildTaskkillArgv", () => {
  it("builds the /T /F tree-kill argv as an array (no shell string)", () => {
    expect(buildTaskkillArgv(4242)).toEqual(["/PID", "4242", "/T", "/F"]);
  });

  it("rejects anything that is not a positive safe integer", () => {
    expect(() => buildTaskkillArgv(0)).toThrow(/invalid pid/);
    expect(() => buildTaskkillArgv(-5)).toThrow(/invalid pid/);
    expect(() => buildTaskkillArgv(1.5)).toThrow(/invalid pid/);
    expect(() => buildTaskkillArgv(Number.NaN)).toThrow(/invalid pid/);
    expect(() => buildTaskkillArgv("12 /IM x" as unknown as number)).toThrow(/invalid pid/);
  });
});

describe("cli-runner: finishRun (H10)", () => {
  it("is ok on exit 0 with no artefact check", () => {
    expect(finishRun(result({}))).toEqual({ ok: true, status: "ok", reason: null });
  });

  it("flags a timeout without a verdict", () => {
    const o = finishRun(result({ timedOut: true, exitCode: null, signal: "SIGKILL" }));
    expect(o.ok).toBe(false);
    expect(o.status).toBe("timeout");
    expect(o.reason).toMatch(/TIMEOUT/);
  });

  it("flags a failed verdict even though the kill left exitCode null", () => {
    const o = finishRun(result({ earlySignal: "failed", exitCode: null, signal: "SIGKILL" }));
    expect(o.ok).toBe(false);
    expect(o.status).toBe("failed-verdict");
  });

  it("a successful verdict is ok despite the deliberate kill", () => {
    const o = finishRun(result({ earlySignal: "successful", exitCode: null, signal: "SIGKILL" }));
    expect(o.ok).toBe(true);
  });

  it("flags a non-zero exit", () => {
    const o = finishRun(result({ exitCode: 3 }));
    expect(o.status).toBe("nonzero-exit");
    expect(o.reason).toContain("exit code 3");
  });

  it("flags a signal death without timeout as non-zero exit", () => {
    const o = finishRun(result({ exitCode: null, signal: "SIGSEGV" }));
    expect(o.status).toBe("nonzero-exit");
    expect(o.reason).toContain("SIGSEGV");
  });

  it("flags launcher-stuck signals", () => {
    expect(finishRun(result({ earlySignal: "stuck:launcher-picker", exitCode: null })).status).toBe(
      "stuck",
    );
  });

  it("exit 0 but a failing artefact check is an error with the detail", () => {
    const o = finishRun(result({}), () => ({ ok: false, detail: "0 files written" }));
    expect(o.ok).toBe(false);
    expect(o.status).toBe("no-artefacts");
    expect(o.reason).toContain("exit 0 but no output produced");
    expect(o.reason).toContain("0 files written");
  });

  it("artefact check only runs when the process side looks fine", () => {
    let ran = false;
    const o = finishRun(result({ exitCode: 1 }), () => {
      ran = true;
      return { ok: true };
    });
    expect(ran).toBe(false);
    expect(o.status).toBe("nonzero-exit");
  });

  it("a throwing artefact check is reported, not propagated", () => {
    const o = finishRun(result({}), () => {
      throw new Error("EACCES");
    });
    expect(o.status).toBe("no-artefacts");
    expect(o.reason).toContain("EACCES");
  });
});

describe("cli-runner: timeout kills the process tree before resolving (H11)", () => {
  it("calls killTree with the integer pid, and resolves only after it completes", async () => {
    const killedPids: number[] = [];
    let killResolvedAt = 0;
    const res = await runWorkbench({
      workbenchPath: tmpdir(),
      exePath: process.execPath,
      cwd: process.cwd(),
      args: ["-e", IDLE_SCRIPT],
      timeoutMs: 500,
      killTree: async (pid) => {
        killedPids.push(pid);
        await new Promise((r) => setTimeout(r, 150));
        killResolvedAt = Date.now();
        try {
          process.kill(pid, "SIGKILL");
        } catch {
          /* already gone */
        }
      },
    });
    const resolvedAt = Date.now();
    expect(res.timedOut).toBe(true);
    expect(killedPids).toHaveLength(1);
    expect(Number.isSafeInteger(killedPids[0])).toBe(true);
    expect(killedPids[0]).toBeGreaterThan(0);
    expect(killResolvedAt).toBeGreaterThan(0);
    expect(resolvedAt).toBeGreaterThanOrEqual(killResolvedAt);
  }, 15_000);

  it("early-signal path also goes through killTree", async () => {
    const killedPids: number[] = [];
    const res = await runWorkbench({
      workbenchPath: tmpdir(),
      exePath: process.execPath,
      cwd: process.cwd(),
      args: ["-e", IDLE_SCRIPT],
      timeoutMs: 15_000,
      pollSignal: { intervalMs: 50, check: () => "successful" },
      killTree: async (pid) => {
        killedPids.push(pid);
      },
    });
    expect(res.earlySignal).toBe("successful");
    expect(res.timedOut).toBe(false);
    expect(killedPids).toHaveLength(1);
  }, 15_000);

  it("a normal exit never invokes killTree", async () => {
    let calls = 0;
    const res = await runWorkbench({
      workbenchPath: tmpdir(),
      exePath: process.execPath,
      cwd: process.cwd(),
      args: ["-e", "process.exit(0)"],
      timeoutMs: 15_000,
      killTree: async () => {
        calls += 1;
      },
    });
    expect(res.exitCode).toBe(0);
    expect(calls).toBe(0);
  });
});

describe("cli-runner: killProcessTree (real taskkill on win32)", () => {
  const alive = (pid: number): boolean => {
    try {
      process.kill(pid, 0);
      return true;
    } catch {
      return false;
    }
  };

  // Needs taskkill /T: off Windows killProcessTree kills only the given pid, so the grandchild lives on.
  it.runIf(process.platform === "win32")("kills a node parent AND its grandchild — the Workbench-behind-launcher shape", async () => {
    const parent = spawn(
      process.execPath,
      [
        "-e",
        'const {spawn}=require("node:child_process");const c=spawn(process.execPath,["-e","setInterval(()=>{},1000)"]);process.stdout.write(String(c.pid));setInterval(()=>{},1000)',
      ],
      { stdio: ["ignore", "pipe", "ignore"] },
    );
    const grand = await new Promise<number>((res, rej) => {
      const t = setTimeout(() => rej(new Error("no grandchild pid")), 10_000);
      parent.stdout.once("data", (d: Buffer) => {
        clearTimeout(t);
        res(parseInt(String(d).trim(), 10));
      });
    });
    expect(alive(parent.pid!)).toBe(true);
    expect(alive(grand)).toBe(true);
    await killProcessTree(parent.pid!);
    await new Promise((r) => setTimeout(r, 300));
    expect(alive(parent.pid!)).toBe(false);
    expect(alive(grand)).toBe(false);
  }, 20_000);

  it("wb_launch's stuck-launch branch kills the tree too, never the bare pid (live-client-09)", () => {
    const src = readFileSync(join(import.meta.dirname, "..", "..", "src", "workbench", "client.ts"), "utf8");
    const at = src.indexOf('stuck === "stuck:launcher-picker" || stuck === "stuck:missing-deps"');
    expect(at).toBeGreaterThan(0);
    const branch = src.slice(at, src.indexOf("buildStuckReport(", at));
    expect(branch).toContain("await killProcessTree(proc.pid)");
    expect(branch).not.toMatch(/process\.kill\(/);
  });
});

describe("resolveHeadlessCwd (game-dir cwd for headless spawns)", () => {
  it("prefers a gamePath that has an addons/ folder", () => {
    const game = mkdtempSync(join(tmpdir(), "emcp-game-"));
    mkdirSync(join(game, "addons"));
    try {
      expect(resolveHeadlessCwd(join(tmpdir(), "no-tools-here"), game)).toBe(game);
    } finally {
      rmSync(game, { recursive: true, force: true });
    }
  });

  it("ignores a gamePath without addons/ and never returns it", () => {
    const tools = mkdtempSync(join(tmpdir(), "emcp-tools-"));
    try {
      const bogusGame = join(tools, "nope");
      const cwd = resolveHeadlessCwd(tools, bogusGame);
      expect(cwd).not.toBe(bogusGame);
      // Either the Steam-library scan found a real install (dev box with the
      // game installed) or we fell back to the historical Workbench dir.
      const realGame = existsSync(join(cwd, "addons"));
      expect(realGame || cwd === join(tools, "Workbench")).toBe(true);
    } finally {
      rmSync(tools, { recursive: true, force: true });
    }
  });
});

describe("headless spawn guard (running Workbench instance)", () => {
  // Needs win32: off Windows the probe answers [] without calling the injected tasklist.
  it.runIf(process.platform === "win32")("parses tasklist CSV into pids", () => {
    const out = '"ArmaReforgerWorkbenchSteamDiag.exe","16992","Console","1","534,120 K"\r\n';
    expect(runningWorkbenchPids(() => out)).toEqual([16992]);
  });

  it("returns [] when tasklist reports no match or throws", () => {
    expect(
      runningWorkbenchPids(() => "INFO: No tasks are running which match the specified criteria."),
    ).toEqual([]);
    expect(
      runningWorkbenchPids(() => {
        throw new Error("nope");
      }),
    ).toEqual([]);
  });

  it("blocks with a clear message when an instance is running, null otherwise", () => {
    expect(headlessSpawnBlocker([])).toBeNull();
    const msg = headlessSpawnBlocker([16992]);
    expect(msg).toContain("already running");
    expect(msg).toContain("16992");
    expect(msg).toContain("Close Workbench");
  });
});

describe("refused switches (DEC-047 L7, plan 5.7)", () => {
  it("names exactly the phantom project switch and -clearSettings (-scriptAuthorizeAll is the 2.0 release standard, owner ruling 2026-11-06)", () => {
    expect([...REFUSED_SWITCHES]).toEqual(["wbprojectpath", "clearsettings"]);
  });

  it("refuses them in any letter case, with or without a value, and passes everything else", () => {
    for (const bad of [
      "-wbProjectPath",
      "-WBPROJECTPATH=x",
      "-clearSettings",
      "-CLEARSETTINGS=1",
    ]) {
      expect(() => assertNoRefusedSwitches(["-gproj", "p.gproj", bad]), bad).toThrow(/refused/);
    }
    for (const ok of ["-scriptAuthorizeAll", "--scriptauthorizeall"]) {
      expect(() => assertNoRefusedSwitches(["-gproj", "p.gproj", ok]), ok).not.toThrow();
    }
    expect(() =>
      assertNoRefusedSwitches(["-gproj", "clearSettings.gproj", "-validate=PC", "-exitAfterInit"]),
    ).not.toThrow();
  });

  it("runWorkbench rejects before spawning anything", async () => {
    await expect(
      runWorkbench({
        workbenchPath: tmpdir(),
        exePath: process.execPath,
        args: ["-clearSettings"],
      }),
    ).rejects.toThrow(/refused/);
  });
});

describe("cli-runner: 8.3 short form of a spaced path (-key=<path> tokens)", () => {
  const SPACED = "C:\\Users\\Some One\\Documents\\My Games\\Proj";
  const SHORT = "C:\\Users\\SOMEON~1\\DOCUME~1\\MYGAME~1\\Proj";
  const win = (over: Parameters<typeof windowsShortPath>[1] = {}) => ({
    platform: "win32" as const,
    exists: () => true,
    cmd: () => `${SHORT}\r\n`,
    ...over,
  });

  it("a spaced path with a short form maps to it, through one for-loop line in cmd.exe", () => {
    const lines: string[] = [];
    const out = windowsShortPath(
      SPACED,
      win({
        cmd: (l) => {
          lines.push(l);
          return `${SHORT}\r\n`;
        },
      }),
    );
    expect(out).toBe(SHORT);
    expect(lines).toEqual([`for %I in ("${SPACED}") do @echo %~sI`]);
    expect(spaceFreeArgValue(SPACED, (p) => windowsShortPath(p, win()))).toEqual({
      value: SHORT,
      from: SPACED,
    });
  });

  it("a spaced path without a short form stays refused (null): no 8.3 names, missing path, failed cmd, odd characters", () => {
    // 8.3 generation off: cmd answers the long path back.
    expect(windowsShortPath(SPACED, win({ cmd: () => `${SPACED}\r\n` }))).toBeNull();
    // A short form that still holds white space is no use.
    expect(windowsShortPath(SPACED, win({ cmd: () => "C:\\A B\\C\r\n" }))).toBeNull();
    expect(windowsShortPath(SPACED, win({ cmd: () => "" }))).toBeNull();
    expect(windowsShortPath(SPACED, win({ exists: () => false }))).toBeNull();
    // A short form that does not exist (cmd's OEM output read as UTF-8 came back garbled).
    expect(windowsShortPath(SPACED, win({ exists: (p) => p === SPACED }))).toBeNull();
    expect(
      windowsShortPath(SPACED, win({ exists: (p) => p === SPACED || p === SHORT })),
    ).toBe(SHORT);
    expect(
      windowsShortPath(
        SPACED,
        win({
          cmd: () => {
            throw new Error("cmd failed");
          },
        }),
      ),
    ).toBeNull();
    // Characters cmd.exe would act on inside the line never reach it.
    let called = 0;
    const count = win({
      cmd: () => {
        called++;
        return `${SHORT}\r\n`;
      },
    });
    for (const bad of [
      "C:\\a b\\%PATH%",
      "C:\\a b\\x&y",
      'C:\\a b\\"q',
      "C:\\a b\\x^y",
      "rel path\\x",
      "\\Program Files", // root-relative: would be given the current drive
      "C:Program Files", // drive-relative
      "\\\\?\\C:\\a b",
    ]) {
      expect(windowsShortPath(bad, count), bad).toBeNull();
    }
    expect(called).toBe(0);
    expect(spaceFreeArgValue(SPACED, () => null)).toBeNull();
  });

  it("a path without white space is unchanged and never asks for a short form", () => {
    let asked = 0;
    const ask = (): string | null => {
      asked++;
      return null;
    };
    expect(spaceFreeArgValue("C:\\Mods\\Proj", ask)).toEqual({ value: "C:\\Mods\\Proj" });
    expect(spaceFreeArgValue("tevrVariant", ask)).toEqual({ value: "tevrVariant" });
    expect(asked).toBe(0);
  });

  it("NUL and double quotes are refused whatever the short form says", () => {
    expect(spaceFreeArgValue('a"b', () => SHORT)).toBeNull();
    expect(spaceFreeArgValue("a\0b", () => SHORT)).toBeNull();
    // Free text or a relative value is never handed to the short-form lookup.
    expect(spaceFreeArgValue("x -clearSettings", () => SHORT)).toBeNull();
    expect(spaceFreeArgValue("rel dir\\x", () => SHORT)).toBeNull();
  });

  it("off Windows nothing is mapped: no cmd.exe, null, and a spaced value stays refused", () => {
    let called = 0;
    const linux = {
      platform: "linux" as const,
      exists: () => true,
      cmd: () => {
        called++;
        return SHORT;
      },
    };
    expect(windowsShortPath("/home/me/My Games/Proj", linux)).toBeNull();
    expect(windowsShortPath(SPACED, linux)).toBeNull();
    expect(called).toBe(0);
    expect(
      spaceFreeArgValue("/home/me/My Games/Proj", (p) => windowsShortPath(p, linux)),
    ).toBeNull();
    expect(spaceFreeArgValue("/home/me/Proj", (p) => windowsShortPath(p, linux))).toEqual({
      value: "/home/me/Proj",
    });
  });
});
