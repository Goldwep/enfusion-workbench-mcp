/**
 * Audit A070: scenario_apply_template takes the real prefab refs as
 * `prefabs` and writes them in place of the placeholders, instead of
 * pointing at refactor_replace_guid (which refuses that use).
 */
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { captureTool, makeConfig, textOf } from "../tools/_tool-harness.js";
import {
  registerScenarioApplyTemplate,
  substitutePlaceholders,
} from "../../src/tools/scenario-apply-template.js";

const SANDBAG = "{0000000000000001}Prefabs/Cover/Sandbag_Wall.et";
const REAL = "{5D3E1A2B3C4D5E6F}Prefabs/Props/Military/Sandbags/Sandbag_01.et";
const LAYER =
  'GenericEntity : "{AAAAAAAAAAAAAAAA}Prefabs/Props/Lamp.et" {\r\n\tcoords 1 0 1\r\n}';

let base: string;
let root: string;
let target: string;

beforeEach(() => {
  base = mkdtempSync(join(tmpdir(), "g26-tpl-"));
  root = join(base, "root");
  mkdirSync(join(root, "worlds"), { recursive: true });
  target = join(root, "worlds", "a.layer");
  writeFileSync(target, LAYER);
});

afterEach(() => {
  rmSync(base, { recursive: true, force: true });
});

const tool = () =>
  captureTool((s) => registerScenarioApplyTemplate(s, makeConfig({ projectPath: root })));

describe("scenario_apply_template prefabs (A070)", () => {
  it("no longer advises refactor_replace_guid", async () => {
    const r = await tool()({
      target_layer_path: target,
      template_name: "checkpoint",
      position: { x: 0, y: 0, z: 0 },
    });
    expect(textOf(r)).not.toMatch(/refactor_replace_guid/);
    expect(textOf(r)).toContain(SANDBAG);
  });

  it("writes the real ref in place of the mapped placeholder", async () => {
    const r = await tool()({
      target_layer_path: target,
      template_name: "checkpoint",
      position: { x: 0, y: 0, z: 0 },
      dry_run: false,
      force: true,
      prefabs: { [SANDBAG]: REAL },
    });
    expect(r.isError).toBeUndefined();
    const out = readFileSync(target, "utf8");
    expect(out.startsWith(LAYER)).toBe(true);
    expect(out).toContain(`"${REAL}"`);
    expect(out).not.toContain(SANDBAG);
    expect(out).toContain("{0000000000000003}Prefabs/Cover/Barrier_Concrete.et");
  });

  it("refuses an unknown placeholder key or a malformed ref and writes nothing", async () => {
    for (const prefabs of [{ "{0000000000000009}X.et": REAL }, { [SANDBAG]: 'x" y' }]) {
      const r = await tool()({
        target_layer_path: target,
        template_name: "checkpoint",
        position: { x: 0, y: 0, z: 0 },
        dry_run: false,
        force: true,
        prefabs,
      });
      expect(r.isError).toBe(true);
      expect(readFileSync(target, "utf8")).toBe(LAYER);
    }
  });

  it("substitutePlaceholders leaves existing bytes alone", () => {
    const old = `A "${SANDBAG}" Z`;
    const next = `A "${SANDBAG}" M "${SANDBAG}" Z`;
    expect(substitutePlaceholders(old, next, { [SANDBAG]: REAL })).toBe(
      `A "${SANDBAG}" M "${REAL}" Z`,
    );
  });
});
