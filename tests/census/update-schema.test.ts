/**
 * update-schema.ts (DEC-123 item 20): the diff of two L08 files, the choice of the file to
 * compare with, and the run itself (merge, diff, refusal of a non-conformant line).
 */
import { describe, expect, it } from "vitest";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { memoryIo } from "../../scripts/census/cli-common.js";
import {
  NAME_LIMIT,
  compareBuildTags,
  diffSchema,
  previousFile,
  renderDiff,
  run,
  schemaSets,
} from "../../scripts/census/update-schema.js";
import { makeCensus } from "./helpers.js";

const REF = "artifact:" + "a".repeat(64);
const HEADER = JSON.stringify({
  $header: 1,
  build: "1.0.0.1",
  enumerator: "L08",
  generator: "scripts/census/live/L08-schema.ts",
  provisional: false,
  row_count: 0,
});

function cls(name: string): string {
  return JSON.stringify({
    children_count: 0,
    confidence: "high",
    dim: "schema",
    key: { class: name },
    kind: "schema-class",
    label: name,
    module: "WorldEditor",
    observed_state: {},
    origin: "vanilla",
    parent_key: null,
    quote: `class:${name}`,
    ref: `${REF}#class/${name}`,
  });
}

function key(c: string, k: string): string {
  return JSON.stringify({
    confidence: "high",
    dim: "schema",
    key: { class: c, key: k },
    kind: "schema-key",
    label: k,
    module: "WorldEditor",
    observed_state: {},
    origin: "vanilla",
    parent_key: { dim: "schema", key: { class: c }, kind: "schema-class", module: "WorldEditor" },
    quote: `INT ${k} = 0`,
    ref: `${REF}#class/${c}/var/${k}`,
  });
}

const file = (...lines: string[]) => [HEADER, ...lines].join("\n") + "\n";

describe("schemaSets and diffSchema", () => {
  it("reads classes and class.key names, skipping the header", () => {
    const s = schemaSets(file(cls("A"), key("A", "x"), key("A", "y")));
    expect([...s.classes]).toEqual(["A"]);
    expect([...s.keys].sort()).toEqual(["A.x", "A.y"]);
  });

  it("lists classes and keys added and removed, sorted", () => {
    const before = file(cls("A"), cls("B"), key("A", "x"), key("B", "y"));
    const after = file(cls("A"), cls("C"), key("A", "x"), key("A", "z"), key("C", "w"));
    const d = diffSchema(before, after);
    expect(d.classes).toEqual({ added: ["C"], removed: ["B"] });
    expect(d.keys).toEqual({ added: ["A.z", "C.w"], removed: ["B.y"] });
    expect(d.before).toEqual({ classes: 2, keys: 2 });
    expect(d.after).toEqual({ classes: 2, keys: 3 });
  });

  it("treats an empty previous file as a first walk: everything added", () => {
    const d = diffSchema("", file(cls("A"), key("A", "x")));
    expect(d.classes.added).toEqual(["A"]);
    expect(d.keys.added).toEqual(["A.x"]);
    expect(d.classes.removed).toEqual([]);
  });

  it("prints counts and at most NAME_LIMIT names per list", () => {
    const many = Array.from({ length: NAME_LIMIT + 7 }, (_, i) => key("K", `v${String(i).padStart(3, "0")}`));
    const lines = renderDiff(diffSchema(file(cls("K")), file(cls("K"), ...many)), "prev.jsonl");
    expect(lines[0]).toBe("against prev.jsonl: classes 1 -> 1, keys 0 -> 57");
    const i = lines.indexOf(`keys added: ${NAME_LIMIT + 7}`);
    expect(i).toBeGreaterThan(0);
    const names = lines[i + 1];
    expect(names.trim().split(", ").filter((n) => n.startsWith("K.")).length).toBe(NAME_LIMIT);
    expect(names.endsWith("... (7 more)")).toBe(true);
    expect(lines).toContain("keys removed: 0");
  });
});

describe("previousFile", () => {
  it("prefers this build's own file, else the latest earlier build", () => {
    const dir = mkdtempSync(join(tmpdir(), "l08-"));
    for (const t of ["1.8.0.13", "1.9.0.37", "1.9.0.9", "2.0.0.1"])
      writeFileSync(join(dir, `${t}.jsonl`), "");
    expect(previousFile(dir, "1.9.0.42")).toBe(join(dir, "1.9.0.37.jsonl"));
    expect(previousFile(dir, "1.9.0.37")).toBe(join(dir, "1.9.0.37.jsonl"));
    expect(previousFile(dir, "1.0.0.1")).toBeNull();
    expect(previousFile(join(dir, "none"), "1.9.0.42")).toBeNull();
  });

  it("compares build tags by number", () => {
    expect(compareBuildTags("1.9.0.42", "1.9.0.9")).toBeGreaterThan(0);
    expect(compareBuildTags("1.8.0.13", "1.9.0.1")).toBeLessThan(0);
  });
});

describe("run", () => {
  function walk(lines: string[]): string {
    const dir = mkdtempSync(join(tmpdir(), "l08-run-"));
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "L08-WorldEditor-none.obs.jsonl"), lines.join("\n") + "\n");
    return dir;
  }

  it("merges a walk, replaces the build's file and prints the diff", () => {
    const fx = makeCensus("1.0.0.1");
    const io = memoryIo();
    const code = run(["--build", "1.0.0.1", "--data", fx.root, "--no-build", walk([cls("A"), key("A", "x")])], io);
    expect(code, io.stderr()).toBe(0);
    const target = join(fx.root, "observations", "L08", "1.0.0.1.jsonl");
    expect(readFileSync(target, "utf-8")).toContain('"key":{"class":"A","key":"x"}');
    expect(io.stdout()).toContain("against no earlier L08 file: classes 0 -> 1, keys 0 -> 1");

    const io2 = memoryIo();
    expect(run(["--build", "1.0.0.1", "--data", fx.root, "--no-build", walk([cls("A"), key("A", "y")])], io2)).toBe(0);
    const out = io2.stdout();
    expect(out).toContain("keys added: 1\n  A.y");
    expect(out).toContain("keys removed: 1\n  A.x");
    // --fresh: the rewalk replaces the file, the old key is gone.
    expect(readFileSync(target, "utf-8")).not.toContain('"key":"x"');
  });

  it("exits 1 on a non-conformant line and writes nothing", () => {
    const fx = makeCensus("1.0.0.1");
    const io = memoryIo();
    const bad = JSON.stringify({ kind: "schema-key", dim: "schema", key: { class: "A" } });
    expect(run(["--build", "1.0.0.1", "--data", fx.root, "--no-build", walk([cls("A"), bad])], io)).toBe(1);
    expect(io.stderr()).toContain("rejected");
    expect(existsSync(join(fx.root, "observations", "L08", "1.0.0.1.jsonl"))).toBe(false);
  });

  it("exits 2 without a run folder", () => {
    const io = memoryIo();
    expect(run(["--build", "1.0.0.1"], io)).toBe(2);
  });
});
