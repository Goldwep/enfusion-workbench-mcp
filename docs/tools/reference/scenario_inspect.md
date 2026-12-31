# scenario_inspect

```text
Read-only inspector for an Enfusion scenario .conf file. Parses the mission header and reports its class, linked world, and the factions, base/spawn and objective entries the header itself names. Follows the header's World ref to the project's `<World>_Layers/*.layer` files, lists them, and counts game-mode, faction-manager, base/spawn-point and capture-and-hold entities in them by type name (entities known only by prefab are not counted; a world outside the project is not read). Pure filesystem operation — no project-index DB required. Complement to `scenario_create_conflict` (which writes scenarios).
```

| Field | Value |
| --- | --- |
| Tier | extended |
| Registered under ENFUSION_TOOLSET | extended, all |
| Census KB page | [data/kb/census/tools/scenario_inspect.md](../../../data/kb/census/tools/scenario_inspect.md) |

## Input parameters (1)

| Name | Type | Required | Notes |
| --- | --- | --- | --- |
| `scenario_path` | string | yes | Path to the scenario .conf file. Absolute path, or repo-relative path resolved against the configured project path (e.g., 'Missions/MyConflict_Everon.conf'). |

## Linked census rows

Ledger rows whose `mcp` links name `mcp:action/scenario_inspect.<action>`. A row that links several actions is counted under each (3 links in all).

| Action | Rows | By tier | First ids |
| --- | --- | --- | --- |
| `run` | 3 | T2 1, T3 2 | `file:.conf`, `file:.ent`, `file:.layer` |
