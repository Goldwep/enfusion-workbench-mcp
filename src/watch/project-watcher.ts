/**
 * Project file watcher.
 *
 * Wraps chokidar so live edits to a project (gproj/conf/et/layout/ent files)
 * trigger an incremental re-crawl of the project root. Deletes drop the
 * file's rows from resources / resource_refs / files.
 *
 * Per CONVENTIONS adoption notes: callback-based class (no EventEmitter),
 * inline debounce (no debounce lib), and a SIGINT handler is the caller's
 * responsibility so we don't fight other shutdown owners.
 */

import chokidar, { type FSWatcher } from "chokidar";
import { isAbsolute, relative, sep } from "node:path";
import Database from "better-sqlite3";
import { logger } from "../utils/logger.js";
import { crawl } from "../project-index/crawler.js";
import { resolveOwningProject } from "../project-index/project-index.js";
import { isParsedTextPath } from "../project-index/resource-scan.js";
import type { ResourceSource } from "../project-index/types.js";

/**
 * A `.meta` sidecar carries the resource GUID (schema v4), so an edit to the
 * sidecar alone, for example after refactor_replace_guid, must re-index its
 * resource. Its add, change and unlink all schedule a re-crawl, which re-reads
 * the companion file and reconciles rows for files that are gone.
 */
function isMetaSidecar(path: string): boolean {
  return path.toLowerCase().endsWith(".meta");
}

/**
 * Debounce window in milliseconds. Workbench atomic saves can cascade across
 * several files within a few tens of ms; coalesce them into one flush.
 */
const DEBOUNCE_MS = 100;

/** Directories never recursed into by the watcher. */
const SKIP_DIRS = new Set<string>(["node_modules", ".git", "dist", ".emcp"]);

export class ProjectWatcher {
  private watcher: FSWatcher | null = null;
  private pendingTimer: NodeJS.Timeout | null = null;
  private readonly pending: Set<string> = new Set();

  /**
   * @param db Open project-index database. Caller owns the lifecycle.
   * @param projectRoot Absolute path to the project (.gproj-containing folder).
   * @param source Where this project lives — propagated into source columns.
   */
  constructor(
    private readonly db: Database.Database,
    private readonly projectRoot: string,
    private readonly source: ResourceSource,
  ) {}

  /** Begin watching. Safe to call once. Idempotent if already started. */
  start(): void {
    if (this.watcher !== null) return;
    logger.info(`[watcher] starting on ${this.projectRoot} (source=${this.source})`);

    this.watcher = chokidar.watch(this.projectRoot, {
      persistent: true,
      // Don't replay existing files as add events at startup.
      ignoreInitial: true,
      ignored: (watchedPath) => isIgnoredPath(watchedPath, this.projectRoot),
    });

    this.watcher.on("add", (path) => this.handleChange(path));
    this.watcher.on("change", (path) => this.handleChange(path));
    this.watcher.on("unlink", (path) => this.handleUnlink(path));
    // L6: watcher failures (EPERM on a locked dir, ENOSPC inotify limits,
    // a root that vanished) used to be debug-only — invisible in a normal
    // log. Surface at warn with the watched root so a silently-dead watcher
    // is diagnosable.
    this.watcher.on("error", (err) =>
      logger.warn(
        `[watcher] error on ${this.projectRoot}: ${err instanceof Error ? err.message : String(err)}`,
      ),
    );
  }

  /**
   * Stop watching. Cancels any pending debounce. Safe to call multiple
   * times. Returns a promise that resolves once chokidar releases its file
   * handles (matters on Windows).
   */
  async stop(): Promise<void> {
    if (this.pendingTimer !== null) {
      clearTimeout(this.pendingTimer);
      this.pendingTimer = null;
    }
    this.pending.clear();
    if (this.watcher !== null) {
      const w = this.watcher;
      this.watcher = null;
      try {
        await w.close();
      } catch (e) {
        logger.debug(`[watcher] close failed: ${e}`);
      }
    }
  }

  private handleChange(absPath: string): void {
    if (!hasWatchedExtension(absPath)) return;
    this.pending.add(absPath);
    this.scheduleFlush();
  }

  private handleUnlink(absPath: string): void {
    if (isMetaSidecar(absPath)) {
      // The sidecar's resource row is keyed by the companion file's path;
      // a re-crawl re-reads that file without its GUID and drops the row.
      this.pending.add(absPath);
      this.scheduleFlush();
      return;
    }
    if (!hasWatchedExtension(absPath)) return;

    // Rows are stored with file_path RELATIVE to the OWNING project's root
    // (dirname of its .gproj), which is NOT necessarily the watched source
    // root: an addon can live in a subfolder. Keying the delete off the
    // source root would miss every nested addon's rows (WATCH-1/3), leaking
    // resources / files / resource_refs entries forever.
    //
    // Resolve the owning project the same way the crawler assigns it, then
    // compute the relPath off THAT root and scope every delete by its id
    // (schema v3, C2): two addons that both ship `Prefabs/Foo.et` must not
    // lose each other's rows when one copy is deleted.
    const owner = resolveOwningProject(this.db, absPath);
    if (owner === null) {
      // No indexed project contains this file → nothing of ours to delete.
      logger.debug(`[watcher] unlink ${absPath}: no owning project indexed, ignoring`);
      return;
    }
    const relPath = relative(owner.root_path, absPath).split("\\").join("/");
    logger.debug(`[watcher] unlink ${relPath} (project=${owner.id}, root=${owner.root_path})`);
    const deleteTx = this.db.transaction(() => {
      this.db
        .prepare("DELETE FROM resources WHERE project_id = ? AND file_path = ?")
        .run(owner.id, relPath);
      this.db
        .prepare("DELETE FROM resource_refs WHERE project_id = ? AND source_file = ?")
        .run(owner.id, relPath);
      this.db
        .prepare("DELETE FROM files WHERE project_id = ? AND path = ?")
        .run(owner.id, relPath);
    });
    try {
      deleteTx();
    } catch (e) {
      logger.warn(`[watcher] delete failed for ${relPath} (project=${owner.id}): ${e}`);
    }

    // A deleted .gproj means the project itself may be gone. Schedule a
    // re-crawl so M16's stale-project prune (CASCADE) runs promptly instead
    // of waiting for the next unrelated change.
    if (absPath.toLowerCase().endsWith(".gproj")) {
      this.pending.add(absPath);
      this.scheduleFlush();
    }
  }

  private scheduleFlush(): void {
    if (this.pendingTimer !== null) clearTimeout(this.pendingTimer);
    this.pendingTimer = setTimeout(() => {
      this.pendingTimer = null;
      this.flush();
    }, DEBOUNCE_MS);
  }

  /**
   * Flush pending changes by re-crawling only the projects that own them
   * (audit A126): a change in one addon of a large source (a workshop folder)
   * no longer re-walks every addon. The files-table mtime/size check inside
   * scanProject keeps each re-crawl incremental. A path with no indexed owner
   * inside the watched root (a new addon, a .gproj added or removed) falls
   * back to re-crawling the whole root.
   */
  private flush(): void {
    const changed = [...this.pending];
    this.pending.clear();
    if (changed.length === 0) return;

    const roots = crawlRootsFor(this.db, this.projectRoot, changed);
    logger.debug(
      `[watcher] flush ${changed.length} change(s) — re-crawling ${roots.join(", ")}`,
    );
    try {
      crawl(
        this.db,
        roots.map((path) => ({ path, kind: this.source })),
      );
    } catch (e) {
      logger.warn(
        `[watcher] crawl failed for ${this.projectRoot}: ${e instanceof Error ? e.message : String(e)}`,
      );
    }
  }
}

/**
 * The roots a flush re-crawls for `changed` paths under `watchRoot`: each
 * path's owning project root, or `[watchRoot]` alone when any path is a
 * .gproj or has no indexed owner inside `watchRoot`. Exported for tests.
 */
export function crawlRootsFor(
  db: Database.Database,
  watchRoot: string,
  changed: string[],
): string[] {
  const roots = new Set<string>();
  for (const p of changed) {
    if (p.toLowerCase().endsWith(".gproj")) return [watchRoot];
    const owner = resolveOwningProject(db, p);
    if (owner === null || !isInsideOrSame(owner.root_path, watchRoot)) return [watchRoot];
    roots.add(owner.root_path);
  }
  return [...roots];
}

/** True when `p` is `root` or lies below it (case-insensitive on Windows). */
function isInsideOrSame(p: string, root: string): boolean {
  const rel = relative(root, p);
  return rel === "" || (rel !== ".." && !rel.startsWith(".." + sep) && !isAbsolute(rel));
}

// ── Helpers ──────────────────────────────────────────────────────────────────

/**
 * File extensions we react to: every file the scanner parses, plus `.meta`,
 * plus `.xob`. The scanner reads every `.xob` for the material paths in its
 * bytes (resource-scan walk), so a rebuilt mesh must re-crawl its project; the
 * files-table mtime/size check then re-reads that one mesh. Exported for tests.
 */
export function hasWatchedExtension(path: string): boolean {
  return isParsedTextPath(path) || isMetaSidecar(path) || path.toLowerCase().endsWith(".xob");
}

/**
 * True when `watchedPath` lies in a skipped directory BELOW `projectRoot`.
 * chokidar passes absolute paths, the root itself included, so only the
 * root-relative segments are tested: a root such as `C:\dev\dist\addons`
 * must not ignore itself (audit A130). Exported for tests.
 */
export function isIgnoredPath(watchedPath: string, projectRoot: string): boolean {
  // chokidar passes directory and file paths through this matcher. We only
  // need to filter out junk dirs; file-level extension filtering happens in
  // the event handlers.
  const parts = relative(projectRoot, watchedPath).split(/[\\/]/);
  return parts.some((p) => SKIP_DIRS.has(p));
}
