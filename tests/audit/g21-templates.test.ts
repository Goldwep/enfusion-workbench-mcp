import { describe, it, expect } from "vitest";
import { generateLayout } from "../../src/templates/layout.js";
import { generateConflictScenario } from "../../src/templates/scenario.js";
import { generateScript } from "../../src/templates/script.js";
import { buildServerConfig } from "../../src/templates/server-config.js";
import { redactServerConfig } from "../../src/tools/server-redact.js";

describe("A231 layout_create writes slots in the vanilla shape", () => {
  const out = generateLayout({
    name: "T",
    layoutType: "custom",
    widgets: [{ type: "TextWidgetClass", name: "W", anchor: "0 0 1 0", offset: "8 5 -8 25" }],
  });

  it("writes `Slot FrameWidgetSlot \"{GUID}\" {` for root and child", () => {
    const slots = out.split("\n").filter((l) => l.trim().startsWith("Slot"));
    expect(slots).toHaveLength(2);
    for (const s of slots) expect(s.trim()).toMatch(/^Slot FrameWidgetSlot "\{[0-9A-F]{16}\}" \{$/);
  });

  it("writes the offset as the four vanilla FrameWidgetSlot keys", () => {
    expect(out).not.toMatch(/^\s*Offset\s/m);
    expect(out).toMatch(/^\s*OffsetLeft 8$/m);
    expect(out).toMatch(/^\s*OffsetTop 5$/m);
    expect(out).toMatch(/^\s*OffsetRight -8$/m);
    expect(out).toMatch(/^\s*OffsetBottom 25$/m);
  });

  it("refuses an offset that is not four numbers", () => {
    expect(() => generateLayout({ name: "T", layoutType: "custom", offset: "1 2 3" })).toThrow(
      /four numbers/,
    );
  });
});

describe("A238 layout_create refuses a property key that is not an identifier", () => {
  it("refuses a key with a space", () => {
    expect(() =>
      generateLayout({
        name: "T",
        layoutType: "custom",
        widgets: [{ type: "TextWidgetClass", name: "W", properties: { "Object Path": "x" } }],
      }),
    ).toThrow(/not an identifier/);
  });

  it("refuses a key that would inject a block", () => {
    expect(() =>
      generateLayout({
        name: "T",
        layoutType: "custom",
        widgets: [{ type: "TextWidgetClass", name: "W", properties: { 'A "x"\n Evil {': "v" } }],
      }),
    ).toThrow(/not an identifier/);
  });

  it("still writes an identifier key", () => {
    const out = generateLayout({
      name: "T",
      layoutType: "custom",
      widgets: [{ type: "TextWidgetClass", name: "W", properties: { Text: "hi" } }],
    });
    expect(out).toContain('Text "hi"');
  });
});

describe("A228 / A239 scenario_create refuses caller text that breaks the files", () => {
  const base = { name: "BaseAlpha", position: "1000 0 2000", faction: "US" };

  it("refuses a description with a quote or a line break", () => {
    expect(() =>
      generateConflictScenario({
        scenarioName: "S",
        worldName: "Everon",
        bases: [base],
        description: 'Line one\nLine "two"',
      }),
    ).toThrow(/description/);
  });

  it("refuses a scenario name with a quote", () => {
    expect(() =>
      generateConflictScenario({ scenarioName: 'My "Best" Op', worldName: "Everon", bases: [base] }),
    ).toThrow(/scenarioName/);
  });

  it("refuses author and game mode label with a line break", () => {
    for (const extra of [{ author: "a\nb" }, { gameModeLabel: "a\rb" }]) {
      expect(() =>
        generateConflictScenario({ scenarioName: "S", worldName: "Everon", bases: [base], ...extra }),
      ).toThrow(/line break/);
    }
  });

  it("refuses a base name with a space", () => {
    expect(() =>
      generateConflictScenario({
        scenarioName: "S",
        worldName: "Everon",
        bases: [{ ...base, name: "Base Alpha" }],
      }),
    ).toThrow(/identifier/);
  });

  it("refuses a CAH zone name with a space", () => {
    expect(() =>
      generateConflictScenario({
        scenarioName: "S",
        worldName: "Everon",
        bases: [{ ...base, type: "major", cahZones: ["Zone A"] }],
      }),
    ).toThrow(/CAH zone/);
  });

  it("refuses an unreadable position instead of writing 0 0 0", () => {
    for (const position of ["abc", "1 2", "1 2 x", ""]) {
      expect(() =>
        generateConflictScenario({
          scenarioName: "S",
          worldName: "Everon",
          bases: [{ ...base, position }],
        }),
      ).toThrow(/three numbers/);
    }
  });

  it("still accepts ordinary prose and writes it", () => {
    const out = generateConflictScenario({
      scenarioName: "My Op",
      worldName: "Everon",
      bases: [base],
      description: "Two bases, one river. It's fine.",
    });
    expect(out.missionConf).toContain(" m_sDescription \"Two bases, one river. It's fine.\"");
    expect(out.basesLayer).toContain("coords 1000 0 2000");
  });
});

describe("A230 script_create comments every line of a multi-line description", () => {
  it("writes no bare description line", () => {
    const out = generateScript({
      className: "TAG_X",
      scriptType: "basic",
      description: "First line\nSecond line breaks compile\r\nThird",
    });
    const lines = out.split("\n");
    expect(lines).toContain("// First line");
    expect(lines).toContain("// Second line breaks compile");
    expect(lines).toContain("// Third");
    expect(lines).not.toContain("Second line breaks compile");
  });
});

describe("A245 script_create forwards generic-typed parameters to super", () => {
  it("splits at top-level commas only", () => {
    const out = generateScript({
      className: "TAG_X",
      scriptType: "modded",
      parentClass: "SCR_Foo",
      methods: ["void Bar(map<string, int> m, int n)", "void Baz(map<string, ref array<int>> a, float b = 0.5)"],
    });
    expect(out).toContain("super.Bar(m, n);");
    expect(out).toContain("super.Baz(a, b);");
  });
});

describe("A101 server_config writes admin fields in the game block", () => {
  const raw = buildServerConfig({
    name: "T",
    passwordAdmin: "hunter2",
    admins: ["76561198000000000"],
    crossPlatform: true,
  });
  const json = JSON.parse(JSON.stringify(raw));

  it("puts passwordAdmin, admins and crossPlatform under game, not at the root", () => {
    expect(json.game.passwordAdmin).toBe("hunter2");
    expect(json.game.admins).toEqual(["76561198000000000"]);
    expect(json.game.crossPlatform).toBe(true);
    expect(json.passwordAdmin).toBeUndefined();
    expect(json.admins).toBeUndefined();
    expect(json.crossPlatform).toBeUndefined();
  });

  it("omits passwordAdmin when empty", () => {
    const empty = JSON.parse(JSON.stringify(buildServerConfig({ name: "T", passwordAdmin: "" })));
    expect(empty.game.passwordAdmin).toBeUndefined();
  });

  it("never lets the admin password reach the redacted output", () => {
    expect(JSON.stringify(redactServerConfig(raw))).not.toContain("hunter2");
  });
});
