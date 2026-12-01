import { describe, expect, it } from "vitest";
import { buildLaunchArgv, validateExtraArgs } from "../../src/server-mgmt/launch.js";

// A104: the dedicated server's value flags are space-separated (-maxFPS 60,
// -profile <dir>); extra_args must be able to carry the value as its own entry.
describe("A104 server_launch extra_args value entries", () => {
  it("accepts a flag followed by its value", () => {
    expect(() => validateExtraArgs(["-maxFPS", "60"])).not.toThrow();
    expect(() =>
      validateExtraArgs(["-profile", "C:\\srv\\my profile", "-maxFPS", "60", "-logVerbose"]),
    ).not.toThrow();
  });

  it("emits flag and value as separate argv entries", () => {
    expect(
      buildLaunchArgv({ serverConfigPath: "s.json", extraArgs: ["-profile", "C:\\a b"] }),
    ).toEqual(["-config", "s.json", "-profile", "C:\\a b"]);
  });

  it("still refuses a bare value, a second value, and a value after a -flag=value", () => {
    expect(() => validateExtraArgs(["60"])).toThrow(/Invalid extra_args/);
    expect(() => validateExtraArgs(["-maxFPS", "60", "70"])).toThrow(/Invalid extra_args/);
    expect(() => validateExtraArgs(["-maxFPS=60", "60"])).toThrow(/Invalid extra_args/);
  });

  it("refuses values with a double quote or control character", () => {
    expect(() => validateExtraArgs(["-profile", 'C:\\a"b'])).toThrow(/Invalid extra_args/);
    expect(() => validateExtraArgs(["-profile", "a\nb"])).toThrow(/Invalid extra_args/);
    expect(() => validateExtraArgs(["-profile", "a\u0000b"])).toThrow(/Invalid extra_args/);
  });

  it("does not let a value-shaped entry smuggle a bad flag", () => {
    expect(() => validateExtraArgs(["-maxFPS", "-bad;flag"])).toThrow(/Invalid extra_args/);
  });
});
