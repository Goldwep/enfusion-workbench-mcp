// Cluster 11 follow-up (A248): recovery leaves another live process's in_progress journal alone.
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import { atomicCommit, recoverFromJournal } from "../../src/refactor/byte-edit.js";

let tmp: string;
beforeEach(() => {
  tmp = mkdtempSync(join(tmpdir(), "i11-"));
});
afterEach(() => {
  rmSync(tmp, { recursive: true, force: true });
});

/** A torn commit: target holds the staged bytes, .bak the original. */
function tornJournal(extra: Record<string, unknown>): { target: string; jf: string } {
  const proj = join(tmp, "proj");
  mkdirSync(join(proj, ".emcp", "journals"), { recursive: true });
  const target = join(proj, "a.txt");
  writeFileSync(target, "NEW");
  writeFileSync(`${target}.bak`, "OLD");
  writeFileSync(`${target}.tmp.j1`, "NEW");
  const jf = join(proj, ".emcp", "journals", ".atomic-commit.j1.json");
  writeFileSync(
    jf,
    JSON.stringify({
      id: "j1",
      status: "in_progress",
      targets: [{ path: target, bak: `${target}.bak`, tmp: `${target}.tmp.j1`, bytes_before: 3, bytes_after: 3 }],
      ...extra,
    }),
  );
  return { target, jf };
}

function deadPid(): number {
  const r = spawnSync(process.execPath, ["-e", ""]);
  return r.pid as number;
}

describe("A248: in-flight journals of another process", () => {
  it("leaves a journal whose writer is another live process", () => {
    const { target, jf } = tornJournal({ pid: process.ppid, started_at: Date.now() - 60_000 });
    const r = recoverFromJournal(join(tmp, "proj"));
    expect(r.recovered).toBe(0);
    expect(r.errors.join("\n")).toMatch(/still running/);
    expect(readFileSync(target, "utf-8")).toBe("NEW");
    expect(existsSync(jf)).toBe(true);
  });

  it("leaves a fresh journal of a dead process, recovers an old one", () => {
    const pid = deadPid();
    const fresh = tornJournal({ pid, started_at: Date.now() });
    let r = recoverFromJournal(join(tmp, "proj"));
    expect(r.errors.join("\n")).toMatch(/started less than/);
    expect(readFileSync(fresh.target, "utf-8")).toBe("NEW");

    rmSync(join(tmp, "proj"), { recursive: true, force: true });
    const old = tornJournal({ pid, started_at: Date.now() - 60_000 });
    r = recoverFromJournal(join(tmp, "proj"));
    expect(r.recovered).toBe(1);
    expect(readFileSync(old.target, "utf-8")).toBe("OLD");
    expect(existsSync(old.jf)).toBe(false);
  });

  it("recovers a journal without a pid (older builds) and one carrying this process's pid", () => {
    let t = tornJournal({});
    expect(recoverFromJournal(join(tmp, "proj")).recovered).toBe(1);
    expect(readFileSync(t.target, "utf-8")).toBe("OLD");

    rmSync(join(tmp, "proj"), { recursive: true, force: true });
    t = tornJournal({ pid: process.pid, started_at: Date.now() });
    expect(recoverFromJournal(join(tmp, "proj")).recovered).toBe(1);
    expect(readFileSync(t.target, "utf-8")).toBe("OLD");
  });

  it("atomicCommit writes pid and started_at into the journal", () => {
    const proj = join(tmp, "proj");
    mkdirSync(join(proj, ".emcp"), { recursive: true });
    const a = join(proj, "a.txt");
    writeFileSync(a, "A1");
    // The journal is deleted on success; capture the record as it is serialised.
    const seen: Record<string, unknown>[] = [];
    const orig = JSON.stringify;
    const spy = vi.spyOn(JSON, "stringify").mockImplementation(((v: unknown, ...rest: unknown[]) => {
      if (v && typeof v === "object" && (v as { status?: unknown }).status === "in_progress") {
        seen.push(v as Record<string, unknown>);
      }
      return (orig as (...a: unknown[]) => string)(v, ...rest);
    }) as typeof JSON.stringify);
    try {
      atomicCommit([{ filePath: a, newContent: "A2" }], { force: true });
    } finally {
      spy.mockRestore();
    }
    expect(readFileSync(a, "utf-8")).toBe("A2");
    expect(seen).toHaveLength(1);
    expect(seen[0].pid).toBe(process.pid);
    expect(typeof seen[0].started_at).toBe("number");
    expect(readdirSync(join(proj, ".emcp", "journals")).filter((n) => n.endsWith(".json"))).toEqual([]);
  });
});
