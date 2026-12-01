import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { decodeEtBytes, readEtFile } from "../../src/utils/prefab-ancestry.js";
import { fileNameFilter, listDirectory } from "../../src/utils/dir-listing.js";
import type { Config } from "../../src/config.js";

let dir: string;

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), "i20-"));
  mkdirSync(join(dir, "Prefabs"));
  // "Caf\xE9" in latin-1: not valid UTF-8.
  writeFileSync(
    join(dir, "Prefabs", "L1.et"),
    Buffer.concat([Buffer.from('GenericEntity {\n Name "Caf'), Buffer.from([0xe9]), Buffer.from('"\n}\n')]),
  );
  writeFileSync(join(dir, "a.et"), "");
  writeFileSync(join(dir, "B.ET"), "");
  writeFileSync(join(dir, "SCR_Thing.c"), "");
});

afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe("i20: prefab-ancestry reads ancestors without loss (A080)", () => {
  it("decodes non-UTF-8 bytes as latin-1, not U+FFFD", () => {
    expect(decodeEtBytes(Buffer.from([0x43, 0xe9]))).toBe("Cé");
    expect(decodeEtBytes(Buffer.from("Café", "utf8"))).toBe("Café");
    expect(decodeEtBytes(Buffer.from("﻿AB", "utf16le").subarray(0))).toContain("AB");
  });

  it("readEtFile keeps a latin-1 ancestor's bytes", () => {
    const text = readEtFile("Prefabs/L1.et", { projectPath: dir } as unknown as Config, dir);
    expect(text).not.toBeNull();
    expect(text).toContain("Café");
    expect(text).not.toContain("�");
  });
});

describe("i20: listDirectory pattern matches game_browse's (A100)", () => {
  it("accepts a bare extension, ignores case, and supports globs", () => {
    const names = (p: string) => listDirectory(dir, p).filter((e) => !e.isDirectory).map((e) => e.name);
    expect(names("et").sort()).toEqual(["B.ET", "a.et"].sort());
    expect(names("*.et").sort()).toEqual(["B.ET", "a.et"].sort());
    expect(names("scr_*")).toEqual(["SCR_Thing.c"]);
    expect(fileNameFilter("*.c")("x.C")).toBe(true);
  });
});
