import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { readFileSync } from "node:fs";
import { basename } from "node:path";
import type { Config } from "../config.js";
import { parse, type EnfusionNode } from "../formats/enfusion-text.js";
import { childAddons, resolveAddonRoot } from "../utils/addon-root.js";
import { findGproj } from "../utils/game-paths.js";

export function registerWorkshopInfo(server: McpServer, config: Config): void {
  server.registerTool(
    "workshop_info",
    {
      description:
        "Read Workshop metadata from a mod's .gproj file. Shows mod ID, GUID, title, " +
        "dependencies, and configurations. Useful for checking publish state before releasing.",
      inputSchema: {
        projectPath: z
          .string()
          .optional()
          .describe(
            "Absolute path to the mod directory (containing the .gproj). Uses configured default if omitted.",
          ),
        modName: z
          .string()
          .optional()
          .describe(
            "Addon folder name or .gproj ID to look up when projectPath points to the addons directory. Default: ENFUSION_DEFAULT_MOD (when projectPath is omitted), else the only addon there.",
          ),
      },
    },
    async ({ projectPath, modName }) => {
      try {
        const basePath = projectPath || config.projectPath;
        if (!basePath) {
          return {
            content: [
              {
                type: "text",
                text: "No project path configured. Set ENFUSION_PROJECT_PATH or provide projectPath parameter.",
              },
            ],
            isError: true,
          };
        }
        // The addon: basePath itself when it holds a .gproj, else the child folder named by modName
        // (folder name or .gproj ID; the configured default mod when projectPath is not given),
        // else the only child addon. Several with no name are listed, never guessed.
        const addon = resolveAddonRoot(
          { projectPath: basePath, defaultMod: projectPath ? undefined : config.defaultMod },
          { modName },
        );
        const gprojPath = addon.ok ? findGproj(addon.root) : null;

        if (!gprojPath) {
          const several = !modName && addon.ok === false ? childAddons(basePath) : [];
          const text =
            several.length > 1
              ? `No .gproj chosen: ${several.length} addons under ${basePath}; pass modName (folder name or .gproj ID), or set ENFUSION_DEFAULT_MOD:\n` +
                several.map((d) => `- ${basename(d)}`).join("\n")
              : `No .gproj found: ${addon.ok ? `no .gproj in ${addon.root}` : addon.message}. Provide projectPath or modName.`;
          return { content: [{ type: "text", text }] };
        }

        const raw = readFileSync(gprojPath, "utf-8");
        const root = parse(raw);

        const id = getProperty(root, "ID") || "(unknown)";
        const guid = getProperty(root, "GUID") || "(unknown)";
        const title = getProperty(root, "TITLE") || id;

        // Extract dependencies
        const deps: string[] = [];
        const depNode = findChild(root, "Dependencies");
        if (depNode) {
          for (const val of depNode.values) {
            deps.push(String(val));
          }
        }

        // Extract configurations
        const configs: string[] = [];
        const configsNode = findChild(root, "Configurations");
        if (configsNode) {
          for (const child of configsNode.children) {
            const name = child.id || getProperty(child, "name") || child.type;
            if (name) configs.push(name);
          }
        }

        const lines: string[] = [];
        lines.push("**Workshop Info**\n");
        lines.push(`- **ID:** ${id}`);
        lines.push(`- **GUID:** ${guid}`);
        lines.push(`- **Title:** ${title}`);
        lines.push(`- **File:** ${gprojPath}`);

        if (deps.length > 0) {
          lines.push(`\n### Dependencies (${deps.length})`);
          for (const dep of deps) {
            const label = dep === "58D0FB3206B6F859" ? " (Arma Reforger)" : "";
            lines.push(`- ${dep}${label}`);
          }
        }

        if (configs.length > 0) {
          lines.push("\n### Configurations");
          for (const cfg of configs) {
            lines.push(`- ${cfg}`);
          }
        }

        lines.push("\n### Publishing");
        // Menu, dialog and field names from the 1.9 Workbench census (data/kb/census/modules/ResourceManager.md).
        lines.push(
          "To publish this mod to the Arma Reforger Workshop:\n" +
            "1. Open the mod in Workbench (wb_launch with the .gproj path)\n" +
            "2. In the Resource Manager, choose **File > Publish to Workshop** (or **Workbench > Publish Project**)\n" +
            "3. Fill in the **Publish Project** dialog (Summary, Description, Tags, Preview Image, Version, Visibility)\n" +
            "4. Click **Publish**",
        );

        return { content: [{ type: "text", text: lines.join("\n") }] };
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        return {
          content: [{ type: "text", text: `Error reading workshop info: ${msg}` }],
          isError: true,
        };
      }
    },
  );
}

function getProperty(node: EnfusionNode, key: string): string {
  for (const prop of node.properties) {
    if (prop.key === key) return String(prop.value ?? "");
  }
  return "";
}

function findChild(node: EnfusionNode, type: string): EnfusionNode | null {
  return node.children.find((c) => c.type === type) || null;
}
