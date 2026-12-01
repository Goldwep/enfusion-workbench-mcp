import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import type { Config } from "../../src/config.js";
import { validateServerConfig } from "../../src/tools/server-validate-config.js";
import { runLayoutEdit, type LayoutEditArgs } from "../../src/tools/layout-edit.js";
import { runImageset, type ImagesetRequest } from "../../src/tools/imageset.js";
import { runMetaFile, type MetaArgs } from "../../src/tools/meta-file.js";
import { runStringTable } from "../../src/tools/string-table.js";
import { registerServerConfig } from "../../src/tools/server-config.js";
import { registerFactionCreate } from "../../src/tools/faction-create.js";
import { captureTool, makeConfig, textOf } from "../tools/_tool-harness.js";

const root = mkdtempSync(join(tmpdir(), "i12-"));
afterAll(() => rmSync(root, { recursive: true, force: true }));
const cfg = { projectPath: root, gamePath: "", dataDir: join(__dirname, "..", "..", "data") } as Config;

function put(rel: string, text: string): string {
  const f = join(root, rel);
  mkdirSync(dirname(f), { recursive: true });
  writeFileSync(f, text);
  return f;
}
const meta = (guid: string, rel: string) => put(`${rel}.meta`, `MetaFileClass {\n Name "{${guid}}${rel}"\n}`);

const OTHER = "1111111111111111";
const OWN = "2222222222222222";

describe("A101 server_validate_config reads the admin fields under game", () => {
  const base = { bindAddress: "0.0.0.0", bindPort: 2001, a2s: { port: 17777 } };
  it("no false 'no admin password' warning when game.passwordAdmin is set", () => {
    const f = validateServerConfig({
      ...base,
      game: { name: "T", scenarioId: "{X}s.conf", visible: true, passwordAdmin: "longenoughpw" },
    });
    expect(f.find((x) => x.path === "game.visible")).toBeUndefined();
    expect(f.filter((x) => x.severity !== "info")).toEqual([]);
  });
  it("checks game.passwordAdmin length and game.admins entries without echoing them", () => {
    const f = validateServerConfig({
      ...base,
      game: { name: "T", scenarioId: "s", passwordAdmin: "short", admins: ["secret-admin-name"] },
    });
    expect(f.find((x) => x.path === "game.passwordAdmin")).toBeDefined();
    expect(f.find((x) => x.path === "game.admins[0]")?.message).toMatch(/a string of 17 characters/);
    expect(JSON.stringify(f)).not.toContain("secret-admin-name");
  });
  it("warns that root passwordAdmin / admins / crossPlatform are the deprecated location", () => {
    const f = validateServerConfig({
      ...base,
      passwordAdmin: "x",
      admins: [],
      crossPlatform: true,
      game: { name: "T", scenarioId: "s", visible: true },
    });
    for (const k of ["passwordAdmin", "admins", "crossPlatform"]) {
      expect(f.find((x) => x.path === k)?.message).toMatch(/deprecated/);
    }
    // A root passwordAdmin is ignored by the server, so the public-without-admin warning stays.
    expect(f.find((x) => x.path === "game.visible")).toBeDefined();
  });
});

describe("A077 overwrite paths keep a backup", () => {
  it("layout_edit saveAsPrefab over an existing file", () => {
    put("UI/src.layout", 'FrameWidgetClass {\n Name "Root"\n {\n  FrameWidgetClass "{0000000000000001}" {\n   Name "Panel"\n  }\n }\n}');
    const dest = put("UI/dest.layout", "OLD");
    const r = runLayoutEdit(
      { action: "saveAsPrefab", path: "UI/src.layout", widget: "Panel", to: "UI/dest.layout", overwrite: true, confirm: true } as LayoutEditArgs,
      cfg,
    );
    if (!r.ok) throw new Error(`${r.code} ${r.message}`);
    expect(readFileSync(`${dest}.bak`, "utf8")).toBe("OLD");
    expect((r.readback as Record<string, unknown>).backup).toBe("UI/dest.layout.bak");
  });
  it("imageset create with overwrite", () => {
    const f = put("UI/i.imageset", "OLDSET");
    const r = runImageset({ action: "create", path: "UI/i.imageset", refSize: [8, 8], overwrite: true, confirm: true } as ImagesetRequest, cfg);
    if (!r.ok) throw new Error(`${r.code} ${r.message}`);
    expect(readFileSync(`${f}.bak`, "utf8")).toBe("OLDSET");
    expect((r.readback as Record<string, unknown>).backup).toBe("UI/i.imageset.bak");
  });
  it("server_config with overwrite", async () => {
    const dir = join(root, "srv");
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "server.json"), "{}");
    const tool = captureTool((s) => registerServerConfig(s, makeConfig({ projectPath: root })));
    const r = await tool({ name: "T", projectPath: dir, overwrite: true });
    expect(r.isError).toBeFalsy();
    expect(readFileSync(join(dir, "server.json.bak"), "utf8")).toBe("{}");
    expect(textOf(r)).toContain("server.json.bak");
  });
  it("faction_create with force", async () => {
    const f = put("Configs/Factions/I12.conf", "OLDFACTION");
    const tool = captureTool((s) => registerFactionCreate(s, makeConfig({ projectPath: root })));
    const r = await tool({ faction_key: "I12", display_name: "I12", force: true });
    expect(r.isError).toBeFalsy();
    expect(readFileSync(`${f}.bak`, "utf8")).toBe("OLDFACTION");
    expect(textOf(r)).toContain("I12.conf.bak");
  });
});

describe("A244 a {GUID} that does not match the project file's .meta is refused on a write", () => {
  it("layout_edit", () => {
    const f = put("UI/g.layout", 'FrameWidgetClass {\n Name "Root"\n}');
    meta(OWN, "UI/g.layout");
    const before = readFileSync(f, "utf8");
    const r = runLayoutEdit(
      { action: "setProperty", path: `{${OTHER}}UI/g.layout`, property: "Name", value: "X", confirm: true } as LayoutEditArgs,
      cfg,
    );
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.message).toContain(OWN);
    expect(readFileSync(f, "utf8")).toBe(before);
  });
  it("imageset", () => {
    const f = put("UI/g.imageset", "KEEP");
    meta(OWN, "UI/g.imageset");
    const r = runImageset({ action: "create", path: `{${OTHER}}UI/g.imageset`, refSize: [8, 8], overwrite: true, confirm: true } as ImagesetRequest, cfg);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.message).toContain(OWN);
    expect(readFileSync(f, "utf8")).toBe("KEEP");
    expect(existsSync(`${f}.bak`)).toBe(false);
  });
  it("string_table", () => {
    const f = put("Lang/g.st", 'StringTable {\n ItemClassName "CustomStringTableItem"\n Items {\n }\n}');
    meta(OWN, "Lang/g.st");
    const r = runStringTable(cfg, { action: "upsert", path: `{${OTHER}}Lang/g.st`, items: [{ Id: "A" }], confirm: true } as never);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.message).toContain(OWN);
    expect(readFileSync(f, "utf8")).not.toContain('"A"');
  });
  it("meta_file", () => {
    put("Configs/m.conf", "X {\n}");
    const m = put("Configs/m.conf.meta", `MetaFileClass {\n Name "{${OWN}}Configs/m.conf"\n Configurations {\n  CONFResourceClass PC {\n  }\n }\n}`);
    const before = readFileSync(m, "utf8");
    const r = runMetaFile({ action: "set", path: `{${OTHER}}Configs/m.conf`, key: "X", value: "1", confirm: true } as MetaArgs, cfg);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.message).toContain(OWN);
    expect(readFileSync(m, "utf8")).toBe(before);
    // The matching GUID is not refused for the GUID.
    const same = runMetaFile({ action: "set", path: `{${OWN}}Configs/m.conf`, key: "X", value: "1" } as MetaArgs, cfg);
    if (!same.ok) expect(same.message).not.toContain("path names");
  });
});
