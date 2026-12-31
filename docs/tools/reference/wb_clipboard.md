# wb_clipboard

```text
Clipboard operations in the World Editor. Copy, cut, paste, paste at cursor, duplicate selected entities, or check if clipboard has content. Paste/cut/duplicate only work in edit mode.
```

| Field | Value |
| --- | --- |
| Tier | extended |
| Registered under ENFUSION_TOOLSET | extended, all |
| Handler contract | `contracts/EMCP_WB_Clipboard.json` (EMCP_WB_Clipboard) |
| Census KB page | [data/kb/census/tools/wb_clipboard.md](../../../data/kb/census/tools/wb_clipboard.md) |

## Actions (6)

| Action | Writes | Project only | Summary | Parameters |
| --- | --- | --- | --- | --- |
| `copy` | no | no | Copy the selected entities to the clipboard | none |
| `cut` | yes | yes | Cut the selected entities to the clipboard | none |
| `paste` | yes | yes | Paste the clipboard at the original position | none |
| `pasteAtCursor` | yes | yes | Paste the clipboard at the mouse cursor | none |
| `duplicate` | yes | yes | Duplicate the selected entities in place | none |
| `hasCopied` | no | no | Answer whether the clipboard holds entities | none |

`*` marks a required parameter of that action.

## Input parameters (1)

| Name | Type | Required | Notes |
| --- | --- | --- | --- |
| `action` | string | yes | Clipboard action: copy/cut (selected entities to clipboard), paste (at original position), pasteAtCursor (at cursor position), duplicate (copy+paste in place), hasCopied (check clipboard) One of: `copy`, `cut`, `paste`, `pasteAtCursor`, `duplicate`, `hasCopied`. |

## Linked census rows

Ledger rows whose `mcp` links name `mcp:action/wb_clipboard.<action>`. A row that links several actions is counted under each (14 links in all).

| Action | Rows | By tier | First ids |
| --- | --- | --- | --- |
| `copy` | 3 | T3 3 | `api:WorldEditorAPI.CopySelectedEntities/0`, `mcp:action/wb_clipboard.copy`, `mcp:handler-action/EMCP_WB_Clipboard.copy` |
| `cut` | 2 | T3 2 | `mcp:action/wb_clipboard.cut`, `mcp:handler-action/EMCP_WB_Clipboard.cut` |
| `duplicate` | 2 | T3 2 | `mcp:action/wb_clipboard.duplicate`, `mcp:handler-action/EMCP_WB_Clipboard.duplicate` |
| `hasCopied` | 3 | T3 3 | `api:WorldEditorAPI.HasCopiedEntities/0`, `mcp:action/wb_clipboard.hasCopied`, `mcp:handler-action/EMCP_WB_Clipboard.hasCopied` |
| `paste` | 2 | T3 2 | `mcp:action/wb_clipboard.paste`, `mcp:handler-action/EMCP_WB_Clipboard.paste` |
| `pasteAtCursor` | 2 | T3 2 | `mcp:action/wb_clipboard.pasteAtCursor`, `mcp:handler-action/EMCP_WB_Clipboard.pasteAtCursor` |
