# wb_menu

```text
Workbench menu items from the census ledger. list and describe page them (read only): path, risk, verified, allowListed, opensDialog. run presses an allow-listed World Editor item (another module: wb_module action); a dialog or risk item refuses, a mutating one is a dry run unless confirm: true.
```

| Field | Value |
| --- | --- |
| Tier | extended |
| Registered under ENFUSION_TOOLSET | extended, all |
| Census KB page | [data/kb/census/tools/wb_menu.md](../../../data/kb/census/tools/wb_menu.md) |

## Actions (3)

`list`, `describe`, `run`

## Input parameters (6)

| Name | Type | Required | Notes |
| --- | --- | --- | --- |
| `action` | string | yes | One of: `list`, `describe`, `run`. |
| `module` | string | no | list: filter; describe and run: required One of: `AnimEditor`, `AudioEditor`, `BehaviorEditor`, `DialogueEditor`, `LocalizationEditor`, `ParticleEditor`, `ProcAnimEditor`, `ResourceManager`, `ScriptEditor`, `WorldEditor`. |
| `path` | string | no | describe, run: comma-separated menu path |
| `cursor` | string | no | list: nextCursor |
| `limit` | integer | no | list: default 100 |
| `confirm` | boolean | no | run: press a mutating item; else a dry run |

## Linked census rows

Ledger rows whose `mcp` links name `mcp:action/wb_menu.<action>`. A row that links several actions is counted under each (22 links in all).

| Action | Rows | By tier | First ids |
| --- | --- | --- | --- |
| `describe` | 1 | T3 1 | `mcp:action/wb_menu.describe` |
| `list` | 3 | T3 3 | `mcp:action/wb_menu.list`, `ui:ResourceManager.Imageset/menu/ImageSet`, `ui:ResourceManager.Layout/menu/Preview` |
| `run` | 18 | T2 1, T3 2, T5 15 | `api:WBModuleDef.ExecuteAction/2`, `mcp:handler-action/EMCP_WB_ExecuteAction.run`, `ui:WorldEditor/menu-item/Edit/Undo` |
