/**
 * `server_launch` — MCP wrapper around the L8 server-mgmt launch core.
 *
 * This is the ONLY place that calls `spawn()` for ArmaReforgerServer.exe.
 * The validation work happens in `src/server-mgmt/launch.ts`; this module
 * is the I/O boundary (spawn, read+redact config, format response).
 *
 * Security checklist for this file:
 *   - `dry_run` defaults to `true` — spawn is opt-in
 *   - `shell: false` — argv is passed as an array, no shell-string
 *   - All path inputs go through `rejectFlagLikePath` BEFORE `resolve()`
 *   - extra_args are gated by validateExtraArgs in launch.ts (EXTRA_ARG_RE
 *     for flags, EXTRA_ARG_VALUE_RE for the one value after a flag without '=')
 *   - Response NEVER echoes the raw server.json — only the redacted view
 *   - Child PID surfaced for visibility; no wait() on completion
 *   - PID file written next to server.json; second concurrent launch
 *     refused unless `force=true`. Companion `server_stop` cleans up.
 */

import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { spawn } from "node:child_process";
import { dirname } from "node:path";
import type { Config } from "../config.js";
import {
  buildLaunchArgv,
  checkRunningServer,
  DEFAULT_SERVER_EXE_PATH,
  deletePidFile,
  pidFilePathFor,
  prepareLaunchInputs,
  probeServerExe,
  resolveScenarioId,
  writePidFile,
} from "../server-mgmt/launch.js";
import {
  readRedactedServerConfig,
} from "../server-mgmt/redact-io.js";
import { stringifyRedacted } from "./server-redact.js";
import { logger } from "../utils/logger.js";

/** How long a spawned server must stay up before it is reported as running. */
export const LAUNCH_SETTLE_MS = 1500;

export function registerServerLaunch(server: McpServer, _config: Config): void {
  server.registerTool(
    "server_launch",
    {
      description:
        "Launch ArmaReforgerServer.exe (the dedicated server — separate from the Workbench/game install, Steam app 1874900) " +
        "with the supplied server.json; the scenario is the file's game.scenarioId. Always defaults to dry_run=true: the tool prints the argv that " +
        "WOULD run plus a redacted view of the config, but does not spawn unless dry_run is explicitly false. " +
        "Passwords are never echoed — uses RedactedServerConfig at the type boundary. " +
        "On a real spawn, writes `<dirname(server_config_path)>/.arma-reforger-server.pid` and refuses a second " +
        "concurrent launch against the same server.json unless `force=true`. Use `server_stop` to terminate.",
      inputSchema: {
        server_config_path: z
          .string()
          .describe("Absolute path to the server.json to launch with."),
        scenario_id: z
          .string()
          .optional()
          .describe(
            "Optional check, {GUID}path form: must equal the server.json's game.scenarioId, which is what the server loads.",
          ),
        extra_args: z
          .array(z.string())
          .max(10)
          .optional()
          .describe(
            "Additional CLI flags, max 10 entries. A flag matches `^-[a-zA-Z0-9_=:.,/\\-]+$`; a flag without '=' may be " +
              "followed by one value entry (no leading '-', no double quote or control character, spaces allowed), " +
              'e.g. ["-maxFPS", "60"].',
          ),
        dry_run: z
          .boolean()
          .optional()
          .default(true)
          .describe(
            "When true (the default), print the spawn argv + redacted config without launching. " +
              "Flip to false to actually spawn ArmaReforgerServer.exe.",
          ),
        force: z
          .boolean()
          .optional()
          .default(false)
          .describe(
            "When true, bypass the double-launch guard (will spawn even if the PID file indicates " +
              "an already-running server). Use with care — concurrent servers will fight for the same a2s/RCON ports, " +
              "and the PID file then records only the new server, so `server_stop` can no longer stop the earlier one " +
              "(its PID is named in the answer).",
          ),
      },
    },
    async ({ server_config_path, scenario_id, extra_args, dry_run, force }) => {
      try {
        // 1. Validate + canonicalize inputs. Throws on any violation.
        const prepared = prepareLaunchInputs({
          serverConfigPath: server_config_path,
          scenarioId: scenario_id,
          extraArgs: extra_args,
        });

        // 2. Read the server.json — redacted only. Raw value never escapes
        // redact-io.ts. If the file is missing or unparseable, this throws.
        const { config: redacted, absolutePath: configAbsPath } =
          readRedactedServerConfig(prepared.absoluteConfigPath);

        // 2b. The scenario is the file's game.scenarioId (KD-005: no measured
        // source knows a scenario switch). A requested one must match it.
        const scenarioId = resolveScenarioId(prepared.scenarioId, redacted.game?.scenarioId);

        // 3. Probe for the server exe.
        const probe = probeServerExe();

        // 4. Build the argv we'd pass to spawn.
        const argv = buildLaunchArgv({
          serverConfigPath: configAbsPath,
          extraArgs: prepared.extraArgs,
        });

        if (!probe.exists) {
          return {
            content: [
              {
                type: "text" as const,
                text:
                  `ArmaReforgerServer.exe not found at ${probe.path}. ` +
                  "Install Steam app 1874900 (Arma Reforger Server) — separate download from the game / Tools.",
              },
            ],
            isError: true,
          };
        }

        // 5. Compose response. ALWAYS show the redacted config + argv that
        // would run, regardless of dry_run.
        const redactedJson = stringifyRedacted(redacted);
        const argvForDisplay = [probe.path, ...argv]
          .map((a) => (/\s/.test(a) ? `"${a}"` : a))
          .join(" ");

        if (dry_run) {
          return {
            content: [
              {
                type: "text" as const,
                text:
                  "## server_launch (dry run — nothing spawned)\n\n" +
                  `**Exe:** \`${probe.path}\`\n` +
                  `**Scenario (server.json game.scenarioId):** \`${scenarioId}\`\n` +
                  `**Argv (display only):** \`${argvForDisplay}\`\n\n` +
                  `### Redacted server.json (\`${configAbsPath}\`)\n\n` +
                  `\`\`\`json\n${redactedJson}\n\`\`\`\n\n` +
                  "_Re-call with `dry_run: false` to actually spawn the server._",
              },
            ],
          };
        }

        // 6. Pre-launch guard: refuse a second concurrent launch unless
        // the caller passes force=true. A stale PID file (process dead)
        // is auto-cleaned and we proceed.
        const pidFilePath = pidFilePathFor(configAbsPath);
        const running = checkRunningServer({ pidFilePath });
        if (running.state === "alive" && !force) {
          return {
            content: [
              {
                type: "text" as const,
                text:
                  "## server_launch — refused (already running)\n\n" +
                  `A server appears to already be running against \`${configAbsPath}\`.\n\n` +
                  (running.unverified
                    ? "The PID is alive but its process image could not be read (tasklist failed), so it may be the server.\n\n"
                    : "") +
                  `- **PID:** ${running.contents.pid}\n` +
                  `- **Started:** ${running.contents.started_at}\n` +
                  `- **Scenario:** \`${running.contents.scenario_id}\`\n` +
                  `- **PID file:** \`${pidFilePath}\`\n\n` +
                  "Use `server_stop` to terminate it, or re-call with " +
                  "`force: true` to launch anyway (concurrent servers will fight for the same a2s/RCON ports).",
              },
            ],
            isError: true,
          };
        }
        if (running.state === "stale") {
          logger.warn(
            `[server_launch] stale PID file at ${pidFilePath} (pid=${running.contents.pid} not alive); cleaning up`,
          );
          deletePidFile(pidFilePath);
        }
        // Reached with state "alive" only under force: that server's PID file
        // belongs to a live process and must not be deleted on a failed spawn.
        const superseded = running.state === "alive" ? running.contents : null;

        // 7. Actually spawn. shell: false, detached so it keeps running
        // after the MCP request returns. stdio is fully ignored: this MCP
        // talks JSON-RPC over its own stdout, so an inherited stdout would
        // let the server's console output corrupt the protocol stream. The
        // dedicated server writes its own logs under its profile directory.
        const cwd = dirname(probe.path);
        logger.info(
          `[server_launch] spawning ${probe.path} (argc=${argv.length}, cwd=${cwd})`,
        );

        const child = spawn(probe.path, argv, {
          stdio: ["ignore", "ignore", "ignore"],
          shell: false,
          detached: true,
          cwd,
        });

        // Spawn failures (EACCES, ENOENT, EPERM…) surface as an async
        // 'error' event. Attach the listener BEFORE anything else can
        // return: with no listener the event is thrown and kills the MCP
        // process. Wait for either 'spawn' or 'error' so a failed spawn is
        // reported as isError instead of "spawned, PID (not assigned)".
        // Record an exit from the start so one during startup is never missed.
        const exited = new Promise<{ code: number | null; signal: NodeJS.Signals | null }>((res) => {
          child.once("exit", (code: number | null, signal: NodeJS.Signals | null) =>
            res({ code, signal }),
          );
        });
        const spawnOutcome = await new Promise<
          { ok: true } | { ok: false; err: NodeJS.ErrnoException }
        >((res) => {
          child.once("spawn", () => res({ ok: true }));
          child.once("error", (err: NodeJS.ErrnoException) =>
            res({ ok: false, err }),
          );
        });
        // Keep a listener for the child's lifetime — a late error (e.g. a
        // failed kill signal) must never become an unhandled 'error'.
        child.on("error", (err: NodeJS.ErrnoException) => {
          logger.warn(
            `[server_launch] child process error (pid=${child.pid ?? "?"}): ${err.code ?? ""} ${err.message}`,
          );
        });

        if (!spawnOutcome.ok) {
          const err = spawnOutcome.err;
          // Nothing new is running; make sure no PID file claims otherwise —
          // unless the file belongs to the live server `force` launched over.
          if (!superseded) {
            try {
              deletePidFile(pidFilePath);
            } catch (cleanupErr) {
              logger.warn(
                `[server_launch] could not remove PID file after failed spawn: ${String(cleanupErr)}`,
              );
            }
          }
          return {
            content: [
              {
                type: "text" as const,
                text:
                  "## server_launch — spawn failed\n\n" +
                  `**Exe:** \`${probe.path}\`\n` +
                  `**Error:** \`${err.code ?? "UNKNOWN"}\` — ${err.message}\n\n` +
                  (superseded
                    ? `No new server process was started. The server already running (PID ${superseded.pid}) ` +
                      `is untouched and its PID file \`${pidFilePath}\` is kept.`
                    : "No server process is running and no PID file was written."),
              },
            ],
            isError: true,
          };
        }

        // Detach the parent from the child so we return without waiting on it.
        child.unref();

        // A server that dies right away (port in use, bad config, missing
        // mod) must not be reported as running: wait a short settle period
        // for an exit before recording a PID.
        const earlyExit = await Promise.race([
          exited,
          new Promise<null>((res) => setTimeout(() => res(null), LAUNCH_SETTLE_MS)),
        ]);
        if (earlyExit) {
          return {
            content: [
              {
                type: "text" as const,
                text:
                  "## server_launch — server exited during startup\n\n" +
                  `**Exe:** \`${probe.path}\`\n` +
                  `**Argv (display only):** \`${argvForDisplay}\`\n` +
                  `**PID:** ${child.pid ?? "(not assigned)"}\n` +
                  `**Exit:** code ${earlyExit.code ?? "(none)"}` +
                  (earlyExit.signal ? `, signal ${earlyExit.signal}` : "") +
                  ` within ${LAUNCH_SETTLE_MS} ms of spawning\n\n` +
                  "The server's console output is not captured; its own log under its profile directory " +
                  "gives the reason (common causes: a port already in use, a server.json the server cannot " +
                  "read, a missing mod). `server_validate_config` checks the file.\n\n" +
                  (superseded
                    ? `The PID file \`${pidFilePath}\` still records the earlier server (PID ${superseded.pid}).`
                    : "No PID file was written."),
              },
            ],
            isError: true,
          };
        }

        // We capture the PID but DO NOT block on the process — the server
        // is a long-running daemon.
        const pid = child.pid;

        // 8. Persist the PID file. Best-effort — if the write fails we
        // surface a warning but don't kill the spawned server (the user
        // will at least see the PID in the response and can stop it by
        // hand).
        let pidFileNote = "";
        if (typeof pid === "number") {
          try {
            writePidFile(pidFilePath, {
              pid,
              started_at: new Date().toISOString(),
              server_config_path: configAbsPath,
              scenario_id: scenarioId,
              argv,
            });
            pidFileNote = `**PID file:** \`${pidFilePath}\`\n`;
            if (superseded) {
              pidFileNote +=
                `**Superseded PID:** ${superseded.pid} (started ${superseded.started_at}) — the PID file now ` +
                "records only the new server, so `server_stop` can no longer stop this one. If it is still " +
                `running, stop it by hand (\`taskkill /PID ${superseded.pid}\`).\n`;
            }
          } catch (e) {
            const msg = e instanceof Error ? e.message : String(e);
            logger.warn(
              `[server_launch] failed to write PID file ${pidFilePath}: ${msg}`,
            );
            pidFileNote =
              `**PID file:** (failed to write \`${pidFilePath}\`: ${msg} — \`server_stop\` will not be able to terminate this instance automatically)\n`;
          }
        }

        return {
          content: [
            {
              type: "text" as const,
              text:
                "## server_launch (spawned)\n\n" +
                `**Exe:** \`${probe.path}\`\n` +
                `**Argv (display only):** \`${argvForDisplay}\`\n` +
                `**PID:** ${pid ?? "(not assigned — spawn may have failed)"}\n` +
                pidFileNote +
                "\n" +
                `### Redacted server.json (\`${configAbsPath}\`)\n\n` +
                `\`\`\`json\n${redactedJson}\n\`\`\`\n\n` +
                `_Server spawned and still running ${LAUNCH_SETTLE_MS} ms later. Use \`server_health_probe\` ` +
                "to confirm it's responding, or `server_stop` to terminate it._",
            },
          ],
        };
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        return {
          content: [
            { type: "text" as const, text: `Error launching server: ${msg}` },
          ],
          isError: true,
        };
      }
    },
  );
}

// Re-export for tests/wiring scripts that want the canonical default.
export { DEFAULT_SERVER_EXE_PATH };
