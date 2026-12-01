// Audit group 24: config_edit findings A233 (twin ancestor blocks), A077 (backup on overwrite),
// A244 ({GUID} prefix compared with the project file's .meta).
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Config } from "../../src/config.js";
import type { ActionError, ActionOk, ActionResponse } from "../../src/manifest/vocabulary.js";
import { runConfigEdit, type ConfigEditArgs } from "../../src/tools/config-edit.js";

let tmp: string;
let root: string;
let config: Config;

const abs = (rel: string): string => join(root, rel);
function put(rel: string, text: string): void {
  mkdirSync(dirname(abs(rel)), { recursive: true });
  writeFileSync(abs(rel), text);
}
const get = (rel: string): string => readFileSync(abs(rel), "utf-8");
const call = (args: ConfigEditArgs): ActionResponse => runConfigEdit(args, config);
function ok(res: ActionResponse): ActionOk {
  if (!res.ok) throw new Error(`expected ok, got ${res.code}: ${res.message}`);
  return res;
}

beforeAll(() => {
  tmp = mkdtempSync(join(tmpdir(), "g24-config-edit-"));
  root = join(tmp, "Addon");
  const dataDir = join(tmp, "data");
  mkdirSync(join(dataDir, "api"), { recursive: true });
  writeFileSync(join(dataDir, "api", "arma-classes.json"), "[]");
  config = { projectPath: root, dataDir, gamePath: "G:/no-game" } as unknown as Config;
});
afterAll(() => rmSync(tmp, { recursive: true, force: true }));

function reset(): void {
  rmSync(root, { recursive: true, force: true });
  mkdirSync(root, { recursive: true });
}

describe("A233: createInherited refuses an ancestor block whose header has a twin", () => {
  it("does not merge two `SCR_E {` elements into one override block", () => {
    reset();
    put("Configs/A.conf", "Root {\n m_aList {\n  SCR_E {\n   x 1\n  }\n  SCR_E {\n   x 2\n  }\n }\n}");
    const res = call({
      action: "createInherited",
      path: "Configs/A.conf",
      newPath: "Configs/B.conf",
      values: { "m_aList[0].x": 10, "m_aList[1].x": 20 },
      confirm: true,
    } as ConfigEditArgs);
    expect(res.ok).toBe(false);
    expect((res as ActionError).message).toMatch(/2 blocks with the header "SCR_E"/);
    expect(existsSync(abs("Configs/B.conf"))).toBe(false);
  });

  it("still overrides named siblings", () => {
    reset();
    put("Configs/A.conf", "Root {\n m_aList {\n  SCR_E One {\n   x 1\n  }\n  SCR_E Two {\n   x 2\n  }\n }\n}");
    ok(
      call({
        action: "createInherited",
        path: "Configs/A.conf",
        newPath: "Configs/B.conf",
        values: { "m_aList[0].x": 10, "m_aList[1].x": 20 },
        confirm: true,
      } as ConfigEditArgs),
    );
    const out = get("Configs/B.conf");
    expect(out).toMatch(/SCR_E One \{\s*x 10/);
    expect(out).toMatch(/SCR_E Two \{\s*x 20/);
  });
});

describe("A077: createInherited overwrite keeps a backup of the replaced file", () => {
  it("copies the old file to .bak and names it in the readback", () => {
    reset();
    put("Configs/A.conf", "Root {\n x 1\n}");
    put("Configs/B.conf", "Root {\n hand_edited 1\n}");
    const res = ok(
      call({
        action: "createInherited",
        path: "Configs/A.conf",
        newPath: "Configs/B.conf",
        overwrite: true,
        confirm: true,
      } as ConfigEditArgs),
    );
    expect(get("Configs/B.conf.bak")).toBe("Root {\n hand_edited 1\n}");
    expect((res.readback as Record<string, unknown>).backup).toBe("Configs/B.conf.bak");
    expect(res.next).toMatch(/restore Configs\/B\.conf\.bak/);
  });
});

describe("A244: a {GUID} prefix that does not match the project file's .meta is refused", () => {
  it("refuses a write and leaves the file alone; a matching GUID writes", () => {
    reset();
    put("Configs/A.conf", "Root {\n x 1\n}");
    put("Configs/A.conf.meta", 'MetaFileClass {\n Name "{AAAAAAAAAAAAAAAA}Configs/A.conf"\n}\n');
    const bad = call({
      action: "set",
      path: "{BBBBBBBBBBBBBBBB}Configs/A.conf",
      property: "x",
      value: 5,
      confirm: true,
    } as ConfigEditArgs);
    expect(bad.ok).toBe(false);
    expect((bad as ActionError).message).toMatch(/\{BBBBBBBBBBBBBBBB\}.*\{AAAAAAAAAAAAAAAA\}/);
    expect(get("Configs/A.conf")).toBe("Root {\n x 1\n}");
    ok(
      call({
        action: "set",
        path: "{aaaaaaaaaaaaaaaa}Configs/A.conf",
        property: "x",
        value: 5,
        confirm: true,
      } as ConfigEditArgs),
    );
    expect(get("Configs/A.conf")).toMatch(/x 5/);
  });
});
