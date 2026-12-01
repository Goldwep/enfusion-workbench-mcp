import { describe, it, expect } from "vitest";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { isHandlerError } from "../../src/workbench/response.js";
import { writePidFile } from "../../src/server-mgmt/launch.js";
import { parse } from "../../src/formats/enfusion-text.js";
import {
  diffScenarios,
  extractScenarioShape,
  formatScenarioDiff,
} from "../../src/tools/scenario-diff.js";

describe("i21: isHandlerError reads an Enforce bool result (A011)", () => {
  it("treats result 0, \"0\", \"false\" and false as a failure", () => {
    for (const v of [false, 0, "0", "false"]) {
      expect(isHandlerError({ status: "ok", result: v })).toBe(true);
    }
  });
  it("treats result 1 / true / absent as no failure", () => {
    expect(isHandlerError({ status: "ok", result: 1 })).toBe(false);
    expect(isHandlerError({ status: "ok", result: true })).toBe(false);
    expect(isHandlerError({ status: "ok" })).toBe(false);
  });
  it("ignoreResultFlag keeps result 0 a legitimate answer", () => {
    expect(isHandlerError({ status: "ok", result: 0 }, { ignoreResultFlag: true })).toBe(false);
  });
});

describe("i21: writePidFile uses a per-process temp name (A253)", () => {
  it("writes the PID file and leaves no temp file behind", () => {
    const dir = mkdtempSync(join(tmpdir(), "i21-pid-"));
    try {
      const pidFile = join(dir, ".arma-reforger-server.pid");
      const contents: Parameters<typeof writePidFile>[1] = {
        ...({} as Parameters<typeof writePidFile>[1]),
        pid: 4242,
        started_at: "2026-01-01T00:00:00.000Z",
        server_config_path: "C:/x/server.json",
        scenario_id: "{0000000000000000}Missions/x.conf",
        argv: [],
      };
      writePidFile(pidFile, contents);
      expect(JSON.parse(readFileSync(pidFile, "utf-8")).pid).toBe(4242);
      expect(readdirSync(dir).filter((n) => n.endsWith(".tmp"))).toEqual([]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("i21: scenario_diff labels its counts as mission-header-only (A095)", () => {
  it("says the world's layer files are not read", () => {
    const shape = extractScenarioShape(parse('SCR_MissionHeader {\n World "{0000000000000000}worlds/A.ent"\n}\n'));
    const out = formatScenarioDiff(diffScenarios({ path: "a.conf", shape }, { path: "b.conf", shape }));
    expect(out).toContain("mission header .conf only");
    expect(out).toContain("`.layer` files are not read");
  });
});
