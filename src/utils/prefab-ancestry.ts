// src/utils/prefab-ancestry.ts
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { isAbsolute, join } from "node:path";
import type { Config } from "../config.js";
import { PakVirtualFS } from "../pak/vfs.js";
import { resolveGameDataPath, findLooseFile } from "./game-paths.js";
import { logger } from "./logger.js";
import { isPathInsideRoot } from "./path-guard.js";
import { MAX_TEXT_FILE_BYTES } from "./safe-read.js";

// ── Types ─────────────────────────────────────────────────────────────────────

export interface ParsedComponent {
  guid: string;
  typeName: string;
  rawBody: string;
}

export interface AncestorLevel {
  path: string;
  depth: number;
  entityClass: string;
  components: Map<string, ParsedComponent>;
  rawContent: string;
}

export interface MergedComponent {
  comp: ParsedComponent;
  source: AncestorLevel;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

export function stripGuid(ref: string): string {
  return ref.replace(/^\{[0-9A-Fa-f]{16}\}/, "");
}

export function parseParentPath(content: string): {
  entityClass: string;
  parentPath: string | null;
} {
  // Match: EntityClass : "{HEX16}Path/To/Parent.et" {
  const m = /^(\w+)\s*:\s*"\{[0-9A-Fa-f]{16}\}([^"]+)"\s*\{/m.exec(content);
  if (m) return { entityClass: m[1], parentPath: m[2] };
  // Match without GUID prefix
  const m2 = /^(\w+)\s*:\s*"([^"]+\.et)"\s*\{/m.exec(content);
  if (m2) return { entityClass: m2[1], parentPath: m2[2] };
  // No parent
  const m3 = /^(\w+)\s*\{/m.exec(content);
  return { entityClass: m3 ? m3[1] : "Unknown", parentPath: null };
}

function extractComponentsBlock(content: string): string {
  const m = /^[ \t]*components\s*\{/m.exec(content);
  if (!m || m.index === undefined) return "";
  const openPos = content.indexOf("{", m.index + m[0].length - 1);
  let depth = 1;
  let i = openPos + 1;
  while (i < content.length && depth > 0) {
    if (content[i] === "{") depth++;
    else if (content[i] === "}") depth--;
    i++;
  }
  return content.slice(openPos + 1, i - 1);
}

export function parseComponents(content: string): Map<string, ParsedComponent> {
  const result = new Map<string, ParsedComponent>();
  const block = extractComponentsBlock(content);
  if (!block) return result;

  const re = /^[ \t]*(\w+)\s+"\{([0-9A-Fa-f]{16})\}"(?:[^{"\\]|"[^"]*")*\{/gm;
  let match: RegExpExecArray | null;

  while ((match = re.exec(block)) !== null) {
    const typeName = match[1];
    const guid = match[2];
    const openBrace = block.indexOf("{", match.index + match[0].length - 1);
    let depth = 1;
    let i = openBrace + 1;
    while (i < block.length && depth > 0) {
      if (block[i] === "{") depth++;
      else if (block[i] === "}") depth--;
      i++;
    }
    const rawBody = block.slice(openBrace + 1, i - 1);
    result.set(guid, { guid, typeName, rawBody });
  }

  return result;
}

/**
 * True for a resource path this module may read: a relative `.et` path with no `..` segment, no
 * drive and no leading separator. Anything else (`../../.ssh/config`, `C:/Windows/win.ini`) would
 * be joined onto a root and read from outside it (total audit offline-writers-02).
 */
export function isPrefabResourcePath(bare: string): boolean {
  if (!/\.et$/i.test(bare)) return false;
  if (isAbsolute(bare) || /^[A-Za-z]:/.test(bare) || /^[\\/]/.test(bare)) return false;
  return !bare.split(/[\\/]/).includes("..");
}

/**
 * Decodes .et bytes without loss, as parseCstBytes does: UTF-16LE with a BOM, UTF-8 when the
 * bytes round-trip, else latin-1 (every byte kept). A lossy UTF-8 decode would turn non-UTF-8
 * bytes into U+FFFD, and game_duplicate then refuses to inject that ancestor fragment (A080).
 */
export function decodeEtBytes(buf: Buffer): string {
  if (buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xfe && buf.length % 2 === 0) {
    return buf.toString("utf16le");
  }
  const u = buf.toString("utf8");
  if (Buffer.from(u, "utf8").equals(buf)) return u;
  return buf.toString("latin1");
}

/** Reads a file found under base, only when it really sits inside base (a junction cannot lead out). */
function readInside(file: string, base: string): string | null {
  if (!isPathInsideRoot(file, base)) return null;
  try {
    if (statSync(file).size > MAX_TEXT_FILE_BYTES) {
      throw new Error(`File too large: ${file} (over the ${MAX_TEXT_FILE_BYTES}-byte cap)`);
    }
    return decodeEtBytes(readFileSync(file));
  } catch (e) {
    logger.debug(`Failed to read ${file}: ${e}`);
    return null;
  }
}

export function readEtFile(path: string, config: Config, projectPath?: string): string | null {
  const bare = stripGuid(path);
  if (!isPrefabResourcePath(bare)) return null;

  // 1. Mod project — check direct path and all addon subdirs
  const base = projectPath || config.projectPath;
  if (base) {
    const direct = join(base, bare);
    if (existsSync(direct)) {
      const text = readInside(direct, base);
      if (text !== null) return text;
    }
    try {
      for (const entry of readdirSync(base, { withFileTypes: true })) {
        if (!entry.isDirectory()) continue;
        const candidate = join(base, entry.name, bare);
        if (existsSync(candidate)) {
          const text = readInside(candidate, base);
          if (text !== null) return text;
        }
      }
    } catch (e) {
      logger.debug(`Cannot read addon dir ${base}: ${e}`);
    }
  }

  // 2. Extracted files
  if (config.extractedPath) {
    const found = findLooseFile(config.extractedPath, bare);
    if (found) {
      const text = readInside(found, config.extractedPath);
      if (text !== null) return text;
    }
  }

  // 3. Loose game data
  const gameDataPath = resolveGameDataPath(config.gamePath);
  if (gameDataPath) {
    const found = findLooseFile(gameDataPath, bare);
    if (found) {
      const text = readInside(found, gameDataPath);
      if (text !== null) return text;
    }
  }

  // 4. Pak VFS
  const pakVfs = PakVirtualFS.get(config.gamePath);
  if (pakVfs && pakVfs.exists(bare)) {
    try {
      return decodeEtBytes(pakVfs.readFile(bare));
    } catch (e) {
      logger.debug(`Failed to read pak ${bare}: ${e}`);
    }
  }

  return null;
}

// ── Chain walker ──────────────────────────────────────────────────────────────

const MAX_DEPTH = 20;

export function walkChain(
  startPath: string,
  config: Config,
  projectPath?: string,
): { levels: AncestorLevel[]; warnings: string[] } {
  const levels: AncestorLevel[] = [];
  const warnings: string[] = [];
  const visited = new Set<string>();

  function visit(path: string): void {
    const bare = stripGuid(path);
    const key = bare.toLowerCase();
    if (visited.has(key)) {
      warnings.push(`Cycle detected: ${bare}`);
      return;
    }
    if (levels.length >= MAX_DEPTH) {
      warnings.push(`Chain truncated at depth ${MAX_DEPTH}`);
      return;
    }
    visited.add(key);

    if (!isPrefabResourcePath(bare)) {
      warnings.push(`Refused: ${bare} is not a relative .et path inside the project or game data`);
      return;
    }
    const content = readEtFile(bare, config, projectPath);
    if (!content) {
      warnings.push(`Could not read: ${bare}`);
      return;
    }

    const { entityClass, parentPath } = parseParentPath(content);

    // Recurse to parent first so oldest ancestor ends up at index 0
    if (parentPath) visit(parentPath);

    levels.push({
      path: bare,
      depth: -1,
      entityClass,
      components: parseComponents(content),
      rawContent: content,
    });
  }

  visit(startPath);
  levels.forEach((l, i) => {
    l.depth = i;
  });

  return { levels, warnings };
}

/**
 * Like parseComponents but only returns DIRECT children of the components block
 * (depth-0 entries). Skips nested sub-components such as SightsComponent inside
 * WeaponComponent or UserActionContext inside ActionsManagerComponent.
 */
export function parseTopLevelComponents(content: string): Map<string, ParsedComponent> {
  const result = new Map<string, ParsedComponent>();
  const block = extractComponentsBlock(content);
  if (!block) return result;

  let i = 0;
  const len = block.length;

  while (i < len) {
    // Skip whitespace / newlines between top-level entries
    while (
      i < len &&
      (block[i] === " " || block[i] === "\t" || block[i] === "\n" || block[i] === "\r")
    )
      i++;
    if (i >= len) break;

    // Try to match a component declaration at this position:  TypeName "{16HEX}"... {
    const m = /^(\w+)\s+"\{([0-9A-Fa-f]{16})\}"(?:[^{"\\]|"[^"]*")*\{/.exec(block.slice(i));
    if (m) {
      const typeName = m[1];
      const guid = m[2];
      const openBrace = i + m[0].length - 1; // m[0] ends with "{"
      let depth = 1;
      let j = openBrace + 1;
      while (j < len && depth > 0) {
        if (block[j] === "{") depth++;
        else if (block[j] === "}") depth--;
        j++;
      }
      const rawBody = block.slice(openBrace + 1, j - 1);
      result.set(guid, { guid, typeName, rawBody });
      i = j; // jump past this component's closing brace entirely
    } else {
      // Non-component line (property, comment, etc.) — skip to end of line
      while (i < len && block[i] !== "\n") i++;
    }
  }

  return result;
}

// ── Merge ─────────────────────────────────────────────────────────────────────

/**
 * Merge components across an ancestry chain.
 * Deepest level (highest depth index) wins per component GUID.
 * Returns a map of GUID -> { comp, source }.
 */
export function mergeAncestryComponents(levels: AncestorLevel[]): Map<string, MergedComponent> {
  const merged = new Map<string, MergedComponent>();
  // Iterate oldest-to-newest so child overwrites parent for same GUID
  for (const level of levels) {
    for (const [guid, comp] of level.components) {
      merged.set(guid, { comp, source: level });
    }
  }
  return merged;
}
