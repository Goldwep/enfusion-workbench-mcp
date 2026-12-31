/**
 * Resource scanner for the project-index.
 *
 * Walks a project root and writes one `resources` row per registered
 * resource FILE (schema v4). The resource GUID is the one `{GUID}path`
 * references use: the `Name` line of the file's `.meta` sidecar, or a
 * `.gproj`'s `GUID` property (see meta-guid.ts for why a root `ID` or node
 * id is never that GUID). Every file with a sidecar is a resource, text or
 * binary (.edds, .xob, ...); Enfusion text files we recognize (.gproj,
 * .conf, .et, .layout, .ent, ...) are also parsed so the crawler can scan
 * their references and the row carries the root type / class / parent.
 *
 * Per-file metadata (mtime + size, plus the sidecar's mtime + size in the
 * `hash` column) is tracked in the `files` table so re-scans skip unchanged
 * files, and a sidecar edit alone (a GUID change) still re-reads the file.
 *
 * Reconciliation (audit refactor-index-04): after the walk, `files`,
 * `resources` and `resource_refs` rows of this project whose file is no
 * longer on disk are deleted, so a file removed while the server was down
 * (or one the watcher does not watch) cannot linger as a ghost row.
 *
 * Parse errors are tolerated: the offending file is recorded in the
 * `errors` array of the returned ScanResult and its `files` row is still
 * updated, so a re-scan won't endlessly retry the same broken file.
 */

import Database from "better-sqlite3";
import { readdirSync, statSync, readFileSync } from "node:fs";
import { join, relative, extname } from "node:path";
import { parse, type EnfusionNode } from "../formats/enfusion-text.js";
import { logger } from "../utils/logger.js";
import { readMetaGuid } from "./meta-guid.js";
import type { ResourceSource } from "./types.js";

// ── Constants ────────────────────────────────────────────────────────────────

/**
 * File extensions we parse as Enfusion text (for references and the root
 * type / class / parent columns).
 *
 * L4-1 added `.emat` (materials), `.ptc` (particles), `.styles` (UI styles),
 * `.st` (string-table runtimes). All four use the same Enfusion text-container
 * grammar — the parser + ref-scan handle them transparently.
 */
const SCANNABLE_EXTENSIONS = new Set<string>([
  ".gproj",
  ".conf",
  ".et",
  ".layout",
  ".ent",
  ".emat",
  ".ptc",
  ".styles",
  ".st",
  // Audio Editor text files (W5): sound projects, signals, final mixers.
  ".acp",
  ".sig",
  ".afm",
]);

/**
 * A115: text files the legacy parser cannot read whole (multi-root world
 * layers, scripts, behaviour trees, animation graphs) but that reference
 * resources. Their `{GUID}path` strings are read by a regex sweep, so a
 * prefab placed only in a layer, or named only in a script, is not reported
 * as unused. A reference written without its `{GUID}` (a bare path in a
 * script) is still not seen.
 */
const REF_SWEEP_EXTENSIONS = new Set<string>([
  ".layer",
  ".c",
  ".bt",
  ".ct",
  ".agr",
  ".agf",
  ".asi",
]);

/** A `{GUID}path` reference with a path: bare braced ids (component ids) are not refs. */
const SWEEP_REF_RE = /\{[0-9A-Fa-f]{16}\}[A-Za-z0-9_$.-][^"'\s<>|]*/g;

/**
 * Prefix on a swept file's `files.hash`. Bump it when the sweep changes so
 * an existing index re-reads those files instead of skipping them as unchanged.
 */
const SWEEP_SIG_TAG = "sweep1;";

/**
 * Prefix on the `files.hash` of every file with a `.meta` sidecar, and of
 * every `.xob`. Rows written before sidecar refs were read carry no tag, so
 * an existing index re-reads those files once and picks the refs up. Bump it
 * when sidecar / model ref extraction changes.
 */
const SIDECAR_SIG_TAG = "sidecar1;";

/** `context` of a ref read from a resource's `.meta` sidecar (ref_kind `value`). */
export const SIDECAR_REF_CONTEXT = ".meta";

/** `context` of a ref read from a binary `.xob`'s bytes (ref_kind `value`). */
export const XOB_BYTES_REF_CONTEXT = ".xob";

/**
 * Largest `.xob` whose bytes are swept for material refs. The sweep reads the
 * whole file once and runs one regex over it, so cost is linear in size and
 * capped here; a larger mesh is not swept (its sidecar refs still count) and
 * the scan reports it. Every smaller `.xob` is swept, whatever its sidecar
 * says: MaterialAssigns may name only some slots. Runs only on a re-read.
 */
const MAX_XOB_SWEEP_BYTES = 64 * 1024 * 1024;

/** Largest `.meta` sidecar whose references are read. */
const MAX_SIDECAR_REF_BYTES = 4 * 1024 * 1024;

/**
 * A `{GUID}path.emat` string embedded in a compiled mesh. Bounded path length
 * keeps the lazy match from scanning far through binary data.
 */
const XOB_EMAT_RE = /\{[0-9A-Fa-f]{16}\}[A-Za-z0-9_$./-]{1,260}?\.emat/gi;

/** A120: largest file handed to the legacy parser (about 22 bytes of heap per input byte). */
const MAX_PARSE_BYTES = 8 * 1024 * 1024;

/** A120: largest file read at all; between the two limits refs come from the regex sweep. */
const MAX_READ_BYTES = 128 * 1024 * 1024;

/** True when the index reads references from this path (parsed as Enfusion text, or swept). */
export function isParsedTextPath(path: string): boolean {
  const ext = extname(path).toLowerCase();
  return SCANNABLE_EXTENSIONS.has(ext) || REF_SWEEP_EXTENSIONS.has(ext);
}

/** Directories never recursed into during a project scan. */
const SKIP_DIRS = new Set<string>(["node_modules", ".git", "dist", ".emcp"]);

/** 16-hex-char GUID format used by Enfusion. */
const GUID_RE = /^[0-9A-Fa-f]{16}$/;

/**
 * Root types whose files never have their own GUID and shouldn't be
 * classified as scan errors when found without one (L2-5.2).
 *
 * `SubScene` is the canonical case — it's a `Parent "{GUID}path"` reference
 * wrapper, not a resource definition.
 */
const UNINDEXABLE_ROOT_TYPES = new Set<string>(["SubScene"]);

// ── Types ────────────────────────────────────────────────────────────────────

/** Tally of work done by a single `scanProject` call. */
export interface ScanResult {
  /** Total candidate files visited (includes both skipped and re-read). */
  filesScanned: number;
  /** Files whose mtime + size (and sidecar's) matched the `files` row — not re-read. */
  filesSkipped: number;
  /** Resources upserted into the `resources` table. */
  resourcesUpserted: number;
  /**
   * Per-file failures: parse errors, unreadable files, a .gproj without a
   * GUID. Files-table row still updated so re-scans don't retry the file.
   */
  errors: { path: string; reason: string }[];
  /**
   * Files that parse cleanly but are not resources: SubScene files
   * (`SubScene { Parent "{GUID}path" }`) by design, and text files with no
   * `.meta` sidecar naming a GUID (not registered with Workbench). L2-5.2
   * separates these from `errors` so scan reports don't conflate "broken
   * file" with "file that has no resource GUID".
   */
  unindexable: { path: string; reason: string }[];
  /** Files whose index rows were dropped because they are no longer on disk. */
  filesRemoved: number;
}

// ── Public API ───────────────────────────────────────────────────────────────

/**
 * Walk `projectRoot` recursively and index every resource file.
 *
 * Counting convention:
 *   - `filesScanned` counts every candidate file visited (skipped + re-read).
 *   - `filesSkipped` is the subset whose file and sidecar stats matched the
 *     existing files row, so the file was NOT re-read.
 *   - `resourcesUpserted` is the count of re-read files that produced a
 *     resource row (a resource GUID was found).
 *   - `filesRemoved` counts files whose rows were deleted because they are
 *     gone from disk.
 *
 * @param db Open project-index database.
 * @param projectRoot Absolute path to the project (.gproj-containing folder).
 * @param source Where this project lives (user / core / workshop).
 */
export function scanProject(
  db: Database.Database,
  projectRoot: string,
  source: ResourceSource,
  options: {
    /**
     * Owning project's `id` (from .gproj). REQUIRED since schema v3: the
     * `files` and `resource_refs` rows are keyed by `(project_id, path)`, so
     * a `projects` row with this id must already exist (FK, ON DELETE CASCADE).
     */
    projectId: string;
    /**
     * Called once per successfully-parsed text file, regardless of GUID,
     * and once per swept file (REF_SWEEP_EXTENSIONS, or a text file over
     * MAX_PARSE_BYTES) with a stand-in node holding its `{GUID}path` values.
     * Refs from a `.meta` sidecar or `.xob` bytes ride as extra child nodes
     * (types SIDECAR_REF_CONTEXT / XOB_BYTES_REF_CONTEXT), so a binary
     * resource with such refs is reported too.
     * Lets the crawler hook the ref-scanner without double-walking the tree.
     */
    onParsed?: (filePath: string, root: EnfusionNode) => void;
  },
): ScanResult {
  const projectId = options.projectId;
  logger.info(`Starting resource scan: ${projectRoot} (source=${source}, project=${projectId})`);

  const result: ScanResult = {
    filesScanned: 0,
    filesSkipped: 0,
    resourcesUpserted: 0,
    errors: [],
    unindexable: [],
    filesRemoved: 0,
  };

  // Schema v4: one row per file. Re-indexing a file whose GUID changed
  // replaces its row instead of leaving the old GUID behind (refactor-index-03).
  const upsertResource = db.prepare(
    `INSERT INTO resources
       (guid, file_path, root_type, class_name, parent_inherit, entity_id, source, project_id, last_indexed)
     VALUES (@guid, @file_path, @root_type, @class_name, @parent_inherit, @entity_id, @source, @project_id, @last_indexed)
     ON CONFLICT(project_id, file_path) DO UPDATE SET
       guid = excluded.guid,
       root_type = excluded.root_type,
       class_name = excluded.class_name,
       parent_inherit = excluded.parent_inherit,
       entity_id = excluded.entity_id,
       source = excluded.source,
       last_indexed = excluded.last_indexed`,
  );
  const deleteResource = db.prepare(
    "DELETE FROM resources WHERE project_id = ? AND file_path = ?",
  );
  const deleteRefs = db.prepare(
    "DELETE FROM resource_refs WHERE project_id = ? AND source_file = ?",
  );
  const deleteFile = db.prepare("DELETE FROM files WHERE project_id = ? AND path = ?");

  const upsertFile = db.prepare(
    `INSERT INTO files
       (project_id, path, mtime, size, hash, source, last_indexed)
     VALUES (@project_id, @path, @mtime, @size, @hash, @source, @last_indexed)
     ON CONFLICT(project_id, path) DO UPDATE SET
       mtime = excluded.mtime,
       size = excluded.size,
       hash = excluded.hash,
       source = excluded.source,
       last_indexed = excluded.last_indexed`,
  );

  const selectFile = db.prepare(
    "SELECT mtime, size, hash FROM files WHERE project_id = ? AND path = ?",
  );

  const walkState: WalkState = { seen: new Set<string>(), unreadableDirs: [] };

  for (const cand of walk(projectRoot, walkState)) {
    result.filesScanned += 1;
    const absPath = cand.absPath;
    const relPath = toRel(projectRoot, absPath);
    walkState.seen.add(relPath);

    let stat;
    try {
      stat = statSync(absPath);
    } catch (e) {
      logger.debug(`stat failed for ${absPath}: ${e}`);
      result.errors.push({
        path: relPath,
        reason: `stat failed: ${e instanceof Error ? e.message : String(e)}`,
      });
      continue;
    }

    const mtime = stat.mtimeMs;
    const size = stat.size;
    // The sidecar's stats ride in `hash`, so a .meta-only edit re-reads the file.
    const metaAbs = `${absPath}.meta`;
    const metaSig = cand.hasMeta ? statSignature(metaAbs) : null;
    const ext = extname(absPath).toLowerCase();
    const isSweep = REF_SWEEP_EXTENSIONS.has(ext);
    const isXob = ext === ".xob";
    // A115: a swept file's stored signature carries SWEEP_SIG_TAG, so a row
    // written before the sweep existed (schema v4 indexed .c/.bt/.layer files
    // with a sidecar but read no refs) no longer matches and is re-read once.
    // SIDECAR_SIG_TAG does the same for rows written before sidecar refs.
    const sigTags =
      (isSweep ? SWEEP_SIG_TAG : "") + (cand.hasMeta || isXob ? SIDECAR_SIG_TAG : "");
    const fileSig = sigTags ? `${sigTags}${metaSig ?? ""}` : metaSig;

    const existing = selectFile.get(projectId, relPath) as
      | { mtime: number; size: number; hash: string | null }
      | undefined;
    if (
      existing &&
      existing.mtime === mtime &&
      existing.size === size &&
      (existing.hash ?? null) === fileSig
    ) {
      result.filesSkipped += 1;
      logger.debug(`skip unchanged: ${relPath}`);
      continue;
    }

    const isGproj = ext === ".gproj";
    const isText = SCANNABLE_EXTENSIONS.has(ext);

    let root: EnfusionNode | null = null;
    // The tree the ref-scanner reads: the parsed root, or a swept stand-in.
    let refRoot: EnfusionNode | null = null;
    if ((isText || isSweep) && size > MAX_READ_BYTES) {
      result.errors.push({
        path: relPath,
        reason: `not read: ${size} bytes is over the ${MAX_READ_BYTES}-byte limit, so its references are not indexed`,
      });
    } else if (isText || isSweep) {
      let content: string;
      try {
        content = readFileSync(absPath, "utf-8");
      } catch (e) {
        logger.debug(`read failed for ${relPath}: ${e}`);
        result.errors.push({
          path: relPath,
          reason: `read failed: ${e instanceof Error ? e.message : String(e)}`,
        });
        continue;
      }
      if (isText && size <= MAX_PARSE_BYTES) {
        try {
          root = parse(content);
        } catch (e) {
          const parseError = e instanceof Error ? e.message : String(e);
          logger.debug(`parse failed for ${relPath}: ${parseError}`);
          result.errors.push({ path: relPath, reason: `parse failed: ${parseError}` });
        }
        refRoot = root;
      } else {
        if (isText)
          result.errors.push({
            path: relPath,
            reason: `not parsed: ${size} bytes is over the ${MAX_PARSE_BYTES}-byte parse limit; its {GUID}path references were read by a text sweep`,
          });
        refRoot = sweepRefs(content, ext);
      }
    }

    let guid: string | null = null;
    if (isGproj) {
      guid = root ? projectGuid(root) : null;
    } else if (cand.hasMeta) {
      guid = readMetaGuid(metaAbs);
    }

    // References the file holds outside its own text: its sidecar (a mesh's
    // MaterialAssigns) and, for a .xob, the material paths in its bytes. They
    // ride as extra children of the ref tree, so scanRefs (which replaces the
    // file's refs) writes them with the file's own refs, not over them.
    const model = modelRefNodes(absPath, cand.hasMeta, isXob, size, guid);
    if (model.failed) {
      // Same as a failed text read: keep the old files row (and its refs) so
      // the next crawl retries, instead of storing a signature over no refs.
      result.errors.push({ path: relPath, reason: model.failed });
      continue;
    }
    if (model.skipped) result.errors.push({ path: relPath, reason: model.skipped });
    const extraRefs = model.nodes;
    if (extraRefs.length > 0) {
      refRoot = refRoot
        ? { ...refRoot, children: [...refRoot.children, ...extraRefs] }
        : { type: ext, properties: [], values: [], children: extraRefs };
    }

    if (!guid && root) {
      if (UNINDEXABLE_ROOT_TYPES.has(root.type)) {
        const reason = `${root.type} files reference a parent and have no own GUID`;
        logger.debug(`unindexable (by design): ${relPath} — ${reason}`);
        result.unindexable.push({ path: relPath, reason });
      } else if (isGproj) {
        result.errors.push({ path: relPath, reason: "no valid 16-hex GUID property on GameProject" });
      } else {
        const reason = cand.hasMeta
          ? '.meta sidecar has no Name "{GUID}path" line'
          : "no .meta sidecar (not registered with Workbench), so no resource GUID";
        logger.debug(`unindexable: ${relPath} — ${reason}`);
        result.unindexable.push({ path: relPath, reason });
      }
    }

    const now = Date.now();
    const writeTx = db.transaction(() => {
      if (guid) {
        upsertResource.run({
          guid,
          file_path: relPath,
          root_type: root ? root.type : extname(absPath).toLowerCase(),
          class_name: root?.className ?? null,
          parent_inherit: root?.inheritance ?? null,
          entity_id: root ? entityId(root) : null,
          source,
          project_id: projectId,
          last_indexed: now,
        });
        result.resourcesUpserted += 1;
      } else {
        // No GUID any more (sidecar removed, parse failed): no stale row.
        deleteResource.run(projectId, relPath);
      }
      // A file that no longer parses keeps no refs from an earlier parse.
      if (!root) deleteRefs.run(projectId, relPath);
      upsertFile.run({
        project_id: projectId,
        path: relPath,
        mtime,
        size,
        hash: fileSig,
        source,
        last_indexed: now,
      });
    });

    try {
      writeTx();
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      logger.debug(`db write failed for ${relPath}: ${msg}`);
      result.errors.push({ path: relPath, reason: `db write failed: ${msg}` });
    }

    // Notify caller of successful parse (independent of GUID validity).
    // Used by the crawler to drive the ref-scanner without a second walk.
    if (refRoot && options?.onParsed) {
      try {
        options.onParsed(relPath, refRoot);
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        logger.debug(`onParsed callback failed for ${relPath}: ${msg}`);
        result.errors.push({ path: relPath, reason: `onParsed failed: ${msg}` });
      }
    }
  }

  result.filesRemoved = dropVanished(db, projectId, walkState, {
    deleteFile,
    deleteResource,
    deleteRefs,
  });
  if (result.filesRemoved > 0) {
    logger.info(
      `[scan] dropped index rows for ${result.filesRemoved} file(s) gone from ${projectRoot}`,
    );
  }

  logger.info(
    `Resource scan complete: ${result.filesScanned} scanned, ` +
      `${result.filesSkipped} skipped, ${result.resourcesUpserted} upserted, ` +
      `${result.filesRemoved} removed, ${result.errors.length} errors`,
  );

  return result;
}

// ── Helpers ──────────────────────────────────────────────────────────────────

interface WalkState {
  /** Relative paths of every candidate yielded so far. */
  seen: Set<string>;
  /** Relative paths of directories readdir failed on ("" = the root). */
  unreadableDirs: string[];
}

interface Candidate {
  absPath: string;
  /** A `<name>.meta` sidecar sits next to the file. */
  hasMeta: boolean;
}

function toRel(projectRoot: string, absPath: string): string {
  return relative(projectRoot, absPath).split("\\").join("/");
}

/**
 * Delete the `files` / `resources` / `resource_refs` rows of `projectId`
 * whose path the walk did not see. Paths under a directory the walk could
 * not read are kept: a transient EBUSY must not wipe them. Returns the
 * number of paths dropped.
 */
function dropVanished(
  db: Database.Database,
  projectId: string,
  state: WalkState,
  stmts: {
    deleteFile: Database.Statement;
    deleteResource: Database.Statement;
    deleteRefs: Database.Statement;
  },
): number {
  const known = db
    .prepare(
      `SELECT path AS p FROM files WHERE project_id = ?
       UNION SELECT file_path FROM resources WHERE project_id = ?
       UNION SELECT source_file FROM resource_refs WHERE project_id = ?`,
    )
    .all(projectId, projectId, projectId) as { p: string }[];
  const vanished = known
    .map((r) => r.p)
    .filter(
      (p) =>
        !state.seen.has(p) &&
        !state.unreadableDirs.some((d) => d === "" || p.startsWith(`${d}/`)),
    );
  if (vanished.length === 0) return 0;
  const tx = db.transaction((paths: string[]) => {
    for (const p of paths) {
      stmts.deleteFile.run(projectId, p);
      stmts.deleteResource.run(projectId, p);
      stmts.deleteRefs.run(projectId, p);
    }
  });
  tx(vanished);
  return vanished.length;
}

/**
 * Iterate every resource candidate under `root`: files we read references
 * from (parsed or swept), plus any other file that has a `.meta` sidecar. Sidecars themselves
 * are not candidates. Skips node_modules / .git / dist / .emcp. Directories
 * readdir fails on are recorded in `state.unreadableDirs`.
 */
function* walk(root: string, state: WalkState, dir: string = root): Generator<Candidate> {
  let entries;
  try {
    entries = readdirSync(dir, { withFileTypes: true });
  } catch {
    state.unreadableDirs.push(toRel(root, dir));
    return;
  }
  const fileNames = new Set(
    entries.filter((e) => e.isFile()).map((e) => e.name.toLowerCase()),
  );
  for (const entry of entries) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      if (SKIP_DIRS.has(entry.name)) continue;
      yield* walk(root, state, full);
    } else if (entry.isFile()) {
      const lower = entry.name.toLowerCase();
      if (lower.endsWith(".meta")) continue;
      const hasMeta = fileNames.has(`${lower}.meta`);
      // A .xob without a sidecar is still read for the materials in its bytes.
      if (hasMeta || isParsedTextPath(lower) || lower.endsWith(".xob")) {
        yield { absPath: full, hasMeta };
      }
    }
  }
}

/**
 * A stand-in tree for a file the parser does not read: one node whose values
 * are the file's `{GUID}path` strings, which the ref-scanner records as
 * `value` refs (context = the extension).
 */
function sweepRefs(content: string, ext: string): EnfusionNode {
  return {
    type: ext,
    properties: [],
    values: [...new Set(content.match(SWEEP_REF_RE) ?? [])],
    children: [],
  };
}

/**
 * `{GUID}path` strings a resource holds outside its own text, as stand-in
 * nodes for the ref-scanner: every one in its `.meta` sidecar except the
 * sidecar's own Name GUID, and for a `.xob` the `{GUID}path.emat` strings in
 * the mesh bytes (latin1 sweep, files up to MAX_XOB_SWEEP_BYTES), minus those
 * the sidecar already gave. `failed` is set when a file that exists could not
 * be read (the caller must not record the file as indexed); `skipped` when a
 * size limit left part of the file unread.
 */
export interface ModelRefs {
  nodes: EnfusionNode[];
  failed: string | null;
  skipped: string | null;
}

export function modelRefNodes(
  absPath: string,
  hasMeta: boolean,
  isXob: boolean,
  size: number,
  ownGuid: string | null,
): ModelRefs {
  const out: ModelRefs = { nodes: [], failed: null, skipped: null };
  const msg = (e: unknown) => (e instanceof Error ? e.message : String(e));
  let sidecarRefs: string[] = [];
  if (hasMeta) {
    try {
      const own = ownGuid?.toUpperCase() ?? null;
      // A real sidecar is a few KB; meta-guid.ts caps Name reads at 4 MiB too.
      if (statSync(`${absPath}.meta`).size > MAX_SIDECAR_REF_BYTES) {
        out.skipped = `.meta sidecar is over ${MAX_SIDECAR_REF_BYTES} bytes; its references were not read`;
      } else {
        sidecarRefs = [
          ...new Set(readFileSync(`${absPath}.meta`, "utf-8").match(SWEEP_REF_RE) ?? []),
        ].filter((r) => r.slice(1, 17).toUpperCase() !== own);
      }
    } catch (e) {
      logger.debug(`sidecar read failed for ${absPath}: ${e}`);
      out.failed = `.meta sidecar read failed: ${msg(e)}`;
      return out;
    }
    if (sidecarRefs.length > 0) {
      out.nodes.push({ type: SIDECAR_REF_CONTEXT, properties: [], values: sidecarRefs, children: [] });
    }
  }
  if (isXob && size > MAX_XOB_SWEEP_BYTES) {
    out.skipped = `.xob is over ${MAX_XOB_SWEEP_BYTES} bytes; the material paths in its bytes were not read (its .meta sidecar was)`;
  } else if (isXob) {
    try {
      const inSidecar = new Set(sidecarRefs.map((r) => r.slice(1, 17).toUpperCase()));
      const bytes = readFileSync(absPath).toString("latin1");
      const found = [...new Set(bytes.match(XOB_EMAT_RE) ?? [])].filter(
        (r) => !inSidecar.has(r.slice(1, 17).toUpperCase()),
      );
      if (found.length > 0) {
        out.nodes.push({ type: XOB_BYTES_REF_CONTEXT, properties: [], values: found, children: [] });
      }
    } catch (e) {
      logger.debug(`xob read failed for ${absPath}: ${e}`);
      out.failed = `.xob read failed: ${msg(e)}`;
    }
  }
  return out;
}

/** `mtime:size` of a file, or null when it cannot be stat'd. */
function statSignature(abs: string): string | null {
  try {
    const s = statSync(abs);
    return `${s.mtimeMs}:${s.size}`;
  } catch {
    return null;
  }
}

/** A `.gproj`'s project GUID (its `GUID` property), uppercase, or null. */
function projectGuid(root: EnfusionNode): string | null {
  const g = propertyAsString(root, "GUID");
  return g && GUID_RE.test(g) ? g.toUpperCase() : null;
}

/**
 * The root's own id: the `ID` property of an `.et` entity root, else a
 * braced node id (`Class "{ID}" {`). This is an entity / object id, never
 * the resource GUID.
 */
function entityId(root: EnfusionNode): string | null {
  for (const cand of [propertyAsString(root, "ID"), stripBraces(root.id)]) {
    if (cand && GUID_RE.test(cand)) return cand.toUpperCase();
  }
  return null;
}

/** Strip the leading `{` and trailing `}` from an Enfusion-style GUID, if present. */
function stripBraces(s: string | undefined): string | undefined {
  if (s === undefined) return undefined;
  if (s.startsWith("{") && s.endsWith("}")) return s.slice(1, -1);
  return s;
}

/** Return a property's string value, or undefined if it's missing or a node. */
function propertyAsString(node: EnfusionNode, key: string): string | undefined {
  const prop = node.properties.find((p) => p.key === key);
  if (!prop) return undefined;
  return typeof prop.value === "string" ? prop.value : undefined;
}
