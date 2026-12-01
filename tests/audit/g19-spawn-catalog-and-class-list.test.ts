import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { buildSpawnCatalog } from "../../src/scenario/spawn-catalog-walker.js";
import { registerClassResource } from "../../src/resources/class-resource.js";

const REGISTRY = `SCR_PlaceableEntitiesRegistry "{59BC6E3EB6000001}" {
 m_Prefabs {
  "{28035CE77901DF88}Prefabs/Characters/Character_US_Rifleman.et"
 }
}
`;

// A271: the full-tree fallback refuses a directory that is not a project.
describe("buildSpawnCatalog fallback walk", () => {
  it("refuses a directory with no canonical sub-directory and no .gproj", () => {
    const root = mkdtempSync(join(tmpdir(), "g19-spawn-"));
    writeFileSync(join(root, "Stray.conf"), REGISTRY, "utf-8");
    expect(() => buildSpawnCatalog(root)).toThrow("Not a project root");
  });

  it("walks a folder of addons (a .gproj one level down) and skips node_modules", () => {
    const root = mkdtempSync(join(tmpdir(), "g19-spawn-"));
    const addon = join(root, "MyMod");
    mkdirSync(join(addon, "Configs", "Other"), { recursive: true });
    mkdirSync(join(addon, "node_modules", "pkg"), { recursive: true });
    writeFileSync(join(addon, "MyMod.gproj"), "GameProject {}\n", "utf-8");
    writeFileSync(join(addon, "Configs", "Other", "Characters_BLUFOR.conf"), REGISTRY, "utf-8");
    writeFileSync(join(addon, "node_modules", "pkg", "Characters_USSR.conf"), REGISTRY, "utf-8");
    const catalog = buildSpawnCatalog(root);
    expect(catalog.filesScanned).toBe(1);
    expect(catalog.factions.map((f) => f.key)).toEqual(["BLUFOR"]);
  });

  it("walks an addon root holding its own .gproj", () => {
    const root = mkdtempSync(join(tmpdir(), "g19-spawn-"));
    mkdirSync(join(root, "Configs"), { recursive: true });
    writeFileSync(join(root, "Addon.gproj"), "GameProject {}\n", "utf-8");
    writeFileSync(join(root, "Configs", "Characters_BLUFOR.conf"), REGISTRY, "utf-8");
    expect(buildSpawnCatalog(root).registriesFound).toBe(1);
  });
});

// A099: a truncated class list says so.
describe("enfusion://class resource list", () => {
  type ListCb = () => Promise<{ resources: { uri: string; name: string; description?: string }[] }>;

  function listFor(names: string[]): ListCb {
    let template: { listCallback?: ListCb } | undefined;
    const server = {
      registerResource: (_n: string, t: { listCallback?: ListCb }) => {
        template = t;
      },
    };
    const engine = { getAllClassNames: () => names };
    registerClassResource(server as never, engine as never);
    if (!template?.listCallback) throw new Error("no list callback registered");
    return template.listCallback;
  }

  it("states the total and how to reach the rest when more than 100 classes exist", async () => {
    const names = Array.from({ length: 250 }, (_, i) => `Cls${String(i).padStart(3, "0")}`);
    const { resources } = await listFor(names)();
    expect(resources).toHaveLength(100);
    expect(resources[0].description).toContain("first 100 of 250");
    expect(resources[0].description).toContain("enfusion://class/<ClassName>");
  });

  it("adds no note when the whole list fits", async () => {
    const { resources } = await listFor(["B", "A"])();
    expect(resources.map((r) => r.name)).toEqual(["A", "B"]);
    expect(resources[0].description).toBeUndefined();
  });
});
