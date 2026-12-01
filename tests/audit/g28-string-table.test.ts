/**
 * Audit group 28: string_table findings A234 (a text with backslash-quote written into a table
 * the tool then refuses to open) and A237 (upsert into an empty table ignores ItemClassName).
 */
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import type { Config } from "../../src/config.js";
import type { ActionError, ActionOk } from "../../src/manifest/vocabulary.js";
import { runStringTable, type StringTableArgs } from "../../src/tools/string-table.js";

const DATA = join(__dirname, "..", "..", "data");
const dir = mkdtempSync(join(tmpdir(), "g28-string-table-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));
const config = { projectPath: dir, gamePath: "", dataDir: DATA } as Config;

function run(args: StringTableArgs): ActionOk | ActionError {
  return runStringTable(config, args);
}
function okRun(args: StringTableArgs): ActionOk {
  const r = run(args);
  if (!r.ok) throw new Error(`${args.action}: ${r.code}: ${r.message}`);
  return r;
}

describe("A234: backslash before a quote", () => {
  const BAD = 'path C:\\dir\\"x';

  it("upsert refuses a text that would leave the table unparseable, and writes nothing", () => {
    const st = "Language/A234.st";
    okRun({ action: "create", path: st, items: [{ Id: "STR_A", Target_en_us: "a" }], confirm: true });
    const before = readFileSync(join(dir, st), "utf8");
    const r = run({
      action: "upsert",
      path: st,
      items: [{ Id: "STR_B", Target_en_us: BAD }],
      confirm: true,
    });
    expect(r.ok).toBe(false);
    expect((r as ActionError).message).toMatch(/would not parse cleanly/);
    expect(readFileSync(join(dir, st), "utf8")).toBe(before);
    // The table stays editable.
    okRun({ action: "upsert", path: st, items: [{ Id: "STR_C", Target_en_us: "c" }], confirm: true });
  });

  it("create refuses the same text and writes no file", () => {
    const st = "Language/A234b.st";
    const r = run({ action: "create", path: st, items: [{ Id: "STR_A", Target_en_us: BAD }], confirm: true });
    expect(r.ok).toBe(false);
    expect((r as ActionError).message).toMatch(/would not parse cleanly/);
    expect(existsSync(join(dir, st))).toBe(false);
  });
});

describe("A237: upsert into an empty table", () => {
  it("uses the table's ItemClassName for the new item", () => {
    const st = "Language/A237.st";
    okRun({ action: "create", path: st, itemClass: "MYMOD_StringTableItem", confirm: true });
    okRun({ action: "upsert", path: st, items: [{ Id: "STR_A", Target_en_us: "a" }], confirm: true });
    const text = readFileSync(join(dir, st), "utf8");
    expect(text).toContain('ItemClassName "MYMOD_StringTableItem"');
    expect(text).toMatch(/MYMOD_StringTableItem \{/);
    expect(text).not.toContain("CustomStringTableItem");
  });
});
