import { describe, it, expect } from "vitest";
import { generateLayout, type LayoutOptions } from "../../src/templates/layout.js";
import { registerServerConfig } from "../../src/tools/server-config.js";

describe("A241: LayoutOptions has no description field", () => {
  it("rejects description at the type level and still generates a layout", () => {
    const opts: LayoutOptions = {
      name: "T",
      layoutType: "custom",
      // @ts-expect-error description was removed from LayoutOptions (A241)
      description: "unused",
    };
    expect(generateLayout(opts)).toContain("FrameWidgetClass");
  });
});

describe("S42: server_config description names game.passwordAdmin / game.admins", () => {
  it("describes the admin fields under game", () => {
    let description = "";
    const fake = {
      registerTool: (_n: string, def: { description: string }) => {
        description = def.description;
      },
    };
    registerServerConfig(fake as never, {} as never);
    expect(description).toContain("game.passwordAdmin / game.admins");
    expect(description).not.toMatch(/rcon \/ passwordAdmin/);
  });
});
