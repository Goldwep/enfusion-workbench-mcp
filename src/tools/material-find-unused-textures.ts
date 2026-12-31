/**
 * `material_find_unused_textures` — paginated list of `.edds` files that no
 * `.emat` references.
 *
 * `.edds` files aren't in `SCANNABLE_EXTENSIONS`, so they never appear in the
 * `resources` table. Instead this tool walks `config.projectPath` (or, with
 * `project_id`, that project's root; textures owned by a nested project are
 * dropped) for `.edds` files on disk, then re-parses every `.emat` in every
 * project to collect texture path refs. The diff is the unused-textures list.
 *
 * The `.emat` set is filterable by `source` so callers can scope unused-checks
 * to their user-mod content without seeing every referenced core texture.
 * Pagination follows the cursor pattern in `find-references.ts` and is bound
 * to the (source, project_id) filters: cursors from one can't be silently reused.
 *
 * Constructor takes `Config` for the disk walk root — even though the spec
 * signature suggested `(server, index)`, accessing the filesystem requires
 * `projectPath`. Matches the dep set used by `scenario-inspect`.
 */

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { readFileSync } from "node:fs";
import { dirname, extname, relative, resolve } from "node:path";
import { z } from "zod";
import type { Config } from "../config.js";
import { parse } from "../formats/enfusion-text.js";
import { ProjectIndex } from "../project-index/project-index.js";
import { readMetaGuid } from "../project-index/meta-guid.js";
import type { ResourceSource } from "../project-index/types.js";
import { logger } from "../utils/logger.js";
import { walkExtensions } from "../utils/walk-extensions.js";

// Re-export for backwards-compat — callers/tests that imported walkExtensions
// from this module keep working without churn.
export { walkExtensions };

// ── Cursor ───────────────────────────────────────────────────────────────────

interface CursorPayload {
  /** Offset to resume from. */
  o: number;
  /** Source filter the cursor was issued for (string or `*` for "no filter"). */
  s: ResourceSource | "*";
  /** project_id filter the cursor was issued for. Absent (older cursors) or `*` = no filter. */
  p?: string;
  /** Schema version. */
  v: 1;
}

export function encodeCursor(p: CursorPayload): string {
  return Buffer.from(JSON.stringify(p), "utf-8").toString("base64url");
}

export function decodeCursor(
  s: string,
  expectedSource: ResourceSource | "*",
  expectedProjectId = "*",
): CursorPayload {
  let parsed: CursorPayload;
  try {
    parsed = JSON.parse(Buffer.from(s, "base64url").toString("utf-8")) as CursorPayload;
  } catch {
    throw new Error("Invalid cursor: not base64url-encoded JSON");
  }
  if (!parsed || parsed.v !== 1) {
    throw new Error("Invalid cursor: unsupported version");
  }
  if (typeof parsed.o !== "number" || !Number.isInteger(parsed.o) || parsed.o < 0) {
    throw new Error("Invalid cursor: bad offset");
  }
  if (parsed.s !== expectedSource) {
    throw new Error("Invalid cursor: cursors are bound to a specific source filter");
  }
  if ((parsed.p ?? "*") !== expectedProjectId) {
    throw new Error(
      "Invalid cursor: cursors are bound to a specific project_id filter; " +
        "call again without `cursor` to start over with this project_id",
    );
  }
  return parsed;
}

// ── Parse helpers ────────────────────────────────────────────────────────────

/** `{16-hex}<path>`-shaped refs used to pick texture paths out of .emat values. */
const GUID_REF_RE = /\{([0-9A-Fa-f]{16})\}([^"\s}]*\.edds)/gi;

/**
 * Extract every `.edds` path referenced from a parsed `.emat` body. Paths
 * are lowercased + forward-slashed so they compare cleanly against the
 * disk-walked `.edds` list.
 */
export function extractEddsRefs(content: string): Set<string> {
  const refs = new Set<string>();
  let m: RegExpExecArray | null;
  GUID_REF_RE.lastIndex = 0;
  while ((m = GUID_REF_RE.exec(content)) !== null) {
    refs.add(m[2].toLowerCase().split("\\").join("/"));
  }
  return refs;
}

/**
 * The paths of every `.edds` reference in an `.emat` body, all together and per GUID (W5). A reference names
 * `{GUID}<path>`; matching on the path alone lets a same-path texture of another addon mask an
 * unused one, so the caller compares GUIDs where a texture's `.meta` sidecar gives one.
 */
export function extractEddsRefParts(content: string): {
  pathsByGuid: Map<string, Set<string>>;
  paths: Set<string>;
} {
  const pathsByGuid = new Map<string, Set<string>>();
  const paths = new Set<string>();
  let m: RegExpExecArray | null;
  GUID_REF_RE.lastIndex = 0;
  while ((m = GUID_REF_RE.exec(content)) !== null) {
    const guid = m[1].toUpperCase();
    const path = m[2].toLowerCase().split("\\").join("/");
    paths.add(path);
    const ofGuid = pathsByGuid.get(guid);
    if (ofGuid) ofGuid.add(path);
    else pathsByGuid.set(guid, new Set([path]));
  }
  return { pathsByGuid, paths };
}

/** At most this many duplicate GUIDs are written out in the note; the rest are counted. */
const MAX_DUPLICATES_SHOWN = 10;

// ── Formatter ────────────────────────────────────────────────────────────────

export function formatUnusedTexturesPage(input: {
  rows: string[];
  total: number;
  offset: number;
  sourceFilter: ResourceSource | "*";
  nextCursor: string | null;
  ematCount: number;
  /** Indexed .emat files that could not be read (their refs are missing from the check). */
  ematUnread?: number;
  /** project_id the texture scan was limited to (paths are then relative to its root). */
  projectFilter?: string;
  /** Project ids found under the scan root when no project_id was given (note shown when 2+). */
  projectsUnderRoot?: string[];
  /** GUIDs that several scanned .edds files' `.meta` sidecars carry, with those files. */
  duplicateGuids?: { guid: string; files: string[] }[];
}): string {
  const { rows, total, offset, sourceFilter, nextCursor, ematCount } = input;
  const filterSuffix =
    (input.projectFilter ? ` [project=${input.projectFilter}]` : "") +
    (sourceFilter !== "*" ? ` [emat source=${sourceFilter}]` : "");
  const dups = input.duplicateGuids ?? [];
  const notes =
    (input.ematUnread
      ? ` ${input.ematUnread} indexed .emat file(s) could not be read; textures only they use show as unused.`
      : "") +
    (input.projectsUnderRoot && input.projectsUnderRoot.length > 1
      ? ` The scan covered ${input.projectsUnderRoot.length} projects; pass \`project_id\` to limit it to one: ` +
        `${input.projectsUnderRoot.join(", ")}.`
      : "") +
    (dups.length > 0
      ? ` ${dups.length} .meta GUID(s) are on more than one .edds file: ` +
        dups
          .slice(0, MAX_DUPLICATES_SHOWN)
          .map((d) => `{${d.guid}}: ${d.files.join(", ")}`)
          .join("; ") +
        (dups.length > MAX_DUPLICATES_SHOWN ? `; and ${dups.length - MAX_DUPLICATES_SHOWN} more.` : ".")
      : "");
  if (total === 0) {
    return (
      `No unused textures found${filterSuffix}. ` +
      `Scanned ${ematCount} .emat file(s); every .edds on disk is referenced by at least one.` +
      notes
    );
  }
  const start = offset + 1;
  const end = offset + rows.length;
  const word = total !== 1 ? "textures" : "texture";
  const lines: string[] = [];
  lines.push(
    `Found ${total} unused ${word}${filterSuffix} (showing ${start}-${end}; scanned ${ematCount} .emat file(s)):` +
      notes,
  );
  lines.push("");
  for (let i = 0; i < rows.length; i++) {
    lines.push(`  ${start + i}. ${rows[i]}`);
  }
  lines.push("");
  lines.push(`total_count: ${total}`);
  if (nextCursor) {
    lines.push(`next_cursor: ${nextCursor}`);
    lines.push("");
    lines.push(
      "Call `material_find_unused_textures` again with `cursor` set to the value above for the next page.",
    );
  } else {
    lines.push("(no more pages)");
  }
  return lines.join("\n");
}

// ── Registration ─────────────────────────────────────────────────────────────

export function registerMaterialFindUnusedTextures(
  server: McpServer,
  index: ProjectIndex,
  config: Config,
): void {
  server.registerTool(
    "material_find_unused_textures",
    {
      description:
        "Find `.edds` texture files that no `.emat` material references. " +
        "Walks the project filesystem for `.edds` files, parses every indexed `.emat` for texture refs, " +
        "and returns the disk paths that no material uses. " +
        "Pass `project_id` to list only one addon's textures (materials in every project still count as uses). " +
        "Use this before publishing a mod to prune dead texture assets. " +
        "Read-only; pair with manual deletion when ready. Paginate via `cursor`.",
      inputSchema: {
        source: z
          .enum(["user", "core", "workshop"])
          .optional()
          .describe("Optional source filter scoping which `.emat` files to consider (usually `user`)"),
        project_id: z
          .string()
          .min(1)
          .optional()
          .describe(
            "Limit the texture scan to one indexed project's ID (from .gproj); paths are then relative to its root. " +
              "Materials in all projects still count as references.",
          ),
        limit: z
          .number()
          .min(1)
          .max(200)
          .default(50)
          .describe("Max unused textures per page (1-200, default 50)"),
        cursor: z
          .string()
          .optional()
          .describe("Opaque pagination token from a previous response's next_cursor"),
      },
    },
    async ({ source, project_id, limit, cursor }) => {
      try {
        const sourceKey: ResourceSource | "*" = source ?? "*";
        const projectKey = project_id ?? "*";
        const offset = cursor ? decodeCursor(cursor, sourceKey, projectKey).o : 0;

        // 1. Disk-walk for `.edds` files under the project root. A material names a texture by
        //    its path inside its addon (`Textures/x.edds`), while the walk answers paths from the
        //    project root (`MyMod/Textures/x.edds` when that root is the addons folder). Each
        //    texture is keyed by its path inside the indexed project that owns it, falling back
        //    to the walk path when no indexed project holds it. With `project_id`, only that
        //    project's root is walked and textures owned by a nested project are dropped.
        let scanRoot = config.projectPath;
        if (project_id) {
          const root = index.resolveAbsPath(project_id, ".");
          if (!root) {
            const known = index.listProjectIds();
            const shown = known.slice(0, 50).join(", ") + (known.length > 50 ? ", ..." : "");
            return {
              content: [
                {
                  type: "text" as const,
                  text:
                    `Error finding unused textures: unknown project_id "${project_id}". ` +
                    (known.length ? `Known project ids: ${shown}.` : "No projects are indexed."),
                },
              ],
              isError: true,
            };
          }
          scanRoot = root;
        }
        const allEdds = walkExtensions(scanRoot, new Set([".edds"]));
        // One resolveOwningProject call per directory, not per file.
        const ownerByDir = new Map<string, { id: string; root_path: string } | null>();
        const ownerOf = (abs: string): { id: string; root_path: string } | null => {
          const dir = dirname(abs);
          let owner = ownerByDir.get(dir);
          if (owner === undefined) {
            owner = index.resolveOwningProject(abs);
            ownerByDir.set(dir, owner);
          }
          return owner;
        };
        // Display path (walk-relative, lowercased as before) -> addon-relative key + sidecar GUID.
        const eddsKeys = new Map<string, { key: string; guid: string | null }>();
        // Sidecar GUID -> display paths carrying it (several when a .meta was copied along).
        const shownByGuid = new Map<string, string[]>();
        const projectsUnderRoot = new Set<string>();
        for (const walked of allEdds) {
          const abs = resolve(scanRoot, walked);
          const owner = ownerOf(abs);
          if (owner) projectsUnderRoot.add(owner.id);
          if (project_id && owner?.id !== project_id) continue;
          const key = owner ? relative(owner.root_path, abs).split("\\").join("/") : walked;
          const shown = walked.toLowerCase();
          const guid = readMetaGuid(`${abs}.meta`);
          eddsKeys.set(shown, { key: key.toLowerCase(), guid });
          if (guid) shownByGuid.set(guid, [...(shownByGuid.get(guid) ?? []), shown]);
        }

        // 2. Every indexed `.emat` of the source filter, read from its own project's root
        //    (an index file_path is relative to the project that owns it, not to projectPath).
        const referenced = new Set<string>();
        const pathsByGuid = new Map<string, Set<string>>();
        let ematCount = 0;
        let ematUnread = 0;
        for (const row of index.listIndexedProjectFiles(source)) {
          if (extname(row.file_path).toLowerCase() !== ".emat") continue;
          if (!row.root_path) {
            ematUnread++;
            continue;
          }
          const abs = resolve(row.root_path, row.file_path);
          let content: string;
          try {
            content = readFileSync(abs, "utf-8");
          } catch (e) {
            ematUnread++;
            logger.debug(
              `material_find_unused_textures: skip unreadable .emat ${abs} (${e instanceof Error ? e.message : String(e)})`,
            );
            continue;
          }
          ematCount++;
          // Regex over raw text is robust to parse failures in stray
          // .emat files — we'd rather lose one material's refs than
          // abort the whole audit. Validates structure via parse() too
          // in case the regex matched something inside a quoted body.
          try {
            parse(content);
          } catch {
            // Fall through — we still pick up refs the regex finds.
          }
          const parts = extractEddsRefParts(content);
          for (const ref of parts.paths) {
            referenced.add(ref);
          }
          for (const [guid, paths] of parts.pathsByGuid) {
            const ofGuid = pathsByGuid.get(guid) ?? new Set<string>();
            for (const p of paths) ofGuid.add(p);
            pathsByGuid.set(guid, ofGuid);
          }
        }

        // 3. Diff: `.edds` files on disk not referenced by any `.emat`. A texture with a `.meta`
        //    GUID is used only by a reference carrying that GUID (W5); without a sidecar the
        //    addon-relative path decides, as before. Among files sharing a referenced GUID the
        //    reference's path tells them apart; when it fits none of them, all count as used.
        const unused: string[] = [];
        for (const [shown, entry] of eddsKeys) {
          let used: boolean;
          if (entry.guid) {
            const paths = pathsByGuid.get(entry.guid);
            const sharing = shownByGuid.get(entry.guid) ?? [];
            used =
              paths !== undefined &&
              (sharing.length < 2 ||
                paths.has(entry.key) ||
                !sharing.some((s) => paths.has(eddsKeys.get(s)?.key ?? "")));
          } else {
            used = referenced.has(entry.key);
          }
          if (!used) unused.push(shown);
        }
        unused.sort();

        // 4. Page the result.
        const total = unused.length;
        const pageRows = unused.slice(offset, offset + limit);
        const nextOffset = offset + pageRows.length;
        const hasMore = nextOffset < total;
        const nextCursor = hasMore
          ? encodeCursor({ o: nextOffset, s: sourceKey, p: projectKey, v: 1 })
          : null;

        const text = formatUnusedTexturesPage({
          rows: pageRows,
          total,
          offset,
          sourceFilter: sourceKey,
          nextCursor,
          ematCount,
          ematUnread,
          projectFilter: project_id,
          projectsUnderRoot: project_id ? undefined : [...projectsUnderRoot].sort(),
          duplicateGuids: [...shownByGuid]
            .filter(([, files]) => files.length > 1)
            .map(([guid, files]) => ({ guid, files })),
        });
        return { content: [{ type: "text" as const, text }] };
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        return {
          content: [
            { type: "text" as const, text: `Error finding unused textures: ${msg}` },
          ],
          isError: true,
        };
      }
    },
  );
}
