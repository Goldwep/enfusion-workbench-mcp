/** Audit group 30, A039: wb_diag's redactUser with a profile folder that holds a space. */
import { describe, expect, it } from "vitest";
import { redactUser } from "../../src/tools/wb-diag.js";

describe("A039: redactUser and a 'First Last' profile folder", () => {
  const path = "C:\\Users\\John Smith\\Documents\\My Games\\ArmaReforger\\Mod.gproj";

  it("leaves no part of the name when the name is known", () => {
    const out = redactUser(path, "John Smith", { USERNAME: "John Smith" });
    expect(out).not.toMatch(/John|Smith/);
    expect(out).toBe("<home-path>\\Documents\\My Games\\ArmaReforger\\Mod.gproj");
  });

  it("leaves no part of the name when the name is unknown", () => {
    const out = redactUser(path, "", {});
    expect(out).not.toMatch(/John|Smith/);
    expect(out).toBe("<home-path>\\Documents\\My Games\\ArmaReforger\\Mod.gproj");
  });

  it("covers forward slashes, a quoted path and a bare profile folder at the end", () => {
    expect(redactUser('-gproj "C:/Users/Jane Doe/a.gproj" -x', "", {})).toBe('-gproj "<home-path>/a.gproj" -x');
    expect(redactUser("C:\\Users\\Jane Doe", "", {})).toBe("<home-path>");
  });

  it("keeps the earlier behaviour for a name without a space", () => {
    expect(redactUser("C:\\Users\\Someone\\x", "", {})).toBe("<home-path>\\x");
    expect(redactUser("Bob and BOB", "bob", {})).toBe("<user> and <user>");
  });
});
