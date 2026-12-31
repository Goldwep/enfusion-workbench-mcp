/**
 * `animation_find_unused_clips` — pure logic.
 *
 * Find `.anm` clip files on disk that aren't referenced by any AGF / ASI / AGR
 * / character `.conf`. Pure-FS, read-only — outputs the set-diff between the
 * `.anm` files walked from disk and those referenced by the project's
 * animation graph + character configs.
 *
 * `.anm` files don't get indexed by `ProjectIndex` directly. We rely on a
 * recursive disk walk (mirroring `walkExtensions` in
 * `material-find-unused-textures.ts`) for the disk side, and a regex sweep
 * over the union of AGF/ASI/AGR/`.conf` raw-text contents on the reference
 * side. Regex matches `{16-hex-GUID}<path>.anm` resource refs — robust to
 * parse failures in malformed source files.
 *
 * Workshop projects are excluded by default — modders usually want to scan
 * their own user-mod content. Pass `includeWorkshop: true` to also walk
 * workshop project roots that show up in the ProjectIndex.
 */

import { statSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { readTextFileBounded } from "../utils/safe-read.js";
import { readMetaGuid } from "../project-index/meta-guid.js";
import { walkExtensions } from "../utils/walk-extensions.js";

// Re-export for backwards-compat with existing test imports.
export { walkExtensions };

/** File extensions that may carry `.anm` references in raw text. */
export const REFERENCING_EXTENSIONS: ReadonlySet<string> = new Set([
  ".agf",
  ".asi",
  ".agr",
  ".conf",
]);

/**
 * Captures `{16-hex}<path>.anm` resource refs from raw text. The path may
 * contain spaces (legal in folder names, e.g. `Anims/My Rifle/reload.anm`), so
 * it stops only at a quote, line break or brace; the lazy match plus the
 * lookahead ends it at the first `.anm` followed by a quote, whitespace, `}` or
 * end of text.
 */
const ANM_REF_RE = /\{([0-9A-Fa-f]{16})\}([^"\r\n{}]*?\.anm)(?=["\s}]|$)/gi;

/** Per-file metadata for the `unused.anm` list (size in bytes + ISO mtime). */
export interface UnusedAnmRow {
  /** Scan root the file belongs to: its projectId, or the root folder's name without one. */
  addon: string;
  /** Path of the unused .anm relative to that root, forward-slashed. */
  relPath: string;
  /** File size in bytes. */
  size: number;
  /** ISO-8601 last-modified timestamp (file mtime). */
  lastModified: string;
  /** The sidecar GUID, set only when another clip on disk carries the same one. */
  duplicateGuid?: string;
}

/** Clip files whose `.meta` sidecars carry one GUID (a clip copied together with its `.meta`). */
export interface DuplicateClipGuid {
  guid: string;
  files: { addon: string; relPath: string }[];
}

export interface FindUnusedClipsResult {
  /**
   * Total `.anm` files discovered on disk. Every file with a sidecar GUID counts, duplicates
   * included; files without one count once per relative path across roots.
   */
  totalOnDisk: number;
  /** Count of `.anm` paths referenced by any AGF / ASI / AGR / character .conf. */
  referencedCount: number;
  /** The unused list — `.anm` files on disk not referenced by anything we scanned. */
  unused: UnusedAnmRow[];
  /** Number of referencing files (AGF/ASI/AGR/.conf) we successfully read + scanned. */
  filesScanned: number;
  /** GUIDs that more than one clip file on disk carries, used or not. */
  duplicateGuids: DuplicateClipGuid[];
}

/**
 * Extract every `.anm` path referenced from raw file text. Strips the
 * `{GUID}` prefix so the result is a bare relative path, lowercased + forward-
 * slashed for clean set-diff against the disk-walk output.
 */
export function extractAnmRefs(content: string): Set<string> {
  return extractAnmRefParts(content).paths;
}

/**
 * The paths of every `.anm` reference in raw text, all together and per GUID (W5). A reference names
 * `{GUID}<path>`; matching on the path alone lets a same-path clip of another addon mask an
 * unused one, so the caller compares GUIDs where a clip's `.meta` sidecar gives one.
 */
export function extractAnmRefParts(content: string): {
  pathsByGuid: Map<string, Set<string>>;
  paths: Set<string>;
} {
  const pathsByGuid = new Map<string, Set<string>>();
  const paths = new Set<string>();
  // Each call resets lastIndex — regex is module-scoped + sticky-safe.
  ANM_REF_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = ANM_REF_RE.exec(content)) !== null) {
    const guid = m[1].toUpperCase();
    const path = m[2].toLowerCase().split("\\").join("/");
    paths.add(path);
    const ofGuid = pathsByGuid.get(guid);
    if (ofGuid) ofGuid.add(path);
    else pathsByGuid.set(guid, new Set([path]));
  }
  return { pathsByGuid, paths };
}

interface ClipEntry {
  row: UnusedAnmRow;
  guid: string | null;
  /** Lower-cased relPath. */
  lc: string;
}

/** Inputs for the pure analysis — describes one project root to scan. */
export interface ProjectScanRoot {
  /** Absolute path to the project root on disk. */
  rootPath: string;
  /** Names the root in the output rows; the root folder's name is used without one. */
  projectId?: string;
}

/**
 * Run the unused-clips analysis against `roots`. For each root, walk both
 * `.anm` files and referencing files (.agf/.asi/.agr/.conf), then set-diff.
 *
 * The disk-walk is per-root because the same relative path can exist in
 * different projects; each row names the root it came from. A file reached
 * through two overlapping roots is listed once, under the first of them.
 */
export function findUnusedClips(roots: ProjectScanRoot[]): FindUnusedClipsResult {
  // 1. Disk-walk for .anm files + capture per-file metadata. Every clip with a `.meta` sidecar
  //    GUID is its own entry, also when another file has the same path (W5) or the same GUID;
  //    one without a sidecar is keyed by its relative path, as before.
  const clips: ClipEntry[] = [];
  const byGuid = new Map<string, ClipEntry[]>();
  const seenFiles = new Set<string>();
  const seenPaths = new Set<string>();
  for (const root of roots) {
    const addon = root.projectId ?? basename(resolve(root.rootPath));
    const relPaths = walkExtensions(root.rootPath, new Set([".anm"]));
    for (const rel of relPaths) {
      const lc = rel.toLowerCase();
      const abs = join(root.rootPath, rel);
      const fileKey = process.platform === "win32" ? resolve(abs).toLowerCase() : resolve(abs);
      if (seenFiles.has(fileKey)) continue;
      seenFiles.add(fileKey);
      const guid = readMetaGuid(`${abs}.meta`);
      if (!guid) {
        if (seenPaths.has(lc)) continue; // keep first-seen metadata for stability
        seenPaths.add(lc);
      }
      let size = 0;
      let lastModified = "";
      try {
        const st = statSync(abs);
        size = st.size;
        lastModified = st.mtime.toISOString();
      } catch {
        // best-effort — leave defaults if stat fails
      }
      const entry: ClipEntry = { row: { addon, relPath: rel, size, lastModified }, guid, lc };
      clips.push(entry);
      if (guid) {
        const sharing = byGuid.get(guid);
        if (sharing) sharing.push(entry);
        else byGuid.set(guid, [entry]);
      }
    }
  }

  // 2. Walk referencing files (.agf/.asi/.agr/.conf) and union refs (paths, and paths per GUID).
  const referenced = new Set<string>();
  const pathsByGuid = new Map<string, Set<string>>();
  let filesScanned = 0;
  for (const root of roots) {
    const refFiles = walkExtensions(root.rootPath, REFERENCING_EXTENSIONS);
    for (const rel of refFiles) {
      const abs = join(root.rootPath, rel);
      let content: string;
      try {
        content = readTextFileBounded(abs);
      } catch {
        continue;
      }
      filesScanned++;
      const parts = extractAnmRefParts(content);
      for (const ref of parts.paths) referenced.add(ref);
      for (const [guid, paths] of parts.pathsByGuid) {
        const ofGuid = pathsByGuid.get(guid) ?? new Set<string>();
        for (const p of paths) ofGuid.add(p);
        pathsByGuid.set(guid, ofGuid);
      }
    }
  }

  // 3. Set-diff: anm-on-disk MINUS anm-referenced = unused. A clip with a sidecar GUID is
  //    used only by a reference carrying that GUID; without one the path decides. Among files
  //    sharing a referenced GUID the reference's path tells them apart; when it fits none of
  //    them (a stale path), all count as used.
  const namedBy = (c: ClipEntry, paths: Set<string>): boolean =>
    // The scan root can be a folder above the addon, so the reference's path may be a tail.
    [...paths].some((p) => c.lc === p || c.lc.endsWith(`/${p}`));
  const unused: UnusedAnmRow[] = [];
  for (const entry of clips) {
    let used: boolean;
    let sharing: ClipEntry[] = [];
    if (entry.guid) {
      const paths = pathsByGuid.get(entry.guid);
      sharing = byGuid.get(entry.guid) ?? [];
      used =
        paths !== undefined &&
        (sharing.length < 2 || namedBy(entry, paths) || !sharing.some((c) => namedBy(c, paths)));
    } else {
      used = referenced.has(entry.lc);
    }
    if (used) continue;
    unused.push(
      entry.guid && sharing.length > 1 ? { ...entry.row, duplicateGuid: entry.guid } : entry.row,
    );
  }
  unused.sort((a, b) => a.relPath.localeCompare(b.relPath) || a.addon.localeCompare(b.addon));

  const duplicateGuids: DuplicateClipGuid[] = [];
  for (const [guid, sharing] of byGuid) {
    if (sharing.length < 2) continue;
    duplicateGuids.push({
      guid,
      files: sharing.map((c) => ({ addon: c.row.addon, relPath: c.row.relPath })),
    });
  }

  return {
    totalOnDisk: clips.length,
    referencedCount: referenced.size,
    unused,
    filesScanned,
    duplicateGuids,
  };
}

// ── Formatting helpers ───────────────────────────────────────────────────────

/** Human-friendly byte formatter. Defaults to KB/MB/GB binary units. */
export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB"];
  let n = bytes / 1024;
  let i = 0;
  while (n >= 1024 && i < units.length - 1) {
    n /= 1024;
    i++;
  }
  return `${n.toFixed(1)} ${units[i]}`;
}

/** Slice the ISO timestamp down to the date portion (YYYY-MM-DD). */
export function formatModifiedDate(iso: string): string {
  if (!iso) return "(unknown)";
  // Be tolerant — anything not ISO-shaped just renders as-is.
  const i = iso.indexOf("T");
  return i >= 0 ? iso.slice(0, i) : iso;
}

export function formatUnusedClipsMarkdown(input: {
  projectLabel: string;
  result: FindUnusedClipsResult;
}): string {
  const { projectLabel, result } = input;
  const { totalOnDisk, referencedCount, unused, filesScanned, duplicateGuids } = result;
  const lines: string[] = [];
  lines.push(`## Unused .anm clips in ${projectLabel}`);
  lines.push("");
  lines.push(`Total .anm on disk: ${totalOnDisk}`);
  lines.push(`Referenced: ${referencedCount}`);
  lines.push(`Unused: ${unused.length}`);
  lines.push(`(scanned ${filesScanned} .agf/.asi/.agr/.conf file(s) for references)`);
  if (duplicateGuids.length > 0) {
    lines.push("");
    lines.push(`Duplicate GUIDs: ${duplicateGuids.length} (one .meta GUID on several clip files)`);
    for (const d of duplicateGuids) {
      lines.push(`- {${d.guid}}: ${d.files.map((f) => `${f.relPath} (${f.addon})`).join(", ")}`);
    }
  }
  lines.push("");
  if (unused.length === 0) {
    lines.push(
      "No unused .anm clips found — every clip on disk is referenced by at least one AGF / ASI / AGR / .conf.",
    );
    return lines.join("\n");
  }
  lines.push("| Addon | File | Size | Last Modified |");
  lines.push("|---|---|---|---|");
  for (const row of unused) {
    lines.push(
      `| ${row.addon} | ${row.relPath}${row.duplicateGuid ? " (duplicate GUID)" : ""} | ${formatBytes(row.size)} | ${formatModifiedDate(row.lastModified)} |`,
    );
  }
  return lines.join("\n");
}

export function formatUnusedClipsJson(input: {
  projectLabel: string;
  result: FindUnusedClipsResult;
}): string {
  const { projectLabel, result } = input;
  return JSON.stringify(
    {
      project: projectLabel,
      totalOnDisk: result.totalOnDisk,
      referencedCount: result.referencedCount,
      filesScanned: result.filesScanned,
      unused: result.unused,
      duplicateGuids: result.duplicateGuids,
    },
    null,
    2,
  );
}
