import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { Config } from "../../src/config.js";
import type { ActionError, ActionOk } from "../../src/manifest/vocabulary.js";
import { runLayoutEdit, type LayoutEditArgs } from "../../src/tools/layout-edit.js";
import { registerLayoutCreate } from "../../src/tools/layout-create.js";
import { captureTool, makeConfig, textOf } from "../tools/_tool-harness.js";

const dir = mkdtempSync(join(tmpdir(), "g25-layout-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));
const config = { projectPath: dir, gamePath: "", dataDir: "" } as Config;
const FILE = join(dir, "UI", "t.layout");

const SAMPLE = [
  "FrameWidgetClass {",
  ' Name "Root"',
  " {",
  '  TextWidgetClass "{0000000000000001}" {',
  "   Name Title",
  '   Slot "FrameWidgetSlot {AAAA000000000003}" {',
  "    Anchor 0 0 1 1",
  "   }",
  "  }",
  '  ImageWidgetClass "{0000000000000002}" {',
  '   Name "Icon"',
  '   Slot "{AAAA000000000004}" {',
  "   }",
  "  }",
  " }",
  "}",
].join("\n");

beforeEach(() => {
  rmSync(join(dir, "UI"), { recursive: true, force: true });
  mkdirSync(join(dir, "UI"), { recursive: true });
  writeFileSync(FILE, SAMPLE);
});

const run = (a: Omit<LayoutEditArgs, "path">): ActionOk | ActionError =>
  runLayoutEdit({ path: "UI/t.layout", ...a } as LayoutEditArgs, config);

describe("A229: duplicateWidget writes the caller's name as one quoted string", () => {
  it("refuses a name holding a quote or a line break, and writes nothing", () => {
    for (const name of ['My "best" one', 'T2"\n   Text "INJECTED', "x\\"]) {
      const r = run({ action: "duplicateWidget", widget: "Icon", name, confirm: true });
      expect(r.ok).toBe(false);
    }
    expect(readFileSync(FILE, "utf8")).toBe(SAMPLE);
  });

  it("quotes a name with a blank even when the source Name is a bare word", () => {
    const r = run({ action: "duplicateWidget", widget: "Title", name: "My Title", confirm: true });
    expect(r.ok).toBe(true);
    expect(readFileSync(FILE, "utf8")).toContain('Name "My Title"');
  });
});

describe("A232: convert keeps the slot GUID of a Slot header without a class word", () => {
  it('swaps the class inside "FrameWidgetSlot {GUID}" and puts a class before a bare "{GUID}"', () => {
    const r = run({ action: "convert", widget: "root", toClass: "OverlayWidgetClass", confirm: true });
    expect(r.ok).toBe(true);
    const t = readFileSync(FILE, "utf8");
    expect(t).toContain('Slot "OverlayWidgetSlot {AAAA000000000003}" {');
    expect(t).toContain('Slot OverlayWidgetSlot "{AAAA000000000004}" {');
  });
});

describe("A242: layout_create refuses a caller projectPath when no project root is configured", () => {
  it("writes nothing into the caller's folder", async () => {
    const elsewhere = mkdtempSync(join(tmpdir(), "g25-layout-out-"));
    try {
      const tool = captureTool((s) =>
        registerLayoutCreate(s, makeConfig({ projectPath: "" })),
      );
      const r = await tool({ name: "Hud", layoutType: "hud", projectPath: elsewhere });
      expect(r.isError).toBe(true);
      expect(textOf(r)).toMatch(/configured project root/);
      expect(readdirSync(elsewhere)).toEqual([]);
    } finally {
      rmSync(elsewhere, { recursive: true, force: true });
    }
  });
});
