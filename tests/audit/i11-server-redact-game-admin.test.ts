// Cluster 11 follow-up (A101): the redactor follows passwordAdmin/admins/crossPlatform under `game`.
import { describe, it, expect } from "vitest";
import { redactServerConfig, REDACTED, type ServerConfig } from "../../src/tools/server-redact.js";

function base(game: Record<string, unknown>): ServerConfig {
  return {
    bindAddress: "0.0.0.0",
    bindPort: 2001,
    a2s: { address: "0.0.0.0", port: 17777 },
    game: { name: "T", password: "", scenarioId: "", maxPlayers: 8, visible: false, gameProperties: {}, mods: [], ...game },
  } as ServerConfig;
}

describe("A101: game-level admin fields", () => {
  it("redacts game.passwordAdmin and passes admins and crossPlatform through", () => {
    const red = redactServerConfig(base({ passwordAdmin: "hunter2secret", admins: ["76561197960287930"], crossPlatform: true }));
    expect(red.game.passwordAdmin).toBe(REDACTED);
    expect(red.game.admins).toEqual(["76561197960287930"]);
    expect(red.game.crossPlatform).toBe(true);
    expect(JSON.stringify(red)).not.toContain("hunter2secret");
  });

  it("keeps an empty game.passwordAdmin empty and omits absent fields", () => {
    const red = redactServerConfig(base({ passwordAdmin: "" }));
    expect(red.game.passwordAdmin).toBe("");
    expect("admins" in red.game).toBe(false);
    expect("crossPlatform" in red.game).toBe(false);
    expect("passwordAdmin" in redactServerConfig(base({})).game).toBe(false);
  });

  it("still redacts the deprecated root passwordAdmin", () => {
    const raw = { ...base({}), passwordAdmin: "rootsecret" };
    const red = redactServerConfig(raw);
    expect(red.passwordAdmin).toBe(REDACTED);
    expect(JSON.stringify(red)).not.toContain("rootsecret");
  });
});
