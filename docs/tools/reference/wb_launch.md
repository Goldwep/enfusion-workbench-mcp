# wb_launch

```text
Launch Arma Reforger Workbench (Arma Reforger Tools). Copies handler scripts into the mod's Scripts/WorkbenchGame/ (they compile with the mod), starts Workbench and waits for the NET API. A Projects picker waiting for a click on Open is auto-confirmed (window restored, Enter posted); a genuine block (picker or 'Missing Addon Dependencies' modal) fails fast with a diagnosis. Requires gprojPath or ENFUSION_DEFAULT_MOD naming an addon folder (with a .gproj) under the project path; otherwise refused, no addon guessed. An explicit gprojPath works even while the no-autolaunch marker exists. Takes the machine-wide Workbench lease; refused while another session holds it. Other wb_* tools auto-launch only the default-mod project, never while the marker exists. A gprojPath of an addon folder directly under the project path becomes the session's default mod. IMPORTANT: before the user publishes, remove the handler scripts: wb_cleanup (extended tier; ENFUSION_TOOLS=+wb_cleanup) or delete Scripts/WorkbenchGame/EnfusionMCP/ by hand.
```

| Field | Value |
| --- | --- |
| Tier | core |
| Registered under ENFUSION_TOOLSET | core, extended, all |
| Census KB page | [data/kb/census/tools/wb_launch.md](../../../data/kb/census/tools/wb_launch.md) |

## Input parameters (3)

| Name | Type | Required | Notes |
| --- | --- | --- | --- |
| `gprojPath` | string | no | The .gproj to open (skips the launcher screen). Default: the ENFUSION_DEFAULT_MOD addon's .gproj; with neither, the launch is refused. |
| `world` | string | no | Project-relative world to open after launch (e.g. 'worlds/MP/MyMission.ent'); an absolute, `$prefix:` or '..' path is refused before launching. Omitted: a mod's only .ent is opened; several are listed. Entity/terrain tools need an open world. |
| `forceSettings` | string | no | Path or name of a wb_settings scratch ini (`-forceSettings <ini>`) so the user's Workbench settings stay untouched. Refused unless it is a scratch ini made by wb_settings in the artifacts scratch folder with a matching record. Used only when this call launches Workbench. |

## Linked census rows

Ledger rows whose `mcp` links name `mcp:action/wb_launch.<action>`. A row that links several actions is counted under each (3 links in all).

| Action | Rows | By tier | First ids |
| --- | --- | --- | --- |
| `run` | 3 | T3 3 | `cli:-forcesettings`, `cli:-scriptauthorizeall`, `mcp:handler-action/EMCP_WB_EditorControl.openResource` |
