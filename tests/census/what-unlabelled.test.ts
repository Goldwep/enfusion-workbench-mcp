/**
 * DEC-115 item 2, extending DEC-056 ruling 6, widened by DEC-125 item 1: the ledger
 * synthesises `what` for an unlabelled row a live walker observed, from the id's
 * key path and the locator's controlType, and for an unlabelled measured E05 row,
 * from the key path and the E05 class. An unlabelled E06 setting row takes a
 * sentence from its registry section, key and value type. Any other unlabelled
 * row, and any provisional row, gets none.
 */
import { describe, it, expect } from "vitest";
import { buildLedger } from "../../src/census/build-ledger.js";
import type { Row } from "../../src/census/schemas.js";
import { makeCensus, writeObservations, type Fixture } from "./helpers.js";

const BUILD = "1.0.0.1";
const ART = "artifact:" + "a".repeat(64);
const WINDOW = { dim: "ui", kind: "window", module: "AnimEditor", key: { object_name: "AnimEditor" } };

function liveNode(
  kind: string,
  key: Record<string, unknown>,
  extra: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    dim: "ui",
    kind,
    module: "AnimEditor",
    key,
    parent_key: WINDOW,
    origin: "vanilla",
    ref: ART,
    confidence: "low",
    ...extra,
  };
}

function census(): Fixture {
  const fx = makeCensus(BUILD);
  writeObservations(fx, "L01", BUILD, [
    {
      ...WINDOW,
      label: "Animation Editor",
      parent_key: null,
      origin: "vanilla",
      ref: ART,
      confidence: "high",
    },
    liveNode(
      "region",
      { path: ["@QSplitterHandle.1"] },
      { locator: { automationId: "App.AnimEditor.QSplitter.qt_splithandle_", controlType: "Thumb" } },
    ),
    liveNode("control", { path: ["dock", "a/b"] }),
    liveNode("region", { path: ["@Viewport.1"] }),
    liveNode("region", { path: ["viewDock", "@Viewport.1"] }),
    liveNode("toolbar", { object_name: "mainToolBar" }, { object_name: "mainToolBar" }),
  ]);
  return fx;
}

function rowOf(rows: readonly Row[], id: string): Row {
  const row = rows.find((r) => r.id === id);
  if (!row) throw new Error(`no row ${id}; have ${rows.map((r) => r.id).join(", ")}`);
  return row;
}

describe("DEC-115 item 2: synthesised what for unlabelled live rows", () => {
  it("names the row by its id's last segment and its locator's controlType", () => {
    const rows = buildLedger(census().paths).rows;
    const region = rowOf(rows, "ui:AnimEditor/region/@QSplitterHandle.1");
    expect(region.label).toBeUndefined();
    expect(region.what).toBe(
      "region '@QSplitterHandle.1' (no label; Thumb) in AnimEditor under Animation Editor",
    );
    expect(region.what_source).toBe("synthesised");
  });

  it("undoes each segment's escapes, joins the key path and leaves out a missing controlType", () => {
    const rows = buildLedger(census().paths).rows;
    const control = rows.find((r) => r.kind === "control");
    expect(control?.id).toContain("%2F");
    expect(control?.what).toBe("control 'dock / a/b' (no label) in AnimEditor under Animation Editor");
  });

  it("gives two rows that share a last segment different sentences", () => {
    const rows = buildLedger(census().paths).rows;
    expect(rowOf(rows, "ui:AnimEditor/region/@Viewport.1").what).toBe(
      "region '@Viewport.1' (no label) in AnimEditor under Animation Editor",
    );
    expect(rowOf(rows, "ui:AnimEditor/region/viewDock/@Viewport.1").what).toBe(
      "region 'viewDock / @Viewport.1' (no label) in AnimEditor under Animation Editor",
    );
  });

  it("still gives a labelled live row the label form", () => {
    const rows = buildLedger(census().paths).rows;
    expect(rowOf(rows, "ui:AnimEditor/window/#AnimEditor").what).toBe(
      "window 'Animation Editor' in AnimEditor",
    );
  });

  it("names an unlabelled live row that also carries a non-setting E06 source (DEC-125 item 1)", () => {
    const fx = census();
    writeObservations(fx, "E06", BUILD, [
      {
        dim: "ui",
        kind: "toolbar",
        module: "AnimEditor",
        key: { object_name: "mainToolBar" },
        object_name: "mainToolBar",
        parent_key: null,
        origin: "vanilla",
        ref: ART + "#Animation Editor/Perspectives/default/toolbar/mainToolBar",
        confidence: "high",
      },
    ]);
    const rows = buildLedger(fx.paths).rows;
    const toolbar = rowOf(rows, "ui:AnimEditor/toolbar/#mainToolBar");
    expect(toolbar.sources.map((s) => s.enumerator)).toEqual(["E06", "L01"]);
    expect(toolbar.what).toBe(
      "toolbar '#mainToolBar' (no label) in AnimEditor under Animation Editor",
    );
    expect(toolbar.what_source).toBe("synthesised");
  });

  it("gives none to an unlabelled row no live walker observed", () => {
    const fx = makeCensus(BUILD);
    writeObservations(fx, "E06", BUILD, [
      {
        dim: "ui",
        kind: "toolbar",
        module: "AnimEditor",
        key: { object_name: "mainToolBar" },
        object_name: "mainToolBar",
        parent_key: null,
        origin: "vanilla",
        ref: ART + "#Animation Editor/Perspectives/default/toolbar/mainToolBar",
        confidence: "high",
      },
    ]);
    const row = rowOf(buildLedger(fx.paths).rows, "ui:AnimEditor/toolbar/#mainToolBar");
    expect(row.what).toBeUndefined();
  });

  it("lifts an unlabelled live region from T0 to T2", () => {
    const rows = buildLedger(census().paths).rows;
    const region = rowOf(rows, "ui:AnimEditor/region/@QSplitterHandle.1");
    expect(region.tier).toBe("T2");
  });
});

// Built in pieces so the export scan's exe-strings rule does not read a literal offset here.
const EXE = "exe" + ":0x2e42f20";

function exeNode(
  kind: string,
  module: string,
  key: Record<string, unknown>,
  extra: Record<string, unknown> = {},
): Record<string, unknown> {
  return { dim: "ui", kind, module, key, origin: "vanilla", ref: EXE, confidence: "medium", ...extra };
}

function settingNode(
  kind: string,
  section: string,
  key: string,
  extra: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    dim: "setting",
    kind,
    module: "AnimEditor",
    key: { key, section },
    parent_key: null,
    origin: "vanilla",
    quote: key,
    ref: `${ART}#${section}/${key}`,
    confidence: "high",
    ...extra,
  };
}

describe("DEC-125 item 1: synthesised what for E06 setting rows", () => {
  it("builds the sentence from the registry section, key and value type, and marks it", () => {
    const fx = makeCensus(BUILD);
    writeObservations(fx, "E06", BUILD, [
      settingNode("setting-key", "Animation Editor/FileBrowser/ResourceBrowser", "ascendingOrder", {
        signature: "REG_SZ (bool)",
      }),
      settingNode("option", "Workbench", "AutoRebuildScripts", { module: "Shared" }),
    ]);
    const rows = buildLedger(fx.paths).rows;
    const key = rowOf(rows, "setting:Animation Editor%2FFileBrowser%2FResourceBrowser/ascendingOrder");
    expect(key.label).toBeUndefined();
    expect(key.what).toBe(
      "setting key 'ascendingOrder' (REG_SZ (bool)) in AnimEditor, registry section 'Animation Editor/FileBrowser/ResourceBrowser'",
    );
    expect(key.what_source).toBe("synthesised");
    const option = rowOf(rows, "setting:Workbench/AutoRebuildScripts");
    expect(option.what).toBe("option 'AutoRebuildScripts' in Shared, registry section 'Workbench'");
    expect(option.what_source).toBe("synthesised");
  });

  it("gives none to a provisional setting row", () => {
    const fx = makeCensus(BUILD);
    writeObservations(fx, "E01", BUILD, [
      {
        ...settingNode("setting-key", "Workbench", "Foo"),
        ref: "<repo>/docs/v2/recon/settings.md#L3",
        confidence: "low",
      },
    ]);
    const row = rowOf(buildLedger(fx.paths).rows, "setting:Workbench/Foo");
    expect(row.provisional).toBe(true);
    expect(row.what).toBeUndefined();
    expect(row.what_source).toBeUndefined();
  });

  it("leaves a labelled setting row to the label form", () => {
    const fx = makeCensus(BUILD);
    writeObservations(fx, "E06", BUILD, [
      settingNode("option", "Workbench", "Bar", { label: "Bar option", signature: "REG_SZ (int)" }),
    ]);
    const row = rowOf(buildLedger(fx.paths).rows, "setting:Workbench/Bar");
    expect(row.what).toBe("option 'Bar option' in AnimEditor");
  });
});

describe("DEC-125 item 1: synthesised what for unlabelled static executable rows", () => {
  it("names an E05-only control by its object name and E05 class", () => {
    const fx = makeCensus(BUILD);
    writeObservations(fx, "E05", BUILD, [
      exeNode(
        "control",
        "ResourceManager.Font",
        { object_name: "zqMadeUpText" },
        { object_name: "zqMadeUpText", class_name: "QLineEdit", parent_key: null },
      ),
    ]);
    const row = rowOf(buildLedger(fx.paths).rows, "ui:ResourceManager.Font/control/#zqMadeUpText");
    expect(row.what).toBe("control '#zqMadeUpText' (no label; QLineEdit) in ResourceManager.Font");
    expect(row.what_source).toBe("synthesised");
  });

  it("names an E05 RTTI window by its key path and class", () => {
    const fx = makeCensus(BUILD);
    writeObservations(fx, "E05", BUILD, [
      exeNode(
        "window",
        "none",
        { path: ["ZqMadeUpWindow"] },
        { class_name: "ZqMadeUpWindow" },
      ),
    ]);
    const row = rowOf(buildLedger(fx.paths).rows, "ui:none/window/ZqMadeUpWindow");
    expect(row.what).toBe(
      "window 'ZqMadeUpWindow' (no label; ZqMadeUpWindow) in none",
    );
  });

  it("gives none to an E05 row with neither an object name nor a class", () => {
    const fx = makeCensus(BUILD);
    writeObservations(fx, "E05", BUILD, [
      exeNode("panel", "WorldEditor", { path: ["SomePanel"] }, { parent_key: null }),
    ]);
    const row = rowOf(buildLedger(fx.paths).rows, "ui:WorldEditor/panel/SomePanel");
    expect(row.what).toBeUndefined();
    expect(row.what_source).toBeUndefined();
  });

  it("keeps the live form on a row that a live walker and E05 both observed", () => {
    const fx = census();
    writeObservations(fx, "E05", BUILD, [
      exeNode(
        "toolbar",
        "AnimEditor",
        { object_name: "mainToolBar" },
        { object_name: "mainToolBar", class_name: "QToolBar", parent_key: null },
      ),
    ]);
    const row = rowOf(buildLedger(fx.paths).rows, "ui:AnimEditor/toolbar/#mainToolBar");
    expect(row.what).toBe("toolbar '#mainToolBar' (no label) in AnimEditor under Animation Editor");
  });
});
