import { describe, expect, it } from "vitest";
import { parseScript } from "../../src/script-parser/parser.js";
import { tokenize } from "../../src/script-parser/tokenizer.js";

// A113 / A092: `<` in an initializer or default must not swallow later members.
describe("collectExpression: `<` as an operator", () => {
  it("a shift in a field initializer keeps the following methods", () => {
    const ast = parseScript(
      [
        "class Flags",
        "{",
        "  static const int FLAG_X = 1 << 2;",
        "  protected int m_i;",
        "  void Foo() { Print(\"x\"); }",
        "  [RplRpc(RplChannel.Reliable, RplRcver.Server)]",
        "  void RpcDo() {}",
        "}",
      ].join("\n"),
    );
    const cls = ast.classes[0];
    expect(cls.fields.map((f) => f.name)).toEqual(["FLAG_X", "m_i"]);
    expect(cls.fields[0].initializer).toBe("1 < < 2");
    expect(cls.methods.map((m) => m.name)).toEqual(["Foo", "RpcDo"]);
  });

  it("a comparison in a field initializer keeps the following methods", () => {
    const ast = parseScript("class C\n{\n  bool b = MIN < MAX;\n  void A() {}\n  void B() {}\n}\n");
    const cls = ast.classes[0];
    expect(cls.fields[0].initializer).toBe("MIN < MAX");
    expect(cls.methods.map((m) => m.name)).toEqual(["A", "B"]);
  });

  it("a shift in a default parameter does not merge the next parameter", () => {
    const ast = parseScript("class C\n{\n  void F(int a = 1 << 2, int b = 3) {}\n}\n");
    const params = ast.classes[0].methods[0].parameters;
    expect(params.map((p) => p.name)).toEqual(["a", "b"]);
    expect(params[0].defaultValue).toBe("1 < < 2");
    expect(params[1].defaultValue).toBe("3");
  });

  it("generic initializers still nest their commas", () => {
    const ast = parseScript(
      "class C\n{\n  ref map<string, int> m = new map<string, int>();\n  ref array<ref Foo> x = new array<ref Foo>();\n  void A() {}\n}\n",
    );
    const cls = ast.classes[0];
    expect(cls.fields.map((f) => f.name)).toEqual(["m", "x"]);
    expect(cls.fields[0].initializer).toBe("new map < string , int > ( )");
    expect(cls.methods.map((m) => m.name)).toEqual(["A"]);
  });
});

// A121: hex and exponent literals lex as one number token.
describe("readNumber", () => {
  const numbers = (src: string) =>
    tokenize(src)
      .filter((t) => t.type !== "eof")
      .map((t) => `${t.type}:${t.text}`);

  it("lexes a hex literal as one number", () => {
    expect(numbers("0xFF")).toEqual(["number:0xFF"]);
    expect(numbers("0X1a2B")).toEqual(["number:0X1a2B"]);
  });

  it("lexes an exponent as part of the number", () => {
    expect(numbers("1.5e-3")).toEqual(["number:1.5e-3"]);
    expect(numbers("2E10")).toEqual(["number:2E10"]);
    expect(numbers("1e+5f")).toEqual(["number:1e+5f"]);
  });

  it("leaves a plain number followed by an identifier alone", () => {
    expect(numbers("0 x")).toEqual(["number:0", "identifier:x"]);
    expect(numbers("1.5f")).toEqual(["number:1.5f"]);
  });

  it("hex default values read back whole", () => {
    const ast = parseScript("class C\n{\n  int m_iColor = 0xFF00FF;\n}\n");
    expect(ast.classes[0].fields[0].initializer).toBe("0xFF00FF");
  });
});
