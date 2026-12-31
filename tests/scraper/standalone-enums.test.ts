import { afterEach, describe, expect, it } from "vitest";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { buildSourceIndex, sourceIndexText } from "../../src/census/source-index.js";
import type { ClassInfo, StandaloneEnumInfo } from "../../src/index/types.js";
import { standaloneEnums, type ApiIndexFile } from "../../src/scraper/backfill.js";
import { API_ENUMS_FILE, apiFileText } from "../../src/scraper/backfill-io.js";
import { backfillScraped } from "../../src/scraper/writer.js";
import { run as runBackfillCli } from "../../scripts/backfill-api-index.js";
import { memoryIo } from "../../scripts/census/cli-common.js";

/**
 * The generation of data/api/enums.json from planted script source. EOrder's modded declarations
 * sit in files that sort before and after its base file, the two layouts the game's source has.
 */
const SOURCES = [
  {
    path: "scripts/Game/AI/A_Crowd.c",
    text: ["modded enum EOrder", "{", "\tGESTURE,", "\tBARK,", "}", ""].join("\n"),
  },
  {
    path: "scripts/Game/AI/M_Order.c",
    text: [
      "//! Orders of a character.",
      "enum EOrder",
      "{",
      "\tNONE, //!< no order",
      "\tSTANCE = 5,",
      "\tMOVE,",
      "}",
      "",
      "class SCR_Holder",
      "{",
      "\tvoid Use() {}",
      "}",
      "",
    ].join("\n"),
  },
  {
    path: "scripts/Game/AI/Z_Late.c",
    text: ["modded enum EOrder", "{", "\tWAVE = 40,", "\tSALUTE,", "}", ""].join("\n"),
  },
  {
    path: "scripts/Core/Mode.c",
    text: ["#ifdef WORKBENCH", "enum EMode", "{", "\tOFF,", "\tON,", "}", "#endif", ""].join("\n"),
  },
];

const index = () => buildSourceIndex(SOURCES, { build: "test" });

function cls(name: string, source: "enfusion" | "arma"): ClassInfo {
  return {
    name,
    source,
    brief: "",
    description: "",
    parents: [],
    children: [],
    group: "",
    sourceFile: "",
    methods: [],
    protectedMethods: [],
    staticMethods: [],
    enums: [],
    properties: [],
    protectedProperties: [],
    docsUrl: "",
  };
}

const plantedFiles = (): ApiIndexFile[] => [
  {
    file: "enfusion-classes.json",
    source: "enfusion",
    classes: [cls("TestEngineThing", "enfusion")],
  },
  { file: "arma-classes.json", source: "arma", classes: [cls("SCR_Holder", "arma")] },
];

const names = (e: StandaloneEnumInfo | undefined): string[] => (e?.values ?? []).map((v) => v.name);

const dirs: string[] = [];
function tempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), "api-enums-"));
  dirs.push(dir);
  return dir;
}
afterEach(() => {
  for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true });
});

describe("standaloneEnums", () => {
  it("lists the base declaration's values first, then each modded declaration's, in order", () => {
    const e = standaloneEnums(plantedFiles(), index()).find((x) => x.name === "EOrder");
    expect(names(e)).toEqual(["NONE", "STANCE", "MOVE", "GESTURE", "BARK", "WAVE", "SALUTE"]);
  });

  it("orders declarations of one file by their lines", () => {
    const oneFile = buildSourceIndex(
      [
        {
          path: "scripts/Game/One.c",
          text: "modded enum EOne\n{\n\tX,\n\tY,\n}\nenum EOne\n{\n\tA,\n\tB,\n}\n",
        },
      ],
      { build: "test" },
    );
    expect(names(standaloneEnums(plantedFiles(), oneFile)[0])).toEqual(["A", "B", "X", "Y"]);
  });

  it("takes the doc, the position and the guards from the base declaration", () => {
    const enums = standaloneEnums(plantedFiles(), index());
    expect(enums.map((e) => e.name)).toEqual(["EMode", "EOrder"]);
    expect(enums[0]).toMatchObject({ guards: ["WORKBENCH"], pakFile: "scripts/Core/Mode.c" });
    expect(enums[1]).toMatchObject({
      source: "arma",
      origin: "pak",
      pakFile: "scripts/Game/AI/M_Order.c",
      pakLine: 2,
    });
    expect(enums[1].description).toContain("Orders of a character.");
    expect(enums[1]).not.toHaveProperty("guards");
    expect(enums[1].values.slice(0, 3)).toEqual([
      { name: "NONE", value: "", description: "no order" },
      { name: "STANCE", value: "5", description: "" },
      { name: "MOVE", value: "", description: "" },
    ]);
  });
});

describe("writing enums.json", () => {
  const read = (dir: string): unknown =>
    JSON.parse(readFileSync(join(dir, API_ENUMS_FILE), "utf-8"));

  it("backfill-api-index.ts writes it, and a second run or a dry run leaves it alone", () => {
    const dir = tempDir();
    for (const f of plantedFiles())
      writeFileSync(join(dir, f.file), apiFileText(f.classes, false), "utf-8");
    const sourceIndex = join(dir, "source-index.jsonl");
    writeFileSync(sourceIndex, sourceIndexText(index()), "utf-8");
    const go = (...extra: string[]) => {
      const io = memoryIo();
      const args = ["--api-dir", dir, "--source-index", sourceIndex, "--json", ...extra];
      expect(runBackfillCli(args, io)).toBe(0);
      return JSON.parse(io.stdout()).enums as unknown;
    };
    expect(go()).toEqual({ file: API_ENUMS_FILE, count: 2, status: "written" });
    expect(read(dir)).toEqual(standaloneEnums(plantedFiles(), index()));
    expect(go()).toMatchObject({ status: "unchanged" });
    writeFileSync(join(dir, API_ENUMS_FILE), "[]\n", "utf-8");
    expect(go("--dry-run")).toMatchObject({ status: "dry-run" });
    expect(read(dir)).toEqual([]);
  });

  it("the scrape writes it beside the class files", () => {
    const dir = tempDir();
    const [enfusion, arma] = plantedFiles();
    backfillScraped(
      dir,
      {
        enfusionClasses: enfusion.classes,
        armaClasses: arma.classes,
        hierarchy: [],
        groups: [],
        wikiPages: [],
      },
      index(),
    );
    expect(read(dir)).toEqual(standaloneEnums(plantedFiles(), index()));
  });
});
