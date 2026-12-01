/**
 * `find_unused_resources` — paginated list of resources with zero inbound
 * references (no inheritance / asset_path / dep / value points at them).
 *
 * Use case: pre-publish cleanup. The dry-run nature is implicit — this tool
 * only lists, never deletes. `refactor_remove_unused` (L5) consumes the same
 * underlying query and adds confirm-flag + actual deletion.
 *
 * Cursor: opaque base64url, bound to (source, version). Pagination matches
 * `find-references.ts` shape.
 */

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { ProjectIndex } from "../project-index/project-index.js";
import type { ResourceRow, ResourceSource } from "../project-index/types.js";

// ── Cursor ───────────────────────────────────────────────────────────────────

interface CursorPayload {
  /** Offset to resume from. */
  o: number;
  /** Source filter the cursor was issued for (string or `*` for "no filter"). */
  s: ResourceSource | "*";
  /** Schema version, for forward compatibility. */
  v: 1;
}

export function encodeCursor(p: CursorPayload): string {
  return Buffer.from(JSON.stringify(p), "utf-8").toString("base64url");
}

export function decodeCursor(
  s: string,
  expectedSource: ResourceSource | "*",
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
    throw new Error(
      "Invalid cursor: cursors are bound to a specific source filter",
    );
  }
  return parsed;
}

// ── Formatter ────────────────────────────────────────────────────────────────

/**
 * A087: the index parses references from resource-scan.ts SCANNABLE_EXTENSIONS
 * and regex-sweeps REF_SWEEP_EXTENSIONS (.layer .c .bt .ct .agr .agf .asi) for
 * `{GUID}path` strings only. A reference there written as a bare path (e.g. a
 * script's Resource.Load("Prefabs/X.et")) is not seen, and meshes (.xob, which
 * name their materials) are not read, so such a resource is listed as unused.
 * A115: the parser reads only the first root node of a parsed file, so a
 * reference that sits only in a later root of a multi-root file is not seen.
 */
export const UNSCANNED_REFERRERS_CAVEAT =
  "Caveat: references are parsed from .gproj .conf .et .layout .ent .emat .ptc .styles .st .acp .sig .afm files. " +
  "In world layers (.layer), scripts (.c), behaviour trees (.bt), .ct, animation graphs (.agr .agf) and .asi files only references written with their {GUID} are counted; " +
  "a bare path there (e.g. Resource.Load(\"Prefabs/X.et\") in a script) is NOT counted, a reference only in a later root of a multi-root parsed file is NOT counted, " +
  "and meshes (.xob, which name their .emat materials) are not read, " +
  "so a resource listed here can still be in use. Check prefabs, configs and materials against those files before deleting anything.";

export function formatUnusedPage(input: {
  rows: ResourceRow[];
  total: number;
  offset: number;
  sourceFilter: ResourceSource | "*";
  nextCursor: string | null;
}): string {
  const { rows, total, offset, sourceFilter, nextCursor } = input;
  const lines: string[] = [];
  const filterSuffix = sourceFilter !== "*" ? ` [source=${sourceFilter}]` : "";
  if (total === 0) {
    return `No unused resources found${filterSuffix}. Index may be empty, or every indexed resource has at least one inbound reference.`;
  }
  const start = offset + 1;
  const end = offset + rows.length;
  const word = total !== 1 ? "resources" : "resource";
  lines.push(`Found ${total} unused ${word}${filterSuffix} (showing ${start}–${end}):`);
  lines.push("");
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    const cls = r.class_name ? ` [${r.class_name}]` : "";
    lines.push(
      `  ${start + i}. ${r.file_path} — ${r.root_type}${cls} {${r.guid}} (source=${r.source})`,
    );
  }
  lines.push("");
  lines.push(`total_count: ${total}`);
  if (nextCursor) {
    lines.push(`next_cursor: ${nextCursor}`);
    lines.push("");
    lines.push(
      "Call `find_unused_resources` again with `cursor` set to the value above for the next page.",
    );
  } else {
    lines.push("(no more pages)");
  }
  lines.push("");
  lines.push(UNSCANNED_REFERRERS_CAVEAT);
  return lines.join("\n");
}

// ── Registration ─────────────────────────────────────────────────────────────

export function registerFindUnusedResources(
  server: McpServer,
  index: ProjectIndex,
): void {
  server.registerTool(
    "find_unused_resources",
    {
      description:
        "List resources with zero inbound references — orphans that no inheritance / asset_path / dep / value entry points at. " +
        "Use this before publishing a mod to find candidate dead assets, or for general index hygiene. " +
        "References are parsed from .gproj/.conf/.et/.layout/.ent/.emat/.ptc/.styles/.st/.acp/.sig/.afm files; " +
        ".layer/.c/.bt/.ct/.agr/.agf/.asi files count only references written with their {GUID}, and meshes (.xob) are not read, " +
        "so a resource used only by a bare path with no {GUID} (e.g. in a script), only in a later root of a multi-root parsed file, " +
        "or only by a mesh is still listed; verify before pruning. " +
        "Read-only; pair with `refactor_remove_unused` (L5) when ready to actually delete. Paginate via `cursor`.",
      inputSchema: {
        source: z
          .enum(["user", "core", "workshop"])
          .optional()
          .describe("Optional source filter — usually you want `user` to ignore vanilla content"),
        limit: z
          .number()
          .min(1)
          .max(200)
          .default(50)
          .describe("Max resources per page (1-200, default 50)"),
        cursor: z
          .string()
          .optional()
          .describe("Opaque pagination token from a previous response's next_cursor"),
      },
    },
    async ({ source, limit, cursor }) => {
      try {
        const sourceKey: ResourceSource | "*" = source ?? "*";
        const offset = cursor ? decodeCursor(cursor, sourceKey).o : 0;
        const result = index.findUnusedResources({ source, limit, offset });
        const nextOffset = result.offset + result.rows.length;
        const hasMore = nextOffset < result.total;
        const nextCursor = hasMore
          ? encodeCursor({ o: nextOffset, s: sourceKey, v: 1 })
          : null;
        const text = formatUnusedPage({
          rows: result.rows,
          total: result.total,
          offset: result.offset,
          sourceFilter: sourceKey,
          nextCursor,
        });
        return { content: [{ type: "text" as const, text }] };
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        return {
          content: [
            { type: "text" as const, text: `Error listing unused resources: ${msg}` },
          ],
          isError: true,
        };
      }
    },
  );
}
