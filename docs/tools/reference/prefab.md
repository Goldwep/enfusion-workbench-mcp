# prefab

```text
Create or inspect Arma Reforger prefab (.et) files.

action=create: writes a new .et prefab into the mod. With parentPrefab, the ancestor chain is resolved and inherited components pre-populated. IMPORTANT: visible prefabs need MeshObject's 'Object' set to a .xob model path (e.g. '{5F4C4181F065B447}Assets/Props/Military/Barrels/BarrelGreen_01.xob') or the entity is invisible in-game; api_search finds model paths.

action=inspect: reads the prefab and every ancestor and returns the merged component set, showing which ancestor each component comes from. Child values override parent values (matched by component GUID).
```

| Field | Value |
| --- | --- |
| Tier | core |
| Registered under ENFUSION_TOOLSET | core, extended, all |
| Census KB page | [data/kb/census/tools/prefab.md](../../../data/kb/census/tools/prefab.md) |

## Actions (2)

`create`, `inspect`

## Input parameters (11)

| Name | Type | Required | Notes |
| --- | --- | --- | --- |
| `action` | string | yes | Action to perform: 'create' to generate a new prefab file, 'inspect' to view the full inheritance chain of an existing prefab. One of: `create`, `inspect`. |
| `name` | string | no | (create) Prefab name (e.g., 'MySpawnPoint', 'CustomVehicle') |
| `prefabType` | string | no | (create) Sets the root entity type, default components and file location. One of: `firearm`, `attachment`, `ground_vehicle`, `air_vehicle`, `character`, `prop`, `building`, `item`, `group`, `spawnpoint`, `gamemode`, `generic`. |
| `variant` | string | no | (create) Recipe variant with its own base parent and placeholders (e.g. firearm: 'handgun', 'rifle', 'launcher', 'machinegun'). |
| `parentPrefab` | string | no | (create) Parent prefab to inherit from (e.g., '{GUID}Prefabs/Weapons/AK47.et'). Omit to create a standalone prefab. |
| `components` | array<object> | no | (create) Components added beyond the type's defaults |
| `description` | string | no | (create) Description for the prefab. Used as the display name in Game Master. |
| `includeAncestry` | boolean | no | (create) With parentPrefab, pre-populate inherited components; false uses the template defaults instead. Default: `true`. |
| `path` | string | no | (inspect) Relative prefab path, e.g. 'Prefabs/Weapons/Handguns/M9/Handgun_M9.et'; a leading {GUID} is stripped. |
| `include_raw` | boolean | no | (inspect) Append each ancestor's raw .et text. Default: `false`. |
| `projectPath` | string | no | Addon root path / mod project root. Uses configured default if omitted. |

## Linked census rows

Ledger rows whose `mcp` links name `mcp:action/prefab.<action>`. A row that links several actions is counted under each (4 links in all).

| Action | Rows | By tier | First ids |
| --- | --- | --- | --- |
| `create` | 2 | T3 1, T5 1 | `file:.et`, `mcp:action/prefab.create` |
| `inspect` | 2 | T3 2 | `file:.et`, `mcp:action/prefab.inspect` |
