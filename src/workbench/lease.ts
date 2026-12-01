/**
 * Machine-wide Workbench lease and no-autolaunch marker (2.0 plan, section 5.1).
 *
 * The lease is a small JSON file recording which MCP session is currently
 * driving Workbench:
 *
 *   %USERPROFILE%\.enfusion-mcp\workbench.lease.json   (ENFUSION_LEASE_PATH overrides)
 *   { session, purpose, started_at, heartbeat_at, wb_pid, project }
 *
 * Rules, as the plan states them:
 *   - Created exclusively; a second holder is refused.
 *   - Stale when the holding session has ended (heartbeat older than
 *     LEASE_STALE_MS, 15 minutes, or the holder is a `registered:<pid>-<nonce>`
 *     server whose process no longer exists) AND the recorded `wb_pid` is no
 *     longer a running Workbench (or was never recorded). A stale lease may be
 *     taken over.
 *   - Holding session ended but the recorded Workbench still running means the
 *     session ended mid-sitting. That lease is reported as "orphaned"
 *     and is never taken automatically; the owner decides what happens next.
 *   - A corrupt lease file is reported, never silently replaced.
 *
 * The no-autolaunch marker is a plain file:
 *   %USERPROFILE%\.enfusion-mcp\no-autolaunch          (ENFUSION_NO_AUTOLAUNCH_PATH overrides)
 * While it exists the registered server never auto-launches Workbench; an
 * explicit `wb_launch` with a project still works and still honours the lease.
 *
 * Both locations are overridable so a spawned test process can exercise the
 * guards against temporary files instead of the real ones.
 */

import {
  closeSync,
  existsSync,
  linkSync,
  mkdirSync,
  openSync,
  readFileSync,
  renameSync,
  rmdirSync,
  statSync,
  unlinkSync,
  writeFileSync,
  writeSync,
} from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { isProcessAlive, processImageName } from "../server-mgmt/launch.js";

// ── Constants ────────────────────────────────────────────────────────────────

/** Heartbeat age after which a lease counts as expired (plan 5.1: 15 minutes). */
export const LEASE_STALE_MS = 15 * 60_000;

/** Default lease file location. */
export const DEFAULT_LEASE_PATH = join(homedir(), ".enfusion-mcp", "workbench.lease.json");

/** Default no-autolaunch marker location. */
export const DEFAULT_NO_AUTOLAUNCH_PATH = join(homedir(), ".enfusion-mcp", "no-autolaunch");

// ── Types ────────────────────────────────────────────────────────────────────

export interface WorkbenchLease {
  /** Opaque holder id, e.g. "registered:<pid>" or "v2-harness:<session>". */
  session: string;
  /** Why the holder needs Workbench, e.g. "registered-server", "live-session S-C". */
  purpose: string;
  /** ISO 8601 time the lease was created. */
  started_at: string;
  /** ISO 8601 time of the last heartbeat. */
  heartbeat_at: string;
  /** Workbench process id once known, else null. */
  wb_pid: number | null;
  /** The .gproj the holder opened, else null. */
  project: string | null;
}

/**
 * Why a lease stopped being "held": its heartbeat expired, or its heartbeat
 * is still fresh but the registered server process that holds it has exited.
 */
export type LeaseEndCause = "heartbeat_expired" | "holder_exited";

export type LeaseCheck =
  | { state: "free" }
  | { state: "held"; lease: WorkbenchLease; path: string }
  | { state: "stale"; lease: WorkbenchLease; path: string; cause?: LeaseEndCause }
  | { state: "orphaned"; lease: WorkbenchLease; path: string; cause?: LeaseEndCause }
  | { state: "corrupt"; path: string; reason: string };

export interface LeaseDeps {
  /** Clock, injectable for tests. */
  now?: () => number;
  /** Process liveness probe, injectable for tests. */
  isAlive?: (pid: number) => boolean;
  /**
   * Image name of a live pid (null when unreadable), injectable for tests.
   * Defaults to the tasklist probe on win32 when `isAlive` is not injected;
   * an injected `isAlive` without `imageName` skips the image check.
   */
  imageName?: (pid: number) => string | null;
}

export interface AcquireLeaseOptions {
  session: string;
  purpose: string;
  wb_pid?: number | null;
  project?: string | null;
}

/**
 * Lease failures carry a code because callers branch on it: a held lease is
 * rendered as "wait or stop the other session", an orphaned one as "owner
 * decision needed", a corrupt one as "inspect the file".
 */
export class LeaseError extends Error {
  constructor(
    message: string,
    public readonly code: "LEASE_HELD" | "LEASE_ORPHANED" | "LEASE_CORRUPT" | "LEASE_NOT_OWNER",
    public readonly lease?: WorkbenchLease,
  ) {
    super(message);
    this.name = "LeaseError";
  }
}

// ── Paths ────────────────────────────────────────────────────────────────────

/** Lease path: explicit config value, then ENFUSION_LEASE_PATH, then the default. */
export function resolveLeasePath(config?: { leasePath?: string }): string {
  return config?.leasePath || process.env.ENFUSION_LEASE_PATH || DEFAULT_LEASE_PATH;
}

/** Marker path: explicit config value, then ENFUSION_NO_AUTOLAUNCH_PATH, then the default. */
export function resolveNoAutolaunchPath(config?: { noAutolaunchPath?: string }): string {
  return (
    config?.noAutolaunchPath ||
    process.env.ENFUSION_NO_AUTOLAUNCH_PATH ||
    DEFAULT_NO_AUTOLAUNCH_PATH
  );
}

/** True while the no-autolaunch marker file exists. */
export function isNoAutolaunch(markerPath: string): boolean {
  return existsSync(markerPath);
}

// ── Reading ──────────────────────────────────────────────────────────────────

function isLeaseShape(raw: unknown): raw is WorkbenchLease {
  if (!raw || typeof raw !== "object") return false;
  const r = raw as Record<string, unknown>;
  return (
    typeof r.session === "string" &&
    typeof r.purpose === "string" &&
    typeof r.started_at === "string" &&
    typeof r.heartbeat_at === "string" &&
    (r.wb_pid === null || typeof r.wb_pid === "number") &&
    (r.project === null || typeof r.project === "string")
  );
}

/**
 * Read the lease file. Returns null when absent. Throws LEASE_CORRUPT on
 * unparsable JSON or an unexpected shape.
 */
export function readLease(path: string): WorkbenchLease | null {
  if (!existsSync(path)) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(path, "utf-8"));
  } catch (e) {
    const detail = e instanceof Error ? e.message : String(e);
    throw new LeaseError(`Lease file ${path} is not valid JSON: ${detail}`, "LEASE_CORRUPT");
  }
  if (!isLeaseShape(raw)) {
    throw new LeaseError(
      `Lease file ${path} has an unexpected shape (expected { session, purpose, started_at, heartbeat_at, wb_pid, project })`,
      "LEASE_CORRUPT",
    );
  }
  return raw;
}

/** Classify the lease file at `path` by the plan's staleness rule. */
export function checkLease(path: string, deps: LeaseDeps = {}): LeaseCheck {
  let lease: WorkbenchLease | null;
  try {
    lease = readLease(path);
  } catch (e) {
    const reason = e instanceof Error ? e.message : String(e);
    return { state: "corrupt", path, reason };
  }
  if (!lease) return { state: "free" };

  const now = (deps.now ?? Date.now)();
  const heartbeat = Date.parse(lease.heartbeat_at);
  const expired = Number.isNaN(heartbeat) || now - heartbeat > LEASE_STALE_MS;
  // A registered server killed without running its exit handler (an MCP
  // client restart on Windows) leaves its lease behind; its holder pid is in
  // the session id, so a dead holder ends the lease without waiting out the
  // heartbeat.
  if (!expired && !holderGone(lease.session, deps)) return { state: "held", lease, path };
  const cause: LeaseEndCause = expired ? "heartbeat_expired" : "holder_exited";

  return workbenchRunning(lease.wb_pid, deps)
    ? { state: "orphaned", lease, path, cause }
    : { state: "stale", lease, path, cause };
}

/** Image names Workbench runs under start with this (case-insensitive). */
const WORKBENCH_IMAGE_PREFIX = "armareforgerworkbench";

/**
 * True when the recorded Workbench pid is alive and, where the image can be
 * checked, still a Workbench: PIDs are recycled, and an unrelated process
 * reusing the pid must not keep the lease orphaned. An unreadable image
 * (tasklist failed) counts as running, the conservative direction.
 */
function workbenchRunning(pid: number | null, deps: LeaseDeps): boolean {
  if (pid === null) return false;
  if (!(deps.isAlive ?? isProcessAlive)(pid)) return false;
  const imageName =
    deps.imageName ??
    (deps.isAlive === undefined && process.platform === "win32" ? processImageName : undefined);
  if (!imageName) return true;
  const image = imageName(pid);
  return image === null || image.toLowerCase().startsWith(WORKBENCH_IMAGE_PREFIX);
}

/**
 * True when `session` names a registered server (`registered:<pid>-<nonce>`,
 * the LEASE_SESSION shape) whose process no longer exists. Other session
 * shapes, and this process's own pid, are never judged gone.
 */
function holderGone(session: string, deps: LeaseDeps): boolean {
  const m = /^registered:(\d+)-[0-9a-f]+$/.exec(session);
  if (!m) return false;
  const pid = Number(m[1]);
  if (pid === process.pid) return false;
  return !(deps.isAlive ?? isProcessAlive)(pid);
}

/** One-line description of a lease for error messages and reports. */
export function describeLease(lease: WorkbenchLease): string {
  const pid = lease.wb_pid === null ? "no pid" : `pid ${lease.wb_pid}`;
  const project = lease.project ?? "no project";
  return `${lease.session} (${lease.purpose}; since ${lease.started_at}; heartbeat ${lease.heartbeat_at}; ${pid}; ${project})`;
}

/**
 * Why a lease check stops `session` from touching Workbench, or null when it
 * does not. Free, stale (expired heartbeat and no running Workbench: the plan
 * lets anyone take it over) and the session's own lease never block. A lease
 * held by another session, an orphaned one and a corrupt file do.
 */
export function leaseBlocker(check: LeaseCheck, session: string): string | null {
  switch (check.state) {
    case "free":
    case "stale":
      return null;
    case "corrupt":
      return `corrupt lease file: ${check.reason}`;
    case "orphaned":
      if (check.lease.session === session) return null;
      return (
        `${describeLease(check.lease)} — orphaned: the holding session ended (heartbeat expired or its server process exited) but the recorded ` +
        "Workbench process is still running, so the lease is not taken automatically"
      );
    default:
      return check.lease.session === session ? null : describeLease(check.lease);
  }
}

// ── Writing ──────────────────────────────────────────────────────────────────

function writeAtomic(path: string, lease: WorkbenchLease): void {
  mkdirSync(dirname(path), { recursive: true });
  const tmp = `${path}.${process.pid}.tmp`;
  writeFileSync(tmp, JSON.stringify(lease, null, 2) + "\n", "utf-8");
  renameSync(tmp, path);
}

/** A lock directory beside the lease file; `mkdir` is atomic on every platform. */
const LOCK_STALE_MS = 30_000;
const LOCK_WAIT_MS = 2_000;

/**
 * Run `fn` while holding `<path>.lock`. Serialises check-then-act sequences
 * (stale takeover, heartbeat, release) between processes on one machine. A
 * lock directory older than LOCK_STALE_MS is treated as abandoned.
 */
function withLock<T>(path: string, fn: () => T): T {
  const lockDir = `${path}.lock`;
  mkdirSync(dirname(path), { recursive: true });
  const deadline = Date.now() + LOCK_WAIT_MS;
  for (;;) {
    try {
      mkdirSync(lockDir);
      break;
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code !== "EEXIST") throw e;
      try {
        if (Date.now() - statSync(lockDir).mtimeMs > LOCK_STALE_MS) {
          rmdirSync(lockDir);
          continue;
        }
      } catch {
        /* lock vanished or is unreadable; retry */
      }
      if (Date.now() > deadline) {
        throw new LeaseError(
          `Could not take the lease lock ${lockDir} within ${LOCK_WAIT_MS} ms`,
          "LEASE_HELD",
        );
      }
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 25);
    }
  }
  try {
    return fn();
  } finally {
    try {
      rmdirSync(lockDir);
    } catch {
      /* already gone */
    }
  }
}

/**
 * Create the lease file only if none exists. The JSON is written to a
 * per-process temporary file first and published with a hard link, which
 * fails EEXIST atomically, so no reader ever sees an empty or half-written
 * lease file (an empty one reads as LEASE_CORRUPT). Filesystems without hard
 * links fall back to an exclusive create followed by the write.
 */
function createExclusive(path: string, lease: WorkbenchLease): boolean {
  mkdirSync(dirname(path), { recursive: true });
  const tmp = `${path}.${process.pid}.create.tmp`;
  writeFileSync(tmp, JSON.stringify(lease, null, 2) + "\n", "utf-8");
  try {
    linkSync(tmp, path);
    return true;
  } catch (e) {
    const code = (e as NodeJS.ErrnoException).code;
    if (code === "EEXIST") return false;
    if (code !== "EPERM" && code !== "ENOTSUP" && code !== "ENOSYS" && code !== "EXDEV") throw e;
  } finally {
    try {
      unlinkSync(tmp);
    } catch {
      /* already gone */
    }
  }
  let fd: number;
  try {
    fd = openSync(path, "wx");
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "EEXIST") return false;
    throw e;
  }
  try {
    writeSync(fd, JSON.stringify(lease, null, 2) + "\n");
  } finally {
    closeSync(fd);
  }
  return true;
}

/**
 * Take the lease for `session`.
 *
 *   free      → created exclusively
 *   stale     → replaced
 *   held by this session → heartbeat refreshed (re-entrant)
 *   held by another session → LEASE_HELD
 *   orphaned  → LEASE_ORPHANED (owner decision; never taken automatically)
 *   corrupt   → LEASE_CORRUPT
 */
export function acquireLease(
  path: string,
  opts: AcquireLeaseOptions,
  deps: LeaseDeps = {},
): WorkbenchLease {
  const now = (deps.now ?? Date.now)();
  const iso = new Date(now).toISOString();
  const fresh: WorkbenchLease = {
    session: opts.session,
    purpose: opts.purpose,
    started_at: iso,
    heartbeat_at: iso,
    wb_pid: opts.wb_pid ?? null,
    project: opts.project ?? null,
  };

  for (let attempt = 0; attempt < 2; attempt++) {
    const check = checkLease(path, deps);
    switch (check.state) {
      case "free":
        if (createExclusive(path, fresh)) return fresh;
        continue; // lost a race; re-check once
      case "stale": {
        // Re-check under the lock: the file may have been replaced since the
        // first read. Only a still-stale lease is removed.
        const taken = withLock(path, () => {
          if (checkLease(path, deps).state !== "stale") return false;
          try {
            unlinkSync(path);
          } catch (e) {
            if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
          }
          return createExclusive(path, fresh);
        });
        if (taken) return fresh;
        continue;
      }
      case "held":
        if (check.lease.session === opts.session) {
          const refreshed = { ...check.lease, heartbeat_at: iso };
          writeAtomic(path, refreshed);
          return refreshed;
        }
        throw new LeaseError(
          `Workbench lease is held by ${describeLease(check.lease)}. ` +
            "Wait for that session to finish or ask it to release the lease.",
          "LEASE_HELD",
          check.lease,
        );
      case "orphaned":
        throw new LeaseError(
          `Workbench lease ${path} belongs to a session that ended (heartbeat expired or its server process exited), but its Workbench ` +
            `(pid ${check.lease.wb_pid}) is still running: ${describeLease(check.lease)}. ` +
            "Not taking it automatically. The owner must decide whether that Workbench can be closed.",
          "LEASE_ORPHANED",
          check.lease,
        );
      case "corrupt":
        throw new LeaseError(check.reason, "LEASE_CORRUPT");
    }
  }
  throw new LeaseError(
    `Could not acquire Workbench lease at ${path} (lost two races)`,
    "LEASE_HELD",
  );
}

function readOwned(path: string, session: string): WorkbenchLease {
  const lease = readLease(path);
  if (!lease) {
    throw new LeaseError(`No Workbench lease exists at ${path}`, "LEASE_NOT_OWNER");
  }
  if (lease.session !== session) {
    throw new LeaseError(
      `Workbench lease at ${path} belongs to ${describeLease(lease)}, not to ${session}`,
      "LEASE_NOT_OWNER",
      lease,
    );
  }
  return lease;
}

/** Refresh `heartbeat_at`. Throws LEASE_NOT_OWNER unless `session` holds the lease. */
export function heartbeatLease(
  path: string,
  session: string,
  deps: LeaseDeps = {},
): WorkbenchLease {
  return withLock(path, () => {
    const lease = readOwned(path, session);
    const updated = { ...lease, heartbeat_at: new Date((deps.now ?? Date.now)()).toISOString() };
    writeAtomic(path, updated);
    return updated;
  });
}

/** Record the Workbench pid and/or project once known. Also refreshes the heartbeat. */
export function updateLease(
  path: string,
  session: string,
  patch: { wb_pid?: number | null; project?: string | null },
  deps: LeaseDeps = {},
): WorkbenchLease {
  return withLock(path, () => {
    const lease = readOwned(path, session);
    const updated: WorkbenchLease = {
      ...lease,
      wb_pid: patch.wb_pid === undefined ? lease.wb_pid : patch.wb_pid,
      project: patch.project === undefined ? lease.project : patch.project,
      heartbeat_at: new Date((deps.now ?? Date.now)()).toISOString(),
    };
    writeAtomic(path, updated);
    return updated;
  });
}

/**
 * Release the lease held by `session`. Returns false when no lease exists.
 * Throws LEASE_NOT_OWNER when another session holds it, and LEASE_ORPHANED
 * when the recorded Workbench process is still running: a lease is never
 * dropped while its Workbench lives, so the next session finds it (held or
 * orphaned) and asks the owner instead of adopting that Workbench. Pass
 * `force` only on the owner's explicit go.
 */
export function releaseLease(
  path: string,
  session: string,
  opts: { force?: boolean } & LeaseDeps = {},
): boolean {
  if (!existsSync(path)) return false;
  return withLock(path, () => {
    if (!existsSync(path)) return false;
    const lease = readOwned(path, session);
    if (!opts.force && workbenchRunning(lease.wb_pid, opts)) {
      throw new LeaseError(
        `Workbench (pid ${lease.wb_pid}) recorded in the lease is still running; the lease is kept ` +
          "until that Workbench has exited or the owner gives a go to drop it.",
        "LEASE_ORPHANED",
        lease,
      );
    }
    try {
      unlinkSync(path);
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === "ENOENT") return false;
      throw e;
    }
    return true;
  });
}
