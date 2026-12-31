import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { basename, dirname, join, resolve } from "node:path";
import { existsSync, readdirSync } from "node:fs";
import type { Config } from "../config.js";
import {
  LEASE_SESSION,
  WorkbenchError,
  findDefaultModGproj,
  type WorkbenchClient,
} from "../workbench/client.js";
import {
  checkLease,
  isNoAutolaunch,
  leaseBlocker,
  resolveLeasePath,
  resolveNoAutolaunchPath,
} from "../workbench/lease.js";
import { formatConnectionStatus } from "../workbench/status.js";
import { handlerErrorMessage, isHandlerError } from "../workbench/response.js";
import { openResourceFailed } from "./wb-editor.js";
import { checkRelativePath } from "../manifest/vocabulary.js";
import { defaultArtifactsDir } from "../census/source-index.js";
import { notScratchReason, resolveScratchPath } from "../settings/ini-edit.js";

/** How to open a world with a core-tier tool (wb_open_resource is registered only under ENFUSION_TOOLSET=all). */
const OPEN_WORLD_HINT = "`wb_module` action `setResource`, module `WorldEditor`, target `path:<world>`";

/** wb_cleanup is extended-tier: the default core toolset does not register it. */
const CLEANUP_HINT =
  "call **wb_cleanup** with the mod directory path (an extended-tier tool: under the default core " +
  "toolset enable it with ENFUSION_TOOLS=+wb_cleanup or ENFUSION_TOOLSET=extended), or delete that " +
  "EnfusionMCP folder by hand";

/** True when `gproj` is the .gproj the bare folder name resolves to under config.projectPath. */
function isProjectPathAddon(config: Config, gproj: string, name: string): boolean {
  const found = findDefaultModGproj({ ...config, defaultMod: name });
  if (!found) return false;
  const a = resolve(found);
  const b = resolve(gproj);
  return process.platform === "win32" ? a.toLowerCase() === b.toLowerCase() : a === b;
}

/** Project-relative paths of all .ent world files in a mod (skips Scripts/, capped walk). */
function findWorldFiles(modDir: string, maxDepth = 4): string[] {
  const found: string[] = [];
  const walk = (dir: string, rel: string, depth: number): void => {
    if (depth > maxDepth) return;
    let entries;
    try {
      entries = readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      if (e.isDirectory()) {
        if (e.name === "Scripts" || e.name.startsWith(".")) continue;
        walk(join(dir, e.name), rel ? `${rel}/${e.name}` : e.name, depth + 1);
      } else if (e.name.endsWith(".ent")) {
        found.push(rel ? `${rel}/${e.name}` : e.name);
      }
    }
  };
  walk(modDir, "", 0);
  return found;
}

/** Launch-time observations (launcher picker auto-confirmed, dependency warnings) the client recorded. */
function formatLaunchNotes(client: WorkbenchClient): string {
  return client.lastLaunchNotes.length > 0
    ? `\n\n${client.lastLaunchNotes.map((n) => `ℹ️ ${n}`).join("\n")}`
    : "";
}

/** The answer for a Workbench whose loaded handlers differ from this server's bundle. */
function staleHandlersResponse(client: WorkbenchClient, recoveredNote: string) {
  return {
    content: [
      {
        type: "text" as const,
        text:
          "**Workbench Running With Stale Handlers** — NET API is responding, but mutating `wb_*` " +
          "calls are refused (STAMP_MISMATCH); read-only ones still answer.\n\n" +
          `Handler build stamp: ${client.lastBuildCheck?.warning ?? "mismatch"}.\n\n` +
          "No world was opened and the default mod was not changed. Remedy: close Workbench and " +
          "start it again with wb_launch, which reinstalls the handlers (wb_launch does not " +
          "reinstall into a running Workbench). If the project's EnfusionMCP handler folder " +
          "already holds this server's set, `wb_scripts reload` recompiles it in place." +
          recoveredNote +
          formatConnectionStatus(client),
      },
    ],
    isError: true,
  };
}

export function registerWbLaunch(server: McpServer, config: Config, client: WorkbenchClient): void {
  server.registerTool(
    "wb_launch",
    {
      description:
        "Launch Arma Reforger Workbench (Arma Reforger Tools). Copies handler scripts into the " +
        "mod's Scripts/WorkbenchGame/ (they compile with the mod), starts Workbench and waits " +
        "for the NET API. A Projects picker waiting for a click on Open is auto-confirmed " +
        "(window restored, Enter posted); a genuine block (picker or 'Missing Addon " +
        "Dependencies' modal) fails fast with a diagnosis. " +
        "Requires gprojPath or ENFUSION_DEFAULT_MOD naming an addon folder (with a .gproj) " +
        "under the project path; otherwise refused, no addon guessed. " +
        "An explicit gprojPath works even while the no-autolaunch marker exists. " +
        "Takes the machine-wide Workbench lease; refused while another session holds it. " +
        "Other wb_* tools auto-launch only the default-mod project, " +
        "never while the marker exists. " +
        "A gprojPath of an addon folder directly under the project path " +
        "becomes the session's default mod. " +
        "IMPORTANT: before the user publishes, remove the handler scripts: " +
        "wb_cleanup (extended tier; " +
        "ENFUSION_TOOLS=+wb_cleanup) or delete " +
        "Scripts/WorkbenchGame/EnfusionMCP/ " +
        "by hand.",
      inputSchema: {
        gprojPath: z
          .string()
          .optional()
          .describe(
            "The .gproj to open (skips the launcher screen). " +
              "Default: the ENFUSION_DEFAULT_MOD " +
              "addon's .gproj; " +
              "with neither, the launch is refused.",
          ),
        world: z
          .string()
          .optional()
          .describe(
            "Project-relative world to open after launch (e.g. 'worlds/MP/MyMission.ent'); " +
              "an absolute, `$prefix:` or '..' path is refused before launching. " +
              "Omitted: a mod's only .ent is opened; " +
              "several are listed. " +
              "Entity/terrain tools need an open world.",
          ),
        forceSettings: z
          .string()
          .optional()
          .describe(
            "Path or name of a wb_settings scratch ini (`-forceSettings <ini>`) so the user's " +
              "Workbench settings stay untouched. Refused unless it is a scratch ini made by " +
              "wb_settings in the artifacts scratch folder with a matching record. " +
              "Used only when this call launches Workbench.",
          ),
      },
    },
    async ({ gprojPath, world, forceSettings }) => {
      try {
        // The World Editor opens whatever path it is given: hold `world` to a
        // project-relative path, as wb_open_resource does, before anything runs.
        if (world !== undefined) {
          try {
            world = checkRelativePath(world);
          } catch (e) {
            return {
              content: [
                {
                  type: "text" as const,
                  text:
                    "**Launch Refused — world is not a project-relative path**\n\n" +
                    `${e instanceof Error ? e.message : String(e)}\n\nNothing was probed, installed or launched.`,
                },
              ],
              isError: true,
            };
          }
        }
        // Workbench writes its settings back to the -forceSettings file at exit, so
        // only a scratch ini wb_settings made may be handed to it (A139).
        let forceSettingsPath: string | undefined;
        if (forceSettings !== undefined) {
          let artifactsRoot: string;
          try {
            artifactsRoot = defaultArtifactsDir();
          } catch (e) {
            return {
              content: [
                {
                  type: "text" as const,
                  text:
                    "**Launch Refused — forceSettings cannot be checked**\n\n" +
                    `${e instanceof Error ? e.message : String(e)}\n\nNothing was probed, installed or launched.`,
                },
              ],
              isError: true,
            };
          }
          const abs = resolveScratchPath(forceSettings, artifactsRoot);
          const why = abs ? notScratchReason(abs, artifactsRoot) : "not a scratch ini name";
          if (!abs || why) {
            return {
              content: [
                {
                  type: "text" as const,
                  text:
                    "**Launch Refused — forceSettings is not a wb_settings scratch ini**\n\n" +
                    `${why}. Make one with wb_settings (a scratch profile) and pass its path.\n\nNothing was probed, installed or launched.`,
                },
              ],
              isError: true,
            };
          }
          forceSettingsPath = abs;
        }
        // An explicit project, or the configured default mod's project. Never
        // a guessed addon: without either, a LAUNCH is refused. A Workbench
        // that is already running needs no project to be opened, so the
        // refusal applies only when something would actually be launched.
        const explicitGproj = gprojPath ?? findDefaultModGproj(config);
        // A lease held by another session refuses even the read-only probe
        // below: that Workbench belongs to someone else (plan 5.1). A stale
        // lease does not: the launch below takes it over.
        const who = leaseBlocker(checkLease(resolveLeasePath(config)), LEASE_SESSION);
        if (who !== null) {
          return {
            content: [
              {
                type: "text" as const,
                text:
                  `**Launch Refused — Workbench lease held by another session**\n\n${who}\n\n` +
                  "Nothing was probed, installed or launched. Wait for that session to end, or ask the owner.",
              },
            ],
            isError: true,
          };
        }
        // Only a refused connection means "not running" (live-client-02): a
        // Workbench that answers without our handlers, or too slowly, is up,
        // and a second spawn would hijack it through the Steam launcher.
        const status = await client.pingStatus();
        if (status.kind === "timeout" || status.kind === "error") {
          return {
            content: [
              {
                type: "text" as const,
                text:
                  "**Launch Refused — Workbench is running but not answering**\n\n" +
                  `Ping: ${status.message}\n\nNo second Workbench was started (Steam's launcher would ` +
                  "forward the arguments to the open one and drop its session). Retry when it is idle " +
                  "(wb_connect), or close it first." +
                  formatConnectionStatus(client),
              },
            ],
            isError: true,
          };
        }
        let recoveredNote = "";
        if (status.kind === "no_handlers") {
          // Running without our handlers: install them into the project it has
          // open (the call() recovery), after checking it is the one asked for.
          if (gprojPath) await client.assertProjectLoaded(gprojPath);
          await client.recoverHandlers();
          recoveredNote =
            "\n\nWorkbench was running without the EnfusionMCP handlers: they were installed into " +
            "its open project and compiled. No second Workbench was started.";
        }
        const alreadyRunning = status.kind !== "refused";
        if (alreadyRunning && gprojPath && status.kind === "up") {
          // live-client-04: never report success for a project that is not open.
          await client.assertProjectLoaded(gprojPath);
        }
        // Stale handlers: every mutating wb_* call is refused (STAMP_MISMATCH, DEC-116), so the
        // world is not opened, the default mod is left alone, and no success is claimed.
        if (alreadyRunning && client.lastBuildCheck?.status === "mismatch") {
          return staleHandlersResponse(client, recoveredNote);
        }
        if (!alreadyRunning && !gprojPath) {
          // Only an explicit gprojPath may launch while the no-autolaunch
          // marker exists; the default mod is an implicit choice (plan 5.1).
          const markerPath = resolveNoAutolaunchPath(config);
          if (isNoAutolaunch(markerPath)) {
            return {
              content: [
                {
                  type: "text" as const,
                  text:
                    "**Launch Refused — no-autolaunch marker present**\n\n" +
                    `The marker ${markerPath} exists, so Workbench is launched only for an explicit ` +
                    "`gprojPath`. The configured default mod does not count as explicit." +
                    formatConnectionStatus(client),
                },
              ],
              isError: true,
            };
          }
        }
        if (!explicitGproj && !alreadyRunning) {
          return {
            content: [
              {
                type: "text" as const,
                text:
                  "**Launch Refused — no project given**\n\n" +
                  "Pass `gprojPath` (the .gproj of the addon Workbench should open). " +
                  (config.defaultMod
                    ? `The configured default mod "${config.defaultMod}" has no .gproj under ${config.projectPath}, so it cannot be used. `
                    : "No ENFUSION_DEFAULT_MOD is configured. ") +
                  "No addon is picked automatically." +
                  formatConnectionStatus(client),
              },
            ],
            isError: true,
          };
        }
        const modDir = explicitGproj ? dirname(resolve(explicitGproj)) : null;
        // The default mod's world is auto-opened in a running Workbench only
        // when that mod is loaded there (an explicit gprojPath was checked above).
        let worldModDir = modDir;
        if (alreadyRunning && !gprojPath && explicitGproj) {
          if ((await client.openProjectMatch(explicitGproj)).match !== "loaded") worldModDir = null;
        }

        // A running Workbench may already have a world open (possibly dirty): do
        // not replace it with the mod's only world (A047). Read the open world first.
        // State refuses NO_WORLD when nothing is loaded; an ok answer without a world
        // path is prefab edit mode (EMCP_WB_Common.NoWorldReason), also left alone.
        let openWorld: string | null | undefined;
        let prefabOpen = false;
        if (alreadyRunning) {
          try {
            const st = await client.call<Record<string, unknown>>(
              "EMCP_WB_World",
              { action: "state" },
              { access: "read" },
            );
            if (!isHandlerError(st) && typeof st.worldPath === "string") {
              openWorld = st.worldPath || null;
              prefabOpen = openWorld === null && st.status === "ok";
            }
          } catch {
            openWorld = undefined;
          }
        }

        // No world requested: if the mod has exactly one .ent, open it —
        // Workbench itself never auto-opens a world, so a bare launch strands
        // the editor at the home screen with no world loaded. In a running
        // Workbench only when no world is open.
        let worldNote = "";
        if (!world && worldModDir) {
          const ents = findWorldFiles(worldModDir);
          if (ents.length === 1) {
            if (alreadyRunning && prefabOpen) {
              worldNote =
                "\n\nWorkbench has a prefab open for editing (prefab edit mode) — left it alone. " +
                `Pass \`world\` explicitly or open one with ${OPEN_WORLD_HINT}.`;
            } else if (alreadyRunning && openWorld !== null) {
              worldNote = openWorld
                ? `\n\nWorkbench already has a world open (**${openWorld}**) — left it alone. ` +
                  `Pass \`world\` explicitly or open another with ${OPEN_WORLD_HINT}.`
                : `\n\nCould not read the open world, so \`${ents[0]}\` was not opened automatically. ` +
                  `Open one with ${OPEN_WORLD_HINT}.`;
            } else {
              world = ents[0];
            }
          } else if (ents.length > 1) {
            worldNote =
              `\n\nThis mod has ${ents.length} worlds — none opened automatically. ` +
              `Open one with ${OPEN_WORLD_HINT}:\n` +
              ents.map((w) => `- ${w}`).join("\n");
          }
        }

        if (!alreadyRunning) {
          await client.ensureRunning(explicitGproj ?? undefined, {
            ...(forceSettingsPath ? { forceSettings: forceSettingsPath } : {}),
            ...(gprojPath ? { requireProject: true } : {}),
          });
          // The launch may have found a Workbench already up with another handler set loaded.
          if (client.lastBuildCheck?.status === "mismatch") {
            return staleHandlersResponse(client, formatLaunchNotes(client));
          }
        }
        // Remember which addon was requested so other tools default to it
        // (only once the launch was not refused). Consumers resolve defaultMod
        // by name under projectPath, so adopt it only when that name leads back
        // to this same .gproj; a project elsewhere leaves the default alone.
        let defaultModNote = "";
        if (gprojPath && modDir) {
          if (isProjectPathAddon(config, gprojPath, basename(modDir))) {
            config.defaultMod = basename(modDir);
          } else {
            defaultModNote =
              `\n\nThe launched project is not an addon folder under ${config.projectPath}, so the ` +
              `default mod was left as ${config.defaultMod ? `"${config.defaultMod}"` : "unset"}; ` +
              "tools that resolve the default mod by name do not target this project.";
          }
        }

        let worldFailed = false;
        if (world) {
          const openRes = await client.call<Record<string, unknown>>("EMCP_WB_EditorControl", {
            action: "openResource",
            path: world,
          });
          if (openResourceFailed(openRes)) {
            worldFailed = true;
            worldNote =
              `\n\n**World NOT opened** — \`${world}\` failed to open: ${handlerErrorMessage(openRes)}. ` +
              `Workbench is running but no world is loaded; open one with ${OPEN_WORLD_HINT} (check the project-relative path).`;
          } else {
            worldNote =
              `\n\nOpening world **${world}** in the World Editor — large worlds take ` +
              "a moment to load; `wb_state` reports edit mode with an entity count once ready.";
          }
        }

        if (alreadyRunning) {
          return {
            content: [
              {
                type: "text" as const,
                text: `**Workbench Already Running** — NET API is responding; the registered \`wb_*\` tools can reach it.${recoveredNote}${worldNote}${defaultModNote}${formatConnectionStatus(client)}`,
              },
            ],
            ...(worldFailed ? { isError: true } : {}),
          };
        }

        const note =
          `\n\nNote: Handler scripts were copied to ${modDir}/Scripts/WorkbenchGame/EnfusionMCP/. ` +
          `To remove them before publishing, ${CLEANUP_HINT}.`;

        // Launch-time observations (launcher picker auto-confirmed,
        // dependency visibility warnings) recorded by the client.
        const launchNotes = formatLaunchNotes(client);

        return {
          content: [
            {
              type: "text" as const,
              text: `**Workbench Ready** — Launched, handler scripts installed, NET API responding; the registered \`wb_*\` tools can reach it.${launchNotes}${worldNote}${defaultModNote}${note}${formatConnectionStatus(client)}`,
            },
          ],
          ...(worldFailed ? { isError: true } : {}),
        };
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        if (e instanceof WorkbenchError && e.code === "LEASE_HELD") {
          // Another session holds the Workbench lease. Nothing was installed
          // or started for this request.
          return {
            content: [
              {
                type: "text" as const,
                text: `**Launch Refused — Workbench lease held by another session**\n\n${msg}${formatConnectionStatus(client)}`,
              },
            ],
            isError: true,
          };
        }
        if (e instanceof WorkbenchError && e.code === "AUTOLAUNCH_REFUSED") {
          return {
            content: [
              {
                type: "text" as const,
                text: `**Launch Refused — no explicit project**\n\n${msg}${formatConnectionStatus(client)}`,
              },
            ],
            isError: true,
          };
        }
        if (
          e instanceof WorkbenchError &&
          e.code === "LAUNCH_MISMATCH" &&
          !client.inFlightLaunchTarget
        ) {
          // The running Workbench does not have the requested project loaded
          // (live-client-04). Nothing was installed, opened or launched.
          return {
            content: [
              {
                type: "text" as const,
                text: `**Launch Refused — Workbench has another project open**\n\n${msg}${formatConnectionStatus(client)}`,
              },
            ],
            isError: true,
          };
        }
        if (e instanceof WorkbenchError && e.code === "LAUNCH_MISMATCH") {
          // A launch for a different .gproj is already in flight (M2). Nothing
          // was copied or started for this request — say so without the
          // "handlers copied" note.
          return {
            content: [
              {
                type: "text" as const,
                text: `**Launch Refused — different project already launching**\n\n${msg}${client.inFlightLaunchTarget ? `\nIn-flight project: ${client.inFlightLaunchTarget}` : ""}\n\nWait for that launch to finish (wb_connect), then retry.${formatConnectionStatus(client)}`,
              },
            ],
            isError: true,
          };
        }
        return {
          content: [
            {
              type: "text" as const,
              text: `**Launch Failed**\n\n${msg}${formatConnectionStatus(client)}`,
            },
          ],
          isError: true,
        };
      }
    },
  );

  // Cleanup tool to remove handler scripts after Workbench work is done
  server.registerTool(
    "wb_cleanup",
    {
      description:
        "Remove the temporary EnfusionMCP handler scripts from a mod's directory. " +
        "Deletes Scripts/WorkbenchGame/EnfusionMCP/ from the mod. " +
        "Call this after finishing Workbench work and before the user publishes their mod. " +
        "Safe to call even if scripts were never installed.",
      inputSchema: {
        modDir: z
          .string()
          .describe("Path to the mod's root directory (the folder containing the .gproj file)."),
      },
    },
    async ({ modDir }) => {
      // Resolve to absolute path and validate
      const resolvedModDir = resolve(modDir);
      if (!existsSync(resolvedModDir)) {
        return {
          content: [
            {
              type: "text" as const,
              text: `**Error:** Directory not found: ${modDir}${formatConnectionStatus(client)}`,
            },
          ],
          isError: true,
        };
      }
      const hasGproj = readdirSync(resolvedModDir).some((f) => f.endsWith(".gproj"));
      if (!hasGproj) {
        return {
          content: [
            {
              type: "text" as const,
              text: `**Error:** "${resolvedModDir}" does not appear to be a mod directory (no .gproj file found). Provide the mod root directory containing the .gproj file.${formatConnectionStatus(client)}`,
            },
          ],
          isError: true,
        };
      }

      // Another session may be driving this project live on these handlers (live-client-08).
      const blocker = client.cleanupLeaseBlocker(resolvedModDir);
      if (blocker) {
        return {
          content: [
            {
              type: "text" as const,
              text: `**Cleanup Refused — LEASE_HELD**\n\nAnother session holds the Workbench lease and may be using the handlers in this mod: ${blocker}. Nothing was removed; run wb_cleanup once that session is done.${formatConnectionStatus(client)}`,
            },
          ],
          isError: true,
        };
      }
      const removed = client.cleanupHandlerScripts(resolvedModDir);
      if (removed) {
        return {
          content: [
            {
              type: "text" as const,
              text: `**Cleanup Complete** — EnfusionMCP handler scripts removed from the mod. The mod is ready to publish.${formatConnectionStatus(client)}`,
            },
          ],
        };
      }
      return {
        content: [
          {
            type: "text" as const,
            text: `**No Cleanup Needed** — Handler scripts were not present in the mod directory.${formatConnectionStatus(client)}`,
          },
        ],
      };
    },
  );
}
