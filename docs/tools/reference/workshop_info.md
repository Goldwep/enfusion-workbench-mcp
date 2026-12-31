# workshop_info

```text
Read Workshop metadata from a mod's .gproj file. Shows mod ID, GUID, title, dependencies, and configurations. Useful for checking publish state before releasing.
```

| Field | Value |
| --- | --- |
| Tier | extended |
| Registered under ENFUSION_TOOLSET | extended, all |
| Census KB page | [data/kb/census/tools/workshop_info.md](../../../data/kb/census/tools/workshop_info.md) |

## Input parameters (2)

| Name | Type | Required | Notes |
| --- | --- | --- | --- |
| `projectPath` | string | no | Absolute path to the mod directory (containing the .gproj). Uses configured default if omitted. |
| `modName` | string | no | Addon folder name or .gproj ID to look up when projectPath points to the addons directory. Default: ENFUSION_DEFAULT_MOD (when projectPath is omitted), else the only addon there. |

## Linked census rows

Ledger rows whose `mcp` links name `mcp:action/workshop_info.<action>`. A row that links several actions is counted under each (1 links in all).

| Action | Rows | By tier | First ids |
| --- | --- | --- | --- |
| `run` | 1 | T3 1 | `file:.gproj` |
