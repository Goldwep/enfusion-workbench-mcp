// A174/A286: the E04 observation shards cite E05 executable offsets ("... (E05 exe:0x...)") in
// their `unverified` string claims; the public export must withhold them as it does in the ledger.
// scripts/export-public.ts's redact-e05 rewrites string entries of `unverified`, and
// scripts/export-allow.json names "data/census/observations/E04/*.jsonl" under redact-e05.
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { applyTransforms, loadExportAllow } from "../../scripts/export-public.js";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const E04 = "data/census/observations/E04";

describe("public export of the E04 observation shards (A174, A286)", () => {
  const allow = loadExportAllow(join(ROOT, "scripts/export-allow.json"));

  it("ships no raw exe:0x offset in any E04 shard", () => {
    const shards = readdirSync(join(ROOT, E04)).filter((f) => f.endsWith(".jsonl"));
    expect(shards.length).toBeGreaterThan(0);
    for (const f of shards) {
      const path = `${E04}/${f}`;
      const out = applyTransforms(path, readFileSync(join(ROOT, path)), allow).body.toString("utf-8");
      expect(out, path).not.toMatch(/exe:0x[0-9A-Fa-f]+/);
      // Every line is still JSON after the rewrite.
      for (const line of out.split("\n").filter((l) => l.trim())) JSON.parse(line);
    }
  });
});
