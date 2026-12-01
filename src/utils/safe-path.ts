import { resolve, sep } from "node:path";

/**
 * Validate that a user-supplied name is safe for use as a filename.
 * Rejects path traversal, path separators, and OS-reserved characters.
 */
export function validateFilename(name: string): void {
  if (!name || name.trim().length === 0) {
    throw new Error("Filename must not be empty");
  }

  if (name.includes("..")) {
    throw new Error("Filename must not contain '..'");
  }

  if (/[/\\]/.test(name)) {
    throw new Error("Filename must not contain path separators (/ or \\)");
  }

  // Windows reserved characters: < > : " | ? *
  if (/[<>:"|?*]/.test(name)) {
    throw new Error("Filename contains invalid characters");
  }

  // Windows reserved names, and a trailing dot or space (audit A235)
  const bad = badSegment(name);
  if (bad) {
    throw new Error(`Filename not allowed: ${bad}`);
  }
}

/**
 * Validate that a name is a valid Enforce Script identifier.
 * Must start with a letter or underscore, followed by letters, digits, or underscores.
 */
export function validateEnforceIdentifier(name: string): void {
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) {
    throw new Error(
      "Must be a valid Enforce identifier (letters, digits, underscores only, must start with a letter or underscore)",
    );
  }
}

/**
 * Check that resolved is equal to or contained within normalizedBase.
 * Uses trailing separator to prevent prefix collisions (e.g., C:\Proj vs C:\ProjEvil).
 */
function isContained(normalizedBase: string, resolved: string): boolean {
  // win32 paths compare case-insensitively (as path-guard.ts does); a drive root such as
  // "D:\" already ends in the separator (audit A129).
  const fold = (p: string): string => (process.platform === "win32" ? p.toLowerCase() : p);
  const base = fold(normalizedBase);
  const target = fold(resolved);
  const prefix = base.endsWith(sep) ? base : base + sep;
  return target === base || target.startsWith(prefix);
}

/**
 * Why a path segment is a name Windows cannot open normally, or null (audit A235): a trailing dot
 * or space (Win32 strips it, so `keep.c.` is keep.c to every other tool), or a device name, which
 * Windows matches after dropping the extension and trailing dots and spaces.
 */
function badSegment(seg: string): string | null {
  if (seg === "" || seg === ".") return null;
  if (/[. ]$/.test(seg)) return `'${seg}' ends in a dot or space`;
  const stem = seg.split(".")[0]!.replace(/[. ]+$/, "");
  if (/^(CON|PRN|AUX|NUL|COM[0-9¹²³]|LPT[0-9¹²³]|CONIN\$|CONOUT\$)$/i.test(stem)) {
    return `'${seg}' is a reserved name (a Windows device)`;
  }
  return null;
}

/**
 * Validate that a resolved path stays within the base directory.
 * Combines validateFilename + traversal check.
 */
export function safePath(basePath: string, ...segments: string[]): string {
  for (const seg of segments) {
    validateFilename(seg);
  }

  const normalizedBase = resolve(basePath);
  const resolved = resolve(normalizedBase, ...segments);

  if (!isContained(normalizedBase, resolved)) {
    throw new Error("Path traversal not allowed: resolved path is outside project");
  }

  return resolved;
}

/**
 * Validate a relative sub-path (which may contain slashes) stays within the base directory.
 * Used by project_read / project_write / project_browse for user-supplied relative paths.
 */
export function validateProjectPath(basePath: string, subPath: string): string {
  if (subPath.includes("..")) {
    throw new Error("Path traversal not allowed: '..' segments are blocked");
  }
  // A colon past a drive letter is an NTFS stream or a prefix, never a file of the folder.
  if (subPath.indexOf(":", /^[A-Za-z]:/.test(subPath) ? 2 : 0) !== -1) {
    throw new Error(`Path not allowed: '${subPath}' contains ':' (a stream or a prefix)`);
  }
  for (const seg of subPath.split(/[\\/]/)) {
    const bad = badSegment(seg);
    if (bad) throw new Error(`Path not allowed: ${bad}`);
  }

  const normalizedBase = resolve(basePath);
  const resolved = resolve(normalizedBase, subPath);

  if (!isContained(normalizedBase, resolved)) {
    throw new Error("Path traversal not allowed: resolved path is outside project");
  }

  return resolved;
}
