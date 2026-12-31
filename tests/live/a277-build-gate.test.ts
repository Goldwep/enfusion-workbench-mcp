import { afterAll, describe, expect, it } from "vitest";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SANDBOX_NAME } from "../../scripts/live/paths.js";
import { DEFAULT_CENSUS_ROOT } from "../../src/census/ledger-io.js";
import { readCurrentBuild } from "../../src/gui/locators.js";
import { EXIT as CLI_EXIT, main as cliMain, type MainOverrides as CliOver } from "./cli.live.js";
import {
  EXIT as KERNEL_EXIT,
  main as kernelMain,
  type MainOverrides as KernelOver,
} from "./kernel.live.js";
import {
  EXIT as TRAIN2_EXIT,
  main as train2Main,
  type MainOverrides as Train2Over,
} from "./train2.live.js";

// A277: cli, kernel and train2 ran --really with evidence on and no --build, so their evidence
// records carried build "unrecorded". Each now refuses with usage before the run starts.
const TMP = mkdtempSync(join(tmpdir(), "emcp-a277-"));
afterAll(() => rmSync(TMP, { recursive: true, force: true }));

let n = 0;
function root(): string {
  const r = join(TMP, `r${n++}`);
  mkdirSync(join(r, SANDBOX_NAME), { recursive: true });
  writeFileSync(join(r, SANDBOX_NAME, `${SANDBOX_NAME}.gproj`), "GameProject {}\n");
  return r;
}

const ignore = (e: unknown): number => {
  void e;
  return -1;
};

describe("cli.live.ts --really needs --build when it writes evidence", () => {
  function setup() {
    const r = root();
    const forceSettings = join(r, "p3-2-cli.ini");
    writeFileSync(forceSettings, "[scratch]\n");
    const runDir = join(r, "run");
    const argv = [
      "--really",
      "--id",
      "t1",
      "--sandbox",
      join(r, SANDBOX_NAME),
      "--force-settings",
      forceSettings,
      "--run-dir",
      runDir,
      "--evidence-dir",
      join(r, "evidence"),
    ];
    const said: string[] = [];
    const over: CliOver = {
      out: (l) => said.push(l),
      platform: "win32",
      leaseHeld: true,
      artifactsRoot: r,
      deps: {} as NonNullable<CliOver["deps"]>,
    };
    return { r, argv, said, over, runDir };
  }

  it("refuses with usage, before the run folder exists, when --build is absent", async () => {
    const s = setup();
    expect(await cliMain(s.argv, s.over)).toBe(CLI_EXIT.usage);
    expect(s.said.join("\n")).toMatch(/needs --build/);
    expect(existsSync(s.runDir)).toBe(false);
    expect(existsSync(join(s.r, "evidence"))).toBe(false);
  });

  it("lets --build through the check", async () => {
    const s = setup();
    await cliMain([...s.argv, "--build", "1.9.0.42"], s.over).catch(ignore);
    expect(s.said.join("\n")).not.toMatch(/needs --build/);
  });

  it("refuses a --build that is not the census build, before the run folder exists", async () => {
    const s = setup();
    expect(await cliMain([...s.argv, "--build", "0.0.0.1"], s.over)).toBe(CLI_EXIT.usage);
    expect(s.said.join("\n")).toMatch(/differs from data\/census\/current-build\.json/);
    expect(existsSync(s.runDir)).toBe(false);
    expect(existsSync(join(s.r, "evidence"))).toBe(false);
  });
});

describe("kernel.live.ts --really needs --build when it writes evidence", () => {
  function setup() {
    const r = root();
    const runDir = join(r, "run");
    const argv = [
      "--really",
      "--id",
      "t1",
      "--sandbox",
      join(r, SANDBOX_NAME),
      "--run-dir",
      runDir,
      "--evidence-dir",
      join(r, "evidence"),
    ];
    const said: string[] = [];
    const over: KernelOver = {
      out: (l) => said.push(l),
      platform: "win32",
      leaseHeld: true,
      artifactsRoot: r,
      deps: {} as NonNullable<KernelOver["deps"]>,
    };
    return { r, argv, said, over, runDir };
  }

  it("refuses with usage, before the run folder exists, when --build is absent", async () => {
    const s = setup();
    expect(await kernelMain(s.argv, s.over)).toBe(KERNEL_EXIT.usage);
    expect(s.said.join("\n")).toMatch(/needs --build/);
    expect(existsSync(s.runDir)).toBe(false);
    expect(existsSync(join(s.r, "evidence"))).toBe(false);
  });

  it("lets --build through the check", async () => {
    const s = setup();
    await kernelMain([...s.argv, "--build", "1.9.0.42"], s.over).catch(ignore);
    expect(s.said.join("\n")).not.toMatch(/needs --build/);
  });

  it("refuses a --build that is not the census build, before the run folder exists", async () => {
    const s = setup();
    expect(await kernelMain([...s.argv, "--build", "0.0.0.1"], s.over)).toBe(KERNEL_EXIT.usage);
    expect(s.said.join("\n")).toMatch(/differs from data\/census\/current-build\.json/);
    expect(existsSync(s.runDir)).toBe(false);
    expect(existsSync(join(s.r, "evidence"))).toBe(false);
  });
});

describe("train2.live.ts --really needs --build when it writes evidence", () => {
  function setup() {
    const r = root();
    const sittingDir = join(r, "sitting");
    const argv = [
      "--really",
      "--id",
      "t1",
      "--sandbox",
      join(r, SANDBOX_NAME),
      "--sitting-dir",
      sittingDir,
      "--only",
      "p33-o2-plant",
      "--evidence-dir",
      join(r, "evidence"),
    ];
    const said: string[] = [];
    const over: Train2Over = {
      out: (l) => said.push(l),
      platform: "win32",
      leaseHeld: true,
      deps: {} as NonNullable<Train2Over["deps"]>,
    };
    return { r, argv, said, over, sittingDir };
  }

  it("refuses with usage, before the sitting folder exists, when --build is absent", async () => {
    const s = setup();
    expect(await train2Main(s.argv, s.over)).toBe(TRAIN2_EXIT.usage);
    expect(s.said.join("\n")).toMatch(/needs --build/);
    expect(existsSync(s.sittingDir)).toBe(false);
    expect(existsSync(join(s.r, "evidence"))).toBe(false);
  });

  it("lets --build through the check", async () => {
    const s = setup();
    await train2Main([...s.argv, "--build", "1.9.0.42"], s.over).catch(ignore);
    expect(s.said.join("\n")).not.toMatch(/needs --build/);
  });

  it("refuses a --build that is not the census build, before the run folder exists", async () => {
    const s = setup();
    expect(await train2Main([...s.argv, "--build", "0.0.0.1"], s.over)).toBe(TRAIN2_EXIT.usage);
    expect(s.said.join("\n")).toMatch(/differs from data\/census\/current-build\.json/);
    expect(existsSync(s.sittingDir)).toBe(false);
    expect(existsSync(join(s.r, "evidence"))).toBe(false);
  });
});

// DEC-119 item 5: W1 to W7 only required --build to be present; they now share batteryBuild, so a
// --build other than data/census/current-build.json's tag is refused before the run folder exists.
type WaveMain = (argv: string[], over: Record<string, unknown>) => Promise<number>;
interface WaveModule {
  main: WaveMain;
  EXIT: { usage: number };
  PLANT_FILE: string;
}
const WAVES: [string, () => Promise<WaveModule>][] = [
  ["w1", async () => (await import("./w1.live.js")) as unknown as WaveModule],
  ["w2", async () => (await import("./w2.live.js")) as unknown as WaveModule],
  ["w3", async () => (await import("./w3.live.js")) as unknown as WaveModule],
  ["w4", async () => (await import("./w4.live.js")) as unknown as WaveModule],
  ["w5", async () => (await import("./w5.live.js")) as unknown as WaveModule],
  ["w6", async () => (await import("./w6.live.js")) as unknown as WaveModule],
  ["w7", async () => (await import("./w7.live.js")) as unknown as WaveModule],
];

describe.each(WAVES)("%s.live.ts --really refuses a --build that is not the census build", (w, load) => {
  async function setup() {
    const m = await load();
    const r = root();
    const sittingDir = join(r, "sitting");
    mkdirSync(sittingDir, { recursive: true });
    writeFileSync(join(sittingDir, m.PLANT_FILE), "{}\n");
    const runDir = join(sittingDir, "run");
    const argv = [
      "--really",
      "--id",
      "t1",
      "--sandbox",
      join(r, SANDBOX_NAME),
      "--sitting-dir",
      sittingDir,
      "--run-dir",
      runDir,
      "--evidence-dir",
      join(r, "evidence"),
      "--lease-path",
      join(r, "lease.json"),
      "--marker-path",
      join(r, "marker.json"),
    ];
    const said: string[] = [];
    const over = {
      out: (l: string) => said.push(l),
      platform: "win32",
      leaseHeld: true,
      deps: {},
    };
    return { m, r, argv, said, over, runDir };
  }

  it(`${w}: refuses with usage, before the run folder exists, when --build is absent`, async () => {
    const s = await setup();
    expect(await s.m.main(s.argv, s.over)).toBe(s.m.EXIT.usage);
    expect(s.said.join("\n")).toMatch(/needs --build/);
    expect(existsSync(s.runDir)).toBe(false);
  });

  it(`${w}: refuses a --build other than the census build, before the run folder exists`, async () => {
    const s = await setup();
    expect(await s.m.main([...s.argv, "--build", "0.0.0.1"], s.over)).toBe(s.m.EXIT.usage);
    expect(s.said.join("\n")).toMatch(/differs from data\/census\/current-build\.json/);
    expect(existsSync(s.runDir)).toBe(false);
    expect(existsSync(join(s.r, "evidence"))).toBe(false);
  });

  it(`${w}: lets the census build through the check`, async () => {
    const s = await setup();
    const tag = readCurrentBuild(DEFAULT_CENSUS_ROOT);
    expect(tag).not.toBeNull();
    await s.m.main([...s.argv, "--build", tag!], s.over).catch(ignore);
    expect(s.said.join("\n")).not.toMatch(/needs --build|differs from data\/census/);
    // The run folder is made right after the gate, so its presence shows the gate passed.
    expect(existsSync(s.runDir)).toBe(true);
  });
});

describe("census walker headers show --build on the --really usage", () => {
  // runWalker returns usage for a --really run without --build (A277); the headers say so.
  const WALKERS = [
    "L01-snapshot",
    "L02-menus",
    "L03-chrome",
    "L05-context",
    "L07-screens",
    "L09-actions",
    "L10-modules",
    "L11-plugins",
  ];
  it.each(WALKERS)("%s", (name) => {
    const text = readFileSync(join("scripts", "census", "live", `${name}.ts`), "utf-8");
    const header = text.slice(0, text.indexOf("*/"));
    const usage = header.slice(header.indexOf("--really"));
    // The usage entry that shows --really runs to the next blank comment line or the header end.
    const entry = usage.split(/\r?\n \*\s*\r?\n/)[0];
    expect(entry).toContain("--build <tag>");
  });
});
