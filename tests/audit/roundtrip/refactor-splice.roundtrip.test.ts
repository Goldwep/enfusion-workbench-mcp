/**
 * Write-safety audit (plan section 11 criterion 7, FINISH-PLAN R9): the two refactor splices that
 * rewrite a reference in any text file, refactor_replace_guid and refactor_move_resource_path,
 * change no byte outside the reference they mean to change.
 *
 * Both splice through the lossless tokenizer (src/refactor/cst-splice.ts, R9 "Move them"): a match
 * inside a comment token is left as it is (a `.c` string is still rewritten; only the index's
 * Enfusion text and reference-sweep formats and the formats in cst-splice.ts CST_EDITED_EXTENSIONS
 * are lexed, every other or extensionless file is spliced over the whole text), and the sidecar's
 * Name line is found through the CST.
 * What these tests prove:
 *
 *   - identity: a GUID or path the file does not hold gives the file back byte for byte;
 *   - round trip: rewriting a reference to a probe value and back gives the file byte for byte;
 *   - comments: every comment token of the file comes out as it went in.
 *
 * The fixtures run without the game. The corpus is every vanilla `.et` and `.conf` in the installed
 * game's paks and a seeded sample of the `.c` scripts (openVanillaCorpus); skipped when the paks
 * are absent. Nothing from the game is copied into the repository.
 */
import { describe, expect, it } from "vitest";
import {
  replaceBracedGuid,
  replaceGuidInContent,
} from "../../../src/tools/refactor-replace-guid.js";
import { rewriteMetaName, rewriteRefs } from "../../../src/tools/refactor-move-resource-path.js";
import { commentSpans, lexesComments } from "../../../src/refactor/cst-splice.js";
import { loadBaseline, openVanillaCorpus, sniffText } from "../../corpus/_corpus.js";

const PROBE_GUID = "0123456789ABCDEF";
const PROBE_DIR = "EMCP_SPLICE_PROBE/";

/** True when every case-insensitive occurrence of `needle` in `text` is written exactly `needle`. */
function onlyExact(text: string, needle: string): boolean {
  const re = new RegExp(needle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi");
  return [...text.matchAll(re)].every((m) => m[0] === needle);
}

// ── Fixtures (no game needed) ────────────────────────────────────────────────

const GUID = "56B2B4793051E7C9";

/** The text of every comment token, in order. */
const comments = (t: string): string[] => commentSpans(t).map(([s, e]) => t.slice(s, e));

/** A prefab with CRLF, tabs, a BOM, comments that name the GUID, and keys no schema knows. */
const PREFAB = [
  "﻿GenericEntity : \"{56B2B4793051E7C9}Prefabs/Test/Base.et\" {",
  " // parent was {56B2B4793051E7C9}Prefabs/Test/Base.et",
  "\tID \"1111111111111111\"",
  " /* block {56B2B4793051E7C9} */  UnknownKey 1 2 3",
  " components {",
  "  MeshObject \"{2222222222222222}\" {",
  "   Object \"{56B2B4793051E7C9}Prefabs/Test/Base.et\"   ",
  "   Longer \"56B2B4793051E7C9A\"",
  "   Lower \"{56b2b4793051e7c9}Prefabs/Test/Base.et\"",
  "  }",
  " }",
  "}",
  "",
].join("\r\n");

/** An Enforce script: the reference in a string, in a comment, and a bare hex run in code. */
const SCRIPT = [
  "// {56B2B4793051E7C9}Prefabs/Test/Base.et",
  "class EMCP_Test",
  "{",
  "\tprotected ResourceName m_Prefab = \"{56B2B4793051E7C9}Prefabs/Test/Base.et\";",
  "\tstatic const string HEX = \"56B2B4793051E7C9\";",
  "};",
  "",
].join("\n");

const META = [
  "MetaFileClass {",
  " Name \"{56B2B4793051E7C9}Prefabs/Test/Base.et\"",
  " Configurations {",
  "  CONFResourceClass PC {",
  "  }",
  " }",
  "}",
  "",
].join("\r\n");

describe("refactor_replace_guid keeps every byte outside the GUID", () => {
  it("rewrites the GUID in strings and scripts, never in a comment", () => {
    // 3 in the prefab: the parent, Object, Lower (the two comments are kept, the 17-digit run is
    // not one); in the script the string and the bare run count, the braced splice skips the run.
    expect(replaceGuidInContent(PREFAB, GUID, PROBE_GUID).matches).toBe(3);
    expect(replaceGuidInContent(SCRIPT, GUID, PROBE_GUID).matches).toBe(2);
    expect(replaceBracedGuid(SCRIPT, GUID, PROBE_GUID).matches).toBe(1);
    for (const t of [PREFAB, SCRIPT]) {
      expect(comments(replaceGuidInContent(t, GUID, PROBE_GUID).newContent)).toEqual(comments(t));
      expect(comments(replaceBracedGuid(t, GUID, PROBE_GUID).newContent)).toEqual(comments(t));
    }
  });

  it("splices a format without // comments over the whole text", () => {
    const xml = `<a href="http://x">//{${GUID}}Prefabs/Test/Base.et</a>\n`;
    expect(lexesComments("Data/a.xml")).toBe(false);
    expect(lexesComments("Prefabs/a.et")).toBe(true);
    expect(lexesComments("Scripts/Game/a.c")).toBe(true);
    expect(replaceBracedGuid(xml, GUID, PROBE_GUID, false).matches).toBe(1);
    expect(replaceGuidInContent(xml, GUID, PROBE_GUID, false).newContent).toBe(xml.replace(GUID, PROBE_GUID));
  });

  it("splices an extensionless or unlisted format over the whole text (allowlist, not denylist)", () => {
    // A URL's `//` or a stray `/*` would open a comment token if these were lexed; they are not.
    const text = `see http://x {${GUID}}Prefabs/Test/Base.et\r\nREM /* {${GUID}}Prefabs/Test/Base.et\r\n`;
    for (const path of ["README", "x.bat", "tools/x.py", "x.sh"]) {
      expect(lexesComments(path)).toBe(false);
    }
    for (const path of ["README", "x.bat"]) {
      const lex = lexesComments(path);
      const url = `http://x {${GUID}}Prefabs/Test/Base.et\n`;
      expect(replaceGuidInContent(url, GUID, PROBE_GUID, lex).matches).toBe(1);
      expect(replaceBracedGuid(url, GUID, PROBE_GUID, lex).matches).toBe(1);
      expect(replaceGuidInContent(text, GUID, PROBE_GUID, lex).matches).toBe(2);
      expect(replaceGuidInContent(text, GUID, PROBE_GUID, lex).newContent).toBe(text.split(GUID).join(PROBE_GUID));
    }
  });

  it("lexes the CST-edited formats outside the index tables: a .physmat or .meta comment keeps its reference", () => {
    for (const ext of [".meta", ".physmat", ".gamemat", ".vhcsurf", ".imageset", ".aw", ".ast", ".asy", ".ae", ".aex", ".pap", ".siga"]) {
      expect(lexesComments(`Data/a${ext}`)).toBe(true);
      expect(lexesComments(`Data/A${ext.toUpperCase()}`)).toBe(true);
    }
    const physmat =
      `PhysicsMaterial {\r\n // was {${GUID}}Prefabs/Test/Base.et\r\n` +
      ` Parent "{${GUID}}Prefabs/Test/Base.et"\r\n}\r\n`;
    const meta =
      `MetaFileClass {\r\n Name "{${GUID}}Prefabs/Test/Base.et"\r\n` +
      ` /* copied from {${GUID}}Prefabs/Test/Base.et */\r\n}\r\n`;
    for (const [path, t] of [
      ["Data/W.physmat", physmat],
      ["Prefabs/Test/Base.et.meta", meta],
    ] as const) {
      const lex = lexesComments(path);
      expect(lex).toBe(true);
      // Lexed: only the value outside the comment moves; whole-text would take both.
      expect(replaceGuidInContent(t, GUID, PROBE_GUID, false).matches).toBe(2);
      const r = replaceGuidInContent(t, GUID, PROBE_GUID, lex);
      expect(r.matches).toBe(1);
      expect(comments(r.newContent)).toEqual(comments(t));
      expect(replaceGuidInContent(r.newContent, PROBE_GUID, GUID, lex).newContent).toBe(t);
      expect(replaceBracedGuid(t, GUID, PROBE_GUID, lex).matches).toBe(1);
      const moved = rewriteRefs(t, GUID, "Prefabs/Test/Base.et", `${PROBE_DIR}Base.et`, lex);
      expect(moved.matches).toBe(1);
      expect(comments(moved.newContent)).toEqual(comments(t));
    }
  });

  it("replace then replace back gives the file byte for byte", () => {
    for (const t of [SCRIPT, META]) {
      const there = replaceGuidInContent(t, GUID, PROBE_GUID).newContent;
      expect(replaceGuidInContent(there, PROBE_GUID, GUID).newContent).toBe(t);
      const braced = replaceBracedGuid(t, GUID, PROBE_GUID).newContent;
      expect(replaceBracedGuid(braced, PROBE_GUID, GUID).newContent).toBe(t);
    }
    // The prefab's lower-case reference comes back upper-case (the tool emits canonical case);
    // every other byte is the prefab's own.
    const there = replaceGuidInContent(PREFAB, GUID, PROBE_GUID).newContent;
    expect(replaceGuidInContent(there, PROBE_GUID, GUID).newContent).toBe(
      PREFAB.replace("{56b2b4793051e7c9}", `{${GUID}}`),
    );
  });
});

describe("refactor_move_resource_path keeps every byte outside the reference", () => {
  const oldPath = "Prefabs/Test/Base.et";
  const newPath = `${PROBE_DIR}Base.et`;

  it("rewrites the reference in strings and scripts, never in a comment", () => {
    // The parent, Object and the lower-case GUID (the line comment is kept); the script's string.
    expect(rewriteRefs(PREFAB, GUID, oldPath, newPath).matches).toBe(3);
    expect(rewriteRefs(SCRIPT, GUID, oldPath, newPath).matches).toBe(1);
    for (const t of [PREFAB, SCRIPT]) {
      expect(comments(rewriteRefs(t, GUID, oldPath, newPath).newContent)).toEqual(comments(t));
    }
    // A format without // comments: the whole text, as before the move.
    expect(rewriteRefs(`// {${GUID}}${oldPath}\n`, GUID, oldPath, newPath, false).matches).toBe(1);
    // Extensionless and unlisted formats are not lexed: a URL does not hide the reference.
    for (const path of ["README", "x.bat"]) {
      const url = `http://x {${GUID}}${oldPath}\n`;
      expect(rewriteRefs(url, GUID, oldPath, newPath, lexesComments(path)).matches).toBe(1);
    }
  });

  it("leaves a longer path that starts with the moved one (Base.et vs Base.etx) untouched", () => {
    const longer = PREFAB.split("Base.et").join("Base.etx");
    expect(rewriteRefs(longer, GUID, oldPath, newPath)).toEqual({ newContent: longer, matches: 0 });
    // Beside a real reference, only that one moves.
    const both = `A "{${GUID}}${oldPath}"\r\nB "{${GUID}}${oldPath}x"\r\n`;
    expect(rewriteRefs(both, GUID, oldPath, newPath)).toEqual({
      newContent: `A "{${GUID}}${newPath}"\r\nB "{${GUID}}${oldPath}x"\r\n`,
      matches: 1,
    });
  });

  it("move then move back gives the file byte for byte", () => {
    for (const t of [SCRIPT, META]) {
      const there = rewriteRefs(t, GUID, oldPath, newPath).newContent;
      expect(rewriteRefs(there, GUID, newPath, oldPath).newContent).toBe(t);
    }
    // The prefab's lower-case reference comes back upper-case (the tool emits canonical case);
    // every other byte is the prefab's own.
    const there = rewriteRefs(PREFAB, GUID, oldPath, newPath).newContent;
    expect(rewriteRefs(there, GUID, newPath, oldPath).newContent).toBe(
      PREFAB.replace("{56b2b4793051e7c9}", `{${GUID}}`),
    );
  });

  it("rewrites only the path of the sidecar's Name line, and back", () => {
    const there = rewriteMetaName(META, oldPath, newPath)!;
    expect(there).toBe(META.replace(`}${oldPath}"`, `}${newPath}"`));
    expect(rewriteMetaName(there, newPath, oldPath)).toBe(META);
    expect(rewriteMetaName(META, "Prefabs/Other.et", newPath)).toBeNull();
    // A Name line in a comment is not the sidecar's Name; a longer path is not the moved one.
    // Both comment forms: a `//` line (which the pre-CST regex skipped too) and a `/* */` block
    // holding a whole Name line (which a line-anchored regex would take as the Name), each before
    // the real Name line.
    const commentForms = [
      ` // Name "{${GUID}}${oldPath}"\r\n Name `,
      ` /*\r\n Name "{${GUID}}${oldPath}"\r\n*/\r\n Name `,
    ];
    for (const form of commentForms) {
      const commented = META.replace(" Name ", form);
      const real = commented.lastIndexOf(`}${oldPath}"`) + 1; // the Name line, after the comment
      const moved = rewriteMetaName(commented, oldPath, newPath)!;
      expect(moved).toBe(commented.slice(0, real) + newPath + commented.slice(real + oldPath.length));
      expect(comments(moved)).toEqual(comments(commented));
    }
    expect(rewriteMetaName(META, "Prefabs/Test/Base.e", newPath)).toBeNull();
  });
});

// ── The vanilla corpus ───────────────────────────────────────────────────────

const open = openVanillaCorpus(loadBaseline(), { ignoreBaseline: true });
if (open.skip !== undefined) console.warn(`[write-safety] refactor splice corpus SKIPPED: ${open.skip}`);

const REF_RE = /\{([0-9A-F]{16})\}([^"\s}]+)/;

/** Every text .et and .conf, and the seeded .c sample, decoded as UTF-8. */
function loadCorpus(): { path: string; text: string }[] {
  const corpus = open.corpus!;
  const out: { path: string; text: string }[] = [];
  const paths = [...corpus.list("et"), ...corpus.list("conf"), ...corpus.sample("c")];
  for (const path of paths) {
    let buf: Buffer;
    try {
      buf = corpus.read(path);
    } catch {
      continue; // over the VFS size cap
    }
    if (sniffText(buf) !== "text") continue;
    const text = buf.toString("utf8");
    if (Buffer.from(text, "utf8").equals(buf)) out.push({ path, text });
  }
  return out;
}

describe.skipIf(open.skip !== undefined)(
  `the refactor splices on the vanilla .et, .conf and .c files${open.skip ? ` (SKIPPED: ${open.skip})` : ""}`,
  () => {
    const files = open.corpus ? loadCorpus() : [];

    it("gives every file back byte for byte when the GUID or path is absent", () => {
      expect(files.length).toBeGreaterThan(1000);
      const off: string[] = [];
      for (const f of files) {
        if (f.text.toUpperCase().includes(PROBE_GUID)) continue;
        if (replaceGuidInContent(f.text, PROBE_GUID, "FEDCBA9876543210").newContent !== f.text) off.push(f.path);
        if (rewriteRefs(f.text, PROBE_GUID, "a/b.et", "c/d.et").newContent !== f.text) off.push(f.path);
      }
      expect(off).toEqual([]);
    });

    it("replace_guid: replacing back gives every file byte for byte", () => {
      const off: string[] = [];
      let tripped = 0;
      for (const f of files) {
        const g = REF_RE.exec(f.text)?.[1];
        if (!g || f.text.toUpperCase().includes(PROBE_GUID)) continue;
        const there = replaceGuidInContent(f.text, g, PROBE_GUID).newContent;
        const braced = replaceBracedGuid(f.text, g, PROBE_GUID).newContent;
        if (!onlyExact(f.text, g)) continue; // a lower-case copy comes back canonical upper-case
        if (replaceGuidInContent(there, PROBE_GUID, g).newContent !== f.text) off.push(`${f.path} (back)`);
        if (comments(there).join("\0") !== comments(f.text).join("\0")) off.push(`${f.path} (comment)`);
        if (replaceBracedGuid(braced, PROBE_GUID, g).newContent !== f.text) off.push(`${f.path} (braced back)`);
        tripped++;
      }
      console.log(`[write-safety] replace_guid splice: ${tripped} files replaced and back byte-exact`);
      expect(off).toEqual([]);
      expect(tripped).toBeGreaterThan(1000);
    });

    it("move_resource_path: moving back gives every file byte for byte", () => {
      const off: string[] = [];
      let tripped = 0;
      for (const f of files) {
        const m = REF_RE.exec(f.text);
        if (!m || f.text.includes(PROBE_DIR)) continue;
        const [, g, p] = m as unknown as [string, string, string];
        const np = `${PROBE_DIR}${p}`;
        const there = rewriteRefs(f.text, g, p, np).newContent;
        if (!onlyExact(f.text, `{${g}}${p}`)) continue; // a case variant comes back as written in p
        if (rewriteRefs(there, g, np, p).newContent !== f.text) off.push(`${f.path} (back)`);
        if (comments(there).join("\0") !== comments(f.text).join("\0")) off.push(`${f.path} (comment)`);
        tripped++;
      }
      console.log(`[write-safety] move_resource_path splice: ${tripped} files moved and back byte-exact`);
      expect(off).toEqual([]);
      expect(tripped).toBeGreaterThan(1000);
    });
  },
);
