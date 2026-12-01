/**
 * Audit A075: the removal script names each path literally. PowerShell uses
 * -LiteralPath with a single-quoted path (no wildcard match on `[1]`, no `$`
 * expansion); bash uses a single-quoted path; cmd doubles `%`.
 */
import { describe, it, expect } from "vitest";
import { formatScript, bashQuote, psQuote } from "../../src/tools/refactor-remove-unused.js";

const cand = (absPath: string) => ({
  guid: "0123000000000001",
  relPath: "Textures/x.edds",
  absPath,
  source: "user" as const,
  sizeBytes: 1,
  exists: true,
});

const execLine = (script: string, re: RegExp): string => {
  const l = script.split("\n").find((x) => re.test(x));
  if (!l) throw new Error(`no line matching ${re}`);
  return l;
};

describe("refactor_remove_unused script quoting (A075)", () => {
  it("powershell: -LiteralPath, single quotes, quote doubled", () => {
    const p = "C:\\proj\\Textures\\Wall[1] $x O'Brien.edds";
    const l = execLine(formatScript({ candidates: [cand(p)], shell: "powershell" }), /^Remove-Item /);
    expect(l).toContain("-LiteralPath 'C:\\proj\\Textures\\Wall[1] $x O''Brien.edds'");
    expect(l).not.toMatch(/-Path /);
    expect(psQuote("a\u2019b")).toBe("'a\u2019\u2019b'");
  });

  it("bash: single-quoted path with embedded quote escaped", () => {
    const p = "/proj/Textures/$HOME `x` it's.edds";
    const l = execLine(formatScript({ candidates: [cand(p)], shell: "bash" }), /^rm /);
    expect(l.startsWith(`rm -v -- '/proj/Textures/$HOME \`x\` it'\\''s.edds'`)).toBe(true);
    expect(bashQuote("a'b")).toBe("'a'\\''b'");
  });

  it("cmd: percent signs are doubled", () => {
    const l = execLine(formatScript({ candidates: [cand("C:\\p\\%PATH%.edds")], shell: "cmd" }), /^del /);
    expect(l).toBe('del /F "C:\\p\\%%PATH%%.edds"');
  });
});
