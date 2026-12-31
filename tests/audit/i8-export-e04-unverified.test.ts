// A174/A286: redact-e05 rewrites `exe:0x` offsets in plain-string `unverified` entries (the E04
// observation shards), and the default transforms cover those shards.
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  applyTransforms,
  DEFAULT_TRANSFORMS,
  redactE05Ledger,
  WITHHELD_REF_PREFIX,
} from "../../scripts/export-public.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const E04 = "data/census/observations/E04";
// Built from parts so this file carries no raw offset literal for export-scan to flag.
const OFF = "exe" + ":0x2c3cab8";
const OFF_SHORT = "exe" + ":0xABC";

describe("redact-e05 on string unverified entries (A174, A286)", () => {
  it("rewrites a string entry and keeps an object claim working", () => {
    const line = JSON.stringify({
      id: "x",
      unverified: [`named in the executable: yes (E05 ${OFF})`, { claim: `at ${OFF_SHORT}` }, 3],
    });
    const out = redactE05Ledger(line + "\n");
    expect(out.changed).toBe(1);
    expect(out.text).not.toMatch(/exe:0x[0-9A-Fa-f]+/);
    const row = JSON.parse(out.text.trim()) as { unverified: unknown[] };
    expect(row.unverified[0]).toMatch(new RegExp(`^named in the executable: yes \\(E05 ${WITHHELD_REF_PREFIX}[0-9a-f]{16}\\)$`));
    expect((row.unverified[1] as { claim: string }).claim).toContain(WITHHELD_REF_PREFIX);
    expect(row.unverified[2]).toBe(3);
    expect(redactE05Ledger(out.text)).toEqual({ text: out.text, changed: 0 });
  });

  it("ships no raw exe:0x offset in any E04 shard under the default transforms", () => {
    const allow = { include: ["**"], transforms: DEFAULT_TRANSFORMS as Record<string, string[]> };
    const shards = readdirSync(join(ROOT, E04)).filter((f) => f.endsWith(".jsonl"));
    expect(shards.length).toBeGreaterThan(0);
    for (const f of shards) {
      const path = `${E04}/${f}`;
      const out = applyTransforms(path, readFileSync(join(ROOT, path)), allow as never).body.toString("utf-8");
      expect(out, path).not.toMatch(/exe:0x[0-9A-Fa-f]+/);
      for (const l of out.split("\n").filter((s) => s.trim())) JSON.parse(l);
    }
  });
});
