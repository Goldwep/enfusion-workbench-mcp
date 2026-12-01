// Cluster 19 follow-ups: A238 (prefab property keys), A231 (inspect reads vanilla slot offsets),
// A101 (server_config admin fields under game).
import { describe, it, expect } from "vitest";
import { generatePrefab } from "../../src/templates/prefab.js";
import { generateLayout } from "../../src/templates/layout.js";
import { parse } from "../../src/formats/enfusion-text.js";
import { toWidgetNode } from "../../src/tools/ui-layout-inspect.js";
import { buildServerConfig } from "../../src/templates/server-config.js";

describe("A238 prefab create refuses a component property key that is not an identifier", () => {
  it("refuses a key carrying a brace or a line break", () => {
    for (const key of ['m_x "1" } Evil {', "a\nb", "1abc", ""]) {
      expect(() =>
        generatePrefab({
          name: "P",
          prefabType: "generic",
          components: [{ type: "MeshObject", properties: { [key]: "1" } }],
        }),
      ).toThrow(/not an identifier/);
    }
  });

  it("still writes an identifier key", () => {
    const out = generatePrefab({
      name: "P",
      prefabType: "generic",
      components: [{ type: "MeshObject", properties: { m_Object_2: "x" } }],
    });
    expect(out).toContain("m_Object_2");
  });
});

describe("A231 ui_layout_inspect reads the vanilla FrameWidgetSlot offset keys", () => {
  it("reports the offset layout_create writes", () => {
    const text = generateLayout({
      name: "L",
      layoutType: "custom",
      anchor: "0 1 0 1",
      offset: "20 -120 220 -20",
    });
    const w = toWidgetNode(parse(text));
    expect(w.offset).toBe("20 -120 220 -20");
  });

  it("fills an omitted Offset* key with 0", () => {
    const text = 'FrameWidgetClass {\n Slot FrameWidgetSlot "{0000000000000001}" {\n  OffsetLeft 5\n  OffsetBottom 7\n }\n}\n';
    expect(toWidgetNode(parse(text)).offset).toBe("5 0 0 7");
  });

  it("still reads the legacy single Offset key", () => {
    const text = 'FrameWidgetClass {\n Slot "FrameWidgetSlot {X}" {\n  Offset "1 2 3 4"\n }\n}\n';
    expect(toWidgetNode(parse(text)).offset).toBe("1 2 3 4");
  });
});

describe("A101 buildServerConfig with crossPlatform unset", () => {
  it("writes no crossPlatform key anywhere", () => {
    const json = JSON.parse(JSON.stringify(buildServerConfig({ name: "T" })));
    expect(json).not.toHaveProperty("crossPlatform");
    expect(json.game).not.toHaveProperty("crossPlatform");
  });
});
