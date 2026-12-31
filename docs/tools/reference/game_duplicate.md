# game_duplicate

```text
Duplicate a base game prefab (.et) or config (.conf) into your mod folder for editing. Reads the file from game data or .pak archives, resolves the full ancestor chain, and injects inherited components so the duplicate is a complete representation of what the entity provides. Writes the file to your mod's directory, then registers it with Workbench so it gets a new resource GUID. Mirrors the Workbench right-click → Duplicate workflow. Set flatten=true for a standalone prefab with no parent reference: ancestor components are baked in, and it is refused (nothing written) when an ancestor carries entity properties, child entities or a component a later level overrides, since those would be lost with the parent. Use asset_search to find the source path (with GUID) first.
```

| Field | Value |
| --- | --- |
| Tier | extended |
| Registered under ENFUSION_TOOLSET | extended, all |
| Census KB page | [data/kb/census/tools/game_duplicate.md](../../../data/kb/census/tools/game_duplicate.md) |

## Input parameters (5)

| Name | Type | Required | Notes |
| --- | --- | --- | --- |
| `sourcePath` | string | yes | Source prefab path — either a GUID reference like '{657590C1EC9E27D3}Prefabs/Groups/OPFOR/Group_USSR_LightFireTeam.et' or a bare relative path like 'Prefabs/Groups/OPFOR/Group_USSR_LightFireTeam.et' |
| `destPath` | string | yes | Destination path within your mod folder, relative to the addon root (e.g., 'Prefabs/Groups/MyCustomGroup.et'). Must keep the source's extension (.et or .conf) |
| `modName` | string | no | Addon folder name under ENFUSION_PROJECT_PATH, or its .gproj ID (e.g., 'MyMod'). Ignored when ENFUSION_PROJECT_PATH is itself an addon. If omitted, ENFUSION_DEFAULT_MOD, else the first addon found in the project path, is used. |
| `flatten` | boolean | no | When false (default), keeps the parent reference and includes ancestor components as overridable entries with original GUIDs preserved. When true, strips the parent reference and bakes the ancestor components into the copy, producing a standalone prefab; refused when that would drop inherited data (the refusal lists it). Default: `false`. |
| `register` | boolean | no | Register the duplicated file with Workbench after writing (assigns a new GUID). Requires Workbench to be running. Set false to write the file without registering. Default: `true`. |

## Linked census rows

Ledger rows whose `mcp` links name `mcp:action/game_duplicate.<action>`. A row that links several actions is counted under each (2 links in all).

| Action | Rows | By tier | First ids |
| --- | --- | --- | --- |
| `run` | 2 | T5 2 | `mcp:action/game_duplicate.run`, `mcp:handler-action/EMCP_WB_Resources.register` |
