import { describe, it, expect } from "vitest";
import { namesRow } from "../../src/census/pointers.js";
import type { Row } from "../../src/census/schemas.js";

const row = (id: string, dim: string, kind: string): Row => ({ id, dim, kind }) as unknown as Row;

describe("namesRow: the row's own identifier (PROOF-RULES 2.3)", () => {
  it("takes a dashed switch name whole, case ignored", () => {
    const r = row("cli:-log-rdb-checksum", "cli", "cli-switch");
    expect(namesRow(r, "log-rdb-checksum")).toBe(true);
    expect(namesRow(r, "-Log-Rdb-Checksum")).toBe(true);
    expect(namesRow(r, "log-rdb")).toBe(false);
    expect(namesRow(r, "checksum-log")).toBe(false);
  });

  it("matches a UI label with the Qt mnemonic and dialog dots dropped", () => {
    const r = row("ui:AnimEditor/menu-item/File/Open Workspace", "ui", "menu-item");
    expect(namesRow(r, "&Open Workspace...")).toBe(true);
    expect(namesRow(row("ui:AnimEditor/menu-item/Find all tags...", "ui", "menu-item"), "Find all tags...")).toBe(true);
    expect(namesRow(r, "Open")).toBe(false);
    expect(namesRow(r, "&Close Workspace")).toBe(false);
  });

  it("keeps the token rule for other rows", () => {
    expect(namesRow(row("api:Workbench.GetModule/1", "api", "static-method"), "GetModule")).toBe(true);
    expect(namesRow(row("api:Workbench.GetModule/1", "api", "static-method"), "getmodule")).toBe(false);
  });
});
