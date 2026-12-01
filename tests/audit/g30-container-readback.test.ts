/**
 * Audit group 30: wb_container set read-back comparison (A012, A042) and describe's spill
 * (A040: a failed dump keeps the answer; A041: one dump per walk, not one per page).
 */
import { describe, expect, it } from "vitest";
import { mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { WorkbenchError } from "../../src/workbench/client.js";
import { compareReadBack, runContainer } from "../../src/tools/wb-container.js";
import type { WorkbenchClient } from "../../src/workbench/client.js";

type Raw = Record<string, unknown>;

function fakeClient(answer: (p: Raw) => Raw | Error): { client: WorkbenchClient; sent: Raw[] } {
  const sent: Raw[] = [];
  const client = {
    call: async (_fn: string, params: Raw) => {
      sent.push(params);
      const a = answer(params);
      if (a instanceof Error) throw a;
      return a;
    },
  } as unknown as WorkbenchClient;
  return { client, sent };
}

const ok = (extra: Raw = {}) => ({ status: "ok", code: "", ...extra });
const row = (path: string, value: string) => [path, path, "SCALAR", "", "true", "true", "", value];

describe("A012/A042: set read-back compared by type", () => {
  async function setWith(varType: string, value: string, after: string, target = "path:a.conf") {
    const { client } = fakeClient(() => ok({ varType, before: "1", after, written: 1 }));
    const res = await runContainer(client, {
      action: "set",
      target,
      path: "Speed",
      value,
      ...(target.startsWith("path:") ? { confirm: true } : {}),
    });
    expect(res.ok).toBe(true);
    return res.ok ? res.warnings.join(" | ") : "";
  }

  it("a float sent as 0.50 that reads back 0.5 raises no warning", async () => {
    expect(await setWith("SCALAR", "0.50", "0.5")).not.toMatch(/reads back/);
  });

  it("an integer sent as +5 or 007 that reads back 5 / 7 raises no warning", async () => {
    expect(await setWith("INTEGER", "+5", "5")).not.toMatch(/reads back/);
    expect(await setWith("INTEGER", "007", "7")).not.toMatch(/reads back/);
  });

  it("an entity bool sent as 1 that reads back true raises no warning", async () => {
    expect(await setWith("BOOLEAN", "1", "true", "entity:index:4")).not.toMatch(/reads back/);
  });

  it("a non-scalar entity write that reads back a <TYPE> placeholder is not called a fallback", async () => {
    const w = await setWith("VECTOR3", "10 0 5", "<VECTOR3>", "entity:index:4");
    expect(w).not.toMatch(/inherited or default/);
    expect(w).toMatch(/not checked/);
  });

  it("a real difference still warns, and an empty scalar is not read as 0", async () => {
    expect(await setWith("SCALAR", "2", "3")).toMatch(/reads back "3"/);
    expect(await setWith("SCALAR", "", "0")).toMatch(/reads back "0"/);
  });

  it("compareReadBack by type", () => {
    expect(compareReadBack("SCALAR", "2.0", "2")).toBe("same");
    expect(compareReadBack("INTEGER", "3", "4")).toBe("differs");
    expect(compareReadBack("BOOLEAN", "false", "0")).toBe("same");
    expect(compareReadBack("BOOLEAN", "true", "false")).toBe("differs");
    expect(compareReadBack("STRING", "abc", "abc")).toBe("same");
    expect(compareReadBack("STRING", "abc", "abd")).toBe("differs");
    expect(compareReadBack("STRING", "C:/Users/x/a", "C:<home-path>/a")).toBe("uncompared");
    expect(compareReadBack("SCALAR", "1", "<unread>")).toBe("uncompared");
  });
});

describe("A040/A041: describe spill", () => {
  it("a spill page that throws keeps the describe answer and warns", async () => {
    const dir = mkdtempSync(join(tmpdir(), "g30-"));
    try {
      const { client } = fakeClient((p) => {
        if (p.mode === "page" && !p.cursor)
          return ok({ rootClass: "R", total: 2, rows: row("A", "1"), nextCursor: "1" });
        if (p.mode === "page") return new WorkbenchError("timed out after 30000 ms", "TIMEOUT");
        return ok({ rootClass: "R", total: 2, typeCounts: ["SCALAR=2"] });
      });
      const res = await runContainer(
        client,
        { action: "describe", target: "open:WorldEditor" },
        { artifactsRoot: dir },
      );
      expect(res.ok).toBe(true);
      if (res.ok) {
        expect((res.readback as Raw).rootClass).toBe("R");
        expect(res.warnings.join(" ")).toMatch(/the full dump was not written: .*timed out/);
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("a page request with a cursor writes no new dump; the first page does", async () => {
    const dir = mkdtempSync(join(tmpdir(), "g30-"));
    try {
      const { client, sent } = fakeClient((p) =>
        ok({ rootClass: "R", total: 300, rows: row("A", "1"), nextCursor: p.cursor === "200" ? "" : "200" }),
      );
      const first = await runContainer(
        client,
        { action: "describe", target: "path:a.conf", mode: "page", limit: 100 },
        { artifactsRoot: dir, now: () => new Date("2026-11-30T00:00:00Z") },
      );
      expect(first.ok && (first.readback as Raw).artifact).toBeTruthy();
      const before = sent.length;
      const later = await runContainer(
        client,
        { action: "describe", target: "path:a.conf", mode: "page", limit: 100, cursor: "100" },
        { artifactsRoot: dir, now: () => new Date("2026-11-30T00:00:01Z") },
      );
      expect(later.ok).toBe(true);
      expect(sent.length - before).toBe(1);
      expect(later.ok && (later.readback as Raw).artifact).toBeUndefined();
      expect(readdirSync(join(dir, "container"))).toHaveLength(1);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
