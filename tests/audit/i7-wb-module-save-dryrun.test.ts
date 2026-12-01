import { describe, it, expect } from "vitest";
import { runModule, type ModuleClient } from "../../src/tools/wb-module.js";

// A025 (TS half): the World Editor save dry run passes on the refusal the handler names
// instead of promising a write.
function fake(answer: Record<string, unknown>): ModuleClient {
  return {
    async call() {
      return answer;
    },
    async probe() {
      throw new Error("probe not expected");
    },
  } as unknown as ModuleClient;
}

const save = (answer: Record<string, unknown>) =>
  runModule(fake({ status: "ok", dryRun: true, ...answer }), { action: "save", module: "WorldEditor" });

describe("wb_module save (World Editor) dry run", () => {
  it("a project world with no refusal promises the confirmed write", async () => {
    const r = await save({
      worldPath: "$MyMod:worlds/t.ent",
      worldPathForm: "project",
      message: "dry run: would save the open world (project); nothing was written; pass confirm true to save",
    });
    expect(r.ok).toBe(true);
    expect(r.ok && r.next).toBe("wb_module save with confirm: true writes the world named in readback");
  });

  it("a world outside the project passes on NOT_IN_PROJECT and its remedy", async () => {
    const msg =
      "dry run: confirm true would be refused NOT_IN_PROJECT, the open world is not a world of the open project (withheld); nothing was written";
    const r = await save({ worldPathForm: "withheld", message: msg });
    expect(r.ok).toBe(true);
    expect(r.ok && r.warnings).toContain(msg);
    expect(r.ok && r.next).toMatch(/open a world of the project you have open/);
  });

  it("no world open passes on the refusal and points at opening one of the project", async () => {
    const r = await save({ worldPathForm: "none", message: "dry run: confirm true would be refused NOT_IN_PROJECT (none)" });
    expect(r.ok && r.next).toMatch(/open a world of the project you have open/);
  });

  it("a project world with no loaded world passes on NO_WORLD and points at setResource", async () => {
    const msg = "dry run: confirm true would be refused NO_WORLD (no world loaded); nothing was written";
    const r = await save({ worldPath: "$MyMod:worlds/t.ent", worldPathForm: "project", message: msg });
    expect(r.ok && r.warnings).toContain(msg);
    expect(r.ok && r.next).toMatch(/wb_module setResource/);
  });
});
