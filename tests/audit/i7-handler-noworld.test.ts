import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// A018 (1.x half) and A145 (handler half): source-shape checks of the shipped handlers.
// Whether the engine behaves as intended is a live check.
const dir = join(__dirname, "..", "..", "mod", "Scripts", "WorkbenchGame", "EnfusionMCP");
const read = (f: string) => readFileSync(join(dir, f), "utf8");

describe("1.x World Editor handlers check NoWorldReason before the first World Editor API call", () => {
  const cases: Array<[string, string]> = [
    ["EMCP_WB_CreateEntity.c", "api.IsGameMode()"],
    ["EMCP_WB_DeleteEntity.c", "api.IsGameMode()"],
    ["EMCP_WB_Components.c", "EMCP_WB_Common.FindEntityByName(api"],
    ["EMCP_WB_Clipboard.c", "api.IsGameMode()"],
    ["EMCP_WB_EditorControl.c", "api.IsGameMode()"],
  ];
  for (const [file, firstCall] of cases) {
    it(file, () => {
      const body = read(file);
      const check = body.indexOf("EMCP_WB_Common.NoWorldReason(worldEditor, api)");
      expect(check).toBeGreaterThan(0);
      expect(body.indexOf("worldEditor.GetApi()")).toBeLessThan(check);
      expect(body.indexOf(firstCall)).toBeGreaterThan(check);
      expect(body).toContain('"NO_WORLD: " + noWorld');
    });
  }
});

describe("EditorControl openResource", () => {
  it("cleans the path with EMCP_WB_Guard.CleanRelative before opening it", () => {
    const body = read("EMCP_WB_EditorControl.c");
    const guard = body.indexOf("EMCP_WB_Guard.CleanRelative(req.path, clean, why)");
    const open = body.indexOf("EMCP_WB_OpenResource.OpenInOwningModule(");
    expect(guard).toBeGreaterThan(0);
    expect(open).toBeGreaterThan(guard);
    expect(body).toContain("OpenInOwningModule(clean)");
    expect(body).not.toContain("OpenInOwningModule(req.path)");
  });
});
