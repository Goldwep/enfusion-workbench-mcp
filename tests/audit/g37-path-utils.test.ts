import { afterEach, describe, expect, it } from "vitest";
import { chmodSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, parse, resolve } from "node:path";
import { worldPrefixRefusal } from "../../src/utils/addon-root.js";
import { writeFileAtomic } from "../../src/utils/atomic-write.js";
import { resolveAddonDir } from "../../src/utils/game-paths.js";
import { safePath, validateFilename, validateProjectPath } from "../../src/utils/safe-path.js";

const dirs: string[] = [];
function tmp(): string {
  const d = mkdtempSync(join(tmpdir(), "g37-"));
  dirs.push(d);
  return d;
}
afterEach(() => {
  for (const d of dirs.splice(0)) {
    try {
      // Files only: 0o666 on a folder drops its search bit on POSIX, and rmSync then fails with EACCES.
      for (const e of readdirSync(d, { withFileTypes: true })) {
        if (e.isFile()) chmodSync(join(d, e.name), 0o666);
      }
    } catch {
      // ignore
    }
    rmSync(d, { recursive: true, force: true });
  }
});

function addon(parent: string, folder: string, id: string): string {
  const dir = join(parent, folder);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `${folder}.gproj`), `GameProject {\n ID "${id}"\n}\n`);
  return dir;
}

describe("A143: world prefix of an addon id with a hyphen", () => {
  it("accepts the project's own hyphenated id and refuses another addon's", () => {
    const root = addon(tmp(), "AH64", "WCS_AH-64D");
    expect(worldPrefixRefusal(root, "$WCS_AH-64D:worlds/X.ent")).toBeNull();
    expect(worldPrefixRefusal(root, "$Other-Mod:worlds/X.ent")).toMatch(/addon 'Other-Mod'/);
  });
});

describe("A078/A134: writeFileAtomic", () => {
  it("honours busyRetry: false (one rename try)", () => {
    const d = tmp();
    const file = join(d, "a.conf");
    writeFileSync(file, "old");
    let calls = 0;
    const rename = (): void => {
      calls++;
      const e = new Error("EBUSY") as NodeJS.ErrnoException;
      e.code = "EBUSY";
      throw e;
    };
    writeFileAtomic(file, "new", { busyRetry: false, rename });
    expect(calls).toBe(1);
  });

  it("reports a read-only target as read-only and leaves no temp file", () => {
    const d = tmp();
    const file = join(d, "a.conf");
    writeFileSync(file, "old");
    chmodSync(file, 0o444);
    let calls = 0;
    const rename = (): void => {
      calls++;
      const e = new Error("EPERM: operation not permitted") as NodeJS.ErrnoException;
      e.code = "EPERM";
      throw e;
    };
    expect(() => writeFileAtomic(file, "new", { rename })).toThrow(/read-only/);
    expect(calls).toBe(1);
    expect(readdirSync(d)).toEqual(["a.conf"]);
  });
});

describe("A125: resolveAddonDir with projectPath = the addon", () => {
  it("takes projectPath itself when it holds a .gproj, with or without a name", () => {
    const dir = addon(tmp(), "MyMod", "MyMod");
    expect(resolveAddonDir(dir)).toBe(resolve(dir));
    expect(resolveAddonDir(dir, "MyMod")).toBe(resolve(dir));
  });
});

describe("A129: containment under a filesystem root", () => {
  it("accepts a child of the drive / filesystem root", () => {
    const root = parse(process.cwd()).root;
    expect(validateProjectPath(root, "Windows")).toBe(resolve(root, "Windows"));
    expect(safePath(root, "x")).toBe(resolve(root, "x"));
  });

  it.runIf(process.platform === "win32")("compares win32 paths case-insensitively", () => {
    expect(() => validateProjectPath("C:\\Users", "c:\\users\\Public")).not.toThrow();
  });

  it("still refuses a sibling sharing the prefix", () => {
    const d = tmp();
    expect(() => validateProjectPath(join(d, "Proj"), join(d, "ProjEvil", "x"))).toThrow(
      /outside project/,
    );
  });
});

describe("A235: names Win32 cannot open", () => {
  it.each(["Scripts/keep.c.", "Scripts/keep.c ", "Scripts/NUL", "Scripts/new.c:hidden", "CONIN$/x", "a/COM\u00b9.txt"])(
    "validateProjectPath refuses %s",
    (p) => {
      expect(() => validateProjectPath(tmp(), p)).toThrow(/not allowed/);
    },
  );

  it.each(["CON ", "foo.", "foo ", "CONIN$", "COM\u00b9", "nul.txt"])("validateFilename refuses %s", (n) => {
    expect(() => validateFilename(n)).toThrow(/not allowed/);
  });

  it("keeps ordinary names and '.' segments", () => {
    const d = tmp();
    expect(validateProjectPath(d, "./Scripts/Game/My.c")).toBe(resolve(d, "Scripts/Game/My.c"));
    expect(() => validateFilename("Console.c")).not.toThrow();
    expect(() => validateFilename("CONFIG")).not.toThrow();
  });
});
