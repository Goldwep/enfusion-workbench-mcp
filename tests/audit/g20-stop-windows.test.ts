import { afterEach, describe, expect, it, vi } from "vitest";
import { mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const execCalls: { file: string; args: string[] }[] = [];
let execThrows = false;
vi.mock("node:child_process", async (orig) => {
  const real = (await orig()) as Record<string, unknown>;
  return {
    ...real,
    execFileSync: (file: string, args: string[]) => {
      execCalls.push({ file, args });
      if (execThrows) throw new Error("ERROR: can only be terminated forcefully");
      return Buffer.from("");
    },
  };
});

const { defaultStopDeps, stopServer } = await import("../../src/server-mgmt/stop.js");
const { writePidFile, PID_FILE_NAME, SERVER_IMAGE_NAME } = await import(
  "../../src/server-mgmt/launch.js"
);

const realPlatform = process.platform;
afterEach(() => {
  Object.defineProperty(process, "platform", { value: realPlatform });
  execCalls.length = 0;
  execThrows = false;
  vi.restoreAllMocks();
});

// A105: on win32, process.kill(pid, "SIGTERM") is TerminateProcess. The graceful
// step must be a close request (taskkill without /F), not a hard kill.
describe("A105 server_stop graceful step on Windows", () => {
  it("sends taskkill without /F instead of process.kill on win32", () => {
    Object.defineProperty(process, "platform", { value: "win32" });
    const kill = vi.spyOn(process, "kill").mockImplementation(() => true);
    expect(defaultStopDeps.sendSigterm(4242)).toBe(true);
    expect(kill).not.toHaveBeenCalled();
    expect(execCalls).toEqual([{ file: "taskkill", args: ["/PID", "4242", "/T"] }]);
  });

  it("reports a refused close request as false", () => {
    Object.defineProperty(process, "platform", { value: "win32" });
    execThrows = true;
    expect(defaultStopDeps.sendSigterm(4242)).toBe(false);
  });

  it("goes straight to the force-kill when the close request is refused", async () => {
    const dir = mkdtempSync(join(tmpdir(), "g20-stop-"));
    try {
      mkdirSync(dir, { recursive: true });
      const pidFile = join(dir, PID_FILE_NAME);
      writePidFile(pidFile, {
        pid: 777,
        started_at: "2026-01-01T00:00:00.000Z",
        server_config_path: join(dir, "server.json"),
        scenario_id: "{ABCD1234DEAD5678}Missions/M.conf",
        argv: ["-config", "server.json"],
      });
      let alive = true;
      const sleeps: number[] = [];
      const sigkill: number[] = [];
      const r = await stopServer({
        pidFilePath: pidFile,
        timeout_ms: 5000,
        deps: {
          isAlive: () => alive,
          imageName: () => SERVER_IMAGE_NAME,
          sendSigterm: () => false,
          sendSigkill: (pid) => {
            sigkill.push(pid);
            alive = false;
          },
          sleep: async (ms) => void sleeps.push(ms),
          now: () => sleeps.length * 250,
        },
      });
      expect(r.status).toBe("force_killed");
      expect(r.detail).toMatch(/refused/);
      expect(sigkill).toEqual([777]);
      // One reap pause only: no graceful-wait polling.
      expect(sleeps.length).toBe(1);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
