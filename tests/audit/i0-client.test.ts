/**
 * Cluster-0 follow-ups on WorkbenchClient: "no_world" mode mapping (A019),
 * the shared exe resolver (A009) and the GUI spawn guard on an unreadable
 * process table (A109).
 */
import { describe, it, expect, afterEach } from "vitest";
import { createServer } from "node:net";
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Config } from "../../src/config.js";
import { WorkbenchClient, WorkbenchError } from "../../src/workbench/client.js";

const EXE = "ArmaReforgerWorkbenchSteamDiag.exe";

type Priv = {
  extractMode: (r: unknown) => void;
  findWorkbenchExe: () => string | null;
};

async function closedPort(): Promise<number> {
  const server = createServer();
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", () => r()));
  const addr = server.address();
  const port = addr && typeof addr !== "string" ? addr.port : 0;
  await new Promise<void>((r) => server.close(() => r()));
  return port;
}

let tmp = "";
afterEach(() => {
  if (tmp) rmSync(tmp, { recursive: true, force: true });
  tmp = "";
});

describe("extractMode (A019)", () => {
  it("drops a cached edit/play mode to unknown on no_world", () => {
    const client = new WorkbenchClient("127.0.0.1", 1);
    const priv = client as unknown as Priv;
    priv.extractMode({ mode: "edit" });
    expect(client.state.mode).toBe("edit");
    priv.extractMode({ mode: "no_world" });
    expect(client.state.mode).toBe("unknown");
    priv.extractMode({ mode: "play" });
    expect(client.state.mode).toBe("play");
    priv.extractMode({ mode: "no_world" });
    expect(client.state.mode).toBe("unknown");
  });
});

describe("findWorkbenchExe uses the shared resolver (A009)", () => {
  it("finds the exe under Workbench/, then at the root, else null", () => {
    tmp = mkdtempSync(join(tmpdir(), "emcp-i0-"));
    const cfg = { workbenchPath: tmp } as unknown as Config;
    const priv = new WorkbenchClient("127.0.0.1", 1, cfg) as unknown as Priv;
    expect(priv.findWorkbenchExe()).toBeNull();
    writeFileSync(join(tmp, EXE), "");
    expect(priv.findWorkbenchExe()).toBe(join(tmp, EXE));
    mkdirSync(join(tmp, "Workbench"));
    writeFileSync(join(tmp, "Workbench", EXE), "");
    expect(priv.findWorkbenchExe()).toBe(join(tmp, "Workbench", EXE));
  });
});

describe("GUI spawn guard on an unreadable process table (A109)", () => {
  it("refuses with LAUNCH_FAILED and installs nothing when tasklist fails", async () => {
    tmp = mkdtempSync(join(tmpdir(), "emcp-i0-"));
    const addon = join(tmp, "addons", "ModA");
    mkdirSync(addon, { recursive: true });
    const gproj = join(addon, "ModA.gproj");
    writeFileSync(gproj, "GameProject {}");
    const config = {
      workbenchPath: join(tmp, "absent-tools"),
      projectPath: join(tmp, "addons"),
      gamePath: join(tmp, "absent-game"),
      leasePath: join(tmp, "state", "workbench.lease.json"),
      noAutolaunchPath: join(tmp, "state", "no-autolaunch"),
    } as unknown as Config;
    const client = new WorkbenchClient("127.0.0.1", await closedPort(), config);
    client.workbenchPids = () => null;

    const err = await client.ensureRunning(gproj).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(WorkbenchError);
    expect((err as WorkbenchError).code).toBe("LAUNCH_FAILED");
    expect((err as WorkbenchError).message).toMatch(/process table/);
    expect(existsSync(join(addon, "Scripts", "WorkbenchGame", "EnfusionMCP"))).toBe(false);
  });
});
