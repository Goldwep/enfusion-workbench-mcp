import { describe, expect, it } from "vitest";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { loadReach } from "../../src/tools/wb-census.js";
import { DEFAULT_CENSUS_ROOT } from "../../src/census/ledger-io.js";

// A043: loadReach must read plugin_run_allow_list in the shape wb_plugin reads
// ({ allow_list: [[module, class], ...] }), not as a top-level array of {class}.
describe("A043 wb_census loadReach: plugin_run_allow_list shape", () => {
  it("adds each allow-listed class from the [module, class] pairs", () => {
    const root = mkdtempSync(join(tmpdir(), "g29-reach-"));
    try {
      writeFileSync(
        join(root, "policy.json"),
        JSON.stringify({
          plugin_run_allow_list: {
            allow_list: [
              ["WorldEditor", "MyPlugin"],
              ["ResourceManager", "OtherPlugin"],
            ],
          },
        }),
      );
      const reach = loadReach(root);
      expect([...reach.pluginRun].sort()).toEqual(["MyPlugin", "OtherPlugin"]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("the shipped policy yields a non-empty plugin-run set", () => {
    const reach = loadReach(DEFAULT_CENSUS_ROOT);
    expect(reach.pluginRun.has("CameraOrientationTool")).toBe(true);
  });
});
