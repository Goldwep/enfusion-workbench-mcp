import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { existsSync } from "node:fs";
import { relative, extname } from "node:path";
import type { Config } from "../config.js";
import { validateProjectPath } from "../utils/safe-path.js";
import { PakVirtualFS } from "../pak/vfs.js";
import { resolveGameDataPath } from "../utils/game-paths.js";
import { listDirectory, getFileType, formatSize } from "../utils/dir-listing.js";
import { logger } from "../utils/logger.js";

/**
 * Build a file-name filter from the `pattern` argument. A bare extension
 * ('et', '.et') or '*.ext' matches by extension; any other form with '*' or
 * '?' is a glob on the whole file name. Matching ignores case.
 */
export function fileNameFilter(pattern: string): (name: string) => boolean {
  const p = pattern.trim();
  if (!/[*?]/.test(p) || /^\*\.[^*?]+$/.test(p)) {
    const want = (p.startsWith("*") ? p.slice(1) : p).replace(/^\.?/, ".").toLowerCase();
    return (name) => extname(name).toLowerCase() === want;
  }
  const rx = new RegExp(
    "^" +
      p
        .split("")
        .map((c) => (c === "*" ? ".*" : c === "?" ? "." : c.replace(/[.+^${}()|[\]\\]/g, "\\$&")))
        .join("") +
      "$",
    "i",
  );
  return (name) => rx.test(name);
}

/**
 * Resolve a virtual directory in the pak VFS ignoring case. The paks hold
 * folders that differ only by case ('UI' and 'ui'); the engine treats them as
 * one, so every matching spelling is returned and the caller merges them.
 */
export function resolvePakDirs(
  vfs: Pick<PakVirtualFS, "listDir">,
  virtualPath: string,
): string[] {
  const parts = virtualPath
    .replace(/\\/g, "/")
    .split("/")
    .filter((s) => s !== "" && s !== ".");
  let current = [""];
  for (const part of parts) {
    const want = part.toLowerCase();
    const next: string[] = [];
    for (const dir of current) {
      for (const e of vfs.listDir(dir)) {
        if (e.isDirectory && e.name.toLowerCase() === want) {
          next.push(dir ? `${dir}/${e.name}` : e.name);
        }
      }
    }
    if (next.length === 0) return [];
    current = next;
  }
  return current;
}

export function registerGameBrowse(server: McpServer, config: Config): void {
  server.registerTool(
    "game_browse",
    {
      description:
        "Browse base game data files (scripts, prefabs, configs). " +
        "Shows both unpacked files and contents of .pak archives transparently. " +
        "Do NOT try to use filesystem tools on the game install directory.",
      inputSchema: {
        path: z
          .string()
          .default("")
          .describe(
            "Subdirectory to list (e.g., 'Prefabs/Weapons', 'Scripts/Game/Character'). Omit for root.",
          ),
        pattern: z
          .string()
          .optional()
          .describe(
            "File filter: an extension ('*.et', '.et' or 'et') or a file-name glob with * and ? ('SCR_*.c'). Case is ignored.",
          ),
      },
    },
    async ({ path: subPath, pattern }) => {
      const basePath = resolveGameDataPath(config.gamePath);
      if (!basePath) {
        return {
          content: [
            {
              type: "text",
              text: `Base game not found at ${config.gamePath}. Set ENFUSION_GAME_PATH or ensure Arma Reforger is installed.`,
            },
          ],
          isError: true,
        };
      }

      try {
        const targetPath = subPath ? validateProjectPath(basePath, subPath) : basePath;

        const keep = pattern ? fileNameFilter(pattern) : null;
        const looseExists = existsSync(targetPath);
        const entries = (looseExists ? listDirectory(targetPath) : []).filter(
          (e) => e.isDirectory || !keep || keep(e.name),
        );
        let pakFound = false;

        // Merge entries from .pak archives. Directory names are matched
        // ignoring case and every spelling of a split folder is merged.
        try {
          const pakVfs = PakVirtualFS.get(config.gamePath);
          if (pakVfs) {
            const pakDirs = resolvePakDirs(pakVfs, subPath || "");
            pakFound = pakDirs.length > 0;
            const existing = new Set(entries.map((e) => e.name.toLowerCase()));

            for (const dir of pakDirs) {
              for (const pe of pakVfs.listDir(dir)) {
                if (existing.has(pe.name.toLowerCase())) continue;
                if (keep && !pe.isDirectory && !keep(pe.name)) continue;
                existing.add(pe.name.toLowerCase());
                entries.push({
                  name: pe.name,
                  isDirectory: pe.isDirectory,
                  size: pe.size,
                  type: pe.isDirectory ? "" : getFileType(pe.name),
                });
              }
            }
          }
        } catch (e) {
          logger.debug(`PAK VFS unavailable for game_browse: ${e}`);
        }

        if (subPath && !looseExists && !pakFound) {
          return {
            content: [
              {
                type: "text",
                text: `Directory not found in the game data: ${subPath}. Browse its parent (or the root) to see the folder names.`,
              },
            ],
            isError: true,
          };
        }

        // Re-sort after merging
        entries.sort((a, b) => {
          if (a.isDirectory !== b.isDirectory) return a.isDirectory ? -1 : 1;
          return a.name.localeCompare(b.name);
        });

        const relPath = relative(basePath, targetPath) || ".";

        const lines: string[] = [];
        lines.push(`Game: ${config.gamePath}`);
        lines.push(`Path: ${relPath === "." ? "(root)" : relPath}`);
        lines.push("");

        let fileCount = 0;
        let dirCount = 0;

        for (const entry of entries) {
          if (entry.isDirectory) {
            lines.push(`  ${entry.name}/`);
            dirCount++;
          } else {
            const typeTag = entry.type ? `[${entry.type}]` : "";
            const sizeStr = formatSize(entry.size);
            lines.push(`  ${entry.name.padEnd(40)} ${typeTag.padEnd(12)} ${sizeStr}`);
            fileCount++;
          }
        }

        lines.push("");
        lines.push(`Total: ${fileCount} files, ${dirCount} directories`);

        return { content: [{ type: "text", text: lines.join("\n") }] };
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        return {
          content: [{ type: "text", text: `Error browsing game files: ${msg}` }],
          isError: true,
        };
      }
    },
  );
}
