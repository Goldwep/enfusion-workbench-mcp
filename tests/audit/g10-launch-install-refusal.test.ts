// A284: launch.ts --install-handlers --really must exit non-zero when the lease gate refused.
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HANDLER_FOLDER, main } from "../../scripts/live/launch.js";
import { SANDBOX_NAME } from "../../scripts/live/paths.js";

describe("launch.ts install mode exit code (A284)", () => {
  let root: string;
  let sandbox: string;
  let argv: string[];
  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), "g10-launch-"));
    sandbox = join(root, SANDBOX_NAME);
    mkdirSync(sandbox);
    writeFileSync(join(sandbox, `${SANDBOX_NAME}.gproj`), "GameProject {}\n");
    argv = [
      "--install-handlers",
      sandbox,
      "--id",
      "g10test",
      "--lease-path",
      join(root, "no-lease.json"),
      "--marker-path",
      join(root, "no-marker"),
    ];
    vi.spyOn(console, "log").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.restoreAllMocks();
    rmSync(root, { recursive: true, force: true });
  });

  it("returns 1 and copies nothing when --really is refused for want of the lease", () => {
    expect(main([...argv, "--really"])).toBe(1);
    expect(existsSync(join(sandbox, "Scripts", "WorkbenchGame", HANDLER_FOLDER))).toBe(false);
  });

  it("returns 0 for a dry run", () => {
    expect(main(argv)).toBe(0);
    expect(existsSync(join(sandbox, "Scripts", "WorkbenchGame", HANDLER_FOLDER))).toBe(false);
  });
});
