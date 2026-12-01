/**
 * `scenario_apply_template` — stamp a curated template (FOB / checkpoint /
 * patrol-grid) into an existing scenario layer at a world position.
 *
 * Pure-FS tool. Reads the target layer, parses it on the lossless CST,
 * inserts the template's entities (every existing byte kept), and writes via
 * `writeWithBackup`. Defaults
 * `dry_run` to TRUE — stamping mutates production layer files, so the safe
 * default is preview-and-confirm.
 *
 * The templates use placeholder refs (`{0000000000000001}Prefabs/...`). The
 * caller passes `prefabs` to map each to a real `{GUID}path` ref, which is
 * written in the stamped entities' place (audit A070: refactor_replace_guid
 * cannot do this — it refuses a GUID another resource owns and never changes
 * the path).
 */

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { z } from "zod";
import type { Config } from "../config.js";
import { applyTemplate } from "../scenario/apply-template.js";
import {
  describeTemplate,
  TEMPLATE_NAMES,
  type TemplateName,
} from "../scenario/templates.js";
import { writeWithBackup } from "../refactor/byte-edit.js";
import { assertInsideRoot } from "../utils/path-guard.js";

// ── Helpers ──────────────────────────────────────────────────────────────────

function rejectFlagShape(label: string, raw: string): void {
  if (raw.startsWith("-")) {
    throw new Error(`Invalid ${label}: must not start with '-' (looks like a CLI flag)`);
  }
}

/** A real resource ref: `{16 hex}path`, no quote or line break. */
const RESOURCE_REF_RE = /^\{[0-9A-Fa-f]{16}\}[^"\r\n]+$/;

/**
 * Replace each mapped placeholder ref with its real ref, only inside the span
 * applyTemplate inserted (the text between the longest common prefix and
 * suffix of the old and new text), so existing bytes stay as they were.
 */
export function substitutePlaceholders(
  oldText: string,
  newText: string,
  prefabs: Record<string, string>,
): string {
  const max = Math.min(oldText.length, newText.length);
  let p = 0;
  while (p < max && oldText[p] === newText[p]) p++;
  let s = 0;
  while (
    s < max - p &&
    oldText[oldText.length - 1 - s] === newText[newText.length - 1 - s]
  ) {
    s++;
  }
  let middle = newText.slice(p, newText.length - s);
  for (const [placeholder, real] of Object.entries(prefabs)) {
    middle = middle.split(`"${placeholder}"`).join(`"${real}"`);
  }
  return newText.slice(0, p) + middle + newText.slice(newText.length - s);
}

function formatPlan(opts: {
  template: TemplateName;
  targetPath: string;
  count: number;
  placeholders: string[];
  substituted: Record<string, string>;
  position: { x: number; y: number; z: number };
  yawDeg: number;
  mode: "dry-run" | "written";
  /** The pre-write copy this write made (EditResult.backupPath). */
  backupPath?: string;
}): string {
  const lines: string[] = [];
  lines.push(`## scenario_apply_template: ${opts.mode === "dry-run" ? "DRY-RUN" : "WRITTEN"}`);
  lines.push("");
  lines.push(`- Template: ${opts.template} — ${describeTemplate(opts.template)}`);
  lines.push(`- Target:   ${opts.targetPath}`);
  lines.push(`- Position: (${opts.position.x}, ${opts.position.y}, ${opts.position.z})`);
  lines.push(`- Yaw:      ${opts.yawDeg}°`);
  lines.push(`- Entities stamped: ${opts.count}`);
  lines.push("");
  const remaining = opts.placeholders.filter((p) => !(p in opts.substituted));
  const substituted = Object.entries(opts.substituted);
  if (substituted.length > 0) {
    lines.push("### Prefabs substituted");
    for (const [p, real] of substituted) {
      lines.push(`  - ${p} -> ${real}`);
    }
    lines.push("");
  }
  if (remaining.length > 0) {
    lines.push("### Placeholder resources left in the stamp");
    lines.push(
      "These refs point at no real prefab. Re-run with `prefabs` mapping each one to a real " +
        '`{GUID}path` ref (e.g. `prefabs: { "<placeholder>": "{GUID}Prefabs/...et" }`):',
    );
    for (const p of remaining) {
      lines.push(`  - ${p}`);
    }
    lines.push("");
  }
  if (opts.mode === "dry-run") {
    lines.push("DRY-RUN. Pass `dry_run: false` to actually write the target layer.");
    lines.push(
      "A pre-write copy (`<path>.bak`, or `<path>.bak.<uuid>` when an older `.bak` exists) is kept next to the target on write.",
    );
  } else {
    lines.push(
      `Wrote ${opts.targetPath}${opts.backupPath ? ` (pre-write copy: ${opts.backupPath})` : ""}.`,
    );
  }
  return lines.join("\n");
}

// ── Registration ─────────────────────────────────────────────────────────────

export function registerScenarioApplyTemplate(server: McpServer, config: Config): void {
  server.registerTool(
    "scenario_apply_template",
    {
      description:
        "Stamp a curated template (`fob_basic` / `checkpoint` / `patrol_grid`) into an existing scenario layer at a world position. " +
        "Appends the template's entities as new top-level entries; existing entities in the target are left untouched. " +
        "The templates use placeholder prefab refs (sentinel GUIDs, listed by a dry run); pass `prefabs` to write real `{GUID}path` refs in their place, or they stay unresolvable in the layer. " +
        "Defaults to `dry_run: true` — stamping mutates layer files, so the safe default is preview-first. " +
        "Refuses on uncommitted git changes to the target unless `force: true`. " +
        "Available templates: " +
        TEMPLATE_NAMES.map((n) => `\`${n}\` (${describeTemplate(n)})`).join("; ") +
        ".",
      inputSchema: {
        target_layer_path: z
          .string()
          .min(1)
          .describe(
            "Absolute path to the target .layer / .conf / .ent file. Must not start with '-' (flag-smuggle guard).",
          ),
        template_name: z
          .enum(TEMPLATE_NAMES as unknown as [TemplateName, ...TemplateName[]])
          .describe("Which curated template to stamp"),
        position: z
          .object({
            x: z.number().describe("World X"),
            y: z.number().describe("World Y (typically 0 — Workbench snaps to terrain)"),
            z: z.number().describe("World Z"),
          })
          .describe("World position at which the template's origin is placed."),
        rotation_yaw_deg: z
          .number()
          .default(0)
          .describe(
            "Yaw rotation in degrees around the Y axis, applied around `position`. Default 0.",
          ),
        dry_run: z
          .boolean()
          .default(true)
          .describe(
            "When true (DEFAULT), don't write — return a plan with entity count and placeholder list. " +
              "Pass false to actually stamp the template into the target file.",
          ),
        force: z
          .boolean()
          .default(false)
          .describe("Bypass the git-clean refusal when writing. Default false."),
        prefabs: z
          .record(z.string(), z.string())
          .optional()
          .describe(
            "Real prefab refs for the template's placeholders: keys are placeholder refs exactly as a dry run lists them, values are `{GUID}path` refs. Placeholders left out stay in the stamp.",
          ),
      },
    },
    async ({
      target_layer_path,
      template_name,
      position,
      rotation_yaw_deg,
      dry_run,
      force,
      prefabs,
    }) => {
      try {
        rejectFlagShape("target_layer_path", target_layer_path);

        const targetAbs = resolve(target_layer_path);

        // Audit fix H-3: path containment. The resolved target must live
        // inside the project root — otherwise an LLM-injected `../../...`
        // could mutate an arbitrary file on disk.
        assertInsideRoot(targetAbs, config.projectPath, "target_layer_path");

        if (!existsSync(targetAbs)) {
          return {
            content: [
              {
                type: "text" as const,
                text: `Target layer not found: ${targetAbs}`,
              },
            ],
            isError: true,
          };
        }

        // Audit fix H-4: dispatch on file extension. `.conf` / `.ent` insert
        // inside their single root; `.layer` files append at the top level.
        // Any other type is refused (offline-writers-09): a `.et` prefab is not a
        // scenario layer, and appending gave it several root objects.
        if (!/\.(layer|conf|ent)$/i.test(targetAbs)) {
          return {
            content: [
              {
                type: "text" as const,
                text: `Refused: ${targetAbs} is not a .layer, .conf or .ent file; scenario_apply_template stamps into a scenario layer. Nothing was written.`,
              },
            ],
            isError: true,
          };
        }
        const targetBytes = readFileSync(targetAbs);
        const isSingleRoot = /\.(conf|ent)$/i.test(targetAbs);
        const result = applyTemplate(targetBytes, {
          template: template_name,
          position,
          yawDeg: rotation_yaw_deg,
          singleRoot: isSingleRoot,
        });
        const substitutedMap: Record<string, string> = prefabs ?? {};
        for (const [placeholder, real] of Object.entries(substitutedMap)) {
          if (!result.placeholders.includes(placeholder)) {
            return {
              content: [
                {
                  type: "text" as const,
                  text: `Refused: prefabs key ${placeholder} is not a placeholder of template ${template_name} (placeholders: ${result.placeholders.join(", ")}). Nothing was written.`,
                },
              ],
              isError: true,
            };
          }
          if (!RESOURCE_REF_RE.test(real)) {
            return {
              content: [
                {
                  type: "text" as const,
                  text: `Refused: prefabs value for ${placeholder} must be a {16-hex GUID}path ref with no quote or line break, got: ${real}. Nothing was written.`,
                },
              ],
              isError: true,
            };
          }
        }
        const newText =
          Object.keys(substitutedMap).length > 0
            ? substitutePlaceholders(targetBytes.toString("utf-8"), result.text, substitutedMap)
            : result.text;

        if (dry_run) {
          return {
            content: [
              {
                type: "text" as const,
                text: formatPlan({
                  template: template_name,
                  targetPath: targetAbs,
                  count: result.entityCount,
                  placeholders: result.placeholders,
                  substituted: substitutedMap,
                  position,
                  yawDeg: rotation_yaw_deg,
                  mode: "dry-run",
                }),
              },
            ],
          };
        }

        const written = writeWithBackup(targetAbs, newText, { force, keepBackup: true });

        return {
          content: [
            {
              type: "text" as const,
              text: formatPlan({
                template: template_name,
                targetPath: targetAbs,
                count: result.entityCount,
                placeholders: result.placeholders,
                substituted: substitutedMap,
                position,
                yawDeg: rotation_yaw_deg,
                mode: "written",
                backupPath: written.backupPath,
              }),
            },
          ],
        };
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        return {
          content: [
            { type: "text" as const, text: `Error applying scenario template: ${msg}` },
          ],
          isError: true,
        };
      }
    },
  );
}
