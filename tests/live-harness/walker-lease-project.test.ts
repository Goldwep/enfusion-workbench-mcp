import { describe, expect, it } from "vitest";
import { LAUNCHER_MODULE, leaseProjectRefusal } from "../../scripts/census/live/common.js";

/**
 * DEC-032 (A278): a walker drives only the Workbench its lease records. P4-4's launcher walk was
 * refused on 2026-12-01 because the gate asked every module for the sandbox project, and a
 * launcher-walk launch records none.
 */
const GPROJ = "C:\\addons\\EMCP2_sandbox\\EMCP2_sandbox.gproj";

describe("the walker's lease project gate", () => {
  it("an editor module goes on only with the sandbox project recorded", () => {
    expect(leaseProjectRefusal("WorldEditor", GPROJ, GPROJ)).toBeNull();
    expect(leaseProjectRefusal("WorldEditor", GPROJ.toLowerCase(), GPROJ)).toBeNull();
  });

  it("an editor module is refused with no project recorded", () => {
    expect(leaseProjectRefusal("WorldEditor", null, GPROJ)).toMatch(/records no project/);
  });

  it("an editor module is refused on another project", () => {
    expect(leaseProjectRefusal("ScriptEditor", "C:\\addons\\Other\\Other.gproj", GPROJ)).toMatch(
      /not C:/,
    );
  });

  it("the launcher walk goes on only with no project recorded", () => {
    expect(leaseProjectRefusal(LAUNCHER_MODULE, null, GPROJ)).toBeNull();
  });

  it("the launcher walk is refused on a lease that records a project, the sandbox included", () => {
    expect(leaseProjectRefusal(LAUNCHER_MODULE, GPROJ, GPROJ)).toMatch(/launcher walk/);
  });
});
