import { describe, expect, it } from "vitest";
import { buildBuildDataArgs, executeBuildData } from "../../src/tools/wb-build-data.js";
import type { Config } from "../../src/config.js";

describe("wb_build_data filter_path (-filterPath, BIKI ResourceManager)", () => {
  it("appends -filterPath and the path as two entries after the project", () => {
    const args = buildBuildDataArgs("PC", "C:/out", "C:/p/addon.gproj", "C:/p/worlds/A");
    const i = args.indexOf("-filterPath");
    expect(i).toBeGreaterThan(args.indexOf("C:/p/addon.gproj"));
    expect(args[i + 1]).toBe("C:/p/worlds/A");
  });

  it("passes no -filterPath when none is given", () => {
    expect(buildBuildDataArgs("PC", "C:/out", "C:/p/addon.gproj")).not.toContain("-filterPath");
  });

  it.each(["-gproj", 'a"b', "a\0b"])("refuses filter_path %j before anything runs", async (bad) => {
    const r = await executeBuildData(
      {
        gproj_path: "x.gproj",
        out_dir: "out",
        platform: "PC",
        timeout_seconds: 10,
        launcher_nudge: false,
        filter_path: bad,
      },
      {} as Config,
    );
    expect(r.isError).toBe(true);
    expect(r.text).toContain("may not start with '-'");
  });
});
