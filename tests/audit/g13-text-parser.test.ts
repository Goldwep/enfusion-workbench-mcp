/**
 * Audit A083: an anonymous `{ ... }` child block (the .layout form) must not
 * close the parent early or turn `Name "x"` into a node type.
 * Audit A119: `Key Value` followed by a keyless string must keep the string
 * as a value instead of re-reading Value as a key.
 */
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parse, serialize, type EnfusionNode } from "../../src/formats/enfusion-text.js";

const FIXTURE = fileURLToPath(new URL("../fixtures/ui-locaudit-menu.layout", import.meta.url));

const LAYOUT = [
  "FrameWidgetClass {",
  ' Name "Root"',
  " {",
  '  ImageWidgetClass "{0000000000000001}" {',
  '   Name "Img"',
  '   Slot FrameWidgetSlot "{0000000000000002}" {',
  "    Anchor 0 0 1 1",
  "   }",
  "   {",
  '    TextWidgetClass "{0000000000000003}" {',
  '     Name "Img1"',
  "    }",
  "   }",
  "  }",
  '  TextWidgetClass "{0000000000000004}" {',
  '   Name "Txt"',
  '   Text "#KEY-B"',
  "  }",
  " }",
  "}",
].join("\n");

function names(n: EnfusionNode, out: string[] = []): string[] {
  const p = n.properties.find((x) => x.key === "Name");
  if (p && typeof p.value === "string") out.push(p.value);
  for (const c of n.children) names(c, out);
  return out;
}

describe("anonymous child blocks (A083)", () => {
  it("keeps the root name and every widget", () => {
    const root = parse(LAYOUT);
    expect(root.type).toBe("FrameWidgetClass");
    expect(names(root)).toEqual(["Root", "Img", "Img1", "Txt"]);
    expect(root.children.map((c) => c.type)).toEqual(["ImageWidgetClass", "TextWidgetClass"]);
    const a = root.children[0];
    expect(a.children.map((c) => c.type)).toEqual(["Slot", "TextWidgetClass"]);
    expect(a.children[0].properties[0]).toEqual({ key: "Anchor", value: "0 0 1 1" });
  });

  it("reads the repo fixture as a root named Root with five text widgets", () => {
    const root = parse(readFileSync(FIXTURE, "utf-8"));
    expect(names(root)[0]).toBe("Root");
    expect(root.children).toHaveLength(5);
    expect(root.children.every((c) => c.type === "TextWidgetClass")).toBe(true);
  });

  it("serializes the anonymous block back", () => {
    // The Slot node stays outside the anonymous block, the widgets inside it.
    expect(serialize(parse(LAYOUT))).toBe(LAYOUT);
  });

  it("still reads a same-line header as a child node", () => {
    const root = parse('Root {\n Child "{0000000000000001}" {\n  x 1\n }\n}');
    expect(root.children).toHaveLength(1);
    expect(root.children[0].id).toBe("{0000000000000001}");
  });
});

describe("keyless lines (A119)", () => {
  it("keeps a standalone string as a value and adds no bogus property", () => {
    const root = parse('Root {\n Mode AUTO\n "standalone"\n Empty\n Name "x"\n}');
    expect(root.properties).toEqual([
      { key: "Mode", value: "AUTO" },
      { key: "Name", value: "x" },
    ]);
    expect(root.values).toEqual(["standalone", "Empty"]);
  });

  it("does not join a number line below into the previous property", () => {
    const root = parse("Root {\n Count 3\n 2 8 20 50\n}");
    expect(root.properties[0]).toEqual({ key: "Count", value: "3" });
  });
});
