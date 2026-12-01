import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { WorkbenchClient } from "../workbench/client.js";
import { formatConnectionStatus, requireEditMode } from "../workbench/status.js";
import { isHandlerError, handlerErrorResponse, modeGateResponse } from "../workbench/response.js";

const MUTATING_CLIPBOARD_ACTIONS = new Set(["paste", "pasteAtCursor", "cut", "duplicate"]);

/** True for 1, "1", true and "true": Enforce JSON writes booleans as 1/0. */
function truthy(v: unknown): boolean {
  return v === true || v === 1 || v === "1" || v === "true";
}

export function registerWbClipboard(server: McpServer, client: WorkbenchClient): void {
  server.registerTool(
    "wb_clipboard",
    {
      description:
        "Clipboard operations in the World Editor. Copy, cut, paste, paste at cursor, duplicate selected entities, or check if clipboard has content. Paste/cut/duplicate only work in edit mode.",
      inputSchema: {
        action: z
          .enum(["copy", "cut", "paste", "pasteAtCursor", "duplicate", "hasCopied"])
          .describe(
            "Clipboard action: copy/cut (selected entities to clipboard), paste (at original position), pasteAtCursor (at cursor position), duplicate (copy+paste in place), hasCopied (check clipboard)",
          ),
      },
    },
    async ({ action }) => {
      if (MUTATING_CLIPBOARD_ACTIONS.has(action)) {
        const modeErr = requireEditMode(client, `${action}`);
        if (modeErr) {
          return modeGateResponse(modeErr, client);
        }
      }
      try {
        const result = await client.call<Record<string, unknown>>("EMCP_WB_Clipboard", {
          action,
        });
        // `result: false` is a failure for every action except hasCopied,
        // where it is the legitimate "clipboard empty" answer.
        if (isHandlerError(result, { ignoreResultFlag: action === "hasCopied" })) {
          return handlerErrorResponse(result, client, `Error with clipboard (${action})`);
        }

        if (action === "hasCopied") {
          const hasCopied = truthy(result.result);
          return {
            content: [
              {
                type: "text" as const,
                text: `**Clipboard:** ${hasCopied ? "Has content" : "Empty"}${formatConnectionStatus(client)}`,
              },
            ],
          };
        }

        const actionLabels: Record<string, string> = {
          copy: "Copied to clipboard",
          cut: "Cut to clipboard",
          paste: "Pasted from clipboard",
          pasteAtCursor: "Pasted at cursor position",
          duplicate: "Duplicated selection",
        };

        const lines = [`**${actionLabels[action] || action}**`];
        if (result.message) lines.push(`\n${result.message}`);

        return {
          content: [
            { type: "text" as const, text: lines.join("") + formatConnectionStatus(client) },
          ],
        };
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        return {
          content: [
            {
              type: "text" as const,
              text: `Error with clipboard (${action}): ${msg}${formatConnectionStatus(client)}`,
            },
          ],
          isError: true,
        };
      }
    },
  );
}
