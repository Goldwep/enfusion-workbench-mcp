// A287: gen-tool-docs.ts --out <dir> must not delete .md files in a folder it did not write.
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  DEFAULT_OUT,
  pruneAllowed,
  runGenerate,
  type DocInput,
} from "../../scripts/gen-tool-docs.js";

const input: DocInput = {
  tools: [
    {
      name: "wb_reload",
      description: "Reload scripts.",
      inputSchema: { type: "object", properties: {} },
    },
  ],
  contracts: [],
  rows: [],
  kbTools: new Set(),
};

describe("gen-tool-docs orphan pruning (A287)", () => {
  let dir: string;
  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "g10-gen-tool-docs-"));
  });
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it("the CLI gate refuses a folder with no index.md or someone else's", () => {
    expect(pruneAllowed(dir, dir)).toBe(false);
    writeFileSync(join(dir, "index.md"), "# someone else's index\n");
    expect(pruneAllowed(dir, dir)).toBe(false);
  });

  it("the CLI gate allows the default folder and a folder this generator wrote", () => {
    expect(pruneAllowed(join(dir, DEFAULT_OUT), dir)).toBe(true);
    runGenerate(input, dir, false, false);
    expect(pruneAllowed(dir, dir)).toBe(true);
  });

  it("keeps .md files when pruning is not allowed and lists them", () => {
    writeFileSync(join(dir, "README.md"), "# readme\n");
    const r = runGenerate(input, dir, false, pruneAllowed(dir, dir));
    expect(r.code).toBe(0);
    expect(readFileSync(join(dir, "README.md"), "utf-8")).toBe("# readme\n");
    expect(r.lines).toContain(
      "kept orphan: README.md (not the default folder, and its index.md was not written by this generator)",
    );
    expect(existsSync(join(dir, "wb_reload.md"))).toBe(true);
  });

  it("still prunes orphans in a folder it generated", () => {
    runGenerate(input, dir, false, pruneAllowed(dir, dir));
    writeFileSync(join(dir, "gone_tool.md"), "x\n");
    const r = runGenerate(input, dir, false, pruneAllowed(dir, dir));
    expect(existsSync(join(dir, "gone_tool.md"))).toBe(false);
    expect(r.lines).toEqual(["wrote 2 files"]);
    expect(runGenerate(input, dir, true).code).toBe(0);
  });
});
