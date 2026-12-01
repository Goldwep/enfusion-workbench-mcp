import { describe, it, expect } from "vitest";
import { join } from "node:path";
import { isIgnoredPath } from "../../src/watch/project-watcher.js";

// A130: the watcher's ignore rule must test only segments below the watched
// root, so a root under a `dist` / `.git` / `node_modules` / `.emcp` folder
// still watches itself.
describe("project watcher ignore rule (A130)", () => {
  const root = join("C:", "dev", "dist", "addons", "MyMod");

  it("does not ignore the root or files when an ancestor is named dist", () => {
    expect(isIgnoredPath(root, root)).toBe(false);
    expect(isIgnoredPath(join(root, "Prefabs", "a.et"), root)).toBe(false);
  });

  it("still ignores skip dirs below the root", () => {
    expect(isIgnoredPath(join(root, "node_modules"), root)).toBe(true);
    expect(isIgnoredPath(join(root, ".git", "HEAD"), root)).toBe(true);
    expect(isIgnoredPath(join(root, "sub", "dist", "x.et"), root)).toBe(true);
    expect(isIgnoredPath(join(root, ".emcp", "index.db"), root)).toBe(true);
  });
});
