import { describe, it, expect, vi } from "vitest";
import { mkdtempSync, mkdirSync, writeFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

// Record the lease state a concurrent reader would see right after the file
// first appears on disk (exclusive create or hard-link publish).
const seenOnCreate: string[] = [];
vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<typeof import("node:fs")>();
  const state = (p: string): string => {
    try {
      JSON.parse(real.readFileSync(p, "utf-8"));
      return "valid";
    } catch {
      return "corrupt";
    }
  };
  return {
    ...real,
    openSync: (...args: Parameters<typeof real.openSync>) => {
      const fd = real.openSync(...args);
      if (args[1] === "wx" && String(args[0]).endsWith(".lease.json")) {
        seenOnCreate.push(state(String(args[0])));
      }
      return fd;
    },
    linkSync: (...args: Parameters<typeof real.linkSync>) => {
      real.linkSync(...args);
      if (String(args[1]).endsWith(".lease.json")) {
        seenOnCreate.push(state(String(args[1])));
      }
    },
  };
});

import {
  LEASE_STALE_MS,
  acquireLease,
  checkLease,
  readLease,
  releaseLease,
  type WorkbenchLease,
} from "../../src/workbench/lease.js";

function tmpLease(): string {
  return join(mkdtempSync(join(tmpdir(), "emcp-g40-")), "workbench.lease.json");
}

function writeRaw(path: string, lease: WorkbenchLease): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(lease), "utf-8");
}

const T0 = Date.parse("2026-11-01T12:00:00.000Z");
const DEAD_HOLDER = 999_991;

function lease(session: string, wb_pid: number | null, heartbeatAt = T0): WorkbenchLease {
  const iso = new Date(heartbeatAt).toISOString();
  return { session, purpose: "registered-server", started_at: iso, heartbeat_at: iso, wb_pid, project: null };
}

describe("A001: lease of a terminated registered server", () => {
  it("is stale at once when the holder process is gone and no Workbench is recorded", () => {
    const path = tmpLease();
    writeRaw(path, lease(`registered:${DEAD_HOLDER}-a1b2c3`, null));
    const deps = { now: () => T0 + 1000, isAlive: (pid: number) => pid !== DEAD_HOLDER };
    expect(checkLease(path, deps).state).toBe("stale");
    const taken = acquireLease(path, { session: "registered:1-ffffff", purpose: "registered-server" }, deps);
    expect(readLease(path)!.session).toBe(taken.session);
  });

  it("is orphaned, not taken, when the dead holder's Workbench still runs", () => {
    const path = tmpLease();
    writeRaw(path, lease(`registered:${DEAD_HOLDER}-a1b2c3`, 4242));
    const deps = {
      now: () => T0 + 1000,
      isAlive: (pid: number) => pid !== DEAD_HOLDER,
      imageName: () => "ArmaReforgerWorkbenchSteamDiag.exe",
    };
    expect(checkLease(path, deps).state).toBe("orphaned");
  });

  it("reports why the lease ended: holder exit with a fresh heartbeat, or an expired heartbeat", () => {
    const path = tmpLease();
    writeRaw(path, lease(`registered:${DEAD_HOLDER}-a1b2c3`, null));
    const fresh = checkLease(path, { now: () => T0 + 1000, isAlive: (pid: number) => pid !== DEAD_HOLDER });
    expect(fresh).toMatchObject({ state: "stale", cause: "holder_exited" });
    const old = checkLease(path, { now: () => T0 + LEASE_STALE_MS + 1000, isAlive: () => false });
    expect(old).toMatchObject({ state: "stale", cause: "heartbeat_expired" });
  });

  it("stays held while the holder process lives, and for session ids without a pid", () => {
    const path = tmpLease();
    writeRaw(path, lease("registered:4343-a1b2c3", null));
    expect(checkLease(path, { now: () => T0 + 1000, isAlive: () => true }).state).toBe("held");
    writeRaw(path, lease("v2-harness:S-C", null));
    expect(checkLease(path, { now: () => T0 + 1000, isAlive: () => false }).state).toBe("held");
  });
});

describe("A250/A006: recorded wb_pid reused by another process", () => {
  const expired = { now: () => T0 + LEASE_STALE_MS + 1000, isAlive: () => true };

  it("is stale when the live pid's image is not Workbench", () => {
    const path = tmpLease();
    writeRaw(path, lease("v2-harness:old", 4242));
    expect(checkLease(path, { ...expired, imageName: () => "notepad.exe" }).state).toBe("stale");
  });

  it("stays orphaned when the image is Workbench or cannot be read", () => {
    const path = tmpLease();
    writeRaw(path, lease("v2-harness:old", 4242));
    expect(
      checkLease(path, { ...expired, imageName: () => "ArmaReforgerWorkbenchSteamDiag.exe" }).state,
    ).toBe("orphaned");
    expect(checkLease(path, { ...expired, imageName: () => null }).state).toBe("orphaned");
  });

  it("release drops the lease when the recorded pid now belongs to another image", () => {
    const path = tmpLease();
    writeRaw(path, lease("me", 4242));
    expect(releaseLease(path, "me", { isAlive: () => true, imageName: () => "notepad.exe" })).toBe(true);
    expect(readLease(path)).toBeNull();
  });
});

describe("A254: exclusive create never exposes an empty lease file", () => {
  it("the file is complete the moment it appears, and no temporary file is left", () => {
    const path = tmpLease();
    seenOnCreate.length = 0;
    acquireLease(path, { session: "registered:1-abcdef", purpose: "registered-server" });
    expect(seenOnCreate.length).toBeGreaterThan(0);
    expect(seenOnCreate).not.toContain("corrupt");
    expect(readdirSync(dirname(path))).toEqual(["workbench.lease.json"]);
  });
});
