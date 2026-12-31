/**
 * Reference splices through the lossless tokenizer (src/formats/enfusion-cst.ts `tokenize`, whose
 * tokens cover every character exactly once). Used by refactor_replace_guid and
 * refactor_move_resource_path (write-safety audit, plan section 11 criterion 7, FINISH-PLAN R9
 * "Move them"): a match is rewritten only outside a comment token, and every byte outside a
 * rewritten match is kept as it was.
 *
 * The tokenizer's lexing (`//` and `/* *\/` comments, one-line `"` strings with `\` escapes) is the
 * Enfusion resource text format's and Enforce Script's. Two lists are lexed: the formats the
 * project index reads as Enfusion text or sweeps for references (resource-scan.ts
 * `isParsedTextPath`: its SCANNABLE_EXTENSIONS and REF_SWEEP_EXTENSIONS tables, `.c` included),
 * and CST_EDITED_EXTENSIONS below, the formats another tool of this repo already edits through
 * the same lossless parser. Every other file (markup, plain text, JSON, batch files, an
 * extensionless README, and any Enfusion format on neither list) is spliced over the whole text,
 * as before the move, so a URL or a stray `/*` there never hides a reference: see
 * `lexesComments`.
 */
import { extname } from "node:path";
import { isParsedTextPath } from "../project-index/resource-scan.js";
import { tokenize } from "../formats/enfusion-cst.js";

/**
 * Enfusion text formats outside the index tables that a tool here parses with the lossless parser
 * (src/formats/enfusion-cst.ts) and writes back, each checked against that tool's source:
 * - `.meta`: meta_file (src/tools/meta-file.ts, parseCstBytes).
 * - `.physmat` `.gamemat` `.vhcsurf`: config_edit (src/tools/config-edit.ts CONFIG_EDIT_EXTENSIONS).
 * - `.imageset`: imageset (src/tools/imageset.ts, parseCstBytes).
 * - `.aw` `.ast` `.asy` `.ae` `.aex`: animation_workspace (src/tools/animation-workspace.ts
 *   TEXT_EXTS, its duplicate renders each copy from the parsed document); `.ast` also animation_set.
 * - `.pap` `.siga`: procanim (src/tools/procanim.ts edit and create, through
 *   src/procanim/model.ts parseCst / parseCstBytes).
 */
export const CST_EDITED_EXTENSIONS: ReadonlySet<string> = new Set([
  ".meta",
  ".physmat",
  ".gamemat",
  ".vhcsurf",
  ".imageset",
  ".aw",
  ".ast",
  ".asy",
  ".ae",
  ".aex",
  ".pap",
  ".siga",
]);

/**
 * True when `path`'s format uses the `//` and `/* *\/` comments the tokenizer reads: an allowlist
 * (the index's Enfusion text and reference-sweep extensions, and CST_EDITED_EXTENSIONS), false for
 * any other or no extension.
 */
export function lexesComments(path: string): boolean {
  return isParsedTextPath(path) || CST_EDITED_EXTENSIONS.has(extname(path).toLowerCase());
}

/** The [start, end) offsets of every comment token in `content`, in order. */
export function commentSpans(content: string): [number, number][] {
  return tokenize(content)
    .filter((t) => t.kind === "comment")
    .map((t) => [t.start, t.end]);
}

/**
 * Replaces every match of the global regex `re` that does not start inside a comment token (when
 * `skipComments`), with `replacer(match)`. Bytes outside a replaced match are copied unchanged.
 */
export function replaceOutsideComments(
  content: string,
  re: RegExp,
  replacer: (match: string) => string,
  skipComments = true,
): { newContent: string; matches: number } {
  if (!re.global) throw new Error("replaceOutsideComments needs a global RegExp");
  const comments = skipComments ? commentSpans(content) : [];
  let ci = 0;
  let matches = 0;
  let out = "";
  let last = 0;
  for (const m of content.matchAll(re)) {
    const at = m.index!;
    while (ci < comments.length && comments[ci]![1] <= at) ci++;
    if (ci < comments.length && comments[ci]![0] <= at) continue; // inside a comment: kept
    out += content.slice(last, at) + replacer(m[0]);
    last = at + m[0].length;
    matches++;
  }
  return { newContent: matches === 0 ? content : out + content.slice(last), matches };
}
