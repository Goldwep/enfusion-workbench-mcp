/**
 * The default Documents folder (A136): the folder Windows records decides, a
 * Documents folder in OneDrive alone does not. Every machine source is injected;
 * no real folder and no registry is read for the lookup.
 */
import { describe, expect, it } from "vitest";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { loadConfig } from "../src/config.js";

const ROOT = join(tmpdir(), "emcp-documents-test");
const HOME = join(ROOT, "home");
const PLAIN = join(HOME, "Documents");
const CLOUD = join(ROOT, "cloud");
const CLOUD_DOCS = join(CLOUD, "Documents");
const MOVED = join(ROOT, "drive", "Documents");
const profileOf = (documents: string) => join(documents, "My Games", "ArmaReforgerWorkbench");

/** The default Documents-based paths with only `folders` existing and `registered` recorded. */
function defaults(folders: string[], registered?: string, env: NodeJS.ProcessEnv = {}) {
  const c = loadConfig({
    env: { OneDrive: CLOUD, ...env },
    localConfigPath: join(ROOT, "none-a.json"),
    homeConfigPath: join(ROOT, "none-b.json"),
    documents: { home: HOME, exists: (p) => folders.includes(p), registered: () => registered },
  });
  return { projectPath: c.projectPath, logsPath: c.logsPath };
}
const under = (documents: string) => ({
  projectPath: join(profileOf(documents), "addons"),
  logsPath: join(profileOf(documents), "logs"),
});

describe("default Documents path (A136)", () => {
  it("keeps <home>/Documents when OneDrive has a Documents folder but nothing is redirected", () => {
    const folders = [PLAIN, profileOf(PLAIN), CLOUD_DOCS];
    expect(defaults(folders, PLAIN)).toEqual(under(PLAIN));
    // The same without a readable registry: the profile's place decides.
    expect(defaults(folders)).toEqual(under(PLAIN));
  });

  it("ignores a profile synced through OneDrive when Documents is not redirected", () => {
    expect(defaults([PLAIN, CLOUD_DOCS, profileOf(CLOUD_DOCS)], PLAIN)).toEqual(under(PLAIN));
  });

  it("follows a recorded redirect, to OneDrive or to another drive", () => {
    for (const to of [CLOUD_DOCS, MOVED]) {
      expect(defaults([PLAIN, to, profileOf(to)], to)).toEqual(under(to));
      expect(defaults([PLAIN, to], to)).toEqual(under(to));
    }
  });

  it("keeps the old folder when only it holds the Workbench profile", () => {
    expect(defaults([PLAIN, profileOf(PLAIN), CLOUD_DOCS], CLOUD_DOCS)).toEqual(under(PLAIN));
  });

  it("expands environment names in the recorded value, without case", () => {
    const folders = [PLAIN, CLOUD_DOCS, profileOf(CLOUD_DOCS)];
    expect(defaults(folders, join("%ONEDRIVE%", "Documents"))).toEqual(under(CLOUD_DOCS));
    expect(defaults(folders, join("%USERPROFILE%", "Documents"))).toEqual(under(PLAIN));
  });

  it("finds a profile in OneDrive when the recorded folder is unknown or missing", () => {
    const folders = [PLAIN, CLOUD_DOCS, profileOf(CLOUD_DOCS)];
    expect(defaults(folders)).toEqual(under(CLOUD_DOCS));
    expect(defaults(folders, join(ROOT, "gone"))).toEqual(under(CLOUD_DOCS));
  });

  it("falls back to <home>/Documents when no folder exists", () => {
    expect(defaults([])).toEqual(under(PLAIN));
  });
});
