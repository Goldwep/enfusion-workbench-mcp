import { readdirSync, existsSync } from "node:fs";
import { resolve, join, sep } from "node:path";
import { isPathInsideRoot } from "./path-guard.js";

/**
 * Resolve the game data directory (loose/extracted files).
 * Tries gamePath/addons/data first (standard Steam install), then gamePath/addons.
 */
export function resolveGameDataPath(gamePath: string): string | null {
  const dataPath = join(gamePath, "addons", "data");
  if (existsSync(dataPath)) return dataPath;
  const addonsPath = join(gamePath, "addons");
  if (existsSync(addonsPath)) return addonsPath;
  return null;
}

/**
 * Find a loose file in the game data directory.
 * Handles paths with DataXXX prefix ("Data006/Prefabs/...") and bare paths ("Prefabs/...").
 */
export function findLooseFile(gameDataPath: string, relativePath: string): string | null {
  // A '..', absolute or drive-rooted relativePath must never resolve outside
  // the game data folder (phase-7 audit: callers pass caller-supplied paths).
  const inside = (p: string): boolean => isPathInsideRoot(p, gameDataPath);
  const direct = join(gameDataPath, relativePath);
  if (!inside(direct)) return null;
  if (existsSync(direct)) return direct;

  if (!relativePath.startsWith("Data")) {
    try {
      const entries = readdirSync(gameDataPath, { withFileTypes: true });
      for (const entry of entries) {
        if (!entry.isDirectory() || !entry.name.startsWith("Data")) continue;
        const candidate = join(gameDataPath, entry.name, relativePath);
        const dataDir = join(gameDataPath, entry.name);
        if (isPathInsideRoot(candidate, dataDir) && existsSync(candidate)) return candidate;
      }
    } catch {
      // ignore
    }
  }

  return null;
}

/**
 * Find the addon directory: projectPath itself when it holds a .gproj (as resolveAddonRoot reads
 * it, audit A125), else by modName (folder name) or the first addon with a .gproj.
 */
export function resolveAddonDir(projectPath: string, modName?: string): string | null {
  if (findGproj(projectPath)) return resolve(projectPath);
  if (modName) {
    const base = resolve(projectPath);
    const dir = resolve(base, modName);
    // Prevent path traversal — modName must not escape projectPath
    if (dir !== base && !dir.startsWith(base + sep)) return null;
    return existsSync(dir) ? dir : null;
  }
  try {
    const entries = readdirSync(projectPath, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const dir = join(projectPath, entry.name);
      if (findGproj(dir)) return dir;
    }
  } catch {
    // ignore
  }
  return null;
}

/** Find the first .gproj file in a directory. */
export function findGproj(dir: string): string | null {
  try {
    const entries = readdirSync(dir, { withFileTypes: true });
    for (const e of entries) {
      if (!e.isDirectory() && e.name.endsWith(".gproj")) {
        return join(dir, e.name);
      }
    }
  } catch {
    // ignore
  }
  return null;
}
