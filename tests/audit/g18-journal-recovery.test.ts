// Group 18 audit regressions: byte-edit journal recovery (A067, A246, A072),
// backup reporting (A071), and the refactor disk walk (A073, A076).
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { atomicCommit, recoverFromJournal, writeWithBackup } from "../../src/refactor/byte-edit.js";
import { isBackupSidecar, readTextFile, walkTextCandidates } from "../../src/refactor/text-walk.js";

let tmp: string;
beforeEach(() => {
  tmp = mkdtempSync(join(tmpdir(), "g18-"));
});
afterEach(() => {
  rmSync(tmp, { recursive: true, force: true });
});

function writeJournal(dir: string, id: string, record: unknown): string {
  mkdirSync(dir, { recursive: true });
  const f = join(dir, `.atomic-commit.${id}.json`);
  writeFileSync(f, JSON.stringify(record));
  return f;
}

describe("A067/A246: journal recovery refuses paths outside the swept root", () => {
  it("does not overwrite or delete files outside the project", () => {
    const proj = join(tmp, "proj");
    const outside = join(tmp, "outside");
    mkdirSync(proj, { recursive: true });
    mkdirSync(outside, { recursive: true });
    const payload = join(proj, "payload");
    writeFileSync(payload, "PAYLOAD");
    const victim = join(outside, "victim.txt");
    const del = join(outside, "del.txt");
    writeFileSync(victim, "ORIGINAL");
    writeFileSync(del, "KEEP");
    const jf = writeJournal(proj, "x", {
      id: "x",
      status: "in_progress",
      targets: [{ path: victim, bak: payload, tmp: del, bytes_before: 1, bytes_after: 1 }],
    });

    const r = recoverFromJournal(proj);
    expect(readFileSync(victim, "utf-8")).toBe("ORIGINAL");
    expect(existsSync(del)).toBe(true);
    expect(r.recovered).toBe(0);
    expect(r.errors.join("\n")).toMatch(/Refused journal/);
    expect(existsSync(jf)).toBe(true);
  });

  it("refuses a well-shaped journal whose target is outside the root", () => {
    const proj = join(tmp, "proj");
    const outside = join(tmp, "outside");
    mkdirSync(outside, { recursive: true });
    const victim = join(outside, "v.txt");
    writeFileSync(victim, "NEW");
    writeFileSync(`${victim}.bak`, "OLD");
    writeJournal(join(proj, ".emcp", "journals"), "abc", {
      id: "abc",
      status: "in_progress",
      targets: [{ path: victim, bak: `${victim}.bak`, tmp: `${victim}.tmp.abc`, bytes_before: 3, bytes_after: 3 }],
    });
    const r = recoverFromJournal(proj);
    expect(readFileSync(victim, "utf-8")).toBe("NEW");
    expect(r.errors.join("\n")).toMatch(/outside the swept root/);
  });

  it("refuses a bak that is not <path>.bak[.<uuid>] inside the root", () => {
    const proj = join(tmp, "proj");
    mkdirSync(proj, { recursive: true });
    const target = join(proj, "a.txt");
    const other = join(proj, "secret.txt");
    writeFileSync(target, "NEW");
    writeFileSync(other, "SECRET");
    writeJournal(proj, "abc", {
      id: "abc",
      status: "in_progress",
      targets: [{ path: target, bak: other, tmp: `${target}.tmp.abc`, bytes_before: 3, bytes_after: 3 }],
    });
    recoverFromJournal(proj);
    expect(readFileSync(target, "utf-8")).toBe("NEW");
  });

  it("a journal without targets is reported, not thrown", () => {
    const proj = join(tmp, "proj");
    writeJournal(proj, "empty", {});
    let r!: ReturnType<typeof recoverFromJournal>;
    expect(() => {
      r = recoverFromJournal(proj);
    }).not.toThrow();
    expect(r.errors.length).toBeGreaterThan(0);
  });
});

describe("A072: recovery never reverts a commit that landed or was edited since", () => {
  it("rolls forward when every target holds the staged bytes and no tmp is left", () => {
    const proj = join(tmp, "proj");
    mkdirSync(proj, { recursive: true });
    const a = join(proj, "a.txt");
    writeFileSync(a, "NEW_CONTENT");
    writeFileSync(`${a}.bak`, "OLD");
    const sha = createHash("sha256").update(Buffer.from("NEW_CONTENT")).digest("hex");
    const jf = writeJournal(join(proj, ".emcp", "journals"), "id1", {
      id: "id1",
      status: "in_progress",
      targets: [{ path: a, bak: `${a}.bak`, tmp: `${a}.tmp.id1`, bytes_before: 3, bytes_after: 11, sha_after: sha }],
    });
    const r = recoverFromJournal(proj);
    expect(readFileSync(a, "utf-8")).toBe("NEW_CONTENT");
    expect(existsSync(jf)).toBe(false);
    expect(r.recovered).toBe(1);
  });

  it("leaves a target edited after the commit alone and keeps the journal", () => {
    const proj = join(tmp, "proj");
    mkdirSync(proj, { recursive: true });
    const a = join(proj, "a.txt");
    writeFileSync(a, "USER EDITED LATER");
    writeFileSync(`${a}.bak`, "OLD");
    const sha = createHash("sha256").update(Buffer.from("NEW_CONTENT")).digest("hex");
    const jf = writeJournal(join(proj, ".emcp", "journals"), "id2", {
      id: "id2",
      status: "in_progress",
      targets: [{ path: a, bak: `${a}.bak`, tmp: `${a}.tmp.id2`, bytes_before: 3, bytes_after: 11, sha_after: sha }],
    });
    const r = recoverFromJournal(proj);
    expect(readFileSync(a, "utf-8")).toBe("USER EDITED LATER");
    expect(existsSync(jf)).toBe(true);
    expect(r.errors.join("\n")).toMatch(/changed since the commit/);
  });

  it("still reverts a torn commit (one target landed, one not)", () => {
    const proj = join(tmp, "proj");
    mkdirSync(proj, { recursive: true });
    const a = join(proj, "a.txt");
    const b = join(proj, "b.txt");
    writeFileSync(a, "A_NEW");
    writeFileSync(`${a}.bak`, "A_OLD");
    writeFileSync(b, "B_OLD");
    writeFileSync(`${b}.bak`, "B_OLD");
    writeFileSync(`${b}.tmp.id3`, "B_NEW");
    const h = (s: string) => createHash("sha256").update(Buffer.from(s)).digest("hex");
    writeJournal(join(proj, ".emcp", "journals"), "id3", {
      id: "id3",
      status: "in_progress",
      targets: [
        { path: a, bak: `${a}.bak`, tmp: `${a}.tmp.id3`, bytes_before: 5, bytes_after: 5, sha_after: h("A_NEW") },
        { path: b, bak: `${b}.bak`, tmp: `${b}.tmp.id3`, bytes_before: 5, bytes_after: 5, sha_after: h("B_NEW") },
      ],
    });
    const r = recoverFromJournal(proj);
    expect(r.errors).toEqual([]);
    expect(readFileSync(a, "utf-8")).toBe("A_OLD");
    expect(readFileSync(b, "utf-8")).toBe("B_OLD");
    expect(existsSync(`${b}.tmp.id3`)).toBe(false);
  });
});

describe("A071: backupPath names this write's pre-write copy", () => {
  it("atomicCommit and writeWithBackup report the run backup on a later write", () => {
    const a = join(tmp, "a.txt");
    writeFileSync(a, "v0");
    atomicCommit([{ filePath: a, newContent: "v1" }], { force: true });
    const r2 = atomicCommit([{ filePath: a, newContent: "v2" }], { force: true });
    expect(r2.edits[0].backupPath).not.toBe(`${a}.bak`);
    expect(readFileSync(r2.edits[0].backupPath, "utf-8")).toBe("v1");
    const r3 = writeWithBackup(a, "v3", { force: true });
    expect(readFileSync(r3.backupPath, "utf-8")).toBe("v2");
    // Pristine original still preserved.
    expect(readFileSync(`${a}.bak`, "utf-8")).toBe("v0");
  });
});

describe("A073: walk skips numbered backups and writeFileAtomic temps", () => {
  it("isBackupSidecar matches .bak2, .meta.bak3, .tmp-<pid>-<hex>", () => {
    expect(isBackupSidecar("a.et.bak2")).toBe(true);
    expect(isBackupSidecar("a.et.meta.bak3")).toBe(true);
    expect(isBackupSidecar("a.conf.tmp-12-abcd1234")).toBe(true);
    expect(isBackupSidecar("a.et.bak")).toBe(true);
    expect(isBackupSidecar("a.et")).toBe(false);
    expect(isBackupSidecar("bakery.conf")).toBe(false);
  });

  it("walkTextCandidates does not yield a .bak2 beside a referencing file", () => {
    writeFileSync(join(tmp, "a.et"), "{0123456789ABCDEF}x");
    writeFileSync(join(tmp, "a.et.bak2"), "{0123456789ABCDEF}x");
    const names = [...walkTextCandidates(tmp)].map((p) => p.slice(tmp.length + 1));
    expect(names).toEqual(["a.et"]);
    expect(readdirSync(tmp).length).toBe(2);
  });
});

describe("A076: readTextFile keeps a UTF-8 BOM", () => {
  it("returns the BOM as U+FEFF so a rewrite keeps it", () => {
    const f = join(tmp, "x.physmat");
    writeFileSync(f, Buffer.from([0xef, 0xbb, 0xbf, 0x58, 0x59, 0x5a]));
    const text = readTextFile(f);
    expect(text).toBe("﻿XYZ");
    expect(Buffer.byteLength(text!, "utf-8")).toBe(6);
  });
});
