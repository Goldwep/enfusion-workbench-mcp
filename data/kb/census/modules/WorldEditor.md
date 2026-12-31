# Census: WorldEditor

30032 rows (13 aggregate excluded).

## What it is

Module WorldEditor: api 1126, cli 10, file 26, link 2, mcp 303, net 27, plugin 374, schema 26688, setting 327, ui 1149. Seen in builds 1.8.0.13 to 1.9.0.42.

Surfaces:

- class BakeMlodTool (api:BakeMlodTool)
- class BuildShoreMapWEPlugin (api:BuildShoreMapWEPlugin)
- class CameraOrientationTool (api:CameraOrientationTool)
- class DedicatedServerPluginCLI (api:DedicatedServerPluginCLI)
- class DedicatedServerPluginCLI_Config (api:DedicatedServerPluginCLI_Config)
- class DedicatedServerPluginCLI_Server (api:DedicatedServerPluginCLI_Server)
- class EditorPlugin (api:EditorPlugin)
- class EntityOrientationTool (api:EntityOrientationTool)
- class EntityRelativePlugin (api:EntityRelativePlugin)
- class EntityReplacerTool_ReplaceWith (api:EntityReplacerTool_ReplaceWith)
- class EntityReplacerTool_ToReplace (api:EntityReplacerTool_ToReplace)
- class GameModeSetupConfig (api:GameModeSetupConfig)
- ... 1743 more

## By dimension and tier

| dim | T0 | T1 | T2 | T3 | T4 | T5 | total |
| --- | --- | --- | --- | --- | --- | --- | --- |
| api | 95 | 5 | 914 | 16 | 3 | 93 | 1126 |
| cli | 9 | 0 | 0 | 1 | 0 | 0 | 10 |
| file | 13 | 0 | 10 | 3 | 0 | 0 | 26 |
| link | 0 | 0 | 2 | 0 | 0 | 0 | 2 |
| mcp | 12 | 2 | 81 | 86 | 3 | 119 | 303 |
| net | 0 | 0 | 23 | 4 | 0 | 0 | 27 |
| plugin | 68 | 0 | 306 | 0 | 0 | 0 | 374 |
| schema | 0 | 3 | 26685 | 0 | 0 | 0 | 26688 |
| setting | 6 | 0 | 321 | 0 | 0 | 0 | 327 |
| ui | 55 | 365 | 675 | 31 | 0 | 23 | 1149 |

## By kind

- attribute: 69
- canvas-gesture: 41
- class: 137
- cli-switch: 10
- context-item: 94
- context-menu: 6
- control: 230
- dialog: 3
- dock: 11
- enum: 8
- enum-value: 32
- event: 18
- file-type: 26
- handler-action: 155
- hazard-dialog: 1
- link-format: 2
- mcp-action: 119
- mcp-tool: 29
- menu: 36
- menu-item: 187
- method: 760
- module: 1
- net-field: 21
- net-handler: 6
- option: 155
- panel: 39
- plugin: 109
- plugin-button: 50
- plugin-cli-arg: 4
- plugin-setting: 205
- property: 7
- property-group: 44
- region: 48
- schema-class: 1540
- schema-key: 25148
- setting-key: 314
- shortcut: 127
- static-method: 102
- status-item: 6
- tab: 26
- tool: 33
- toolbar: 14
- toolbar-button: 58
- window: 1

## By risk

- credential: 3
- destructive: 109
- mutating: 2394
- safe: 27526

## Rows by kind

### attribute (69)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| api:DedicatedServerPluginCLI_Config#attr:m_Config | T2/T2 | candidate: net-api-handler | none |
| api:DedicatedServerPluginCLI_Server#attr:m_MissionHeader | T2/T2 | candidate: net-api-handler | none |
| api:DedicatedServerPluginCLI_Server#attr:m_SystemsConfig | T2/T2 | candidate: net-api-handler | none |
| api:DedicatedServerPluginCLI_Server#attr:m_World | T2/T2 | candidate: net-api-handler | none |
| api:DedicatedServerPluginCLI_Server#attr:m_sAdminPassword | T2/T2 | candidate: net-api-handler | none |
| api:EntityReplacerTool_ReplaceWith#attr:m_fReplacementWeight | T2/T2 | candidate: net-api-handler | none |
| api:EntityReplacerTool_ReplaceWith#attr:m_sResourceName | T2/T2 | candidate: net-api-handler | none |
| api:EntityReplacerTool_ToReplace#attr:m_fReplacementPercentage | T2/T2 | candidate: net-api-handler | none |
| api:EntityReplacerTool_ToReplace#attr:m_sResourceName | T2/T2 | candidate: net-api-handler | none |
| api:GameModeSetupConfig#attr:m_MissionHeader | T2/T2 | candidate: net-api-handler | none |
| api:GameModeSetupConfig#attr:m_Prefabs | T2/T2 | candidate: net-api-handler | none |
| api:GameModeSetupConfigEntry#attr:m_Comment | T2/T2 | candidate: net-api-handler | none |
| api:GameModeSetupConfigEntry#attr:m_Prefab | T2/T2 | candidate: net-api-handler | none |
| api:SCR_BatchPrefabTemplates#attr:m_AttributesArray | T2/T2 | candidate: net-api-handler | none |
| api:SCR_BatchPrefabTemplates#attr:m_ComponentsArray | T2/T2 | candidate: net-api-handler | none |
| api:SCR_BatchPrefabTemplatesAttributes#attr:m_AttributeName | T2/T2 | candidate: net-api-handler | none |
| api:SCR_BatchPrefabTemplatesAttributes#attr:m_AttributeOperation | T2/T2 | candidate: net-api-handler | none |
| api:SCR_BatchPrefabTemplatesAttributes#attr:m_AttributeValue | T2/T2 | candidate: net-api-handler | none |
| api:SCR_BatchPrefabTemplatesAttributes#attr:m_SubAttributesArray | T2/T2 | candidate: net-api-handler | none |
| api:SCR_BatchPrefabTemplatesData#attr:m_ComponentAction | T2/T2 | candidate: net-api-handler | none |
| api:SCR_BatchPrefabTemplatesData#attr:m_ComponentAttributesArray | T2/T2 | candidate: net-api-handler | none |
| api:SCR_BatchPrefabTemplatesData#attr:m_ComponentName | T2/T2 | candidate: net-api-handler | none |
| api:SCR_BuildingDestructionSetupToolConfig#attr:m_aEffects | T2/T2 | candidate: net-api-handler | none |
| api:SCR_CoordsTool_CoordsEntry#attr:m_sLink | T2/T2 | candidate: net-api-handler | none |
| api:SCR_CoordsTool_CoordsEntry#attr:m_sName | T2/T2 | candidate: net-api-handler | none |
| api:SCR_FloatersFixerPlugin#attr:m_bAlignToNormalOverride | T2/T2 | candidate: net-api-handler | none |
| api:SCR_FloatersFixerPlugin#attr:m_bSetOnTerrainAndEntitiesSurface | T2/T2 | candidate: net-api-handler | none |
| api:SCR_FloatersFixerPlugin#attr:m_bUsePrefabAlignToNormal | T2/T2 | candidate: net-api-handler | none |
| api:SCR_FloatersFixerPlugin#attr:m_bUsePrefabVerticalOffset | T2/T2 | candidate: net-api-handler | none |
| api:SCR_FloatersFixerPlugin#attr:m_iTraceOriginDistance | T2/T2 | candidate: net-api-handler | none |
| api:SCR_MassResponseIndexPair#attr:m_fMass | T2/T2 | candidate: net-api-handler | none |
| api:SCR_MassResponseIndexPair#attr:m_iIndex | T2/T2 | candidate: net-api-handler | none |
| api:SCR_MassResponseIndexPair#attr:m_sIndexName | T2/T2 | candidate: net-api-handler | none |
| api:SCR_ObjectBrushArrayConfig#attr:m_aObjectArray | T2/T2 | candidate: net-api-handler | none |
| api:SCR_ObjectBrushObjectBase#attr:m_bAlignToNormal | T2/T2 | candidate: net-api-handler | none |
| api:SCR_ObjectBrushObjectBase#attr:m_bOverrideRandomization | T2/T2 | candidate: net-api-handler | none |
| api:SCR_ObjectBrushObjectBase#attr:m_bScaleFalloff | T2/T2 | candidate: net-api-handler | none |
| api:SCR_ObjectBrushObjectBase#attr:m_fLowestScaleFalloffValue | T2/T2 | candidate: net-api-handler | none |
| api:SCR_ObjectBrushObjectBase#attr:m_fMaxRandomVerticalOffset | T2/T2 | candidate: net-api-handler | none |
| api:SCR_ObjectBrushObjectBase#attr:m_fMinRandomVerticalOffset | T2/T2 | candidate: net-api-handler | none |

29 more: wb_census find with module=WorldEditor kind=attribute.

### canvas-gesture (41)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:WorldEditor/canvas-gesture/Rotate Tool/Holding Ctrl while rotating | T1/T2 | candidate: gui-automation | none |
| ui:WorldEditor/canvas-gesture/Rotate Tool/duplicate the element and rotate the copy | T1/T2 | candidate: gui-automation | none |
| ui:WorldEditor/canvas-gesture/SCR_EntityReplacerTool/MousePress ALT+LEFT | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/canvas-gesture/SCR_EntityReplacerTool/MousePress CONTROL+LEFT | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/canvas-gesture/SCR_EntityReplacerTool/MousePress CONTROL+SHIFT+LEFT | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/canvas-gesture/SCR_EntityReplacerTool/MousePress LEFT | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/canvas-gesture/SCR_EntityReplacerTool/MousePress SHIFT+ALT+LEFT | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/canvas-gesture/SCR_EntityReplacerTool/MousePress SHIFT+LEFT | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/canvas-gesture/SCR_ObjectBrushTool/KeyPress KC_ESCAPE | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/canvas-gesture/SCR_ObjectBrushTool/KeyPress KC_SPACE | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/canvas-gesture/SCR_ObjectBrushTool/KeyRelease KC_SPACE | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/canvas-gesture/SCR_ObjectBrushTool/MouseMove | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/canvas-gesture/SCR_ObjectBrushTool/MousePress ALT+LEFT | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/canvas-gesture/SCR_ObjectBrushTool/MousePress LEFT | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/canvas-gesture/SCR_ObjectBrushTool/MouseRelease LEFT | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/canvas-gesture/SCR_ObjectBrushTool/Wheel CONTROL | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/canvas-gesture/SCR_ObjectBrushTool/Wheel SHIFT | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/canvas-gesture/SCR_SelectionBrushTool/KeyPress KC_DELETE | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/canvas-gesture/SCR_SelectionBrushTool/KeyPress KC_ESCAPE | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/canvas-gesture/SCR_SelectionBrushTool/KeyPress KC_SPACE | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/canvas-gesture/SCR_SelectionBrushTool/KeyRelease KC_SPACE | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/canvas-gesture/SCR_SelectionBrushTool/MouseMove | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/canvas-gesture/SCR_SelectionBrushTool/MouseMove SHIFT | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/canvas-gesture/SCR_SelectionBrushTool/MousePress CONTROL+LEFT | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/canvas-gesture/SCR_SelectionBrushTool/MousePress LEFT | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/canvas-gesture/SCR_SelectionBrushTool/MousePress SHIFT+LEFT | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/canvas-gesture/SCR_SelectionBrushTool/MouseRelease LEFT | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/canvas-gesture/SCR_SelectionBrushTool/Wheel CONTROL | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/canvas-gesture/Terrain Creation Tool/Sculpt/Set angle | T1/T2 | candidate: gui-automation | none |
| ui:WorldEditor/canvas-gesture/Terrain Creation Tool/Sculpt/Set falloff | T1/T2 | candidate: gui-automation | none |
| ui:WorldEditor/canvas-gesture/Terrain Creation Tool/Sculpt/Set radius | T1/T2 | candidate: gui-automation | none |
| ui:WorldEditor/canvas-gesture/Terrain Creation Tool/Sculpt/Set strength%2Fheight | T1/T2 | candidate: gui-automation | none |
| ui:WorldEditor/canvas-gesture/Vector Tool/adds a point after the selected one | T0/T2 | candidate: gui-automation | none |
| ui:WorldEditor/canvas-gesture/Vector Tool/adds a point before the selected one | T0/T2 | candidate: gui-automation | none |
| ui:WorldEditor/canvas-gesture/Viewport/Use the A and D keys to move the camera sideways | T1/T2 | candidate: gui-automation | none |
| ui:WorldEditor/canvas-gesture/Viewport/Use the Q and Z keys to move the camera up and down | T1/T2 | candidate: gui-automation | none |
| ui:WorldEditor/canvas-gesture/Viewport/Use the W and S keys to move the camera forward and backward | T1/T2 | candidate: gui-automation | none |
| ui:WorldEditor/canvas-gesture/Viewport/change the orientation of the camera | T1/T2 | candidate: gui-automation | none |
| ui:WorldEditor/canvas-gesture/Viewport/changes the speed at which the camera moves | T1/T2 | candidate: gui-automation | none |
| ui:WorldEditor/canvas-gesture/Viewport/focuses on the currently selected entity | T1/T2 | candidate: gui-automation | none |

1 more: wb_census find with module=WorldEditor kind=canvas-gesture.

### class (137)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| api:BakeMlodTool | T2/T2 | candidate: none-known | none |
| api:BuildShoreMapWEPlugin | T2/T2 | candidate: none-known | none |
| api:CameraOrientationTool | T2/T2 | candidate: none-known | none |
| api:DedicatedServerPluginCLI | T2/T2 | candidate: none-known | none |
| api:DedicatedServerPluginCLI_Config | T2/T2 | candidate: none-known | none |
| api:DedicatedServerPluginCLI_Server | T2/T2 | candidate: none-known | none |
| api:EditorPlugin | T2/T2 | candidate: none-known | none |
| api:EntityOrientationTool | T2/T2 | candidate: none-known | none |
| api:EntityRelativePlugin | T2/T2 | candidate: none-known | none |
| api:EntityReplacerTool_ReplaceWith | T2/T2 | candidate: none-known | none |
| api:EntityReplacerTool_ToReplace | T2/T2 | candidate: none-known | none |
| api:GameModeSetupConfig | T2/T2 | candidate: none-known | none |
| api:GameModeSetupConfigEntry | T2/T2 | candidate: none-known | none |
| api:GenerateFlowMapsWEPlugin | T2/T2 | candidate: none-known | none |
| api:MeasureTool | T2/T2 | candidate: none-known | none |
| api:PeerPlugin | T2/T2 | candidate: none-known | none |
| api:SCR_AddPrefabToSelectedEntitiesPlugin | T2/T2 | candidate: none-known | none |
| api:SCR_AutoSpawnerTool | T2/T2 | candidate: none-known | none |
| api:SCR_BatchPrefabTemplates | T2/T2 | candidate: none-known | none |
| api:SCR_BatchPrefabTemplatesAttributes | T2/T2 | candidate: none-known | none |
| api:SCR_BatchPrefabTemplatesData | T2/T2 | candidate: none-known | none |
| api:SCR_BatchPrefabTitle | T2/T2 | candidate: none-known | none |
| api:SCR_BatchPrefabsOperationsTool | T2/T2 | candidate: none-known | none |
| api:SCR_BuildingDestructionSetupTool | T2/T2 | candidate: none-known | none |
| api:SCR_BuildingDestructionSetupToolConfig | T2/T2 | candidate: none-known | none |
| api:SCR_CoordsTool | T2/T2 | candidate: none-known | none |
| api:SCR_CoordsTool_CoordsEntry | T2/T2 | candidate: none-known | none |
| api:SCR_CreateEditablePrefabsPlugin | T2/T2 | candidate: none-known | none |
| api:SCR_DamageAreaShapesPlugin | T2/T2 | candidate: none-known | none |
| api:SCR_DedicatedServerPlugin | T2/T2 | candidate: none-known | none |
| api:SCR_DestructiblePrefabFinderTool | T2/T2 | candidate: none-known | none |
| api:SCR_DestructionIndicesAssignTool | T2/T2 | candidate: none-known | none |
| api:SCR_EntityFlagsManagerPlugin | T2/T2 | candidate: none-known | none |
| api:SCR_EntityReplacerTool | T2/T2 | candidate: none-known | none |
| api:SCR_EntitySourceHelper | T2/T2 | candidate: none-known | none |
| api:SCR_EntitySpawnerPlugin | T2/T2 | candidate: none-known | none |
| api:SCR_ExportGeoDataPlugin | T2/T2 | candidate: none-known | none |
| api:SCR_FPSDiagnosticPlugin | T2/T2 | candidate: none-known | none |
| api:SCR_FloatersFinderPlugin | T2/T2 | candidate: none-known | none |
| api:SCR_FloatersFixerPlugin | T2/T2 | candidate: none-known | none |

97 more: wb_census find with module=WorldEditor kind=class.

### cli-switch (10)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| cli:-forcesaveall | T3/T5 | candidate: cli | [wb_cli_run.forceSaveAll](../tools/wb_cli_run.md) drive |
| cli:cli-switch/Build shore map | T0/T2 | candidate: cli | none |
| cli:cli-switch/Force Save All | T0/T2 | candidate: cli | none |
| cli:cli-switch/Navmesh generation | T0/T5 | candidate: cli | none |
| cli:cli-switch/Open World Editor with a world | T0/T5 | candidate: cli | none |
| cli:cli-switch/Open a view link | T0/T5 | candidate: cli | none |
| cli:cli-switch/Regenerate flow maps | T0/T5 | candidate: cli | none |
| cli:cli-switch/Terrain entity variant replacement | T0/T5 | candidate: cli | none |
| cli:cli-switch/World data export | T0/T5 | candidate: cli, net-api-handler | none |
| cli:cli-switch/World smoke test | T0/T5 | candidate: cli | none |

### context-item (94)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:WorldEditor/context-item/Hierarchy/default/Delete | T1/T2 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/context-item/Hierarchy/default/Disable | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/context-item/Hierarchy/default/Expand all | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/context-item/Hierarchy/default/Lock | T1/T5 | net-api-handler | [wb_layers.lock](../tools/wb_layers.md) drive |
| ui:WorldEditor/context-item/Hierarchy/default/Rename | T1/T5 | net-api-handler | [wb_layers.rename](../tools/wb_layers.md) drive |
| ui:WorldEditor/context-item/Hierarchy/default/Save | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/context-item/Hierarchy/default/Select all entities | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/context-item/Hierarchy/default/Set as active | T1/T5 | net-api-handler | [wb_layers.setActive](../tools/wb_layers.md) drive |
| ui:WorldEditor/context-item/Hierarchy/entity/@QWidgetAction.1 | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/context-item/Hierarchy/entity/@QWidgetAction.2 | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/context-item/Hierarchy/entity/@QWidgetAction.3 | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/context-item/Hierarchy/entity/Add Child Prefab | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/context-item/Hierarchy/entity/Apply Changes to Prefab | T1/T2 | net-api-handler | [wb_prefabs.save](../tools/wb_prefabs.md) drive |
| ui:WorldEditor/context-item/Hierarchy/entity/Break Prefab Instance | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/context-item/Hierarchy/entity/Copy Name | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/context-item/Hierarchy/entity/Create Prefab Instance | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/context-item/Hierarchy/entity/Delete | T1/T2 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/context-item/Hierarchy/entity/Expand all | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/context-item/Hierarchy/entity/Focus Selection | T1/T5 | net-api-handler | [wb_view.focus](../tools/wb_view.md) drive |
| ui:WorldEditor/context-item/Hierarchy/entity/Hide All Except Selected | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/context-item/Hierarchy/entity/Hide%2FShow | T1/T5 | net-api-handler | [wb_view.setVisible](../tools/wb_view.md) drive |
| ui:WorldEditor/context-item/Hierarchy/entity/Jump to Script Definition | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/context-item/Hierarchy/entity/Locate Nested Prefab | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/context-item/Hierarchy/entity/Locate Prefab | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/context-item/Hierarchy/entity/Locate Prefab in Library | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/context-item/Hierarchy/entity/Open Mesh in Material Editor | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/context-item/Hierarchy/entity/Open Nested Prefab | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/context-item/Hierarchy/entity/Open Prefab | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/context-item/Hierarchy/entity/Place Using Physics | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/context-item/Hierarchy/entity/Remove from Parent | T1/T5 | net-api-handler | [wb_entity.unparent](../tools/wb_entity.md) drive |
| ui:WorldEditor/context-item/Hierarchy/entity/Rename | T1/T5 | net-api-handler | [wb_entity.rename](../tools/wb_entity.md) drive |
| ui:WorldEditor/context-item/Hierarchy/entity/Replace with Prefab | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/context-item/Hierarchy/entity/Select Children | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/context-item/Hierarchy/entity/Select Layer | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/context-item/Hierarchy/entity/Select Parent | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/context-item/Hierarchy/entity/Select Prefab Instance Members | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/context-item/Hierarchy/entity/Select Prefab Instance Root | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/context-item/Hierarchy/entity/Select Siblings | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/context-item/Hierarchy/entity/Set Layer | T1/T5 | net-api-handler | [wb_entity.setLayer](../tools/wb_entity.md) drive |
| ui:WorldEditor/context-item/Hierarchy/entity/Set Parent | T1/T5 | net-api-handler | [wb_entity.parent](../tools/wb_entity.md) drive |

54 more: wb_census find with module=WorldEditor kind=context-item.

### context-menu (6)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:WorldEditor/context-menu/Create new terrain | T0/T3 | candidate: gui-automation | none |
| ui:WorldEditor/context-menu/Hierarchy/default | T1/T3 | candidate: gui-automation | [wb_gui.context](../tools/wb_gui.md) read |
| ui:WorldEditor/context-menu/Hierarchy/entity | T1/T3 | candidate: gui-automation | [wb_gui.context](../tools/wb_gui.md) read |
| ui:WorldEditor/context-menu/Hierarchy/world | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/context-menu/Resource Browser/folder | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/context-menu/Viewport | T1/T3 | candidate: gui-automation | none |

### control (230)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:WorldEditor/control/#DragElementCombo | T2/T5 | candidate: gui-automation | none |
| ui:WorldEditor/control/#DropElementCombo | T2/T5 | candidate: gui-automation | none |
| ui:WorldEditor/control/#ExtraRotXEdit | T2/T5 | candidate: gui-automation | none |
| ui:WorldEditor/control/#ExtraRotYEdit | T2/T5 | candidate: gui-automation | none |
| ui:WorldEditor/control/#ExtraRotZEdit | T2/T5 | candidate: gui-automation | none |
| ui:WorldEditor/control/#Maximize-Restore | T2/T5 | candidate: gui-automation | none |
| ui:WorldEditor/control/#Minimize-Restore | T2/T5 | candidate: gui-automation | none |
| ui:WorldEditor/control/#RotSnapModeCombo | T2/T5 | candidate: gui-automation | none |
| ui:WorldEditor/control/#addComponentButton | T2/T5 | candidate: gui-automation | none |
| ui:WorldEditor/control/#applyToPrefabButton | T2/T5 | candidate: gui-automation | none |
| ui:WorldEditor/control/#cancelButton | T1/T5 | candidate: gui-automation | none |
| ui:WorldEditor/control/#componentFilter | T2/T5 | candidate: gui-automation | none |
| ui:WorldEditor/control/#componentTree | T2/T5 | candidate: gui-automation | none |
| ui:WorldEditor/control/#createDockFilter | T2/T5 | candidate: gui-automation | none |
| ui:WorldEditor/control/#createTree | T2/T5 | candidate: gui-automation | none |
| ui:WorldEditor/control/#entityFilterButton | T2/T5 | candidate: gui-automation | none |
| ui:WorldEditor/control/#entityFilterEdit | T2/T5 | candidate: gui-automation | none |
| ui:WorldEditor/control/#entityOptionsButton | T2/T5 | candidate: gui-automation | none |
| ui:WorldEditor/control/#entityTree | T2/T5 | candidate: gui-automation | none |
| ui:WorldEditor/control/#fileNameEdit | T1/T5 | candidate: gui-automation | none |
| ui:WorldEditor/control/#gotoTopLevelStorageObjectButton | T2/T5 | candidate: gui-automation | none |
| ui:WorldEditor/control/#locatePrefabFileButton | T2/T5 | candidate: gui-automation | none |
| ui:WorldEditor/control/#mumMoveMinusButton | T2/T5 | candidate: gui-automation | none |
| ui:WorldEditor/control/#mumMovePlusButton | T2/T5 | candidate: gui-automation | none |
| ui:WorldEditor/control/#mumMoveXEdit | T2/T5 | candidate: gui-automation | none |
| ui:WorldEditor/control/#mumMoveYEdit | T2/T5 | candidate: gui-automation | none |
| ui:WorldEditor/control/#mumMoveZEdit | T2/T5 | candidate: gui-automation | none |
| ui:WorldEditor/control/#newFolderButton | T1/T5 | candidate: gui-automation | none |
| ui:WorldEditor/control/#okButton | T1/T5 | candidate: gui-automation | none |
| ui:WorldEditor/control/#placeUsingPhysSimul | T2/T5 | candidate: gui-automation | none |
| ui:WorldEditor/control/#pluginDialogButton | T2/T5 | candidate: gui-automation | none |
| ui:WorldEditor/control/#propFilter | T2/T5 | candidate: gui-automation | none |
| ui:WorldEditor/control/#selectedObjectName | T2/T5 | candidate: gui-automation | none |
| ui:WorldEditor/control/#showComponentHierarchyButton | T2/T5 | candidate: gui-automation | none |
| ui:WorldEditor/control/#snapRotationButton | T2/T5 | candidate: gui-automation | none |
| ui:WorldEditor/control/#snapToGridButton | T2/T5 | candidate: gui-automation | none |
| ui:WorldEditor/control/#snapToGridGroupBox | T2/T5 | candidate: gui-automation | none |
| ui:WorldEditor/control/#snapToGridXButton | T2/T5 | candidate: gui-automation | none |
| ui:WorldEditor/control/#snapToGridXEdit | T2/T5 | candidate: gui-automation | none |
| ui:WorldEditor/control/#snapToGridYButton | T2/T5 | candidate: gui-automation | none |

190 more: wb_census find with module=WorldEditor kind=control.

### dialog (3)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:WorldEditor/dialog/#FileDlg | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/dialog/#createWorldDialog | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/dialog/User Profile | T1/T2 | candidate: gui-automation | none |

### dock (11)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:WorldEditor/dock/#cinematicsDock | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/dock/#createDock | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:WorldEditor/dock/#currentToolDock | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:WorldEditor/dock/#entityPropDock | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:WorldEditor/dock/#entityTreeDock | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:WorldEditor/dock/#logConsoleDock | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:WorldEditor/dock/#minimapDock | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:WorldEditor/dock/#ragdollEditDock | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/dock/#resourcesDock | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:WorldEditor/dock/#resourcesDock2 | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/dock/#templateLibraryDock | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |

### enum (8)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| api:SCR_EBatchPrefabOperationComponentFlag | T2/T2 | candidate: none-known | none |
| api:SCR_EBatchPrefabOperationFlag | T2/T2 | candidate: none-known | none |
| api:SCR_EGameModeSetupButton | T2/T2 | candidate: none-known | none |
| api:SCR_EGameModeSetupPage | T2/T2 | candidate: none-known | none |
| api:SCR_EGeoExportType | T2/T2 | candidate: none-known | none |
| api:SCR_EMapDataExportType | T2/T2 | candidate: none-known | none |
| api:SCR_ESelectionBrushToolLayer | T2/T2 | candidate: none-known | none |
| api:SCR_ETerrainEntityVariant | T2/T2 | candidate: none-known | none |

### enum-value (32)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| api:SCR_EBatchPrefabOperationComponentFlag.CREATE | T2/T2 | candidate: none-known | none |
| api:SCR_EBatchPrefabOperationComponentFlag.DELETE | T2/T2 | candidate: none-known | none |
| api:SCR_EBatchPrefabOperationComponentFlag.MODIFY | T2/T2 | candidate: none-known | none |
| api:SCR_EBatchPrefabOperationFlag.ENUM | T2/T2 | candidate: none-known | none |
| api:SCR_EBatchPrefabOperationFlag.MATH | T2/T2 | candidate: none-known | none |
| api:SCR_EBatchPrefabOperationFlag.REPLACE | T2/T2 | candidate: none-known | none |
| api:SCR_EGameModeSetupButton.BACK | T2/T2 | candidate: none-known | none |
| api:SCR_EGameModeSetupButton.CANCEL | T2/T2 | candidate: none-known | none |
| api:SCR_EGameModeSetupButton.NEXT | T2/T2 | candidate: none-known | none |
| api:SCR_EGameModeSetupButton.SKIP | T2/T2 | candidate: none-known | none |
| api:SCR_EGameModeSetupButton.VALIDATE | T2/T2 | candidate: none-known | none |
| api:SCR_EGameModeSetupPage.GENERATION | T2/T2 | candidate: none-known | none |
| api:SCR_EGameModeSetupPage.GENERATION_RESULTS | T2/T2 | candidate: none-known | none |
| api:SCR_EGameModeSetupPage.INTRO | T2/T2 | candidate: none-known | none |
| api:SCR_EGameModeSetupPage.MISSION_HEADER | T2/T2 | candidate: none-known | none |
| api:SCR_EGameModeSetupPage.MISSION_HEADER_RESULTS | T2/T2 | candidate: none-known | none |
| api:SCR_EGameModeSetupPage.OUTRO | T2/T2 | candidate: none-known | none |
| api:SCR_EGameModeSetupPage.VALIDATION | T2/T2 | candidate: none-known | none |
| api:SCR_EGameModeSetupPage.VALIDATION_RESULTS | T2/T2 | candidate: none-known | none |
| api:SCR_EGeoExportType.GEO_JSON | T2/T2 | candidate: none-known | none |
| api:SCR_EGeoExportType.SVG | T2/T2 | candidate: none-known | none |
| api:SCR_EMapDataExportType.GEOMETRY_2D | T2/T2 | candidate: none-known | none |
| api:SCR_EMapDataExportType.RASTERIZATION | T2/T2 | candidate: none-known | none |
| api:SCR_EMapDataExportType.SOUNDMAP | T2/T2 | candidate: none-known | none |
| api:SCR_ESelectionBrushToolLayer.ALL_LAYERS | T2/T2 | candidate: none-known | none |
| api:SCR_ESelectionBrushToolLayer.CURRENT_LAYER | T2/T2 | candidate: none-known | none |
| api:SCR_ESelectionBrushToolLayer.INACTIVE_LAYERS | T2/T2 | candidate: none-known | none |
| api:SCR_ETerrainEntityVariant.AUTUMN | T2/T2 | candidate: none-known | none |
| api:SCR_ETerrainEntityVariant.DEFAULT | T2/T2 | candidate: none-known | none |
| api:SCR_ETerrainEntityVariant.SPRING | T2/T2 | candidate: none-known | none |
| api:SCR_ETerrainEntityVariant.SUMMER | T2/T2 | candidate: none-known | none |
| api:SCR_ETerrainEntityVariant.WINTER | T2/T2 | candidate: none-known | none |

### event (18)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| api:WorldEditorPlugin.OnGameModeEnded/0 | T5/T5 | net-api-handler | [wb_world.playEvents](../tools/wb_world.md) drive |
| api:WorldEditorPlugin.OnGameModeStarted/5 | T5/T5 | net-api-handler | [wb_world.playEvents](../tools/wb_world.md) drive |
| api:WorldEditorPlugin.OnWorldEditWindowDataDropped/5 | T2/T5 | candidate: net-api-handler | none |
| api:WorldEditorTool.OnActivate/0 | T2/T5 | candidate: net-api-handler | none |
| api:WorldEditorTool.OnAfterLoadWorld/0 | T2/T5 | candidate: net-api-handler | none |
| api:WorldEditorTool.OnBeforeUnloadWorld/0 | T2/T5 | candidate: net-api-handler | none |
| api:WorldEditorTool.OnDeActivate/0 | T2/T5 | candidate: net-api-handler | none |
| api:WorldEditorTool.OnEnterEvent/0 | T2/T5 | candidate: net-api-handler | none |
| api:WorldEditorTool.OnKeyPressEvent/2 | T2/T5 | candidate: net-api-handler | none |
| api:WorldEditorTool.OnKeyReleaseEvent/2 | T2/T5 | candidate: net-api-handler | none |
| api:WorldEditorTool.OnLeaveEvent/0 | T2/T5 | candidate: net-api-handler | none |
| api:WorldEditorTool.OnMouseDoubleClickEvent/3 | T2/T5 | candidate: net-api-handler | none |
| api:WorldEditorTool.OnMouseMoveEvent/2 | T2/T5 | candidate: net-api-handler | none |
| api:WorldEditorTool.OnMousePressEvent/3 | T2/T5 | candidate: net-api-handler | none |
| api:WorldEditorTool.OnMouseReleaseEvent/3 | T2/T5 | candidate: net-api-handler | none |
| api:WorldEditorTool.OnWheelEvent/1 | T2/T5 | candidate: net-api-handler | none |
| api:event/Entity editor callbacks | T0/T5 | candidate: net-api-handler | none |
| api:event/Play-mode events | T0/T5 | candidate: net-api-handler | none |

### file-type (26)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| file:.asc | T2/T3 | candidate: file-format | none |
| file:.bterr | T2/T3 | candidate: file-format | none |
| file:.bttile | T2/T3 | candidate: file-format | none |
| file:.ct | T2/T3 | candidate: file-format | none |
| file:.desc | T2/T3 | candidate: file-format | none |
| file:.ent | T2/T3 | candidate: file-format | [find_broken_refs.run](../tools/find_broken_refs.md) read, [find_references.run](../tools/find_references.md) read, [find_unused_resources.run](../tools/find_unused_resources.md) read, [inheritance_chain.run](../tools/inheritance_chain.md) read, [list_resources.run](../tools/list_resources.md) read, [project_index_status.run](../tools/project_index_status.md) read, [project_validate.scenario](../tools/project_validate.md) read, [refactor_merge_duplicate_guids.run](../tools/refactor_merge_duplicate_guids.md) read, [refactor_move_resource_path.run](../tools/refactor_move_resource_path.md) read, [refactor_remove_unused.run](../tools/refactor_remove_unused.md) read, [refactor_replace_guid.run](../tools/refactor_replace_guid.md) read, [resolve_guid.run](../tools/resolve_guid.md) read, [scenario_apply_template.run](../tools/scenario_apply_template.md) read, [scenario_clone_area.run](../tools/scenario_clone_area.md) read, [scenario_create_conflict.run](../tools/scenario_create_conflict.md) read, [scenario_inspect.run](../tools/scenario_inspect.md) read, [world_compose_summary.run](../tools/world_compose_summary.md) read, [world_diff.run](../tools/world_diff.md) read, [world_validate_refs.run](../tools/world_validate_refs.md) read |
| file:.et | T3/T3 | candidate: file-format | [asset_search.run](../tools/asset_search.md) read, [building_setup.run](../tools/building_setup.md) read, [faction_list_units.run](../tools/faction_list_units.md) read, [find_broken_refs.run](../tools/find_broken_refs.md) read, [find_references.run](../tools/find_references.md) read, [find_unused_resources.run](../tools/find_unused_resources.md) read, [game_browse.run](../tools/game_browse.md) read, [game_read.run](../tools/game_read.md) read, [inheritance_chain.run](../tools/inheritance_chain.md) read, [list_resources.run](../tools/list_resources.md) read, [mod.validate](../tools/mod.md) read, [prefab.create](../tools/prefab.md) read, [prefab.inspect](../tools/prefab.md) read, [project_index_status.run](../tools/project_index_status.md) read, [refactor_merge_duplicate_guids.run](../tools/refactor_merge_duplicate_guids.md) read, [refactor_move_resource_path.run](../tools/refactor_move_resource_path.md) read, [refactor_remove_unused.run](../tools/refactor_remove_unused.md) read, [refactor_replace_guid.run](../tools/refactor_replace_guid.md) read, [resolve_guid.run](../tools/resolve_guid.md) read, [scenario_apply_template.run](../tools/scenario_apply_template.md) read |
| file:.gproj | T3/T3 | candidate: file-format | [find_broken_refs.run](../tools/find_broken_refs.md) read, [find_references.run](../tools/find_references.md) read, [find_unused_resources.run](../tools/find_unused_resources.md) read, [inheritance_chain.run](../tools/inheritance_chain.md) read, [list_dependencies.run](../tools/list_dependencies.md) read, [list_resources.run](../tools/list_resources.md) read, [mod.create](../tools/mod.md) read, [mod.validate](../tools/mod.md) read, [navmesh.projects](../tools/navmesh.md) read, [project_index_status.run](../tools/project_index_status.md) read, [project_settings.addDependency](../tools/project_settings.md) drive, [project_settings.addPlatform](../tools/project_settings.md) drive, [project_settings.read](../tools/project_settings.md) read, [project_settings.removeDependency](../tools/project_settings.md) drive, [project_settings.removePlatform](../tools/project_settings.md) drive, [project_settings.set](../tools/project_settings.md) drive, [project_validate.faction](../tools/project_validate.md) read, [project_validate.mod](../tools/project_validate.md) read, [project_validate.scenario](../tools/project_validate.md) read, [refactor_move_resource_path.run](../tools/refactor_move_resource_path.md) read, [refactor_normalize_dependencies.run](../tools/refactor_normalize_dependencies.md) read, [refactor_remove_unused.run](../tools/refactor_remove_unused.md) read, [refactor_rename_project_id.run](../tools/refactor_rename_project_id.md) read, [refactor_replace_guid.run](../tools/refactor_replace_guid.md) read, [resolve_guid.run](../tools/resolve_guid.md) read, [ui_localization_audit.run](../tools/ui_localization_audit.md) read, [wb_cleanup.run](../tools/wb_cleanup.md) read, [workshop_check_deps.run](../tools/workshop_check_deps.md) read, [workshop_info.run](../tools/workshop_info.md) read, [workshop_validate_manifest.run](../tools/workshop_validate_manifest.md) read |
| file:.layer | T3/T3 | candidate: file-format | [scenario_apply_template.run](../tools/scenario_apply_template.md) read, [scenario_clone_area.run](../tools/scenario_clone_area.md) read, [scenario_create_conflict.run](../tools/scenario_create_conflict.md) read, [scenario_inspect.run](../tools/scenario_inspect.md) read, [world_compose_summary.run](../tools/world_compose_summary.md) read, [world_diff.run](../tools/world_diff.md) read, [world_validate_refs.run](../tools/world_validate_refs.md) read |
| file:.smap | T2/T3 | candidate: file-format | none |
| file:.terr | T2/T3 | candidate: file-format | none |
| file:.topo | T2/T3 | candidate: file-format | none |
| file:.ttile | T2/T3 | candidate: file-format | none |
| file:file-type/Editor settings (registry) | T0/T3 | candidate: file-format | none |
| file:file-type/Height map import%2Fexport .asc, 16-bit .png | T0/T3 | candidate: gui-automation, net-api-handler | none |
| file:file-type/Layer file .layer | T0/T3 | candidate: file-format | none |
| file:file-type/Layer set of a world | T0/T3 | candidate: file-format | none |
| file:file-type/Navmesh .nmn, .ntile | T0/T3 | candidate: cli | none |
| file:file-type/Object import CSV | T0/T3 | candidate: gui-automation | none |
| file:file-type/Per-world editor state | T0/T3 | candidate: file-format | none |
| file:file-type/Prefab .et (prefab edit mode) | T0/T3 | candidate: file-format, net-api-handler | none |
| file:file-type/Resource meta .ent.meta | T0/T3 | candidate: file-format, net-api-handler | none |
| file:file-type/Surface%2Fsound%2Ftopo maps .smap, .smd, .topo, *_SMD.conf | T0/T3 | candidate: cli | none |
| file:file-type/Terrain data .terr, .ttile | T0/T3 | candidate: net-api-handler | none |
| file:file-type/Terrain textures .edds under worlds%2F | T0/T3 | candidate: gui-automation | none |
| file:file-type/World file .ent | T0/T3 | candidate: file-format | none |

### handler-action (155)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| mcp:handler-action/EMCP_WB_AnimDebug.btBreakpoint | T3/T5 | candidate: net-api-handler | [wb_anim_debug.btBreakpoint](../tools/wb_anim_debug.md) drive |
| mcp:handler-action/EMCP_WB_AnimDebug.command | T3/T5 | candidate: net-api-handler | [wb_anim_debug.command](../tools/wb_anim_debug.md) drive |
| mcp:handler-action/EMCP_WB_AnimDebug.procAnim | T3/T5 | candidate: net-api-handler | [wb_anim_debug.procAnim](../tools/wb_anim_debug.md) read |
| mcp:handler-action/EMCP_WB_AnimDebug.set | T3/T5 | candidate: net-api-handler | [wb_anim_debug.set](../tools/wb_anim_debug.md) drive |
| mcp:handler-action/EMCP_WB_AnimDebug.tags | T3/T5 | candidate: net-api-handler | [wb_anim_debug.tags](../tools/wb_anim_debug.md) read |
| mcp:handler-action/EMCP_WB_AnimDebug.vars | T3/T5 | candidate: net-api-handler | [wb_anim_debug.vars](../tools/wb_anim_debug.md) read |
| mcp:handler-action/EMCP_WB_Clipboard.copy | T3/T5 | candidate: net-api-handler | [wb_clipboard.copy](../tools/wb_clipboard.md) read |
| mcp:handler-action/EMCP_WB_Clipboard.cut | T3/T5 | candidate: net-api-handler | [wb_clipboard.cut](../tools/wb_clipboard.md) read |
| mcp:handler-action/EMCP_WB_Clipboard.duplicate | T3/T5 | candidate: net-api-handler | [wb_clipboard.duplicate](../tools/wb_clipboard.md) read |
| mcp:handler-action/EMCP_WB_Clipboard.hasCopied | T3/T5 | candidate: net-api-handler | [wb_clipboard.hasCopied](../tools/wb_clipboard.md) read |
| mcp:handler-action/EMCP_WB_Clipboard.paste | T3/T5 | candidate: net-api-handler | [wb_clipboard.paste](../tools/wb_clipboard.md) read |
| mcp:handler-action/EMCP_WB_Clipboard.pasteAtCursor | T3/T5 | candidate: net-api-handler | [wb_clipboard.pasteAtCursor](../tools/wb_clipboard.md) read |
| mcp:handler-action/EMCP_WB_Components.add | T2/T5 | candidate: net-api-handler | [wb_component.add](../tools/wb_component.md) read |
| mcp:handler-action/EMCP_WB_Components.list | T2/T5 | candidate: net-api-handler | [wb_component.list](../tools/wb_component.md) read |
| mcp:handler-action/EMCP_WB_Components.remove | T2/T5 | candidate: net-api-handler | [wb_component.remove](../tools/wb_component.md) read |
| mcp:handler-action/EMCP_WB_CreateEntity.run | T2/T5 | candidate: net-api-handler | [scenario_create.run](../tools/scenario_create.md) read, [wb_entity_create.run](../tools/wb_entity_create.md) read, [wb_entity_duplicate.run](../tools/wb_entity_duplicate.md) read |
| mcp:handler-action/EMCP_WB_DeleteEntity.run | T2/T5 | candidate: net-api-handler | [scenario_create.run](../tools/scenario_create.md) read, [wb_entity_delete.run](../tools/wb_entity_delete.md) read, [wb_entity_duplicate.run](../tools/wb_entity_duplicate.md) read |
| mcp:handler-action/EMCP_WB_EditorControl.openResource | T3/T5 | candidate: net-api-handler | [wb_launch.run](../tools/wb_launch.md) read, [wb_open_resource.run](../tools/wb_open_resource.md) read, [wb_projects.open](../tools/wb_projects.md) read |
| mcp:handler-action/EMCP_WB_EditorControl.play | T3/T5 | candidate: net-api-handler | [wb_play.run](../tools/wb_play.md) read |
| mcp:handler-action/EMCP_WB_EditorControl.redo | T3/T5 | candidate: net-api-handler | [wb_undo_redo.redo](../tools/wb_undo_redo.md) read |
| mcp:handler-action/EMCP_WB_EditorControl.save | T2/T5 | candidate: net-api-handler | [wb_save.run](../tools/wb_save.md) read |
| mcp:handler-action/EMCP_WB_EditorControl.saveAs | T2/T5 | candidate: net-api-handler | [wb_save.run](../tools/wb_save.md) read |
| mcp:handler-action/EMCP_WB_EditorControl.stop | T3/T5 | candidate: net-api-handler | [wb_stop.run](../tools/wb_stop.md) read |
| mcp:handler-action/EMCP_WB_EditorControl.undo | T3/T5 | candidate: net-api-handler | [wb_undo_redo.undo](../tools/wb_undo_redo.md) read |
| mcp:handler-action/EMCP_WB_Entity.children | T5/T5 | net-api-handler | [wb_entity.children](../tools/wb_entity.md) drive, [wb_entity.children](../tools/wb_entity.md) read |
| mcp:handler-action/EMCP_WB_Entity.clone | T5/T5 | net-api-handler | [wb_entity.clone](../tools/wb_entity.md) drive, [wb_entity.clone](../tools/wb_entity.md) read |
| mcp:handler-action/EMCP_WB_Entity.create | T5/T5 | net-api-handler | [wb_entity.create](../tools/wb_entity.md) drive, [wb_entity.create](../tools/wb_entity.md) read |
| mcp:handler-action/EMCP_WB_Entity.delete | T5/T5 | net-api-handler | [wb_entity.delete](../tools/wb_entity.md) drive, [wb_entity.delete](../tools/wb_entity.md) read |
| mcp:handler-action/EMCP_WB_Entity.get | T5/T5 | net-api-handler | [wb_entity.get](../tools/wb_entity.md) drive, [wb_entity.get](../tools/wb_entity.md) read |
| mcp:handler-action/EMCP_WB_Entity.list | T5/T5 | net-api-handler | [wb_entity.list](../tools/wb_entity.md) drive, [wb_entity.list](../tools/wb_entity.md) read |
| mcp:handler-action/EMCP_WB_Entity.parent | T5/T5 | net-api-handler | [wb_entity.parent](../tools/wb_entity.md) drive, [wb_entity.parent](../tools/wb_entity.md) read |
| mcp:handler-action/EMCP_WB_Entity.query | T5/T5 | net-api-handler | [wb_entity.query](../tools/wb_entity.md) drive, [wb_entity.query](../tools/wb_entity.md) read |
| mcp:handler-action/EMCP_WB_Entity.rename | T5/T5 | net-api-handler | [wb_entity.rename](../tools/wb_entity.md) drive, [wb_entity.rename](../tools/wb_entity.md) read |
| mcp:handler-action/EMCP_WB_Entity.setLayer | T5/T5 | net-api-handler | [wb_entity.setLayer](../tools/wb_entity.md) drive, [wb_entity.setLayer](../tools/wb_entity.md) read |
| mcp:handler-action/EMCP_WB_Entity.transform | T5/T5 | net-api-handler | [wb_entity.transform](../tools/wb_entity.md) drive, [wb_entity.transform](../tools/wb_entity.md) read |
| mcp:handler-action/EMCP_WB_Entity.unparent | T5/T5 | net-api-handler | [wb_entity.unparent](../tools/wb_entity.md) drive, [wb_entity.unparent](../tools/wb_entity.md) read |
| mcp:handler-action/EMCP_WB_ExecuteAction.run | T2/T5 | candidate: net-api-handler | [wb_execute_action.run](../tools/wb_execute_action.md) read, [wb_menu.run](../tools/wb_menu.md) drive |
| mcp:handler-action/EMCP_WB_Generator.attach | T3/T5 | candidate: net-api-handler | [wb_generator.attach](../tools/wb_generator.md) drive |
| mcp:handler-action/EMCP_WB_Generator.detach | T3/T5 | candidate: net-api-handler | [wb_generator.detach](../tools/wb_generator.md) drive |
| mcp:handler-action/EMCP_WB_Generator.events | T3/T5 | candidate: net-api-handler | [wb_generator.events](../tools/wb_generator.md) drive |

115 more: wb_census find with module=WorldEditor kind=handler-action.

### hazard-dialog (1)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:WorldEditor/hazard-dialog/Enfusion engine | T1/T2 | candidate: gui-automation | none |

### link-format (2)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| link:enfusion://WorldEditor | T2/T5 | candidate: cli | [wb_link.build](../tools/wb_link.md) read, [wb_link.fromView](../tools/wb_link.md) read, [wb_link.open](../tools/wb_link.md) drive, [wb_link.parse](../tools/wb_link.md) read |
| link:https://community.bistudio.com/wiki/Arma_Reforger:World_Editor | T2/T5 | candidate: file-format | none |

### mcp-action (119)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| mcp:action/scenario_create.run | T2/T5 | candidate: none-known | none |
| mcp:action/terrain_navmesh_status.run | T2/T5 | candidate: none-known | none |
| mcp:action/wb_anim_debug.btBreakpoint | T3/T5 | candidate: none-known | [wb_anim_debug.btBreakpoint](../tools/wb_anim_debug.md) drive |
| mcp:action/wb_anim_debug.command | T3/T5 | candidate: none-known | [wb_anim_debug.command](../tools/wb_anim_debug.md) drive |
| mcp:action/wb_anim_debug.procAnim | T3/T5 | candidate: none-known | [wb_anim_debug.procAnim](../tools/wb_anim_debug.md) drive |
| mcp:action/wb_anim_debug.set | T3/T5 | candidate: none-known | [wb_anim_debug.set](../tools/wb_anim_debug.md) drive |
| mcp:action/wb_anim_debug.tags | T3/T5 | candidate: none-known | [wb_anim_debug.tags](../tools/wb_anim_debug.md) drive |
| mcp:action/wb_anim_debug.vars | T3/T5 | candidate: none-known | [wb_anim_debug.vars](../tools/wb_anim_debug.md) drive |
| mcp:action/wb_clipboard.copy | T3/T5 | candidate: none-known | [wb_clipboard.copy](../tools/wb_clipboard.md) drive |
| mcp:action/wb_clipboard.cut | T3/T5 | candidate: none-known | [wb_clipboard.cut](../tools/wb_clipboard.md) drive |
| mcp:action/wb_clipboard.duplicate | T3/T5 | candidate: none-known | [wb_clipboard.duplicate](../tools/wb_clipboard.md) drive |
| mcp:action/wb_clipboard.hasCopied | T3/T5 | candidate: none-known | [wb_clipboard.hasCopied](../tools/wb_clipboard.md) drive |
| mcp:action/wb_clipboard.paste | T3/T5 | candidate: none-known | [wb_clipboard.paste](../tools/wb_clipboard.md) drive |
| mcp:action/wb_clipboard.pasteAtCursor | T3/T5 | candidate: none-known | [wb_clipboard.pasteAtCursor](../tools/wb_clipboard.md) drive |
| mcp:action/wb_component.add | T3/T5 | candidate: none-known | [wb_component.add](../tools/wb_component.md) drive |
| mcp:action/wb_component.list | T3/T5 | candidate: none-known | [wb_component.list](../tools/wb_component.md) drive |
| mcp:action/wb_component.remove | T3/T5 | candidate: none-known | [wb_component.remove](../tools/wb_component.md) drive |
| mcp:action/wb_connect.run | T2/T5 | candidate: none-known | none |
| mcp:action/wb_entity.children | T5/T5 | net-api-handler | [wb_entity.children](../tools/wb_entity.md) drive |
| mcp:action/wb_entity.clone | T5/T5 | net-api-handler | [wb_entity.clone](../tools/wb_entity.md) drive |
| mcp:action/wb_entity.create | T5/T5 | net-api-handler | [wb_entity.create](../tools/wb_entity.md) drive |
| mcp:action/wb_entity.delete | T5/T5 | net-api-handler | [wb_entity.delete](../tools/wb_entity.md) drive |
| mcp:action/wb_entity.get | T5/T5 | net-api-handler | [wb_entity.get](../tools/wb_entity.md) drive |
| mcp:action/wb_entity.list | T5/T5 | net-api-handler | [wb_entity.list](../tools/wb_entity.md) drive |
| mcp:action/wb_entity.parent | T5/T5 | net-api-handler | [wb_entity.parent](../tools/wb_entity.md) drive |
| mcp:action/wb_entity.query | T5/T5 | net-api-handler | [wb_entity.query](../tools/wb_entity.md) drive |
| mcp:action/wb_entity.rename | T5/T5 | net-api-handler | [wb_entity.rename](../tools/wb_entity.md) drive |
| mcp:action/wb_entity.setLayer | T5/T5 | net-api-handler | [wb_entity.setLayer](../tools/wb_entity.md) drive |
| mcp:action/wb_entity.transform | T5/T5 | net-api-handler | [wb_entity.transform](../tools/wb_entity.md) drive |
| mcp:action/wb_entity.unparent | T5/T5 | net-api-handler | [wb_entity.unparent](../tools/wb_entity.md) drive |
| mcp:action/wb_entity_create.run | T2/T5 | candidate: none-known | none |
| mcp:action/wb_entity_delete.run | T2/T5 | candidate: none-known | none |
| mcp:action/wb_entity_duplicate.run | T2/T5 | candidate: none-known | none |
| mcp:action/wb_entity_inspect.run | T2/T5 | candidate: none-known | none |
| mcp:action/wb_entity_list.run | T2/T5 | candidate: none-known | none |
| mcp:action/wb_entity_select.clear | T3/T5 | candidate: none-known | [wb_entity_select.clear](../tools/wb_entity_select.md) drive |
| mcp:action/wb_entity_select.deselect | T3/T5 | candidate: none-known | [wb_entity_select.deselect](../tools/wb_entity_select.md) drive |
| mcp:action/wb_entity_select.getSelected | T3/T5 | candidate: none-known | [wb_entity_select.getSelected](../tools/wb_entity_select.md) drive |
| mcp:action/wb_entity_select.select | T3/T5 | candidate: none-known | [wb_entity_select.select](../tools/wb_entity_select.md) drive |
| mcp:action/wb_generator.attach | T2/T5 | candidate: none-known | none |

79 more: wb_census find with module=WorldEditor kind=mcp-action.

### mcp-tool (29)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| mcp:tool/scenario_create | T2/T5 | candidate: none-known | none |
| mcp:tool/terrain_navmesh_status | T2/T5 | candidate: none-known | none |
| mcp:tool/wb_anim_debug | T2/T2 | candidate: none-known | none |
| mcp:tool/wb_clipboard | T2/T2 | candidate: none-known | none |
| mcp:tool/wb_component | T2/T2 | candidate: none-known | none |
| mcp:tool/wb_connect | T2/T5 | candidate: none-known | none |
| mcp:tool/wb_entity | T2/T2 | candidate: none-known | none |
| mcp:tool/wb_entity_create | T2/T5 | candidate: none-known | none |
| mcp:tool/wb_entity_delete | T2/T5 | candidate: none-known | none |
| mcp:tool/wb_entity_duplicate | T2/T5 | candidate: none-known | none |
| mcp:tool/wb_entity_inspect | T2/T5 | candidate: none-known | none |
| mcp:tool/wb_entity_list | T2/T5 | candidate: none-known | none |
| mcp:tool/wb_entity_select | T2/T2 | candidate: none-known | none |
| mcp:tool/wb_generator | T2/T2 | candidate: none-known | none |
| mcp:tool/wb_layers | T2/T2 | candidate: none-known | none |
| mcp:tool/wb_menu | T2/T2 | candidate: none-known | none |
| mcp:tool/wb_module | T2/T2 | candidate: none-known | none |
| mcp:tool/wb_navmesh | T2/T2 | candidate: none-known | none |
| mcp:tool/wb_open_resource | T2/T5 | candidate: none-known | none |
| mcp:tool/wb_particle | T2/T2 | candidate: none-known | none |
| mcp:tool/wb_play | T2/T5 | candidate: none-known | none |
| mcp:tool/wb_save | T2/T5 | candidate: none-known | none |
| mcp:tool/wb_shape | T2/T2 | candidate: none-known | none |
| mcp:tool/wb_state | T2/T5 | candidate: none-known | none |
| mcp:tool/wb_stop | T2/T5 | candidate: none-known | none |
| mcp:tool/wb_terrain | T2/T2 | candidate: none-known | none |
| mcp:tool/wb_undo_redo | T2/T2 | candidate: none-known | none |
| mcp:tool/wb_view | T2/T2 | candidate: none-known | none |
| mcp:tool/wb_world_tools | T2/T2 | candidate: none-known | none |

### menu (36)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:WorldEditor/menu/Copy view link | T0/T3 | candidate: execute-action, net-api-handler | none |
| ui:WorldEditor/menu/Create new world | T0/T3 | candidate: file-format, net-api-handler | none |
| ui:WorldEditor/menu/Edit | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:WorldEditor/menu/Entities | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:WorldEditor/menu/Entities/Add Child Prefab | T2/T3 | candidate: gui-automation | none |
| ui:WorldEditor/menu/Entities/Delete | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/menu/Entities/Replace with Prefab | T2/T3 | candidate: gui-automation | none |
| ui:WorldEditor/menu/File | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:WorldEditor/menu/Force Save All | T0/T2 | candidate: cli, execute-action | none |
| ui:WorldEditor/menu/Game | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:WorldEditor/menu/Game/Play Game Options | T2/T3 | candidate: gui-automation | none |
| ui:WorldEditor/menu/Game/Play Game Options/World Systems Config | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/menu/Help | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:WorldEditor/menu/Play Game | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/menu/Play options | T0/T3 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/menu/Plugins | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:WorldEditor/menu/Plugins/BIKI | T2/T3 | candidate: gui-automation | none |
| ui:WorldEditor/menu/Plugins/Building Destruction | T2/T3 | candidate: gui-automation | none |
| ui:WorldEditor/menu/Plugins/Entity checks | T2/T3 | candidate: gui-automation | none |
| ui:WorldEditor/menu/Plugins/Import%2FExport | T2/T3 | candidate: gui-automation | none |
| ui:WorldEditor/menu/Plugins/In-game Editor | T2/T3 | candidate: gui-automation | none |
| ui:WorldEditor/menu/Plugins/Mass Processing | T2/T3 | candidate: gui-automation | none |
| ui:WorldEditor/menu/Plugins/Prefab Structure | T2/T3 | candidate: gui-automation | none |
| ui:WorldEditor/menu/Plugins/Settings | T2/T3 | candidate: gui-automation | none |
| ui:WorldEditor/menu/Plugins/Terrain | T2/T3 | candidate: gui-automation | none |
| ui:WorldEditor/menu/Plugins/Tools | T2/T3 | candidate: gui-automation | none |
| ui:WorldEditor/menu/Plugins/Update | T2/T3 | candidate: gui-automation | none |
| ui:WorldEditor/menu/Plugins/Update/1.0.0 to 1.1.0 | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/menu/Plugins/World Setup | T2/T3 | candidate: gui-automation | none |
| ui:WorldEditor/menu/Reload game scripts | T0/T3 | candidate: builtin-net-handler, execute-action | none |
| ui:WorldEditor/menu/Save world as | T0/T3 | candidate: file-format, gui-automation | none |
| ui:WorldEditor/menu/Tools | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:WorldEditor/menu/View | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:WorldEditor/menu/View/Transformation Gizmo | T2/T3 | candidate: gui-automation | none |
| ui:WorldEditor/menu/Window | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:WorldEditor/menu/Window/Layout | T2/T3 | candidate: gui-automation | none |

### menu-item (187)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:WorldEditor/menu-item/Edit/Copy | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/menu-item/Edit/Cut | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/menu-item/Edit/Duplicate | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/menu-item/Edit/Edit Selected Prefab | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/menu-item/Edit/New Camera Keyframe | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/menu-item/Edit/Open Material under Cursor | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/menu-item/Edit/Paste | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/menu-item/Edit/Paste on Same Position | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/menu-item/Edit/Redo | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/menu-item/Edit/Undo | T3/T5 | candidate: execute-action, gui-automation | [wb_menu.run](../tools/wb_menu.md) drive |
| ui:WorldEditor/menu-item/Entities/@QWidgetAction.1 | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/menu-item/Entities/@QWidgetAction.2 | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/menu-item/Entities/@QWidgetAction.3 | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/menu-item/Entities/Add Child Prefab/To Prefab | T5/T5 | net-api-handler | [wb_prefabs.addMembers](../tools/wb_prefabs.md) drive |
| ui:WorldEditor/menu-item/Entities/Add Child Prefab/To World | T5/T5 | net-api-handler | [wb_entity.create](../tools/wb_entity.md) drive |
| ui:WorldEditor/menu-item/Entities/Apply Changes to Prefab | T3/T2 | net-api-handler | [wb_prefabs.save](../tools/wb_prefabs.md) drive |
| ui:WorldEditor/menu-item/Entities/Break Prefab Instance | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/menu-item/Entities/Copy Name | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/menu-item/Entities/Create Prefab Instance | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/menu-item/Entities/Delete/From Prefab Shift+Delete | T3/T2 | candidate: execute-action, gui-automation | [wb_prefabs.removeMembers](../tools/wb_prefabs.md) drive |
| ui:WorldEditor/menu-item/Entities/Delete/From World Delete | T3/T2 | net-api-handler | [wb_entity.delete](../tools/wb_entity.md) drive |
| ui:WorldEditor/menu-item/Entities/Focus Selection | T5/T5 | net-api-handler | [wb_menu.run](../tools/wb_menu.md) drive, [wb_view.focus](../tools/wb_view.md) drive |
| ui:WorldEditor/menu-item/Entities/Hide All Except Selected | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/menu-item/Entities/Hide%2FShow | T5/T5 | net-api-handler | [wb_view.setVisible](../tools/wb_view.md) drive |
| ui:WorldEditor/menu-item/Entities/Jump to Script Definition | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/menu-item/Entities/Locate Nested Prefab | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/menu-item/Entities/Locate Prefab | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/menu-item/Entities/Locate Prefab in Library | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/menu-item/Entities/Open Mesh in Material Editor | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/menu-item/Entities/Open Nested Prefab | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/menu-item/Entities/Open Prefab | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/menu-item/Entities/Place Using Physics | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/menu-item/Entities/Remove from Parent | T5/T5 | net-api-handler | [wb_entity.unparent](../tools/wb_entity.md) drive |
| ui:WorldEditor/menu-item/Entities/Rename | T5/T5 | net-api-handler | [wb_entity.rename](../tools/wb_entity.md) drive |
| ui:WorldEditor/menu-item/Entities/Replace with Prefab/In Prefab | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/menu-item/Entities/Replace with Prefab/In World | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/menu-item/Entities/Select Children | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/menu-item/Entities/Select Layer | T5/T5 | execute-action | [wb_menu.run](../tools/wb_menu.md) drive |
| ui:WorldEditor/menu-item/Entities/Select Parent | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/menu-item/Entities/Select Prefab Instance Members | T2/T5 | candidate: execute-action, gui-automation | none |

147 more: wb_census find with module=WorldEditor kind=menu-item.

### method (760)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| api:BakeMlodTool.OnActivate/0 | T2/T5 | candidate: net-api-handler | none |
| api:BuildShoreMapWEPlugin.Run/0 | T2/T5 | candidate: net-api-handler | none |
| api:CameraOrientationTool.Configure/0 | T2/T5 | candidate: net-api-handler | none |
| api:CameraOrientationTool.Run/0 | T2/T5 | candidate: net-api-handler | none |
| api:DedicatedServerPluginCLI.GetCLI/2 | T2/T5 | candidate: net-api-handler | none |
| api:DedicatedServerPluginCLI_Config.GetCLI/2 | T2/T5 | candidate: net-api-handler | none |
| api:DedicatedServerPluginCLI_Server.GetCLI/2 | T2/T5 | candidate: net-api-handler | none |
| api:EditorPlugin.ButtonClose/0 | T2/T5 | candidate: net-api-handler | none |
| api:EditorPlugin.Configure/0 | T2/T5 | candidate: net-api-handler | none |
| api:EditorPlugin.OnGameModeStarted/5 | T2/T5 | candidate: net-api-handler | none |
| api:EditorPlugin.RunCommandline/0 | T2/T2 | candidate: net-api-handler | none |
| api:EditorPlugin.Unpause/0 | T2/T5 | candidate: net-api-handler | none |
| api:EntityOrientationTool.Configure/0 | T2/T5 | candidate: net-api-handler | none |
| api:EntityOrientationTool.Run/0 | T2/T5 | candidate: net-api-handler | none |
| api:EntityRelativePlugin.Configure/0 | T2/T5 | candidate: net-api-handler | none |
| api:EntityRelativePlugin.Run/0 | T2/T5 | candidate: net-api-handler | none |
| api:GameModeSetupConfig.GameModeSetupConfig/0 | T2/T5 | candidate: net-api-handler | none |
| api:GameModeSetupConfig.GenerateMissionHeader/2 | T2/T5 | candidate: net-api-handler | none |
| api:GameModeSetupConfig.GenerateWorld/1 | T2/T5 | candidate: net-api-handler | none |
| api:GameModeSetupConfig.GetWorldEntityTypes/0 | T2/T5 | candidate: net-api-handler | none |
| api:GameModeSetupConfig.Init/0 | T2/T5 | candidate: net-api-handler | none |
| api:GameModeSetupConfig.ValidateMissionHeader/1 | T2/T5 | candidate: net-api-handler | none |
| api:GameModeSetupConfig.ValidateWorld/2 | T2/T5 | candidate: net-api-handler | none |
| api:GameModeSetupConfigEntry.CreateEntity/5 | T2/T5 | candidate: net-api-handler | none |
| api:GenerateFlowMapsWEPlugin.Run/0 | T2/T5 | candidate: net-api-handler | none |
| api:MeasureTool.Deinit/0 | T2/T5 | candidate: net-api-handler | none |
| api:MeasureTool.Init/0 | T2/T5 | candidate: net-api-handler | none |
| api:MeasureTool.OnActivate/0 | T2/T5 | candidate: net-api-handler | none |
| api:MeasureTool.OnAfterLoadWorld/0 | T2/T5 | candidate: net-api-handler | none |
| api:MeasureTool.OnBeforeUnloadWorld/0 | T2/T5 | candidate: net-api-handler | none |
| api:MeasureTool.OnDeActivate/0 | T2/T5 | candidate: net-api-handler | none |
| api:MeasureTool.OnKeyPressEvent/2 | T2/T5 | candidate: net-api-handler | none |
| api:MeasureTool.OnMouseMoveEvent/2 | T2/T5 | candidate: net-api-handler | none |
| api:MeasureTool.OnMousePressEvent/3 | T2/T5 | candidate: net-api-handler | none |
| api:PeerPlugin.Configure/0 | T2/T5 | candidate: net-api-handler | none |
| api:PeerPlugin.DelayedStart/1 | T2/T5 | candidate: net-api-handler | none |
| api:PeerPlugin.End/0 | T2/T5 | candidate: net-api-handler | none |
| api:PeerPlugin.GetAddonsCLI/0 | T2/T5 | candidate: net-api-handler | none |
| api:PeerPlugin.GetAddonsDirCLI/0 | T2/T5 | candidate: net-api-handler | none |
| api:PeerPlugin.OkButton/0 | T2/T5 | candidate: net-api-handler | none |

720 more: wb_census find with module=WorldEditor kind=method.

### module (1)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:WorldEditor/module/WorldEditor | T1/T5 | candidate: builtin-net-handler, net-api-handler | none |

### net-field (21)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| net:handler/ExportSurfaceMasks#req:exportDirectory | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/ExportSurfaceMasks#req:terrainIndex | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/ExportSurfaceMasks#resp:success | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/ExportTerrain#req:area | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/ExportTerrain#req:count | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/ExportTerrain#req:path | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/ExportTerrain#req:worldPath | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/ExportTerrain#resp:Output | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/GetSelectedEntities#resp:entities | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/GetSurfaceMaterials#req:terrainIndex | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/GetSurfaceMaterials#resp:materials | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/GetTerrainInfo#req:terrainIndex | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/GetTerrainInfo#resp:resolutionX | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/GetTerrainInfo#resp:resolutionY | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/GetTerrainInfo#resp:tilesX | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/GetTerrainInfo#resp:tilesY | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/GetTerrainInfo#resp:unitScale | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/GetTileHeightmap#req:terrainIndex | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/GetTileHeightmap#req:tileX | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/GetTileHeightmap#req:tileY | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/GetTileHeightmap#resp:heightMap | T2/T2 | candidate: builtin-net-handler | none |

### net-handler (6)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| net:handler/ExportSurfaceMasks | T3/T5 | candidate: builtin-net-handler | [wb_terrain_edit.exportMasks](../tools/wb_terrain_edit.md) drive |
| net:handler/ExportTerrain | T2/T5 | candidate: builtin-net-handler | [wb_bi.describe](../tools/wb_bi.md) read, [wb_bi.list](../tools/wb_bi.md) read |
| net:handler/GetSelectedEntities | T2/T5 | candidate: builtin-net-handler | none |
| net:handler/GetSurfaceMaterials | T3/T5 | candidate: builtin-net-handler | [wb_bi.call](../tools/wb_bi.md) drive |
| net:handler/GetTerrainInfo | T3/T5 | candidate: builtin-net-handler | [wb_bi.call](../tools/wb_bi.md) drive |
| net:handler/GetTileHeightmap | T3/T5 | candidate: builtin-net-handler | [wb_bi.call](../tools/wb_bi.md) drive |

### option (155)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| setting:World Editor/EntitySelectFilter | T2/T5 | candidate: file-format, gui-automation | none |
| setting:World Editor/GizmoTransformPoint | T2/T5 | candidate: file-format, gui-automation | none |
| setting:World Editor/KeepInGameChanges | T2/T5 | candidate: file-format, gui-automation | none |
| setting:World Editor/PermanentVisualizers | T2/T5 | candidate: file-format, gui-automation | none |
| setting:World Editor/PlayFromCameraPos | T2/T5 | candidate: file-format, gui-automation | none |
| setting:World Editor/PlayInFullscreen | T2/T5 | candidate: file-format, gui-automation | none |
| setting:World Editor/PlayWithoutDisabledLayers | T2/T5 | candidate: file-format, gui-automation | none |
| setting:World Editor/SaveChangesBeforePlayMode | T2/T5 | candidate: file-format, gui-automation | none |
| setting:World Editor/ScriptDebugMode | T2/T5 | candidate: file-format, gui-automation | none |
| setting:World Editor/SelectParentEntities | T2/T5 | candidate: file-format, gui-automation | none |
| setting:World Editor/ShowWorldBounds | T2/T5 | candidate: file-format, gui-automation | none |
| setting:World Editor/TranslationGizmoMode | T2/T5 | candidate: file-format, gui-automation | none |
| setting:World Editor/UseGameCameraPosAtReturn | T2/T5 | candidate: file-format, gui-automation | none |
| ui:WorldEditor/option/Coords Tool/Coordinates/Map Coordinates | T2/T5 | candidate: file-format, gui-automation | none |
| ui:WorldEditor/option/Coords Tool/Coordinates/Position | T2/T5 | candidate: file-format, gui-automation | none |
| ui:WorldEditor/option/Coords Tool/Coordinates/Rotation | T2/T5 | candidate: file-format, gui-automation | none |
| ui:WorldEditor/option/Coords Tool/Data/Entries | T2/T5 | candidate: file-format, gui-automation | none |
| ui:WorldEditor/option/Coords Tool/Data/Use Full Link | T2/T5 | candidate: file-format, gui-automation | none |
| ui:WorldEditor/option/Coords Tool/Use Web Prefix | T1/T5 | candidate: file-format, gui-automation | none |
| ui:WorldEditor/option/Ground Manipulation Tool/Keep elevation of all | T2/T5 | candidate: file-format, gui-automation | none |
| ui:WorldEditor/option/Ground Manipulation Tool/Negative elevation | T2/T5 | candidate: file-format, gui-automation | none |
| ui:WorldEditor/option/Ground Manipulation Tool/Place using physics | T1/T5 | candidate: file-format, gui-automation | none |
| ui:WorldEditor/option/Ground Manipulation Tool/Rotate separately | T2/T5 | candidate: file-format, gui-automation | none |
| ui:WorldEditor/option/Ground Manipulation Tool/Rotation snapping | T2/T5 | candidate: file-format, gui-automation | none |
| ui:WorldEditor/option/Ground Manipulation Tool/Snap horizontally | T2/T5 | candidate: file-format, gui-automation | none |
| ui:WorldEditor/option/Ground Manipulation Tool/Snap horizontally/X | T2/T5 | candidate: file-format, gui-automation | none |
| ui:WorldEditor/option/Ground Manipulation Tool/Snap horizontally/Z | T2/T5 | candidate: file-format, gui-automation | none |
| ui:WorldEditor/option/Ground Manipulation Tool/Snap rotation | T2/T5 | candidate: file-format, gui-automation | none |
| ui:WorldEditor/option/Ground Manipulation Tool/Snap rotation/Snap rotation | T2/T5 | candidate: file-format, gui-automation | none |
| ui:WorldEditor/option/Ground Manipulation Tool/Snap separately | T2/T5 | candidate: file-format, gui-automation | none |
| ui:WorldEditor/option/Ground Manipulation Tool/Snap to ground | T1/T5 | candidate: file-format, gui-automation | none |
| ui:WorldEditor/option/Ground Manipulation Tool/Snap vertically | T2/T5 | candidate: file-format, gui-automation | none |
| ui:WorldEditor/option/Ground Manipulation Tool/Snap vertically/Y | T2/T5 | candidate: file-format, gui-automation | none |
| ui:WorldEditor/option/Ground Manipulation Tool/Transform children | T2/T5 | candidate: file-format, gui-automation | none |
| ui:WorldEditor/option/Ground Manipulation Tool/What to drag | T2/T5 | candidate: file-format, gui-automation | none |
| ui:WorldEditor/option/Ground Manipulation Tool/Where to drop | T2/T5 | candidate: file-format, gui-automation | none |
| ui:WorldEditor/option/Ground Manipulation Tool/X | T2/T5 | candidate: file-format, gui-automation | none |
| ui:WorldEditor/option/Ground Manipulation Tool/Y | T2/T5 | candidate: file-format, gui-automation | none |
| ui:WorldEditor/option/Ground Manipulation Tool/Z | T2/T5 | candidate: file-format, gui-automation | none |
| ui:WorldEditor/option/Object Brush Tool/Objects Config/Align To Normal | T1/T5 | candidate: file-format, gui-automation | none |

115 more: wb_census find with module=WorldEditor kind=option.

### panel (39)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:WorldEditor/panel/#createDockContents | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:WorldEditor/panel/#currentToolDockContents | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:WorldEditor/panel/#entityPropDockContents | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/panel/#hierarchyDockContents | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:WorldEditor/panel/#logDockContents | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:WorldEditor/panel/#moveByOffsetGroup | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:WorldEditor/panel/#pointToPointSnapping | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:WorldEditor/panel/#qt_tabwidget_tabbar | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/panel/#resourceBrowserDockContents | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:WorldEditor/panel/#statusBar | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/panel/#templateLibraryDockContents | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:WorldEditor/panel/@QMainWindowTabBar.1 | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/panel/@QMainWindowTabBar.2 | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/panel/@QMainWindowTabBar.3 | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/panel/Cinematic widget | T0/T3 | candidate: gui-automation | none |
| ui:WorldEditor/panel/Create | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/panel/Create panel | T0/T3 | candidate: net-api-handler | none |
| ui:WorldEditor/panel/Drag-and-drop into viewport | T0/T3 | candidate: net-api-handler | none |
| ui:WorldEditor/panel/Edit scope selector | T0/T3 | candidate: file-format, gui-automation | none |
| ui:WorldEditor/panel/Hierarchy | T2/T3 | candidate: gui-automation | none |
| ui:WorldEditor/panel/Hierarchy panel | T0/T3 | candidate: gui-automation, net-api-handler | none |
| ui:WorldEditor/panel/Layers and folders (Hierarchy) | T0/T3 | candidate: file-format, net-api-handler | none |
| ui:WorldEditor/panel/Log Console | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/panel/Log Console panel | T0/T3 | candidate: file-format | none |
| ui:WorldEditor/panel/Object Properties | T2/T3 | candidate: gui-automation | none |
| ui:WorldEditor/panel/Object Properties panel | T0/T3 | candidate: gui-automation, net-api-handler | none |
| ui:WorldEditor/panel/Prefab Library | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/panel/Prefab Library panel | T0/T3 | candidate: file-format, net-api-handler | none |
| ui:WorldEditor/panel/Resource Browser | T2/T3 | candidate: gui-automation | none |
| ui:WorldEditor/panel/Resource Browser panel | T0/T3 | candidate: gui-automation, net-api-handler | none |
| ui:WorldEditor/panel/Tool Properties | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/panel/Tool Properties panel | T0/T3 | candidate: gui-automation | none |
| ui:WorldEditor/panel/Viewport | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/panel/Viewport layout presets | T0/T3 | candidate: file-format, gui-automation | none |
| ui:WorldEditor/panel/Viewport navigation | T0/T3 | candidate: net-api-handler | none |
| ui:WorldEditor/panel/Viewport render settings | T0/T3 | candidate: file-format, gui-automation | none |
| ui:WorldEditor/panel/Weather Editor | T0/T3 | candidate: gui-automation, net-api-handler | none |
| ui:WorldEditor/panel/currentToolDock/currentToolDockContents/@EntityMoveToolPanel.1 | T2/T3 | candidate: gui-automation | none |
| ui:WorldEditor/panel/currentToolDock/currentToolDockContents/@TerrainEditPanel.1 | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |

### plugin (109)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| plugin:Autotest | T0/T5 | candidate: execute-action, plugin-run | none |
| plugin:BuildShoreMapWEPlugin | T2/T2 | candidate: plugin-run | none |
| plugin:CameraOrientationTool | T2/T5 | candidate: plugin-run | [wb_plugin.run](../tools/wb_plugin.md) drive |
| plugin:EditorPlugin | T2/T5 | candidate: plugin-run | none |
| plugin:EntityOrientationTool | T2/T5 | candidate: plugin-run | none |
| plugin:EntityRelativePlugin | T2/T5 | candidate: plugin-run | none |
| plugin:GenerateFlowMapsWEPlugin | T2/T2 | candidate: plugin-run | none |
| plugin:PeerPlugin | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_AddPrefabToSelectedEntitiesPlugin | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_CreateEditablePrefabsPlugin | T2/T2 | candidate: plugin-run | none |
| plugin:SCR_DamageAreaShapesPlugin | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_DedicatedServerPlugin | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_EntityFlagsManagerPlugin | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_EntitySpawnerPlugin | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_ExportGeoDataPlugin | T2/T2 | candidate: plugin-run | none |
| plugin:SCR_FPSDiagnosticPlugin | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_FloatersFinderPlugin | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_GameModeSetupPlugin | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_MarkShapesEditorOnlyPlugin | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_ObjectImportPlugin | T2/T2 | candidate: plugin-run | none |
| plugin:SCR_PrefabEditingPlugin | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_PrefabStructureCreationPlugin | T2/T2 | candidate: plugin-run | none |
| plugin:SCR_PrefabStructureFillingPlugin | T2/T2 | candidate: plugin-run | none |
| plugin:SCR_ProjectileWindageDataGeneratorPlugin | T2/T2 | candidate: plugin-run | none |
| plugin:SCR_RuinPrefabAssignerPlugin | T2/T2 | candidate: plugin-run | none |
| plugin:SCR_RuinPrefabCreatorPlugin | T2/T2 | candidate: plugin-run | none |
| plugin:SCR_ScenarioFrameworkConversionPlugin_Phase1 | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_ScenarioFrameworkConversionPlugin_Phase2 | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_SnapAndOrientToTerrainPlugin | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_SocketSpawnerPluginWE | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_TerrainEdgesFinderPlugin | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_TerrainEntityVariantReplacementPlugin | T2/T2 | candidate: plugin-run | none |
| plugin:SCR_TerrainSlopeViewerPlugin | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_VerifyItemsPlugin | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_VerifySlotEntitiesPlugin | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_WorldEntitiesStatisticsPlugin | T2/T2 | candidate: plugin-run | none |
| plugin:SCR_WorldSetupPlugin_Entities | T2/T2 | candidate: plugin-run | none |
| plugin:SCR_WorldSetupPlugin_GenericWorldEntity | T2/T2 | candidate: plugin-run | none |
| plugin:SCR_WorldWindowDataDropPlugin | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_WrapEntitiesPlugin | T2/T5 | candidate: plugin-run | none |

69 more: wb_census find with module=WorldEditor kind=plugin.

### plugin-button (50)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| plugin:EditorPlugin#button:ButtonClose | T2/T5 | candidate: plugin-run | none |
| plugin:PeerPlugin#button:OkButton | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_CreateEditablePrefabsPlugin#button:ButtonClose | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_DedicatedServerPlugin#button:ButtonClients | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_DedicatedServerPlugin#button:ButtonClose | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_DedicatedServerPlugin#button:ButtonRun | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_EntityFlagsManagerPlugin#button:BtnCancel | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_EntityFlagsManagerPlugin#button:BtnOK | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_EntityReplacerTool#button:ReplaceFromAllEntities | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_EntityReplacerTool#button:ReplaceFromSelectedEntities | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_EntitySpawnerPlugin#button:ButtonCancel | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_EntitySpawnerPlugin#button:ButtonOK | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_ExportGeoDataPlugin#button:ButtonCancel | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_ExportGeoDataPlugin#button:ButtonExport | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_FPSDiagnosticPlugin#button:ButtonClose | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_FPSDiagnosticPlugin#button:ButtonDiagnose | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_FloatersFinderPlugin#button:ButtonOK | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_GameModeSetupPlugin#button:ButtonCancel | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_GameModeSetupPlugin#button:ButtonNext | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_ImportShapefilePlugin#button:ButtonCancel | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_ImportShapefilePlugin#button:ButtonProcess | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_MarkShapesEditorOnlyPlugin#button:ButtonCancel | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_MarkShapesEditorOnlyPlugin#button:ButtonOK | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_NormalAlignedFloatersFinderPlugin#button:ButtonCancel | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_NormalAlignedFloatersFinderPlugin#button:ButtonOK | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_ObjectBrushTool#button:DeleteEntities | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_ObjectImportPlugin#button:ButtonCancel | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_ObjectImportPlugin#button:ButtonImport | T2/T2 | candidate: plugin-run | none |
| plugin:SCR_PrefabEditingPlugin#button:ButtonClose | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_PrefabStructureCreationPlugin#button:ButtonClose | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_PrefabStructureCreationPlugin#button:ButtonOK | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_ProjectileWindageDataGeneratorPlugin#button:ButtonClose | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_ProjectileWindageDataGeneratorPlugin#button:ButtonRun | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_SocketSpawnerPluginWE#button:Close | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_SocketSpawnerPluginWE#button:Execute | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_TerrainEdgesFinderPlugin#button:ButtonCancel | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_TerrainEdgesFinderPlugin#button:ButtonProcess | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_TerrainEntityVariantReplacementPlugin#button:ButtonCancel | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_TerrainEntityVariantReplacementPlugin#button:ButtonOK | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_TerrainSlopeViewerPlugin#button:ButtonCancel | T2/T5 | candidate: plugin-run | none |

10 more: wb_census find with module=WorldEditor kind=plugin-button.

### plugin-cli-arg (4)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| plugin:SCR_DedicatedServerPlugin#cli:-addonsdir | T2/T5 | candidate: cli | none |
| plugin:SCR_TerrainEntityVariantReplacementPlugin#cli:-tevrconfig | T2/T5 | candidate: cli | none |
| plugin:SCR_TerrainEntityVariantReplacementPlugin#cli:-tevrvariant | T2/T5 | candidate: cli | none |
| plugin:SCR_TerrainEntityVariantReplacementPlugin#cli:-tevrworld | T2/T5 | candidate: cli | none |

### plugin-setting (205)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| plugin:EditorPlugin#attr:m_bStartOnWorldEditorCamera | T2/T4 | candidate: plugin-run | none |
| plugin:EditorPlugin#attr:m_bStartUnpaused | T2/T4 | candidate: plugin-run | none |
| plugin:PeerPlugin#attr:Executable | T2/T4 | candidate: plugin-run | none |
| plugin:PeerPlugin#attr:PeersWindows | T2/T4 | candidate: plugin-run | none |
| plugin:PeerPlugin#attr:launchDelay | T2/T4 | candidate: plugin-run | none |
| plugin:SCR_CreateEditablePrefabsPlugin#attr:m_bOnlyUpdate | T2/T4 | candidate: plugin-run | none |
| plugin:SCR_CreateEditablePrefabsPlugin#attr:m_sConfig | T2/T4 | candidate: plugin-run | none |
| plugin:SCR_DedicatedServerPlugin#attr:m_Config | T2/T4 | candidate: plugin-run | none |
| plugin:SCR_DedicatedServerPlugin#attr:m_aPeersConfig | T2/T4 | candidate: plugin-run | none |
| plugin:SCR_DedicatedServerPlugin#attr:m_bNoThrow | T2/T4 | candidate: plugin-run | none |
| plugin:SCR_DedicatedServerPlugin#attr:m_bRunPeers | T2/T4 | candidate: plugin-run | none |
| plugin:SCR_DedicatedServerPlugin#attr:m_iBackendEnv | T2/T4 | candidate: plugin-run | none |
| plugin:SCR_DedicatedServerPlugin#attr:m_iLogBackend | T2/T4 | candidate: plugin-run | none |
| plugin:SCR_DedicatedServerPlugin#attr:m_iLogLevel | T2/T4 | candidate: plugin-run | none |
| plugin:SCR_DedicatedServerPlugin#attr:m_iMaxFPS | T2/T4 | candidate: plugin-run | none |
| plugin:SCR_DedicatedServerPlugin#attr:m_sExecutable | T2/T4 | candidate: plugin-run | none |
| plugin:SCR_DedicatedServerPlugin#attr:m_sParams | T2/T4 | candidate: plugin-run | none |
| plugin:SCR_DedicatedServerPlugin#attr:m_sPeerExecutable | T2/T4 | candidate: plugin-run | none |
| plugin:SCR_DedicatedServerPlugin#attr:m_sProfile | T2/T4 | candidate: plugin-run | none |
| plugin:SCR_EntityFlagsManagerPlugin#attr:m_bForceCleaning | T2/T4 | candidate: plugin-run | none |
| plugin:SCR_EntityFlagsManagerPlugin#attr:m_bProcessBuildings | T2/T4 | candidate: plugin-run | none |
| plugin:SCR_EntityFlagsManagerPlugin#attr:m_bProcessBushes | T2/T4 | candidate: plugin-run | none |
| plugin:SCR_EntityFlagsManagerPlugin#attr:m_bProcessEverythingSelected | T2/T4 | candidate: plugin-run | none |
| plugin:SCR_EntityFlagsManagerPlugin#attr:m_bProcessRocks | T2/T4 | candidate: plugin-run | none |
| plugin:SCR_EntityFlagsManagerPlugin#attr:m_bProcessTrees | T2/T4 | candidate: plugin-run | none |
| plugin:SCR_EntityFlagsManagerPlugin#attr:m_bResetDisabledFlag | T2/T4 | candidate: plugin-run | none |
| plugin:SCR_EntityFlagsManagerPlugin#attr:m_bResetEditorOnlyFlag | T2/T4 | candidate: plugin-run | none |
| plugin:SCR_EntityFlagsManagerPlugin#attr:m_bResetFeatureFlag | T2/T4 | candidate: plugin-run | none |
| plugin:SCR_EntityFlagsManagerPlugin#attr:m_bResetNoLinkFlag | T2/T4 | candidate: plugin-run | none |
| plugin:SCR_EntityFlagsManagerPlugin#attr:m_bResetOnFilteredNavmeshFlag | T2/T4 | candidate: plugin-run | none |
| plugin:SCR_EntityFlagsManagerPlugin#attr:m_bResetProxyFlag | T2/T4 | candidate: plugin-run | none |
| plugin:SCR_EntityFlagsManagerPlugin#attr:m_bResetRelativeYFlag | T2/T4 | candidate: plugin-run | none |
| plugin:SCR_EntityFlagsManagerPlugin#attr:m_bResetStaticFlag | T2/T4 | candidate: plugin-run | none |
| plugin:SCR_EntityFlagsManagerPlugin#attr:m_bResetTraceableFlag | T2/T4 | candidate: plugin-run | none |
| plugin:SCR_EntityFlagsManagerPlugin#attr:m_bResetVisibleFlag | T2/T4 | candidate: plugin-run | none |
| plugin:SCR_EntityFlagsManagerPlugin#attr:m_bUpdateChildEntities | T2/T4 | candidate: plugin-run | none |
| plugin:SCR_EntityReplacerTool#attr:m_aReplaceWith | T2/T4 | candidate: plugin-run | none |
| plugin:SCR_EntityReplacerTool#attr:m_aToReplace | T2/T4 | candidate: plugin-run | none |
| plugin:SCR_EntityReplacerTool#attr:m_bActiveLayerOnly | T2/T4 | candidate: plugin-run | none |
| plugin:SCR_EntityReplacerTool#attr:m_bReplaceInOrder | T2/T4 | candidate: plugin-run | none |

165 more: wb_census find with module=WorldEditor kind=plugin-setting.

### property (7)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:WorldEditor/property/Object Properties/entityPropGrid/Actions | T2/T2 | candidate: net-api-handler | none |
| ui:WorldEditor/property/Object Properties/entityPropGrid/Angles | T2/T2 | candidate: net-api-handler | none |
| ui:WorldEditor/property/Object Properties/entityPropGrid/Coords | T2/T2 | candidate: net-api-handler | none |
| ui:WorldEditor/property/Object Properties/entityPropGrid/Editor | T2/T2 | candidate: net-api-handler | none |
| ui:WorldEditor/property/Object Properties/entityPropGrid/Inputs | T2/T2 | candidate: net-api-handler | none |
| ui:WorldEditor/property/Object Properties/entityPropGrid/Scale | T2/T2 | candidate: net-api-handler | none |
| ui:WorldEditor/property/Object Properties/entityPropGrid/Script | T2/T2 | candidate: net-api-handler | none |

### property-group (44)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:WorldEditor/property-group/#entityPropGrid | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:WorldEditor/property-group/Change ancestor | T0/T3 | candidate: file-format, net-api-handler | none |
| ui:WorldEditor/property-group/Clear a property | T0/T3 | candidate: file-format, net-api-handler | none |
| ui:WorldEditor/property-group/Coords Tool/Coordinates | T2/T3 | candidate: gui-automation | none |
| ui:WorldEditor/property-group/Coords Tool/Data | T2/T3 | candidate: gui-automation | none |
| ui:WorldEditor/property-group/Entity flags | T0/T3 | candidate: file-format, net-api-handler | none |
| ui:WorldEditor/property-group/Entity identity | T0/T3 | candidate: net-api-handler | none |
| ui:WorldEditor/property-group/In-memory container edits | T0/T3 | candidate: gui-automation | none |
| ui:WorldEditor/property-group/List properties of an entity%2Fcomponent | T0/T3 | candidate: net-api-handler | none |
| ui:WorldEditor/property-group/Native-type array property | T0/T3 | candidate: file-format, net-api-handler | none |
| ui:WorldEditor/property-group/Nested object property | T0/T3 | candidate: file-format, net-api-handler | none |
| ui:WorldEditor/property-group/Object Brush/Object Brush | T2/T3 | candidate: gui-automation | none |
| ui:WorldEditor/property-group/Object Brush/Obstacles | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/property-group/Object Properties/entityPropGrid/Counter | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/property-group/Object Properties/entityPropGrid/Flags | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/property-group/Object Properties/entityPropGrid/General | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/property-group/Object Properties/entityPropGrid/Input | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/property-group/Object Properties/entityPropGrid/OnActivate | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/property-group/Object Properties/entityPropGrid/Transformation | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/property-group/Object-array property | T0/T3 | candidate: file-format, net-api-handler | none |
| ui:WorldEditor/property-group/Override detection | T0/T3 | candidate: net-api-handler | none |
| ui:WorldEditor/property-group/Parallel Shape Tool/Debug | T2/T3 | candidate: gui-automation | none |
| ui:WorldEditor/property-group/Parallel Shape Tool/Margins | T2/T3 | candidate: gui-automation | none |
| ui:WorldEditor/property-group/Parallel Shape Tool/Shape Creation | T2/T3 | candidate: gui-automation | none |
| ui:WorldEditor/property-group/Prefab Library/@PropertyGridBC.1 | T2/T3 | candidate: gui-automation | none |
| ui:WorldEditor/property-group/Prefab Management Tool/Children | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/property-group/Prefab Management Tool/Clone | T2/T3 | candidate: gui-automation | none |
| ui:WorldEditor/property-group/Prefab Management Tool/General | T2/T3 | candidate: gui-automation | none |
| ui:WorldEditor/property-group/Prefab Management Tool/Suffixes | T2/T3 | candidate: gui-automation | none |
| ui:WorldEditor/property-group/Prefab ancestor of an instance | T0/T3 | candidate: file-format, net-api-handler | none |
| ui:WorldEditor/property-group/Property UI metadata | T0/T3 | candidate: net-api-handler | none |
| ui:WorldEditor/property-group/Read a property value | T0/T3 | candidate: net-api-handler | none |
| ui:WorldEditor/property-group/Read default (prefab) value | T0/T3 | candidate: net-api-handler | none |
| ui:WorldEditor/property-group/Script event slots | T0/T3 | candidate: file-format, gui-automation | none |
| ui:WorldEditor/property-group/Shape Area Tool/Circle | T2/T3 | candidate: gui-automation | none |
| ui:WorldEditor/property-group/Shape Area Tool/Global | T2/T3 | candidate: gui-automation | none |
| ui:WorldEditor/property-group/Shape Area Tool/Points | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/property-group/Shape Area Tool/Rectangle | T2/T3 | candidate: gui-automation | none |
| ui:WorldEditor/property-group/Shape Area Tool/Star | T2/T3 | candidate: gui-automation | none |
| ui:WorldEditor/property-group/Source addons of a resource | T0/T3 | candidate: net-api-handler | none |

4 more: wb_census find with module=WorldEditor kind=property-group.

### region (48)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:WorldEditor/region/#DropElementLabel_2 | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/region/#PointSnappingText | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/region/#SystemMenuBar | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/region/#centralWidget | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/region/#contentWindow | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/region/#currentToolPanel | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/region/#entityCountLabel | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/region/#qt_scrollarea_hcontainer | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/region/#qt_scrollarea_vcontainer | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/region/#selectedObjectClassName | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/region/#treePanel | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/region/@QMenuBar.1 | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/region/@TerrainMinimapViewport.1 | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/region/@TitleBar.1 | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/region/@WorldRenderWindowQt.1 | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/region/entityPropDock/entityPropDockContents/@QSplitterHandle.1 | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/region/entityPropDock/entityPropDockContents/@QSplitterHandle.2 | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/region/entityTreeDock/hierarchyDockContents/entityTree/@Header.1 | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/region/entityTreeDock/hierarchyDockContents/entityTree/@Header.2 | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/region/entityTreeDock/hierarchyDockContents/entityTree/@Header.3 | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/region/entityTreeDock/hierarchyDockContents/entityTree/@Header.4 | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/region/logConsoleDock/logDockContents/@QScrollBar.1 | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/region/logConsoleDock/logDockContents/@QScrollBar.2 | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/region/logConsoleDock/logDockContents/@QWidget.1 | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/region/minimapDock/@QLabel.1 | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/region/minimapDock/@TerrainMinimapViewport.1 | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/region/resourcesDock/resourceBrowserDockContents/@BreadcrumbTrailWidget.1 | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/region/resourcesDock/resourceBrowserDockContents/@QLabel.1 | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/region/resourcesDock/resourceBrowserDockContents/@QSplitterHandle.1 | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/region/statusBar/@QLabel.1 | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/region/statusBar/@QLabel.2 | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/region/statusBar/@QLabel.3 | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/region/statusBar/@QLabel.4 | T1/T2 | candidate: gui-automation | none |
| ui:WorldEditor/region/statusBar/@QLabel.5 | T1/T2 | candidate: gui-automation | none |
| ui:WorldEditor/region/statusBar/@QSizeGrip.1 | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/region/templateLibraryDock/templateLibraryDockContents/@BreadcrumbTrailWidget.1 | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/region/templateLibraryDock/templateLibraryDockContents/@QLabel.1 | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/region/templateLibraryDock/templateLibraryDockContents/@QSplitterHandle.1 | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/region/templateLibraryDock/templateLibraryDockContents/@QSplitterHandle.2 | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/region/templateLibraryDock/templateLibraryDockContents/@QWidget.1 | T2/T2 | candidate: gui-automation | none |

8 more: wb_census find with module=WorldEditor kind=region.

### schema-class (1540)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| schema:$grp | T1/T2 | candidate: file-format | none |
| schema:AABBBoundingVolume | T2/T2 | candidate: file-format | none |
| schema:AIActivateEffect | T2/T2 | candidate: file-format | none |
| schema:AIAnimalData | T2/T2 | candidate: file-format | none |
| schema:AIBehaviorTreeComponent | T2/T2 | candidate: file-format | none |
| schema:AIBirdManagerComponent | T2/T2 | candidate: file-format | none |
| schema:AICarMovementComponent | T2/T2 | candidate: file-format | none |
| schema:AICharacterAimingComponent | T2/T2 | candidate: file-format | none |
| schema:AICharacterHeadAimingComponent | T2/T2 | candidate: file-format | none |
| schema:AICharacterMovementComponent | T2/T2 | candidate: file-format | none |
| schema:AIChimeraBehaviorTreeComponent | T2/T2 | candidate: file-format | none |
| schema:AICombatPropertiesComponent | T2/T2 | candidate: file-format | none |
| schema:AIControlComponent | T2/T2 | candidate: file-format | none |
| schema:AIExplosionEffect | T2/T2 | candidate: file-format | none |
| schema:AIFlockMovementComponent | T2/T2 | candidate: file-format | none |
| schema:AIFormationComponent | T2/T2 | candidate: file-format | none |
| schema:AIFormationDefinition | T2/T2 | candidate: file-format | none |
| schema:AIHitEffect | T2/T2 | candidate: file-format | none |
| schema:AIKnowledgeComponent | T2/T2 | candidate: file-format | none |
| schema:AIPathfindingComponent | T2/T2 | candidate: file-format | none |
| schema:AISmartActionUserComponent | T2/T2 | candidate: file-format | none |
| schema:AITurretAimingComponent | T2/T2 | candidate: file-format | none |
| schema:AIWaypointCycle | T2/T2 | candidate: file-format | none |
| schema:ActionsManagerComponent | T2/T2 | candidate: file-format | none |
| schema:ActionsPerformerComponent | T2/T2 | candidate: file-format | none |
| schema:Aerodynamics | T2/T2 | candidate: file-format | none |
| schema:AimingModifierAttributes | T2/T2 | candidate: file-format | none |
| schema:AnimVehicleLightPortal | T2/T2 | candidate: file-format | none |
| schema:AnimationCommand | T2/T2 | candidate: file-format | none |
| schema:AnimationIKTargetInfo | T2/T2 | candidate: file-format | none |
| schema:AnimationPlayerComponent | T2/T2 | candidate: file-format | none |
| schema:AnimationVariable | T2/T2 | candidate: file-format | none |
| schema:AnimationVariableInt | T2/T2 | candidate: file-format | none |
| schema:AnimationVariableMultiSignal | T2/T2 | candidate: file-format | none |
| schema:AttachmentAttributes | T2/T2 | candidate: file-format | none |
| schema:AttachmentBayonet | T2/T2 | candidate: file-format | none |
| schema:AttachmentBayonet6Kh4 | T2/T2 | candidate: file-format | none |
| schema:AttachmentBayonetM9 | T2/T2 | candidate: file-format | none |
| schema:AttachmentBayonetVz58 | T2/T2 | candidate: file-format | none |
| schema:AttachmentCamouflage | T2/T2 | candidate: file-format | none |

1500 more: wb_census find with module=WorldEditor kind=schema-class.

### schema-key (25148)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| schema:AABBBoundingVolume.Maxs | T2/T2 | candidate: file-format | none |
| schema:AABBBoundingVolume.Mins | T2/T2 | candidate: file-format | none |
| schema:AIActivateEffect.Enabled | T2/T2 | candidate: file-format | none |
| schema:AIActivateEffect.KeepTime | T2/T2 | candidate: file-format | none |
| schema:AIActivateEffect.Range | T2/T2 | candidate: file-format | none |
| schema:AIActivateEffect.TriggerOnce | T2/T2 | candidate: file-format | none |
| schema:AIAnimalData.PrefabToUse | T2/T2 | candidate: file-format | none |
| schema:AIAnimalData.Tags | T2/T2 | candidate: file-format | none |
| schema:AIAnimalData.Weight | T2/T2 | candidate: file-format | none |
| schema:AIBehaviorTreeComponent.BTInputVariables | T2/T2 | candidate: file-format | none |
| schema:AIBehaviorTreeComponent.BehaviorTree | T2/T2 | candidate: file-format | none |
| schema:AIBehaviorTreeComponent.Enabled | T2/T2 | candidate: file-format | none |
| schema:AIBehaviorTreeComponent.SetValues | T2/T2 | candidate: file-format | none |
| schema:AIBehaviorTreeComponent.components | T2/T2 | candidate: file-format | none |
| schema:AIBirdManagerComponent.AnimalActivationMode | T2/T2 | candidate: file-format | none |
| schema:AIBirdManagerComponent.AnimalDespawnRange | T2/T2 | candidate: file-format | none |
| schema:AIBirdManagerComponent.AnimalPrefabsToUse | T2/T2 | candidate: file-format | none |
| schema:AIBirdManagerComponent.AnimalSpawnCooldown | T2/T2 | candidate: file-format | none |
| schema:AIBirdManagerComponent.AnimalToAnimalSpawnRange | T2/T2 | candidate: file-format | none |
| schema:AIBirdManagerComponent.CellsToCheck | T2/T2 | candidate: file-format | none |
| schema:AIBirdManagerComponent.CheckAnimalTime | T2/T2 | candidate: file-format | none |
| schema:AIBirdManagerComponent.CoastPercentage | T2/T2 | candidate: file-format | none |
| schema:AIBirdManagerComponent.Enabled | T2/T2 | candidate: file-format | none |
| schema:AIBirdManagerComponent.MaxActiveAnimals | T2/T2 | candidate: file-format | none |
| schema:AIBirdManagerComponent.RainThreshold | T2/T2 | candidate: file-format | none |
| schema:AIBirdManagerComponent.TreeHeightThreshold | T2/T2 | candidate: file-format | none |
| schema:AIBirdManagerComponent.components | T2/T2 | candidate: file-format | none |
| schema:AICarMovementComponent.AILOD%20level | T2/T2 | candidate: file-format | none |
| schema:AICarMovementComponent.BreakTreshold | T2/T2 | candidate: file-format | none |
| schema:AICarMovementComponent.Collision%20detection%20layers | T2/T2 | candidate: file-format | none |
| schema:AICarMovementComponent.Collision%20detection%20layers%20preset | T2/T2 | candidate: file-format | none |
| schema:AICarMovementComponent.Collision%20rays%20origin%20height%20from%20pivot | T2/T2 | candidate: file-format | none |
| schema:AICarMovementComponent.CruiseVehicleSpeedKmh | T2/T2 | candidate: file-format | none |
| schema:AICarMovementComponent.DetectionAngle | T2/T2 | candidate: file-format | none |
| schema:AICarMovementComponent.Enabled | T2/T2 | candidate: file-format | none |
| schema:AICarMovementComponent.FrictionCoefficient | T2/T2 | candidate: file-format | none |
| schema:AICarMovementComponent.LOD%20speed%20coeficient | T2/T2 | candidate: file-format | none |
| schema:AICarMovementComponent.Max%20AILOD | T2/T2 | candidate: file-format | none |
| schema:AICarMovementComponent.Max%20Distance%20to%20Path | T2/T2 | candidate: file-format | none |
| schema:AICarMovementComponent.Max%20Prediction%20Distance | T2/T2 | candidate: file-format | none |

25108 more: wb_census find with module=WorldEditor kind=schema-key.

### setting-key (314)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| setting:World Editor%2FCinematicWidget/ShowProperties | T2/T3 | candidate: file-format | none |
| setting:World Editor%2FCinematicWidget/ShowPropertiesPanel | T2/T3 | candidate: file-format | none |
| setting:World Editor%2FCinematicWidget/SnapEnabled | T2/T3 | candidate: file-format | none |
| setting:World Editor%2FCinematicWidget/SplitterState | T2/T3 | candidate: file-format | none |
| setting:World Editor%2FCinematicWidget/TrackPanelWidth | T2/T3 | candidate: file-format | none |
| setting:World Editor%2FComponentList/extraInfo | T2/T3 | candidate: file-format | none |
| setting:World Editor%2FContentWindow%2FSubWindows%2FBack/AdaptiveSpeed | T2/T3 | candidate: file-format | none |
| setting:World Editor%2FContentWindow%2FSubWindows%2FBack/FOV | T2/T3 | candidate: file-format | none |
| setting:World Editor%2FContentWindow%2FSubWindows%2FBack/FarPlane | T2/T3 | candidate: file-format | none |
| setting:World Editor%2FContentWindow%2FSubWindows%2FBack/InertiaScale | T2/T3 | candidate: file-format | none |
| setting:World Editor%2FContentWindow%2FSubWindows%2FBack/KeepRelativeOffset | T2/T3 | candidate: file-format | none |
| setting:World Editor%2FContentWindow%2FSubWindows%2FBack/NearPlane | T2/T3 | candidate: file-format | none |
| setting:World Editor%2FContentWindow%2FSubWindows%2FBack/RelativeOffset | T2/T3 | candidate: file-format | none |
| setting:World Editor%2FContentWindow%2FSubWindows%2FBack/TerrainCollision | T2/T3 | candidate: file-format | none |
| setting:World Editor%2FContentWindow%2FSubWindows%2FBottom/AdaptiveSpeed | T2/T3 | candidate: file-format | none |
| setting:World Editor%2FContentWindow%2FSubWindows%2FBottom/FOV | T2/T3 | candidate: file-format | none |
| setting:World Editor%2FContentWindow%2FSubWindows%2FBottom/FarPlane | T2/T3 | candidate: file-format | none |
| setting:World Editor%2FContentWindow%2FSubWindows%2FBottom/InertiaScale | T2/T3 | candidate: file-format | none |
| setting:World Editor%2FContentWindow%2FSubWindows%2FBottom/KeepRelativeOffset | T2/T3 | candidate: file-format | none |
| setting:World Editor%2FContentWindow%2FSubWindows%2FBottom/NearPlane | T2/T3 | candidate: file-format | none |
| setting:World Editor%2FContentWindow%2FSubWindows%2FBottom/RelativeOffset | T2/T3 | candidate: file-format | none |
| setting:World Editor%2FContentWindow%2FSubWindows%2FBottom/TerrainCollision | T2/T3 | candidate: file-format | none |
| setting:World Editor%2FContentWindow%2FSubWindows%2FFront/AdaptiveSpeed | T2/T3 | candidate: file-format | none |
| setting:World Editor%2FContentWindow%2FSubWindows%2FFront/FOV | T2/T3 | candidate: file-format | none |
| setting:World Editor%2FContentWindow%2FSubWindows%2FFront/FarPlane | T2/T3 | candidate: file-format | none |
| setting:World Editor%2FContentWindow%2FSubWindows%2FFront/InertiaScale | T2/T3 | candidate: file-format | none |
| setting:World Editor%2FContentWindow%2FSubWindows%2FFront/KeepRelativeOffset | T2/T3 | candidate: file-format | none |
| setting:World Editor%2FContentWindow%2FSubWindows%2FFront/NearPlane | T2/T3 | candidate: file-format | none |
| setting:World Editor%2FContentWindow%2FSubWindows%2FFront/RelativeOffset | T2/T3 | candidate: file-format | none |
| setting:World Editor%2FContentWindow%2FSubWindows%2FFront/TerrainCollision | T2/T3 | candidate: file-format | none |
| setting:World Editor%2FContentWindow%2FSubWindows%2FLeft/AdaptiveSpeed | T2/T3 | candidate: file-format | none |
| setting:World Editor%2FContentWindow%2FSubWindows%2FLeft/FOV | T2/T3 | candidate: file-format | none |
| setting:World Editor%2FContentWindow%2FSubWindows%2FLeft/FarPlane | T2/T3 | candidate: file-format | none |
| setting:World Editor%2FContentWindow%2FSubWindows%2FLeft/InertiaScale | T2/T3 | candidate: file-format | none |
| setting:World Editor%2FContentWindow%2FSubWindows%2FLeft/KeepRelativeOffset | T2/T3 | candidate: file-format | none |
| setting:World Editor%2FContentWindow%2FSubWindows%2FLeft/NearPlane | T2/T3 | candidate: file-format | none |
| setting:World Editor%2FContentWindow%2FSubWindows%2FLeft/RelativeOffset | T2/T3 | candidate: file-format | none |
| setting:World Editor%2FContentWindow%2FSubWindows%2FLeft/TerrainCollision | T2/T3 | candidate: file-format | none |
| setting:World Editor%2FContentWindow%2FSubWindows%2FPersp/AdaptiveSpeed | T2/T3 | candidate: file-format | none |
| setting:World Editor%2FContentWindow%2FSubWindows%2FPersp/FOV | T2/T3 | candidate: file-format | none |

274 more: wb_census find with module=WorldEditor kind=setting-key.

### shortcut (127)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:WorldEditor/shortcut/Terrain Creation Tool/Info & Diags/visualize surface layers painted on the terrain ground | T0/T2 | candidate: gui-automation | none |
| ui:WorldEditor/shortcut/Top Bar/Copy selected object | T1/T2 | candidate: gui-automation | none |
| ui:WorldEditor/shortcut/Top Bar/Create new World | T1/T2 | candidate: gui-automation | none |
| ui:WorldEditor/shortcut/Top Bar/Cut selected object | T1/T2 | candidate: gui-automation | none |
| ui:WorldEditor/shortcut/Top Bar/Move Tool | T1/T2 | candidate: gui-automation | none |
| ui:WorldEditor/shortcut/Top Bar/Redo last action | T1/T2 | candidate: gui-automation | none |
| ui:WorldEditor/shortcut/Top Bar/Rotate Tool | T1/T2 | candidate: gui-automation | none |
| ui:WorldEditor/shortcut/Top Bar/Scale Tool | T1/T2 | candidate: gui-automation | none |
| ui:WorldEditor/shortcut/Top Bar/Toggle Gizmo Space | T1/T2 | candidate: gui-automation | none |
| ui:WorldEditor/shortcut/Top Bar/Undo last action | T1/T2 | candidate: gui-automation | none |
| ui:WorldEditor/shortcut/Top Bar/Vector Entity Tool | T1/T2 | candidate: gui-automation | none |
| ui:WorldEditor/shortcut/World Editor Plugins/Add selected Prefabs to selected entities | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/shortcut/World Editor Plugins/Autospawner Tool | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/shortcut/World Editor Plugins/Autotest Tool | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/shortcut/World Editor Plugins/Bake MLOD Texture | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/shortcut/World Editor Plugins/Batch prefabs operations tool | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/shortcut/World Editor Plugins/Build shore map | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/shortcut/World Editor Plugins/CSV Object Import | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/shortcut/World Editor Plugins/Change absolute Y to relative | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/shortcut/World Editor Plugins/Coords Tool | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/shortcut/World Editor Plugins/Create%2FUpdate Selected Editable Prefabs | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/shortcut/World Editor Plugins/Dedicated Server Tool | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/shortcut/World Editor Plugins/Destructible Prefab Finder Tool | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/shortcut/World Editor Plugins/Destruction indices assign tool | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/shortcut/World Editor Plugins/Edit Selected Prefab(s) | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/shortcut/World Editor Plugins/Entities Setup | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/shortcut/World Editor Plugins/Entity Flags Manager | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/shortcut/World Editor Plugins/Entity Replacer | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/shortcut/World Editor Plugins/Export Geographic data | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/shortcut/World Editor Plugins/Export Map data | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/shortcut/World Editor Plugins/FPS Diagnostic | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/shortcut/World Editor Plugins/Floaters Finder | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/shortcut/World Editor Plugins/Game Mode Setup | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/shortcut/World Editor Plugins/Import Shapefile | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/shortcut/World Editor Plugins/Maintain Editable Entities | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/shortcut/World Editor Plugins/Map Exporter | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/shortcut/World Editor Plugins/Mark shapes editor only | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/shortcut/World Editor Plugins/Measure Tool | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/shortcut/World Editor Plugins/Missing Ruin Prefabs Creator | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/shortcut/World Editor Plugins/Normal-Aligned Floaters Finder | T2/T2 | candidate: gui-automation | none |

87 more: wb_census find with module=WorldEditor kind=shortcut.

### static-method (102)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| api:SCR_BuildingDestructionSetupTool.GetDestructionComponentPath/1 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_BuildingDestructionSetupTool.GetTimedEffectPath/2 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_BuildingDestructionSetupTool.ToString/1 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_EntitySourceHelper.CopyDataFromOldToNewComponent/4 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_EntitySourceHelper.CopyVariablesFromTo/3 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_EntitySourceHelper.GetShortestVectorString/1 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_HeatmapHelper.CreateHeatmapImageFromData/7 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_HeatmapHelper.GetFileSuffix/2 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_HeatmapHelper.GetResolutionFactorEnum/1 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_ImageHelper.GetImageDataAlphaColour/2 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_ImageHelper.GetImageDataBlackAndWhite/1 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_ImageHelper.GetImageDataBlackAndWhiteFromRange/3 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_ImageHelper.GetTextureRawDataCallbackMethod/4 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_ImageHelper.IncreaseResolution/4 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_ImageHelper.SaveImageDataToPNG/4 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_ImageHelper.SetColorSpaceTo/2 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_ImageHelper.SetColorSpaceToLinear/1 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_ImageHelper.SetColorSpaceToSRGB/1 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_ImageHelper.TEMP_SaveImageDataWrapper/4 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_ParallelShapeTool.CreateParallelOffsetShape/3 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_ParallelShapeTool.CreateParallelOffsetShapes/3 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_PrefabFilesHelper.GetClassName/1 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_PrefabFilesHelper.SetClassName/2 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_PrefabHelper.BeginEntityAction/0 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_PrefabHelper.ClonePrefab/2 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_PrefabHelper.CreateChildPrefab/2 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_PrefabHelper.CreateEntitySource/1 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_PrefabHelper.CreateEntitySourceComponentIfNeeded/2 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_PrefabHelper.CreateEntitySourceFromXOB/2 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_PrefabHelper.CreateEntitySourceWithoutEntity/1 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_PrefabHelper.CreatePrefabFromXOB/4 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_PrefabHelper.CreatePrefabStructure/2 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_PrefabHelper.CreatePrefabStructureDirectory/3 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_PrefabHelper.CreatePrefabsFromXOBs/4 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_PrefabHelper.EndEntityAction/1 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_PrefabHelper.FormatRelativePath/1 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_PrefabHelper.GetHierarchyLevel/1 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_PrefabHelper.GetPrefabs/2 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_PrefabHelper.GetPrefabsData/3 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_PrefabHelper.GetPrefabsDataByLevel/1 | T2/T5 | candidate: net-api-handler | none |

62 more: wb_census find with module=WorldEditor kind=static-method.

### status-item (6)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:WorldEditor/status-item/statusBar/0.00 400.00 0.00 [dir: 0.000 0.000 1.000 = north] | T1/T2 | candidate: gui-automation | none |
| ui:WorldEditor/status-item/statusBar/Material: none | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/status-item/statusBar/Version (production) | T2/T2 | candidate: gui-automation | none |
| ui:WorldEditor/status-item/statusBar/Version 1.8.0.13 (production) | T1/T2 | candidate: gui-automation | none |
| ui:WorldEditor/status-item/statusBar/Version 1.9.0.37 (production) | T1/T2 | candidate: gui-automation | none |
| ui:WorldEditor/status-item/statusBar/coordinates | T2/T2 | candidate: gui-automation | none |

### tab (26)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:WorldEditor/tab/@QMainWindowTabBar/Create | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/tab/@QMainWindowTabBar/Hierarchy | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/tab/@QMainWindowTabBar/Log Console | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/tab/@QMainWindowTabBar/Move | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/tab/@QMainWindowTabBar/Object Properties | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/tab/@QMainWindowTabBar/Prefab Library | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/tab/@QMainWindowTabBar/Resource Browser | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/tab/Hierarchy/Create | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/tab/Hierarchy/Hierarchy | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/tab/Object Properties/Move | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/tab/Object Properties/Object Properties | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/tab/Prefab Library/Details Tab | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/tab/Prefab Library/Directory Tab | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/tab/Prefab Library/Entity Tab | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/tab/Resource Browser/Log Console | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/tab/Resource Browser/Prefab Library | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/tab/Resource Browser/Resource Browser | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/tab/Terrain Creation Tool/Info & Diags | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/tab/Terrain Creation Tool/Manage | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/tab/Terrain Creation Tool/Paint | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/tab/Terrain Creation Tool/Sculpt | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/tab/Terrain Tool/Holes | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/tab/Terrain Tool/Info Diags | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/tab/Terrain Tool/Manage | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/tab/Terrain Tool/Paint | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/tab/Terrain Tool/Sculpt | T1/T3 | candidate: gui-automation | none |

### tool (33)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| plugin:BakeMlodTool | T2/T2 | candidate: gui-automation, plugin-run | none |
| plugin:SCR_EntityReplacerTool | T2/T5 | candidate: gui-automation, plugin-run | none |
| plugin:SCR_ImportShapefilePlugin | T2/T2 | candidate: gui-automation, plugin-run | none |
| plugin:SCR_NormalAlignedFloatersFinderPlugin | T2/T5 | candidate: gui-automation, plugin-run | none |
| plugin:SCR_ObjectBrushTool | T2/T5 | candidate: gui-automation, plugin-run | none |
| plugin:SCR_SelectionBrushTool | T2/T5 | candidate: gui-automation, plugin-run | none |
| ui:WorldEditor/tool/Autospawner Tool | T1/T5 | candidate: gui-automation, plugin-run | none |
| ui:WorldEditor/tool/Autotest Tool | T1/T5 | candidate: gui-automation, plugin-run | none |
| ui:WorldEditor/tool/Batch Prefabs operations tool | T1/T5 | candidate: gui-automation, plugin-run | none |
| ui:WorldEditor/tool/Bounding Volume Tool | T1/T5 | candidate: gui-automation, plugin-run | none |
| ui:WorldEditor/tool/Coords Tool | T1/T5 | candidate: gui-automation, plugin-run | none |
| ui:WorldEditor/tool/Ground Manipulation Tool | T1/T5 | candidate: gui-automation, plugin-run | none |
| ui:WorldEditor/tool/Measure Tool | T1/T5 | candidate: gui-automation, plugin-run | none |
| ui:WorldEditor/tool/Move Tool | T1/T5 | candidate: gui-automation, plugin-run | none |
| ui:WorldEditor/tool/Navmesh Tool | T1/T5 | candidate: gui-automation, plugin-run | none |
| ui:WorldEditor/tool/Object Brush Tool | T1/T5 | candidate: gui-automation, plugin-run | none |
| ui:WorldEditor/tool/Parallel Shape Tool | T1/T5 | candidate: gui-automation, plugin-run | none |
| ui:WorldEditor/tool/Polyline Area Tool | T1/T5 | candidate: gui-automation, plugin-run | none |
| ui:WorldEditor/tool/Prefab Management Tool | T1/T5 | candidate: gui-automation, plugin-run | none |
| ui:WorldEditor/tool/Rotate Tool | T1/T5 | candidate: gui-automation, plugin-run | none |
| ui:WorldEditor/tool/Scale Tool | T1/T5 | candidate: gui-automation, plugin-run | none |
| ui:WorldEditor/tool/Shape Area Tool | T1/T5 | candidate: gui-automation, plugin-run | none |
| ui:WorldEditor/tool/Terrain Creation Tool | T1/T5 | candidate: gui-automation, plugin-run | none |
| ui:WorldEditor/tool/Terrain Tool — Holes | T0/T5 | candidate: gui-automation | none |
| ui:WorldEditor/tool/Terrain Tool — Info Diags | T0/T5 | candidate: gui-automation | none |
| ui:WorldEditor/tool/Terrain Tool — Manage: height map | T0/T5 | candidate: builtin-net-handler | none |
| ui:WorldEditor/tool/Terrain Tool — Paint | T0/T5 | candidate: net-api-handler | none |
| ui:WorldEditor/tool/Terrain Tool — Sculpt | T0/T5 | candidate: net-api-handler | none |
| ui:WorldEditor/tool/Terrain Tool — Tile Map | T0/T5 | candidate: gui-automation | none |
| ui:WorldEditor/tool/Vector Entity Tool | T1/T5 | candidate: gui-automation, plugin-run | none |
| ui:WorldEditor/tool/Vector Tool | T1/T5 | candidate: gui-automation, plugin-run | none |
| ui:WorldEditor/tool/Windows Prefabs Generator Tool | T1/T5 | candidate: gui-automation, plugin-run | none |
| ui:WorldEditor/tool/currentToolDock/Move | T1/T5 | candidate: gui-automation, plugin-run | none |

### toolbar (14)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:WorldEditor/toolbar/#toolBar | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/toolbar/#toolbarBasicTools | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/toolbar/#toolbarScriptedTools | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/toolbar/@QToolBar.1 | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/toolbar/@QToolBar.2 | T2/T3 | candidate: gui-automation | none |
| ui:WorldEditor/toolbar/Entity select filter | T0/T3 | candidate: gui-automation | none |
| ui:WorldEditor/toolbar/Go to world file | T0/T3 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/toolbar/Select parent entities | T0/T3 | candidate: gui-automation | none |
| ui:WorldEditor/toolbar/Toggle gizmo space | T0/T3 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/toolbar/Top Bar | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/toolbar/Top Bar/Basic Actions | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/toolbar/Top Bar/Basic Tools | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/toolbar/Top Bar/Scripted Tools | T1/T3 | candidate: gui-automation | none |
| ui:WorldEditor/toolbar/Top bar sections | T0/T3 | candidate: gui-automation | none |

### toolbar-button (58)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:WorldEditor/toolbar-button/#play | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/toolbar-button/@QToolBar.1/Camera | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/toolbar-button/@QToolBar.1/Placement | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/toolbar-button/@QToolBar.1/Selection | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/toolbar-button/@QToolBar.1/Shading | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/toolbar-button/Top Bar/Copy selected object | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/toolbar-button/Top Bar/Create new World | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/toolbar-button/Top Bar/Cut selected object | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/toolbar-button/Top Bar/Entity select filter | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/toolbar-button/Top Bar/Export Geographic data | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/toolbar-button/Top Bar/Import Objects | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/toolbar-button/Top Bar/Import Shapefile | T1/T2 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/toolbar-button/Top Bar/Open Weather Editor | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/toolbar-button/Top Bar/Play Game | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/toolbar-button/Top Bar/Redo last action | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/toolbar-button/Top Bar/Undo last action | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/toolbar-button/toolBar/@QToolButton.1 | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/toolbar-button/toolBar/@QToolButton.2 | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/toolbar-button/toolBar/Copy | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/toolbar-button/toolBar/Cut | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/toolbar-button/toolBar/Go to World File | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/toolbar-button/toolBar/Load World | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/toolbar-button/toolBar/New World | T2/T2 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/toolbar-button/toolBar/Paste on Same Position | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/toolbar-button/toolBar/Redo | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/toolbar-button/toolBar/Save World | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/toolbar-button/toolBar/Select Parent Entities | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/toolbar-button/toolBar/Toggle Gizmo Space | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/toolbar-button/toolBar/Undo | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/toolbar-button/toolbarBasicTools/@QToolButton.1 | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/toolbar-button/toolbarBasicTools/Bounding Volume Tool | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/toolbar-button/toolbarBasicTools/Ground Manipulation Tool | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/toolbar-button/toolbarBasicTools/Move | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/toolbar-button/toolbarBasicTools/Navmesh Tool | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/toolbar-button/toolbarBasicTools/RoadNetwork Tool | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/toolbar-button/toolbarBasicTools/Rotate | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/toolbar-button/toolbarBasicTools/Scale | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/toolbar-button/toolbarBasicTools/Terrain Tool | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/toolbar-button/toolbarBasicTools/Vector Tool | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:WorldEditor/toolbar-button/toolbarScriptedTools/Autospawner Tool | T2/T5 | candidate: execute-action, gui-automation | none |

18 more: wb_census find with module=WorldEditor kind=toolbar-button.

### window (1)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:WorldEditor/window/#worldEditorMain | T1/T3 | candidate: gui-automation | none |

## Below target (2551)

- T0 to T2: 33
- T0 to T3: 64
- T0 to T5: 161
- T1 to T2: 44
- T1 to T3: 69
- T1 to T5: 262
- T2 to T3: 354
- T2 to T4: 205
- T2 to T5: 1245
- T3 to T5: 108
- T4 to T5: 6

| id | tier | path |
| --- | --- | --- |
| api:BakeMlodTool.OnActivate/0 | T2/T5 | candidate: net-api-handler |
| api:BuildShoreMapWEPlugin.Run/0 | T2/T5 | candidate: net-api-handler |
| api:CameraOrientationTool.Configure/0 | T2/T5 | candidate: net-api-handler |
| api:CameraOrientationTool.Run/0 | T2/T5 | candidate: net-api-handler |
| api:DedicatedServerPluginCLI.GetCLI/2 | T2/T5 | candidate: net-api-handler |
| api:DedicatedServerPluginCLI_Config.GetCLI/2 | T2/T5 | candidate: net-api-handler |
| api:DedicatedServerPluginCLI_Server.GetCLI/2 | T2/T5 | candidate: net-api-handler |
| api:EditorPlugin.ButtonClose/0 | T2/T5 | candidate: net-api-handler |
| api:EditorPlugin.Configure/0 | T2/T5 | candidate: net-api-handler |
| api:EditorPlugin.OnGameModeStarted/5 | T2/T5 | candidate: net-api-handler |
| api:EditorPlugin.Unpause/0 | T2/T5 | candidate: net-api-handler |
| api:EntityOrientationTool.Configure/0 | T2/T5 | candidate: net-api-handler |
| api:EntityOrientationTool.Run/0 | T2/T5 | candidate: net-api-handler |
| api:EntityRelativePlugin.Configure/0 | T2/T5 | candidate: net-api-handler |
| api:EntityRelativePlugin.Run/0 | T2/T5 | candidate: net-api-handler |
| api:GameModeSetupConfig.GameModeSetupConfig/0 | T2/T5 | candidate: net-api-handler |
| api:GameModeSetupConfig.GenerateMissionHeader/2 | T2/T5 | candidate: net-api-handler |
| api:GameModeSetupConfig.GenerateWorld/1 | T2/T5 | candidate: net-api-handler |
| api:GameModeSetupConfig.GetWorldEntityTypes/0 | T2/T5 | candidate: net-api-handler |
| api:GameModeSetupConfig.Init/0 | T2/T5 | candidate: net-api-handler |
| api:GameModeSetupConfig.ValidateMissionHeader/1 | T2/T5 | candidate: net-api-handler |
| api:GameModeSetupConfig.ValidateWorld/2 | T2/T5 | candidate: net-api-handler |
| api:GameModeSetupConfigEntry.CreateEntity/5 | T2/T5 | candidate: net-api-handler |
| api:GenerateFlowMapsWEPlugin.Run/0 | T2/T5 | candidate: net-api-handler |
| api:MeasureTool.Deinit/0 | T2/T5 | candidate: net-api-handler |
| api:MeasureTool.Init/0 | T2/T5 | candidate: net-api-handler |
| api:MeasureTool.OnActivate/0 | T2/T5 | candidate: net-api-handler |
| api:MeasureTool.OnAfterLoadWorld/0 | T2/T5 | candidate: net-api-handler |
| api:MeasureTool.OnBeforeUnloadWorld/0 | T2/T5 | candidate: net-api-handler |
| api:MeasureTool.OnDeActivate/0 | T2/T5 | candidate: net-api-handler |
| api:MeasureTool.OnKeyPressEvent/2 | T2/T5 | candidate: net-api-handler |
| api:MeasureTool.OnMouseMoveEvent/2 | T2/T5 | candidate: net-api-handler |
| api:MeasureTool.OnMousePressEvent/3 | T2/T5 | candidate: net-api-handler |
| api:PeerPlugin.Configure/0 | T2/T5 | candidate: net-api-handler |
| api:PeerPlugin.DelayedStart/1 | T2/T5 | candidate: net-api-handler |
| api:PeerPlugin.End/0 | T2/T5 | candidate: net-api-handler |
| api:PeerPlugin.GetAddonsCLI/0 | T2/T5 | candidate: net-api-handler |
| api:PeerPlugin.GetAddonsDirCLI/0 | T2/T5 | candidate: net-api-handler |
| api:PeerPlugin.OkButton/0 | T2/T5 | candidate: net-api-handler |
| api:PeerPlugin.OnGameModeEnded/0 | T2/T5 | candidate: net-api-handler |
| api:PeerPlugin.OnGameModeStarted/5 | T2/T5 | candidate: net-api-handler |
| api:PeerPlugin.Start/0 | T2/T5 | candidate: net-api-handler |
| api:PeerPlugin.StartAllWindows/0 | T2/T5 | candidate: net-api-handler |
| api:SCR_AddPrefabToSelectedEntitiesPlugin.CreateSelectedPrefabsInSelectedEntities/1 | T2/T5 | candidate: net-api-handler |
| api:SCR_AddPrefabToSelectedEntitiesPlugin.OnResourceContextMenu/1 | T2/T5 | candidate: net-api-handler |
| api:SCR_AddPrefabToSelectedEntitiesPlugin.Run/0 | T2/T5 | candidate: net-api-handler |
| api:SCR_AutoSpawnerTool.ClearSelection/0 | T2/T5 | candidate: net-api-handler |
| api:SCR_AutoSpawnerTool.FindFilesByExtension/3 | T2/T5 | candidate: net-api-handler |
| api:SCR_AutoSpawnerTool.FolderScan/0 | T2/T5 | candidate: net-api-handler |
| api:SCR_AutoSpawnerTool.FormatEntityIndex/0 | T2/T5 | candidate: net-api-handler |
| api:SCR_AutoSpawnerTool.GenerateComment/2 | T2/T5 | candidate: net-api-handler |
| api:SCR_AutoSpawnerTool.LoadEntities/0 | T2/T5 | candidate: net-api-handler |
| api:SCR_AutoSpawnerTool.LoadXOBs/0 | T2/T5 | candidate: net-api-handler |
| api:SCR_AutoSpawnerTool.OnMouseMoveEvent/2 | T2/T5 | candidate: net-api-handler |
| api:SCR_AutoSpawnerTool.OnMousePressEvent/3 | T2/T5 | candidate: net-api-handler |
| api:SCR_AutoSpawnerTool.PlaceSelection/2 | T2/T5 | candidate: net-api-handler |
| api:SCR_AutoSpawnerTool.Preload/0 | T2/T5 | candidate: net-api-handler |
| api:SCR_AutoSpawnerTool.SpawnFromPrefabList/0 | T2/T5 | candidate: net-api-handler |
| api:SCR_AutoSpawnerTool.Undo/0 | T2/T5 | candidate: net-api-handler |
| api:SCR_BatchPrefabTitle.SCR_BatchPrefabTitle/4 | T2/T5 | candidate: net-api-handler |

2491 more: wb_census find with module=WorldEditor.

## Dispositions (447)

| id | kind | why | evidence |
| --- | --- | --- | --- |
| api:BakeMlodTool.OnActivate/0 | excluded-policy | member of a process-launching plugin (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-004 |
| api:CameraOrientationTool.Run/0 | blocked | blocked:P-W6-05 until this class passes (DEC-087 ruling 3) | EV-P6-BK2-003 |
| api:EditorPlugin.RunCommandline/0 | excluded-policy | DEC-056 ruling 15: risk destructive (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| api:EntityOrientationTool.Run/0 | blocked | blocked:P-W6-05 until this class passes (DEC-087 ruling 3) | EV-P6-BK2-003 |
| api:SCR_AddPrefabToSelectedEntitiesPlugin.Run/0 | blocked | blocked:P-W6-05 until this class passes (DEC-087 ruling 3) | EV-P6-BK2-003 |
| api:SCR_CreateEditablePrefabsPlugin.ButtonClose/0 | subsumed-by | subsumed-by plugin:SCR_CreateEditablePrefabsPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_CreateEditablePrefabsPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_CreateEditablePrefabsPlugin.Configure/0 | subsumed-by | subsumed-by plugin:SCR_CreateEditablePrefabsPlugin (wb_plugin never calls Configure) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_CreateEditablePrefabsPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_CreateEditablePrefabsPlugin.Run/0 | subsumed-by | subsumed-by plugin:SCR_CreateEditablePrefabsPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_CreateEditablePrefabsPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_HeatmapHelper.CreateHeatmapImageFromData/7 | subsumed-by | subsumed-by plugin:SCR_WorldEntitiesStatisticsPlugin (re-implemented: wb_world_tools.stats) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_WorldEntitiesStatisticsPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_HeatmapHelper.GetFileSuffix/2 | subsumed-by | subsumed-by plugin:SCR_WorldEntitiesStatisticsPlugin (re-implemented: wb_world_tools.stats) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_WorldEntitiesStatisticsPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_HeatmapHelper.GetResolutionFactorEnum/1 | subsumed-by | subsumed-by plugin:SCR_WorldEntitiesStatisticsPlugin (re-implemented: wb_world_tools.stats) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_WorldEntitiesStatisticsPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_ImageHelper.GetImageDataAlphaColour/2 | subsumed-by | subsumed-by plugin:SCR_WorldEntitiesStatisticsPlugin (re-implemented: wb_world_tools.stats) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_WorldEntitiesStatisticsPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_ImageHelper.GetImageDataBlackAndWhite/1 | subsumed-by | subsumed-by plugin:SCR_WorldEntitiesStatisticsPlugin (re-implemented: wb_world_tools.stats) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_WorldEntitiesStatisticsPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_ImageHelper.GetImageDataBlackAndWhiteFromRange/3 | subsumed-by | subsumed-by plugin:SCR_WorldEntitiesStatisticsPlugin (re-implemented: wb_world_tools.stats) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_WorldEntitiesStatisticsPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_ImageHelper.GetTextureRawDataCallbackMethod/4 | subsumed-by | subsumed-by plugin:SCR_WorldEntitiesStatisticsPlugin (re-implemented: wb_world_tools.stats) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_WorldEntitiesStatisticsPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_ImageHelper.IncreaseResolution/4 | subsumed-by | subsumed-by plugin:SCR_WorldEntitiesStatisticsPlugin (re-implemented: wb_world_tools.stats) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_WorldEntitiesStatisticsPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_ImageHelper.SaveImageDataToPNG/4 | subsumed-by | subsumed-by plugin:SCR_WorldEntitiesStatisticsPlugin (re-implemented: wb_world_tools.stats) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_WorldEntitiesStatisticsPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_ImageHelper.SetColorSpaceTo/2 | subsumed-by | subsumed-by plugin:SCR_WorldEntitiesStatisticsPlugin (re-implemented: wb_world_tools.stats) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_WorldEntitiesStatisticsPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_ImageHelper.SetColorSpaceToLinear/1 | subsumed-by | subsumed-by plugin:SCR_WorldEntitiesStatisticsPlugin (re-implemented: wb_world_tools.stats) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_WorldEntitiesStatisticsPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_ImageHelper.SetColorSpaceToSRGB/1 | subsumed-by | subsumed-by plugin:SCR_WorldEntitiesStatisticsPlugin (re-implemented: wb_world_tools.stats) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_WorldEntitiesStatisticsPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_ImageHelper.TEMP_SaveImageDataWrapper/4 | subsumed-by | subsumed-by plugin:SCR_WorldEntitiesStatisticsPlugin (re-implemented: wb_world_tools.stats) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_WorldEntitiesStatisticsPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_PrefabHelper.CreatePrefabFromXOB/4 | subsumed-by | subsumed-by wb_resources.prefabFromModel (own handler code: the helper calls FileIO.MakeDirectory and FileIO.FileExists, OD-5) (proposal docs/v2/inbox/w2/remainder.jsonl; reference resolved as MCP tool action name; mcp:action/wb_resources.prefabFromModel at T5, target T5, on 1.9.0.37) | EV-P6-BK1-007 |
| api:SCR_PrefabHelper.CreatePrefabsFromXOBs/4 | subsumed-by | subsumed-by wb_resources.prefabFromModel (own handler code: the helper calls FileIO.FileExists and FileIO.MakeDirectory, OD-5) (proposal docs/v2/inbox/w2/remainder.jsonl; reference resolved as MCP tool action name; mcp:action/wb_resources.prefabFromModel at T5, target T5, on 1.9.0.37) | EV-P6-BK1-007 |
| api:SCR_SnapAndOrientToTerrainPlugin.Run/0 | blocked | blocked:P-W6-05 until this class passes (DEC-087 ruling 3) | EV-P6-BK2-003 |
| api:SCR_TerrainEntityVariantReplacementPlugin.ButtonCancel/0 | subsumed-by | subsumed-by api:SCR_TerrainEntityVariantReplacementPlugin (run through wb_cli_run only, OD-9) (proposal docs/v2/inbox/w7/remainder.jsonl; api:SCR_TerrainEntityVariantReplacementPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_TerrainEntityVariantReplacementPlugin.ButtonOK/0 | subsumed-by | subsumed-by api:SCR_TerrainEntityVariantReplacementPlugin (run through wb_cli_run only, OD-9) (proposal docs/v2/inbox/w7/remainder.jsonl; api:SCR_TerrainEntityVariantReplacementPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_TerrainEntityVariantReplacementPlugin.ConvertCurrentTerrain/2 | subsumed-by | subsumed-by api:SCR_TerrainEntityVariantReplacementPlugin (run through wb_cli_run only, OD-9) (proposal docs/v2/inbox/w7/remainder.jsonl; api:SCR_TerrainEntityVariantReplacementPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_TerrainEntityVariantReplacementPlugin.ConvertCurrentTerrainMeasured/2 | subsumed-by | subsumed-by api:SCR_TerrainEntityVariantReplacementPlugin (run through wb_cli_run only, OD-9) (proposal docs/v2/inbox/w7/remainder.jsonl; api:SCR_TerrainEntityVariantReplacementPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_TerrainEntityVariantReplacementPlugin.CreateEntities/1 | subsumed-by | subsumed-by api:SCR_TerrainEntityVariantReplacementPlugin (run through wb_cli_run only, OD-9) (proposal docs/v2/inbox/w7/remainder.jsonl; api:SCR_TerrainEntityVariantReplacementPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_TerrainEntityVariantReplacementPlugin.DebugDuplication/0 | subsumed-by | subsumed-by api:SCR_TerrainEntityVariantReplacementPlugin (run through wb_cli_run only, OD-9) (proposal docs/v2/inbox/w7/remainder.jsonl; api:SCR_TerrainEntityVariantReplacementPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_TerrainEntityVariantReplacementPlugin.DeleteEntities/2 | subsumed-by | subsumed-by api:SCR_TerrainEntityVariantReplacementPlugin (run through wb_cli_run only, OD-9) (proposal docs/v2/inbox/w7/remainder.jsonl; api:SCR_TerrainEntityVariantReplacementPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_TerrainEntityVariantReplacementPlugin.GetCLIConfig/2 | subsumed-by | subsumed-by api:SCR_TerrainEntityVariantReplacementPlugin (run through wb_cli_run only, OD-9) (proposal docs/v2/inbox/w7/remainder.jsonl; api:SCR_TerrainEntityVariantReplacementPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_TerrainEntityVariantReplacementPlugin.GetCLIParameterValues/4 | subsumed-by | subsumed-by api:SCR_TerrainEntityVariantReplacementPlugin (run through wb_cli_run only, OD-9) (proposal docs/v2/inbox/w7/remainder.jsonl; api:SCR_TerrainEntityVariantReplacementPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_TerrainEntityVariantReplacementPlugin.GetCLIVariant/2 | subsumed-by | subsumed-by api:SCR_TerrainEntityVariantReplacementPlugin (run through wb_cli_run only, OD-9) (proposal docs/v2/inbox/w7/remainder.jsonl; api:SCR_TerrainEntityVariantReplacementPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_TerrainEntityVariantReplacementPlugin.GetCLIWorldPath/2 | subsumed-by | subsumed-by api:SCR_TerrainEntityVariantReplacementPlugin (run through wb_cli_run only, OD-9) (proposal docs/v2/inbox/w7/remainder.jsonl; api:SCR_TerrainEntityVariantReplacementPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_TerrainEntityVariantReplacementPlugin.GetCreationData/1 | subsumed-by | subsumed-by api:SCR_TerrainEntityVariantReplacementPlugin (run through wb_cli_run only, OD-9) (proposal docs/v2/inbox/w7/remainder.jsonl; api:SCR_TerrainEntityVariantReplacementPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_TerrainEntityVariantReplacementPlugin.GetNewWorldFilePath/2 | subsumed-by | subsumed-by api:SCR_TerrainEntityVariantReplacementPlugin (run through wb_cli_run only, OD-9) (proposal docs/v2/inbox/w7/remainder.jsonl; api:SCR_TerrainEntityVariantReplacementPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_TerrainEntityVariantReplacementPlugin.GetentitiesToProcess/1 | subsumed-by | subsumed-by api:SCR_TerrainEntityVariantReplacementPlugin (run through wb_cli_run only, OD-9) (proposal docs/v2/inbox/w7/remainder.jsonl; api:SCR_TerrainEntityVariantReplacementPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_TerrainEntityVariantReplacementPlugin.LoadConfig/2 | subsumed-by | subsumed-by api:SCR_TerrainEntityVariantReplacementPlugin (run through wb_cli_run only, OD-9) (proposal docs/v2/inbox/w7/remainder.jsonl; api:SCR_TerrainEntityVariantReplacementPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_TerrainEntityVariantReplacementPlugin.Run/0 | subsumed-by | subsumed-by api:SCR_TerrainEntityVariantReplacementPlugin (run through wb_cli_run only, OD-9) (proposal docs/v2/inbox/w7/remainder.jsonl; api:SCR_TerrainEntityVariantReplacementPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_TerrainEntityVariantReplacementPlugin.RunCommandline/0 | excluded-policy | DEC-056 ruling 15: risk destructive (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| api:SCR_TerrainEntityVariantReplacementPlugin.SetAncestor/2 | subsumed-by | subsumed-by api:SCR_TerrainEntityVariantReplacementPlugin (run through wb_cli_run only, OD-9) (proposal docs/v2/inbox/w7/remainder.jsonl; api:SCR_TerrainEntityVariantReplacementPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_WorldEditorToolHelper.GetTriangle2DAreaAboveOceanLevel/4 | not-automatable | OD-8 (EV-W1-120): protected static callback or helper | EV-W1-120 |
| api:SCR_WorldEditorToolHelper.QueryEntitiesCallbackMethod/1 | not-automatable | OD-8 (EV-W1-120): protected static callback or helper | EV-W1-120 |
| api:SCR_WorldEditorToolHelper.TraceCallbackMethod/3 | not-automatable | OD-8 (EV-W1-120): protected static callback or helper | EV-W1-120 |
| api:SCR_WorldEntitiesStatisticsPlugin.ButtonAnalyse/0 | subsumed-by | subsumed-by plugin:SCR_WorldEntitiesStatisticsPlugin (re-implemented: wb_world_tools.stats) (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_WorldEntitiesStatisticsPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_WorldEntitiesStatisticsPlugin.ButtonClose/0 | subsumed-by | subsumed-by plugin:SCR_WorldEntitiesStatisticsPlugin (re-implemented: wb_world_tools.stats) (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_WorldEntitiesStatisticsPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_WorldEntitiesStatisticsPlugin.CreateDensityImage/5 | subsumed-by | subsumed-by plugin:SCR_WorldEntitiesStatisticsPlugin (re-implemented: wb_world_tools.stats) (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_WorldEntitiesStatisticsPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_WorldEntitiesStatisticsPlugin.CreateVarietyImage/6 | subsumed-by | subsumed-by plugin:SCR_WorldEntitiesStatisticsPlugin (re-implemented: wb_world_tools.stats) (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_WorldEntitiesStatisticsPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_WorldEntitiesStatisticsPlugin.GetFormattedMapLines/3 | subsumed-by | subsumed-by plugin:SCR_WorldEntitiesStatisticsPlugin (re-implemented: wb_world_tools.stats) (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_WorldEntitiesStatisticsPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_WorldEntitiesStatisticsPlugin.GetReportLines/1 | subsumed-by | subsumed-by plugin:SCR_WorldEntitiesStatisticsPlugin (re-implemented: wb_world_tools.stats) (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_WorldEntitiesStatisticsPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_WorldEntitiesStatisticsPlugin.OutputLines/2 | subsumed-by | subsumed-by plugin:SCR_WorldEntitiesStatisticsPlugin (re-implemented: wb_world_tools.stats) (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_WorldEntitiesStatisticsPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_WorldEntitiesStatisticsPlugin.Run/0 | subsumed-by | subsumed-by plugin:SCR_WorldEntitiesStatisticsPlugin (re-implemented: wb_world_tools.stats) (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_WorldEntitiesStatisticsPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_WorldEntitiesStatisticsPlugin.ScanWorld/0 | subsumed-by | subsumed-by plugin:SCR_WorldEntitiesStatisticsPlugin (re-implemented: wb_world_tools.stats) (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_WorldEntitiesStatisticsPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_WorldFilesHelper.GetDefaultLayerAbsoluteFilePath/1 | not-automatable | OD-8 (EV-W1-120): protected static, callable only inside the class | EV-W1-120 |
| api:SCR_WorldFilesHelper.ReRegisterMetaFiles/2 | not-automatable | OD-8 (EV-W1-120): protected static, callable only inside the class | EV-W1-120 |
| api:SCR_WrapEntitiesPlugin.Run/0 | blocked | blocked:P-W6-05 until this class passes (DEC-087 ruling 3) | EV-P6-BK2-003 |
| api:WorldDataExport.ExportWorldData/5 | subsumed-by | subsumed-by plugin:WorldDataExport (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldDataExport at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldDataExport.RunCommandline/0 | excluded-policy | DEC-056 ruling 15: risk destructive (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| api:WorldEditorAPI.BeginTerrainAction/3 | absent-in-build | OD-8 (EV-W1-120): 1.9.0.37 declares BeginTerrainAction/2 | EV-W1-120 |
| api:WorldEditorAPI.CreateEntityInWindow/6 | not-automatable | OD-8 (EV-W1-120): needs a RenderTargetWidget no handler can obtain; CreateEntityInWindowEx/6 covers the feature (wb_view.placeAtPixel | EV-W1-120 |
| api:WorldEditorAPI.ModifyHeightMap/6 | absent-in-build | absent-in-build (last seen 1.8.0.13; 1.9.0.37 has no ModifyHeightMap, ModifyLayers, TerrainToolDesc, TerrainToolType or FilterMorph types; sculpt, flatten, smooth and noise are computed by wb_terrain_edit and written with SetTerrainSurfaceTile) (proposal docs/v2/inbox/w7/remainder.jsonl; last seen 1.8.0.13; E02 ran on 1.9.0.37: data/census/observations/<E>/1.9.0.37.jsonl, row not observed) | EV-P6-BK1-001 |
| api:WorldEditorAPI.ModifyHeightMapUserShape/6 | absent-in-build | absent-in-build (last seen 1.8.0.13; 1.9.0.37 has no ModifyHeightMap, ModifyLayers, TerrainToolDesc, TerrainToolType or FilterMorph types; sculpt, flatten, smooth and noise are computed by wb_terrain_edit and written with SetTerrainSurfaceTile) (proposal docs/v2/inbox/w7/remainder.jsonl; last seen 1.8.0.13; E02 ran on 1.9.0.37: data/census/observations/<E>/1.9.0.37.jsonl, row not observed) | EV-P6-BK1-001 |
| api:WorldEditorAPI.ModifyLayers/6 | absent-in-build | absent-in-build (last seen 1.8.0.13; 1.9.0.37 has no ModifyHeightMap, ModifyLayers, TerrainToolDesc, TerrainToolType or FilterMorph types; sculpt, flatten, smooth and noise are computed by wb_terrain_edit and written with SetTerrainSurfaceTile) (proposal docs/v2/inbox/w7/remainder.jsonl; last seen 1.8.0.13; E02 ran on 1.9.0.37: data/census/observations/<E>/1.9.0.37.jsonl, row not observed) | EV-P6-BK1-001 |
| api:WorldEditorAPI.ModifyLayersUserShape/6 | absent-in-build | absent-in-build (last seen 1.8.0.13; 1.9.0.37 has no ModifyHeightMap, ModifyLayers, TerrainToolDesc, TerrainToolType or FilterMorph types; sculpt, flatten, smooth and noise are computed by wb_terrain_edit and written with SetTerrainSurfaceTile) (proposal docs/v2/inbox/w7/remainder.jsonl; last seen 1.8.0.13; E02 ran on 1.9.0.37: data/census/observations/<E>/1.9.0.37.jsonl, row not observed) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.AddAssetToMigrate/3 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.ButtonExport/0 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.ClearExportSourceData/0 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.CloneEntityFull/2 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.ClonePrefabFast/1 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.ClonePrefabSlow/1 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.CloneSingleEntity/4 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.Configure/0 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (wb_plugin never calls Configure) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.CopyComponent/3 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.CopyComponents/2 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.CopyContainerProperties/4 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.CopyContainerPropertiesSpecial/5 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.CopyEntityProperties/2 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.DeepPrefabEntityCloneRecur/3 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.DeleteFilePlus/1 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.DiscoverMeshObjectMaterialOverrides/2 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.DoesEntityNeedReplacing/1 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.DoesPrefabNeedReplacing/1 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.DoesPrefabNeedReplacingFast/1 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.ExportFile/1 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.ExportFiles/1 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.ExportMapData/0 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.ExportSharedData/0 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.FindComponentSource/2 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.GetAlternateClassName/1 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.GetConfig/1 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.GetMaterialsFromXobs/0 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.GetPrefab/1 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.GetPrefabName/1 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.GetTexturesFromMaterials/0 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.Init/0 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.InitVars/0 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.IsAnyComponentIncompatible/1 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.IsComponentClassBlacklisted/1 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.IsEntityClassBlacklisted/1 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.IsExportTargetFolderEmpty/0 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.IsFromPrefabLibrary/1 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.IsPartOfPrefab/1 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.LogTimedEnd/2 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.LogTimedStart/1 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.OnAfterEntityCloned/2 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.OnAfterEntityProcessed/1 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.OnAfterEntityReparented/2 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.OnBeforeEntityProcessed/1 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.PerformExport/0 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.PerformResourceExport/1 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.PrintLogs/0 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.ProcessDiscoveredPrefabs/0 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.ProcessEntityRecur/4 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.RegisterGamemat/1 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.RegisterMaterial/1 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.RegisterNewPrefab/2 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.RegisterPrefabXob/1 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.RegisterXob/1 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.Run/0 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldExporterPlugin.RunPrefabDiscovery/1 | subsumed-by | subsumed-by plugin:WorldExporterPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:WorldRunPlugin.Configure/0 | excluded-policy | member of a process-launching plugin (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-004 |
| api:WorldRunPlugin.OkButton/0 | excluded-policy | member of a process-launching plugin (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-004 |
| api:WorldRunPlugin.Run/0 | excluded-policy | member of a process-launching plugin (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-004 |
| api:method/AddToEntitySelection | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/AreGeneratorEventsEnabled | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/BuildShoreMap | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/ChangeObjectClass | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/ClearEntitySelection | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/Close world%2Fmodule | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/Command-line value | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/CreateClonedEntity | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/CreateEntity | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/CreateEntityInWindow | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/CreateEntityInWindowEx | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/CreateEntityTemplate | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/CreateSubsceneFolder | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/CreateSubsceneLayer | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/DeleteComponent | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/DeleteEntities | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/DeleteEntity | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/DeleteSubsceneFolder | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/EndTerrainAction | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/Enter play mode | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/EntityToSource | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/FindEntityByID | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/FindEntityByName | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/Get editor API object | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/GetActiveSubsceneLayer | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/GetCommentCategories | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/GetCurrentEntityLayerId | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/GetCurrentSubScene | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/GetCurrentToolName | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/GetEntity | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/GetEntityCount | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/GetEntityNiceName | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/GetEntitySubsceneLayer | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/GetEntityUnderCursor | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/GetNumSubScenes | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/GetSelectedEntitiesCount | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/GetSelectedEntity | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/GetSubsceneFolders | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/GetSubsceneLayerId | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/GetSubsceneLayerPath | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/GetWorld | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/GetWorldPath | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/IsDoingEditAction | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/IsEditMode | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/IsEntityLayerVisible | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/IsGameMode | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/IsModifyingData | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/IsSubsceneLayerVisible | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/Leave play mode | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/LockEntityLayer | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/ModifyComponentKey | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/ModifyEntityKey | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/MoveCommentEntity | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/ParentEntity | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/RegenerateFlowMaps | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/RemoveCommentEntity | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/RemoveEntityFromParent | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/RemoveFromEntitySelection | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/RemovePrefabMembers | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/RenameEntity | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/RenameSubsceneFolder | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/Save world | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/SaveEntityTemplate | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/SetActiveSubsceneLayer | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/SetEntitySelection | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/SetEntitySubsceneLayer | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/SetEntityVisible | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/SetPropertySelection | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/SetSubsceneFolderParent | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/SourceToEntity | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/Terrain bounds | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/UnlockEntityLayer | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/UpdateSelectionGui | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| cli:cli-switch/Force Save All | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| file:.ct | blocked | blocked:P-W2-24 (BaseContainer text? then config_edit.read) (DEC-087 ruling 3) | EV-P6-BK2-003 |
| file:.desc | not-automatable | terrain description written by the terrain creation dialog; copied only as an opaque backup file (wave proposal, DEC-075 OI-W7-5, docs/v2/inbox/w7/rows.jsonl); owner signed the not-automatable class, DEC-123 R3 | EV-DEC123-004 |
| file:file-type/Layer file .layer | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| file:file-type/Layer set of a world | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| file:file-type/Object import CSV | subsumed-by | The CSV object-import format has no file row and is read by SCR_ObjectImportPlugin; driving the import is driving the plugin. | EV-s001-003 |
| file:file-type/Prefab .et (prefab edit mode) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| file:file-type/Resource meta .ent.meta | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| file:file-type/Shapefile .shp import %2F geo export | subsumed-by | The .shp format has no file row and is read by SCR_ImportShapefilePlugin, so driving the import is driving the plugin; the row's label also names the geo export side (SCR_ExportGeoDataPlugin), which this target does not cover. | EV-s001-003 |
| file:file-type/Terrain textures .edds under worlds%2F | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| file:file-type/World file .ent | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| mcp:handler-action/EMCP_WB_GetEntity.run | absent-in-build | OD-1 (EV-W1-121): the 1.x handler EMCP_WB_GetEntity is removed; nothing called it | EV-W1-121 |
| mcp:handler-action/EMCP_WB_Layers.getActive | absent-in-build | Removed since 1.8.0.13: only an E11@1.8.0.13 source; E11 re-run on 1.9.0.42 (scratch re-run against HEAD dea29e47 sources) emits 238 handler-action rows and not this one; the action string is not dispatched in mod/Scripts/WorkbenchGame/EnfusionMCP. | EV-ES-002 |
| mcp:handler-action/EMCP_WB_Layers.getEntityLayer | absent-in-build | Removed since 1.8.0.13: only an E11@1.8.0.13 source; E11 re-run on 1.9.0.42 (scratch re-run against HEAD dea29e47 sources) emits 238 handler-action rows and not this one; the action string is not dispatched in mod/Scripts/WorkbenchGame/EnfusionMCP. | EV-ES-002 |
| mcp:handler-action/EMCP_WB_Layers.getInfo | absent-in-build | Removed since 1.8.0.13: only an E11@1.8.0.13 source; E11 re-run on 1.9.0.42 (scratch re-run against HEAD dea29e47 sources) emits 238 handler-action rows and not this one; the action string is not dispatched in mod/Scripts/WorkbenchGame/EnfusionMCP. | EV-ES-002 |
| mcp:handler-action/EMCP_WB_Layers.isVisible | absent-in-build | Removed since 1.8.0.13: only an E11@1.8.0.13 source; E11 re-run on 1.9.0.42 (scratch re-run against HEAD dea29e47 sources) emits 238 handler-action rows and not this one; the action string is not dispatched in mod/Scripts/WorkbenchGame/EnfusionMCP. | EV-ES-002 |
| mcp:handler-action/EMCP_WB_Layers.toggleLock | absent-in-build | Removed since 1.8.0.13: only an E11@1.8.0.13 source; E11 re-run on 1.9.0.42 (scratch re-run against HEAD dea29e47 sources) emits 238 handler-action rows and not this one; the action string is not dispatched in mod/Scripts/WorkbenchGame/EnfusionMCP. | EV-ES-002 |
| mcp:handler-action/EMCP_WB_ListEntities.run | absent-in-build | OD-1 (EV-W1-121): the 1.x handler EMCP_WB_ListEntities is removed; nothing called it | EV-W1-121 |
| mcp:handler-action/EMCP_WB_Terrain.export_heightmap | absent-in-build | Removed since 1.8.0.13: only an E11@1.8.0.13 source; E11 re-run on 1.9.0.42 (scratch re-run against HEAD dea29e47 sources) emits 238 handler-action rows and not this one; the action string is not dispatched in mod/Scripts/WorkbenchGame/EnfusionMCP. | EV-ES-002 |
| mcp:handler-action/EMCP_WB_Terrain.getBounds | absent-in-build | Removed since 1.8.0.13: only an E11@1.8.0.13 source; E11 re-run on 1.9.0.42 (scratch re-run against HEAD dea29e47 sources) emits 238 handler-action rows and not this one; the action string is not dispatched in mod/Scripts/WorkbenchGame/EnfusionMCP. | EV-ES-002 |
| mcp:handler-action/EMCP_WB_Terrain.getHeight | absent-in-build | Removed since 1.8.0.13: only an E11@1.8.0.13 source; E11 re-run on 1.9.0.42 (scratch re-run against HEAD dea29e47 sources) emits 238 handler-action rows and not this one; the action string is not dispatched in mod/Scripts/WorkbenchGame/EnfusionMCP. | EV-ES-002 |
| mcp:handler-action/EMCP_WB_Terrain.navmesh_bake | absent-in-build | Removed since 1.8.0.13: only an E11@1.8.0.13 source; E11 re-run on 1.9.0.42 (scratch re-run against HEAD dea29e47 sources) emits 238 handler-action rows and not this one; the action string is not dispatched in mod/Scripts/WorkbenchGame/EnfusionMCP. | EV-ES-002 |
| mcp:handler-action/EMCP_WB_Terrain.river_export | absent-in-build | Removed since 1.8.0.13: only an E11@1.8.0.13 source; E11 re-run on 1.9.0.42 (scratch re-run against HEAD dea29e47 sources) emits 238 handler-action rows and not this one; the action string is not dispatched in mod/Scripts/WorkbenchGame/EnfusionMCP. | EV-ES-002 |
| mcp:handler-action/EMCP_WB_Terrain.save_world_as | absent-in-build | Removed since 1.8.0.13: only an E11@1.8.0.13 source; E11 re-run on 1.9.0.42 (scratch re-run against HEAD dea29e47 sources) emits 238 handler-action rows and not this one; the action string is not dispatched in mod/Scripts/WorkbenchGame/EnfusionMCP. | EV-ES-002 |
| mcp:handler-action/EMCP_WB_Terrain.water_surface_query | absent-in-build | Removed since 1.8.0.13: only an E11@1.8.0.13 source; E11 re-run on 1.9.0.42 (scratch re-run against HEAD dea29e47 sources) emits 238 handler-action rows and not this one; the action string is not dispatched in mod/Scripts/WorkbenchGame/EnfusionMCP. | EV-ES-002 |
| plugin:Autotest | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| plugin:BakeMlodTool | excluded-policy | Deny-list floor: the row's own label "Bake MLOD Texture" equals the label "Bake MLOD Texture" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3. The wave proposal agrees (starts an external process: Workbench.RunCmd, RunProcess or Blender; plan Appendix B; DEC-069 OI-W6-2) | EV-DEC123-003 |
| plugin:BuildShoreMapWEPlugin | excluded-policy | Deny-list floor: the row's own label "Build shore map" equals the label "Build shore map" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| plugin:CameraOrientationTool | blocked | blocked:P-W6-05 until this class passes its run probe (DEC-087 ruling 3) | EV-P6-BK2-003 |
| plugin:EntityOrientationTool | blocked | blocked:P-W6-05 until this class passes its run probe (DEC-087 ruling 3) | EV-P6-BK2-003 |
| plugin:GenerateFlowMapsWEPlugin | excluded-policy | Deny-list floor: the row's own label "Regenerate river flow-maps" equals the label "Regenerate river flow-maps" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| plugin:SCR_AddPrefabToSelectedEntitiesPlugin | blocked | blocked:P-W6-05 until this class passes its run probe (DEC-087 ruling 3) | EV-P6-BK2-003 |
| plugin:SCR_CreateEditablePrefabsPlugin | excluded-policy | DEC-056 ruling 15: risk destructive (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| plugin:SCR_CreateEditablePrefabsPlugin#button:ButtonClose | subsumed-by | subsumed-by plugin:SCR_CreateEditablePrefabsPlugin (dialog button) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_CreateEditablePrefabsPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| plugin:SCR_ExportGeoDataPlugin | excluded-policy | Deny-list floor: the row's own label "Export Geographic Data" equals the label "Export Geographic Data" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| plugin:SCR_ImportShapefilePlugin | excluded-policy | Deny-list floor: the row's own label "Import Shapefile" equals the label "Import Shapefile" on policy deny_lists.openers_main_never_invokes.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| plugin:SCR_ObjectImportPlugin | excluded-policy | Deny-list floor: the row's own label "CSV Object Import" equals the label "CSV Object Import" on policy deny_lists.openers_main_never_invokes.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| plugin:SCR_ObjectImportPlugin#button:ButtonImport | excluded-policy | Deny-list floor: the row's own label "Import" equals the label "Import" on policy deny_lists.openers_main_never_invokes.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| plugin:SCR_PrefabStructureCreationPlugin | excluded-policy | Deny-list floor: the row's own label "Prefab Structure Creation" equals the label "Prefab Structure Creation" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| plugin:SCR_PrefabStructureFillingPlugin | excluded-policy | Deny-list floor: the row's own label "Prefab Structure Filling" equals the label "Prefab Structure Filling" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| plugin:SCR_ProjectileWindageDataGeneratorPlugin | excluded-policy | Deny-list floor: the row's own label "Generate projectile wind data" equals the label "Generate projectile wind data" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| plugin:SCR_RuinPrefabAssignerPlugin | excluded-policy | Deny-list floor: the row's own label "Ruin Prefab Assigner" equals the label "Ruin Prefab Assigner" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| plugin:SCR_RuinPrefabCreatorPlugin | excluded-policy | Deny-list floor: the row's own label "Missing Ruin Prefabs Creator" equals the label "Missing Ruin Prefabs Creator" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| plugin:SCR_SnapAndOrientToTerrainPlugin | blocked | blocked:P-W6-05 until this class passes its run probe (DEC-087 ruling 3) | EV-P6-BK2-003 |
| plugin:SCR_TerrainEntityVariantReplacementPlugin | excluded-policy | DEC-056 ruling 15: risk destructive (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| plugin:SCR_TerrainEntityVariantReplacementPlugin#button:ButtonCancel | subsumed-by | subsumed-by plugin:SCR_TerrainEntityVariantReplacementPlugin (dialog button) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_TerrainEntityVariantReplacementPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| plugin:SCR_TerrainEntityVariantReplacementPlugin#button:ButtonOK | subsumed-by | subsumed-by plugin:SCR_TerrainEntityVariantReplacementPlugin (dialog button) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_TerrainEntityVariantReplacementPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| plugin:SCR_WorldEntitiesStatisticsPlugin | excluded-policy | DEC-056 ruling 15: risk destructive (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| plugin:SCR_WorldEntitiesStatisticsPlugin#attr:m_bDebug | subsumed-by | subsumed-by plugin:SCR_WorldEntitiesStatisticsPlugin (option with no W6 parameter: display, file output, vanilla UI or generator data; OD-10) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_WorldEntitiesStatisticsPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| plugin:SCR_WorldEntitiesStatisticsPlugin#attr:m_bHeatmapHighlightValuesAboveMax | subsumed-by | subsumed-by plugin:SCR_WorldEntitiesStatisticsPlugin (option with no W6 parameter: display, file output, vanilla UI or generator data; OD-10) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_WorldEntitiesStatisticsPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| plugin:SCR_WorldEntitiesStatisticsPlugin#attr:m_bHeatmapValueInversion | subsumed-by | subsumed-by plugin:SCR_WorldEntitiesStatisticsPlugin (option with no W6 parameter: display, file output, vanilla UI or generator data; OD-10) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_WorldEntitiesStatisticsPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| plugin:SCR_WorldEntitiesStatisticsPlugin#attr:m_bOutputHeatmapForAllLayers | subsumed-by | subsumed-by plugin:SCR_WorldEntitiesStatisticsPlugin (option with no W6 parameter: display, file output, vanilla UI or generator data; OD-10) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_WorldEntitiesStatisticsPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| plugin:SCR_WorldEntitiesStatisticsPlugin#attr:m_bOutputToFile | subsumed-by | subsumed-by plugin:SCR_WorldEntitiesStatisticsPlugin (option with no W6 parameter: display, file output, vanilla UI or generator data; OD-10) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_WorldEntitiesStatisticsPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| plugin:SCR_WorldEntitiesStatisticsPlugin#attr:m_iDisplayThreshold | subsumed-by | subsumed-by plugin:SCR_WorldEntitiesStatisticsPlugin (option with no W6 parameter: display, file output, vanilla UI or generator data; OD-10) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_WorldEntitiesStatisticsPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| plugin:SCR_WorldEntitiesStatisticsPlugin#attr:m_iHeatmapColourMode | subsumed-by | subsumed-by plugin:SCR_WorldEntitiesStatisticsPlugin (option with no W6 parameter: display, file output, vanilla UI or generator data; OD-10) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_WorldEntitiesStatisticsPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| plugin:SCR_WorldEntitiesStatisticsPlugin#attr:m_iHeatmapDefinition | subsumed-by | subsumed-by plugin:SCR_WorldEntitiesStatisticsPlugin (option with no W6 parameter: display, file output, vanilla UI or generator data; OD-10) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_WorldEntitiesStatisticsPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| plugin:SCR_WorldEntitiesStatisticsPlugin#attr:m_iHeatmapMaxValueMode | subsumed-by | subsumed-by plugin:SCR_WorldEntitiesStatisticsPlugin (option with no W6 parameter: display, file output, vanilla UI or generator data; OD-10) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_WorldEntitiesStatisticsPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| plugin:SCR_WorldEntitiesStatisticsPlugin#attr:m_iHeatmapType | subsumed-by | subsumed-by plugin:SCR_WorldEntitiesStatisticsPlugin (option with no W6 parameter: display, file output, vanilla UI or generator data; OD-10) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_WorldEntitiesStatisticsPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| plugin:SCR_WorldEntitiesStatisticsPlugin#button:ButtonAnalyse | subsumed-by | subsumed-by plugin:SCR_WorldEntitiesStatisticsPlugin (dialog button of a re-implemented plugin) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_WorldEntitiesStatisticsPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| plugin:SCR_WorldEntitiesStatisticsPlugin#button:ButtonClose | subsumed-by | subsumed-by plugin:SCR_WorldEntitiesStatisticsPlugin (dialog button of a re-implemented plugin) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_WorldEntitiesStatisticsPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| plugin:SCR_WorldSetupPlugin_Entities | excluded-policy | Deny-list floor: the row's own label "Entities Setup" equals the label "Entities Setup" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| plugin:SCR_WorldSetupPlugin_GenericWorldEntity | excluded-policy | Deny-list floor: the row's own label "[Experimental] World Entity Setup (LOAD the world after this, do NOT save!)" equals the label "[Experimental] World Entity Setup (LOAD the world after this, do NOT save!)" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| plugin:SCR_WrapEntitiesPlugin | blocked | blocked:P-W6-05 until this class passes its run probe (DEC-087 ruling 3) | EV-P6-BK2-003 |
| plugin:WorldExporterPlugin | excluded-policy | DEC-056 ruling 15: risk destructive (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| plugin:WorldExporterPlugin#button:ButtonExport | subsumed-by | subsumed-by plugin:WorldExporterPlugin (dialog button) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| plugin:WorldRunPlugin | excluded-policy | starts an external process: Workbench.RunCmd, RunProcess or Blender; plan Appendix B (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-004 |
| plugin:WorldRunPlugin#button:OkButton | excluded-policy | button of a process-launching plugin (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-004 |
| plugin:plugin/Bake MLOD Texture | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| plugin:plugin/Build shore map | duplicate-of | duplicate-of:plugin:BuildShoreMap (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:BuildShoreMap at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| plugin:plugin/CSV Object Import | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| plugin:plugin/Change absolute Y to relative | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| plugin:plugin/Convert to%2Ffrom Editable Entities... | absent-in-build | the plugin class sits wholly inside a block comment in its pak script (no live declaration), no L08 line, no exe string; checks in EV-LB-002 | EV-LB-002 |
| plugin:plugin/Create%2FUpdate Selected Editable Prefabs | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| plugin:plugin/Dedicated Server Tool | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| plugin:plugin/Edit Selected Prefab(s) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| plugin:plugin/Entities Setup | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| plugin:plugin/Entity Flags Manager | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| plugin:plugin/Entity Replacer | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| plugin:plugin/Export Geographic Data | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| plugin:plugin/Export Terrain Statistics | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| plugin:plugin/FPS Diagnostic | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| plugin:plugin/Floaters Finder | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| plugin:plugin/Floaters Fixer | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-002 | EV-LB-001 |
| plugin:plugin/Game Master Settings | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| plugin:plugin/Game Mode Setup | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| plugin:plugin/Generate projectile wind data | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| plugin:plugin/Import Shapefile | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| plugin:plugin/Map Exporter | duplicate-of | duplicate-of:plugin:WorldExporterPlugin (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldExporterPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| plugin:plugin/Mark shapes editor only | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| plugin:plugin/Missing Ruin Prefabs Creator | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| plugin:plugin/Normal-Aligned Floaters Finder | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| plugin:plugin/Object Brush | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| plugin:plugin/Object Selection Brush | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| plugin:plugin/Optimize Damage Area Shapes | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| plugin:plugin/Peer Tool | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| plugin:plugin/Playmode Entity Spawner | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| plugin:plugin/Prefab Structure Creation | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| plugin:plugin/Prefab Structure Filling | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| plugin:plugin/Regenerate river flow-maps | duplicate-of | duplicate-of:plugin:GenerateFlowMaps (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:GenerateFlowMaps at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| plugin:plugin/Ruin Prefab Assigner | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| plugin:plugin/Run game with current world | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| plugin:plugin/Scenario Framework 1.0.0 -> 1.1.0 Update - phase 1 | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| plugin:plugin/Scenario Framework 1.0.0 -> 1.1.0 Update - phase 2 | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| plugin:plugin/Socket Spawner | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| plugin:plugin/Terrain Edges Finder | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| plugin:plugin/Terrain Entity Variant Replacement | duplicate-of | duplicate-of:plugin:SCR_TerrainEntityVariantReplacementPlugin (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_TerrainEntityVariantReplacementPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| plugin:plugin/Terrain Slope Viewer | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| plugin:plugin/Verify Items | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| plugin:plugin/Verify Slot Entities | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| plugin:plugin/World Data Export Plugin | duplicate-of | duplicate-of:plugin:WorldDataExport (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldDataExport at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| plugin:plugin/World Entities Statistics | duplicate-of | duplicate-of:plugin:SCR_WorldEntitiesStatisticsPlugin (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_WorldEntitiesStatisticsPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| plugin:plugin/World Window DataDrop Plugin | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| plugin:plugin/WorldTest Plugin | duplicate-of | duplicate-of:plugin:WorldTestPlugin (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldTestPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| plugin:plugin/[Experimental] World Entity Setup (LOAD the world after this, do NOT save!) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| schema:Pacejka | absent-in-build | class not in 1.9.0.42: no script declaration, no L08 class, no image string equal to the name (PROOF-RULES 2.6, three checks); the engine refuses CreateContainer for it | EV-DEC124-001 |
| schema:SCR_ChangeBallisticPageAction | absent-in-build | not in any 1.9.0.42 pak text, L08 read or exe string; E10 saw it on 1.8.0.13 only; checks in EV-LB-002 | EV-LB-002 |
| ui:WorldEditor/context-item/Hierarchy/default/Delete | excluded-policy | DEC-056 ruling 15: risk destructive (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:WorldEditor/context-item/Hierarchy/entity/Apply Changes to Prefab | excluded-policy | Deny-list floor: the row's own label "Apply Changes to Prefab" equals the label "Apply Changes to Prefab" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/context-item/Hierarchy/entity/Delete | excluded-policy | DEC-056 ruling 15: risk destructive (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:WorldEditor/context-item/Resource Browser/folder/Delete | excluded-policy | DEC-056 ruling 15: risk destructive (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:WorldEditor/context-item/Viewport/Apply Changes to Prefab | excluded-policy | Deny-list floor: the row's own label "Apply Changes to Prefab" equals the label "Apply Changes to Prefab" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/context-item/Viewport/Delete | excluded-policy | DEC-056 ruling 15: risk destructive (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:WorldEditor/control/Navmesh Tool/Save As | excluded-policy | Deny-list floor: the row's own label "Save As" equals the label "Save As" on policy deny_lists.openers_main_never_invokes.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/control/User Profile/@WBEditBox.1 | excluded-policy | DEC-056 ruling 15: risk credential (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:WorldEditor/control/User Profile/@WBEditBox.2 | excluded-policy | DEC-056 ruling 15: risk credential (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:WorldEditor/control/User Profile/Forgot Password? | excluded-policy | DEC-056 ruling 15: risk credential (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:WorldEditor/control/Vector Tool/Delete | excluded-policy | DEC-056 ruling 15: risk destructive (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:WorldEditor/control/resourcesDock/resourceBrowserDockContents/Import | excluded-policy | Deny-list floor: the row's own label "Import" equals the label "Import" on policy deny_lists.openers_main_never_invokes.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/dialog/User Profile | excluded-policy | Deny-list floor: the row's own label "User Profile" equals the label "User Profile" on policy deny_lists.openers_main_never_invokes.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/menu-item/Entities/Apply Changes to Prefab | excluded-policy | Deny-list floor: the row's own label "Apply Changes to Prefab" equals the label "Apply Changes to Prefab" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/menu-item/Entities/Delete/From Prefab Shift+Delete | excluded-policy | Deny-list floor: the row's own label "From Prefab Shift+Delete" equals the label "From Prefab Shift+Delete" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/menu-item/Entities/Delete/From World Delete | excluded-policy | Deny-list floor: the row's own label "From World Delete" equals the label "From World Delete" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/menu-item/File/EMCP2_sandbox%2F_throwaway%2FW12%2Fworlds%2FEMCP_W12_Tiny.ent | absent-in-build | Recent-files entry, L02 1.9.0.37 only. The 1.9.0.42 File menu walk (EV-F4-L1-012, 10 item lines: the P4 Tiny recent entry, Exit, Force Save All, Go to World File, Load World, New World, Options..., Save World, Save World As, Save with Options) does not show it. g9ui K04 route: re-walk the File menu, not reproduced -> absent-in-build. The id holds MRU history, not a build feature (K04 key-rule note) | EV-F4R3WE-003 |
| ui:WorldEditor/menu-item/File/Exit | excluded-policy | DEC-056 ruling 15: risk destructive (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:WorldEditor/menu-item/File/Force Save All | excluded-policy | DEC-056 ruling 15: risk destructive (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:WorldEditor/menu-item/File/New World | excluded-policy | DEC-056 ruling 15: risk destructive (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:WorldEditor/menu-item/File/Save World As | excluded-policy | DEC-056 ruling 15: risk destructive (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:WorldEditor/menu-item/File/Save with Options | excluded-policy | Deny-list floor: the row's own label "Save with Options" equals the label "Save with Options" on policy deny_lists.openers_main_never_invokes.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/menu-item/Game/Save RDB Cache | excluded-policy | Deny-list floor: the row's own label "Save RDB Cache" equals the label "Save RDB Cache" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/menu-item/Plugins/BIKI/Export Terrain Statistics | excluded-policy | Deny-list floor: the row's own label "Export Terrain Statistics" equals the label "Export Terrain Statistics" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/menu-item/Plugins/Build shore map | excluded-policy | Deny-list floor: the row's own label "Build shore map" equals the label "Build shore map" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/menu-item/Plugins/Building Destruction/Missing Ruin Prefabs Creator | excluded-policy | Deny-list floor: the row's own label "Missing Ruin Prefabs Creator" equals the label "Missing Ruin Prefabs Creator" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/menu-item/Plugins/Building Destruction/Ruin Prefab Assigner | excluded-policy | Deny-list floor: the row's own label "Ruin Prefab Assigner" equals the label "Ruin Prefab Assigner" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/menu-item/Plugins/Generate projectile wind data | excluded-policy | Deny-list floor: the row's own label "Generate projectile wind data" equals the label "Generate projectile wind data" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/menu-item/Plugins/Import Shapefile | excluded-policy | Deny-list floor: the row's own label "Import Shapefile" equals the label "Import Shapefile" on policy deny_lists.openers_main_never_invokes.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/menu-item/Plugins/Import%2FExport/CSV Object Import | excluded-policy | Deny-list floor: the row's own label "CSV Object Import" equals the label "CSV Object Import" on policy deny_lists.openers_main_never_invokes.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/menu-item/Plugins/Import%2FExport/Export Geographic Data | excluded-policy | Deny-list floor: the row's own label "Export Geographic Data" equals the label "Export Geographic Data" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/menu-item/Plugins/In-game Editor/Create%2FUpdate Selected Editable Prefabs | excluded-policy | Deny-list floor: the row's own label "Create/Update Selected Editable Prefabs" equals the label "Create/Update Selected Editable Prefabs" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/menu-item/Plugins/In-game Editor/Update All Editable Prefabs | excluded-policy | Deny-list floor: the row's own label "Update All Editable Prefabs" equals the label "Update All Editable Prefabs" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/menu-item/Plugins/Map Exporter | excluded-policy | Deny-list floor: the row's own label "Map Exporter" equals the label "Map Exporter" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/menu-item/Plugins/Prefab Structure/Prefab Structure Creation | excluded-policy | Deny-list floor: the row's own label "Prefab Structure Creation" equals the label "Prefab Structure Creation" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/menu-item/Plugins/Prefab Structure/Prefab Structure Filling | excluded-policy | Deny-list floor: the row's own label "Prefab Structure Filling" equals the label "Prefab Structure Filling" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/menu-item/Plugins/Regenerate river flow-maps | excluded-policy | Deny-list floor: the row's own label "Regenerate river flow-maps" equals the label "Regenerate river flow-maps" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/menu-item/Plugins/Settings/Clear All Settings | excluded-policy | DEC-056 ruling 15: risk destructive (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:WorldEditor/menu-item/Plugins/Settings/Create%2FUpdate Selected Editable Prefabs | excluded-policy | Deny-list floor: the row's own label "Create/Update Selected Editable Prefabs" equals the label "Create/Update Selected Editable Prefabs" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/menu-item/Plugins/Settings/Map Exporter | excluded-policy | Deny-list floor: the row's own label "Map Exporter" equals the label "Map Exporter" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/menu-item/Plugins/World Setup/Entities Setup | excluded-policy | Deny-list floor: the row's own label "Entities Setup" equals the label "Entities Setup" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/menu-item/Plugins/World Setup/Terrain Entity Variant Replacement | excluded-policy | Deny-list floor: the row's own label "Terrain Entity Variant Replacement" equals the label "Terrain Entity Variant Replacement" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/menu-item/Plugins/World Setup/[Experimental] World Entity Setup (LOAD the world after this, do NOT save!) | excluded-policy | Deny-list floor: the row's own label "[Experimental] World Entity Setup (LOAD the world after this, do NOT save!)" equals the label "[Experimental] World Entity Setup (LOAD the world after this, do NOT save!)" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/menu-item/Tools/Bake MLOD Texture | excluded-policy | Deny-list floor: the row's own label "Bake MLOD Texture" equals the label "Bake MLOD Texture" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/menu-item/Tools/Export Map data | excluded-policy | Deny-list floor: the row's own label "Export Map data" equals the label "Export Map data" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/menu-item/Window/Reset Default Layouts | excluded-policy | DEC-056 ruling 15: risk destructive (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:WorldEditor/menu/Copy view link | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| ui:WorldEditor/menu/Create new world | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| ui:WorldEditor/menu/Entities/Delete | excluded-policy | DEC-056 ruling 15: risk destructive (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:WorldEditor/menu/Force Save All | excluded-policy | risk destructive; never invoked by a tool, Appendix B; owner sign-off OI-W8-2 (wave proposal, DEC-076 OI-W8-2, docs/v2/inbox/w8/rows.jsonl); owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-004 |
| ui:WorldEditor/menu/Reload game scripts | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| ui:WorldEditor/menu/Save world as | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| ui:WorldEditor/option/Coords Tool/Use Web Prefix | absent-in-build | R4-options-shortcuts: the 1.9.0.42 Coords Tool grid was read in full (PropertyGridBC gridRowCount 7, 7 held: Coordinates, Position, Rotation, Map Coordinates, Data, Use Full Link, Entries; walk p4-l04-hand-tool-coords-walk.json) and holds no Use Web Prefix field; SCR_CoordsTool at 1.9.0.42 (E03, pak scripts/WorkbenchGame/WorldEditor/SCR_CoordsTool.c) has the attributes m_vPosition, m_vRotation, m_sMapCoordinates, m_bUseFullLink ("Use full link and save/load world, otherwise only save/load coordinates", not the wiki's web prefix) and m_aEntries. The web-prefix switch exists only as SCR_FloatersFinderPlugin.m_bUseWebPrefix (another plugin). Not a rename: Use Full Link means something else. Absence proved by a full walk (g9ui K04/K11 rule) | EV-F4R4-OPTSC-002 |
| ui:WorldEditor/panel/Create panel | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| ui:WorldEditor/panel/Hierarchy panel | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| ui:WorldEditor/panel/Log Console panel | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| ui:WorldEditor/panel/Object Properties panel | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| ui:WorldEditor/panel/Prefab Library panel | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| ui:WorldEditor/panel/Resource Browser panel | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| ui:WorldEditor/panel/Tool Properties panel | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| ui:WorldEditor/shortcut/Terrain Creation Tool/Info & Diags/visualize surface layers painted on the terrain ground | not-automatable | g9ui.md K09 / EXECUTION section 4 R3 route, as C9-fixes.md item 4 restates it: a curated E07 row with a stated key and a described key path (the wiki page: press Ctrl+X in World Editor's viewport while in the Info & Diags tab), a hard-coded canvas key outside the shortcut store and every menu (no action of this name in the E06 1.9.0.42 export); wb_gui has no key-send action (src/tools/wb-gui.ts READ_ACTIONS/MUTATING_ACTIONS), so no tool can send or observe this key. Held for main by EV-F4R3RESTUI-003 (C9-fixes item 4 not adopted then). Owner signed the class: DEC-123 R3. | EV-F4R3RESTUI-003 |
| ui:WorldEditor/shortcut/Top Bar/Copy selected object | subsumed-by | F4 D2 (shared-label rule): wiki shortcut 'Copy selected object' [Ctrl+C] is the same action as live 1.9.0.42 menu-item 'Copy' [Ctrl+C] in WorldEditor (same key, shared label word, read and agreed). A shortcut row is driven through the action it binds. | EV-F4D2-001 |
| ui:WorldEditor/shortcut/Top Bar/Create new World | subsumed-by | F4 D2 (shared-label rule): wiki shortcut 'Create new World' [Ctrl+N] is the same action as live 1.9.0.42 menu-item 'New World' [Ctrl+N] in WorldEditor (same key, shared label word, read and agreed). A shortcut row is driven through the action it binds. | EV-F4D2-001 |
| ui:WorldEditor/shortcut/Top Bar/Cut selected object | subsumed-by | F4 D2 (shared-label rule): wiki shortcut 'Cut selected object' [Ctrl+X] is the same action as live 1.9.0.42 menu-item 'Cut' [Ctrl+X] in WorldEditor (same key, shared label word, read and agreed). A shortcut row is driven through the action it binds. | EV-F4D2-001 |
| ui:WorldEditor/shortcut/Top Bar/Move Tool | subsumed-by | F4 D2 (shared-label rule): wiki shortcut 'Move Tool' [W] is the same action as live 1.9.0.42 menu-item 'Move' [W] in WorldEditor (same key, shared label word, read and agreed). A shortcut row is driven through the action it binds. | EV-F4D2-001 |
| ui:WorldEditor/shortcut/Top Bar/Redo last action | subsumed-by | F4 D2 (shared-label rule): wiki shortcut 'Redo last action' [Ctrl+Y] is the same action as live 1.9.0.42 menu-item 'Redo' [Ctrl+Y] in WorldEditor (same key, shared label word, read and agreed). A shortcut row is driven through the action it binds. | EV-F4D2-001 |
| ui:WorldEditor/shortcut/Top Bar/Rotate Tool | subsumed-by | F4 D2 (shared-label rule): wiki shortcut 'Rotate Tool' [E] is the same action as live 1.9.0.42 menu-item 'Rotate' [E] in WorldEditor (same key, shared label word, read and agreed). A shortcut row is driven through the action it binds. | EV-F4D2-001 |
| ui:WorldEditor/shortcut/Top Bar/Scale Tool | subsumed-by | F4 D2 (shared-label rule): wiki shortcut 'Scale Tool' [R] is the same action as live 1.9.0.42 menu-item 'Scale' [R] in WorldEditor (same key, shared label word, read and agreed). A shortcut row is driven through the action it binds. | EV-F4D2-001 |
| ui:WorldEditor/shortcut/Top Bar/Toggle Gizmo Space | subsumed-by | F4 D2 (shared-label rule): wiki shortcut 'Toggle Gizmo Space' [X] is the same action as live 1.9.0.42 toolbar-button 'Toggle Gizmo Space' [X] in WorldEditor (same key, shared label word, read and agreed). A shortcut row is driven through the action it binds. | EV-F4D2-001 |
| ui:WorldEditor/shortcut/Top Bar/Undo last action | subsumed-by | F4 D2 (shared-label rule): wiki shortcut 'Undo last action' [Ctrl+Z] is the same action as live 1.9.0.42 menu-item 'Undo' [Ctrl+Z] in WorldEditor (same key, shared label word, read and agreed). A shortcut row is driven through the action it binds. | EV-F4D2-001 |
| ui:WorldEditor/shortcut/Top Bar/Vector Entity Tool | subsumed-by | F4 D2 (shared-label rule): wiki shortcut 'Vector Entity Tool' [V] is the same action as live 1.9.0.42 menu-item 'Vector Tool' [V] in WorldEditor (same key, shared label word, read and agreed). A shortcut row is driven through the action it binds. | EV-F4D2-001 |
| ui:WorldEditor/shortcut/World Editor Plugins/Bake MLOD Texture | excluded-policy | Deny-list floor: the row's own label "Bake MLOD Texture" equals the label "Bake MLOD Texture" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/shortcut/World Editor Plugins/Build shore map | excluded-policy | Deny-list floor: the row's own label "Build shore map" equals the label "Build shore map" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/shortcut/World Editor Plugins/CSV Object Import | excluded-policy | Deny-list floor: the row's own label "CSV Object Import" equals the label "CSV Object Import" on policy deny_lists.openers_main_never_invokes.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/shortcut/World Editor Plugins/Create%2FUpdate Selected Editable Prefabs | excluded-policy | Deny-list floor: the row's own label "Create/Update Selected Editable Prefabs" equals the label "Create/Update Selected Editable Prefabs" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/shortcut/World Editor Plugins/Entities Setup | excluded-policy | Deny-list floor: the row's own label "Entities Setup" equals the label "Entities Setup" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/shortcut/World Editor Plugins/Export Map data | excluded-policy | Deny-list floor: the row's own label "Export Map data" equals the label "Export Map data" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/shortcut/World Editor Plugins/Import Shapefile | excluded-policy | Deny-list floor: the row's own label "Import Shapefile" equals the label "Import Shapefile" on policy deny_lists.openers_main_never_invokes.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/shortcut/World Editor Plugins/Map Exporter | excluded-policy | Deny-list floor: the row's own label "Map Exporter" equals the label "Map Exporter" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/shortcut/World Editor Plugins/Missing Ruin Prefabs Creator | excluded-policy | Deny-list floor: the row's own label "Missing Ruin Prefabs Creator" equals the label "Missing Ruin Prefabs Creator" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/shortcut/World Editor Plugins/Prefab Structure Creation | excluded-policy | Deny-list floor: the row's own label "Prefab Structure Creation" equals the label "Prefab Structure Creation" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/shortcut/World Editor Plugins/Prefab Structure Filling | excluded-policy | Deny-list floor: the row's own label "Prefab Structure Filling" equals the label "Prefab Structure Filling" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/shortcut/World Editor Plugins/Regenerate river flow-maps | excluded-policy | Deny-list floor: the row's own label "Regenerate river flow-maps" equals the label "Regenerate river flow-maps" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/shortcut/World Editor Plugins/Ruin Prefab Assigner | excluded-policy | Deny-list floor: the row's own label "Ruin Prefab Assigner" equals the label "Ruin Prefab Assigner" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/shortcut/World Editor Plugins/Terrain Entity Variant Replacement | excluded-policy | Deny-list floor: the row's own label "Terrain Entity Variant Replacement" equals the label "Terrain Entity Variant Replacement" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/shortcut/World Editor Plugins/Update All Editable Prefabs | excluded-policy | Deny-list floor: the row's own label "Update All Editable Prefabs" equals the label "Update All Editable Prefabs" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/shortcut/World Editor Plugins/[Experimental] World Entity Setup (LOAD the world after this, do NOT save!) | excluded-policy | Deny-list floor: the row's own label "[Experimental] World Entity Setup (LOAD the world after this, do NOT save!)" equals the label "[Experimental] World Entity Setup (LOAD the world after this, do NOT save!)" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/shortcut/World Editor/Apply Changes to Prefab | excluded-policy | Deny-list floor: the row's own label "Apply Changes to Prefab" equals the label "Apply Changes to Prefab" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| withheld (D4): 51 chars, sha256 3a2687bd7603b480 | excluded-policy | DEC-056 ruling 15: risk destructive (plan 1.4; policy risk_overrides.destructive needs a disposition): documented and walked read-only, never committed by a tool; the owner signs the exclusion. Same disposition as every other destructive Exit/withheld (D4): 14 chars, sha256 73b4e24b84c90bfe row (EV-P4-exit-002, incl. ui:WorldEditor/menu-item/File/Force Save All). Owner signed the class: DEC-123 R3. | EV-F4R3RESTUI-003 |
| ui:WorldEditor/shortcut/World Editor/New World | excluded-policy | DEC-056 ruling 15: risk destructive (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:WorldEditor/shortcut/World Editor/Save with Options | excluded-policy | Deny-list floor: the row's own label "Save with Options" equals the label "Save with Options" on policy deny_lists.openers_main_never_invokes.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/status-item/statusBar/0.00 400.00 0.00 [dir: 0.000 0.000 1.000 = north] | duplicate-of | Same widget: both rows have locator Arma4WorkbenchApp.worldEditorMain.statusBar.QLabel ordinal 1; the old id held the live coordinate text (L01 1.9.0.37), the 1.9.0.42 walk (EV-F4-L1-013) keys it as statusBar/coordinates with that text kept out of the key. g9ui K04; K02 refuter: duplicate-of the current row is G1-valid | EV-F4R3WE-003 |
| ui:WorldEditor/status-item/statusBar/Version 1.8.0.13 (production) | absent-in-build | Status-bar version text is part of the id; this build's string is gone and the same widget's 'Version 1.9.0.42 (production)' row exists with L01+L03 sources on 1.9.0.42; listed in diff-builds rows.removed (EV-F4D1-001). | EV-F4D1-001 |
| ui:WorldEditor/status-item/statusBar/Version 1.9.0.37 (production) | absent-in-build | Status-bar version text is part of the id; this build's string is gone and the same widget's 'Version 1.9.0.42 (production)' row exists with L01+L03 sources on 1.9.0.42; listed in diff-builds rows.removed (EV-F4D1-001). | EV-F4D1-001 |
| ui:WorldEditor/toolbar-button/Top Bar/Import Shapefile | excluded-policy | Deny-list floor: the row's own label "Import Shapefile" equals the label "Import Shapefile" on policy deny_lists.openers_main_never_invokes.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/toolbar-button/toolBar/Copy | subsumed-by | same QAction object (this+0x458) added to the toolBar toolbar at 0x14028f4b0 (0x14028f370) and to the Edit menu at 0x14028479a (0x1402846c0/0x14028dbb0); label from entry "Copy" (Def+0x2c0); toolbar-button vs menu-item, so subsumed-by (precedent EV-F4R3SUB-001) | EV-TBSUB-001 |
| ui:WorldEditor/toolbar-button/toolBar/Cut | subsumed-by | same QAction object (this+0x478) added to the toolBar toolbar at 0x14028f4d8 (0x14028f370) and to the Edit menu at 0x1402847ea (0x1402846c0/0x14028dbb0); label from entry "Cut" (Def+0x330); toolbar-button vs menu-item, so subsumed-by (precedent EV-F4R3SUB-001) | EV-TBSUB-001 |
| ui:WorldEditor/toolbar-button/toolBar/Load World | subsumed-by | same QAction object (this+0x410) added to the toolBar toolbar at 0x14028f432 (0x14028f370) and to the File menu at 0x14028dbec (0x1402846c0/0x14028dbb0); label from entry World Editor "Load World" (Def+0x100), bind via 0x14028df90 in 0x140280820; toolbar-button vs menu-item, so subsumed-by (precedent EV-F4R3SUB-001) | EV-TBSUB-001 |
| ui:WorldEditor/toolbar-button/toolBar/New World | excluded-policy | DEC-056 ruling 15: risk destructive (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:WorldEditor/toolbar-button/toolBar/Paste on Same Position | subsumed-by | same QAction object (this+0x468) added to the toolBar toolbar at 0x14028f4c4 (0x14028f370) and to the Edit menu at 0x1402847c2 (0x1402846c0/0x14028dbb0); label from entry "Paste on Same Position" (Def+0x410); toolbar-button vs menu-item, so subsumed-by (precedent EV-F4R3SUB-001) | EV-TBSUB-001 |
| ui:WorldEditor/toolbar-button/toolBar/Redo | subsumed-by | same QAction object (this+0x450) added to the toolBar toolbar at 0x14028f48f (0x14028f370) and to the Edit menu at 0x140284779 (0x1402846c0/0x14028dbb0); label from entry Common "Redo" (Workbench+0x3e0); toolbar-button vs menu-item, so subsumed-by (precedent EV-F4R3SUB-001) | EV-TBSUB-001 |
| ui:WorldEditor/toolbar-button/toolBar/Undo | subsumed-by | same QAction object (this+0x448) added to the toolBar toolbar at 0x14028f47b (0x14028f370) and to the Edit menu at 0x140284765 (0x1402846c0/0x14028dbb0); label from entry Common "Undo" (Workbench+0x370); toolbar-button vs menu-item, so subsumed-by (precedent EV-F4R3SUB-001) | EV-TBSUB-001 |
| ui:WorldEditor/toolbar-button/toolbarBasicTools/Bounding Volume Tool | subsumed-by | same QAction object: the World Editor tool loop in 0x14028f370 creates one action per module tool (text = tool name) and adds that one object to toolbarBasicTools (this+0x608, addAction 0x14028fbdc) and to the &Tools menu (this+0x5e8, addAction 0x14028fbec); toolbar-button vs menu-item, so subsumed-by (precedent EV-F4R3SUB-001) | EV-TBSUB-001 |
| ui:WorldEditor/toolbar-button/toolbarBasicTools/Ground Manipulation Tool | subsumed-by | same QAction object: the World Editor tool loop in 0x14028f370 creates one action per module tool (text = tool name) and adds that one object to toolbarBasicTools (this+0x608, addAction 0x14028fbdc) and to the &Tools menu (this+0x5e8, addAction 0x14028fbec); toolbar-button vs menu-item, so subsumed-by (precedent EV-F4R3SUB-001) | EV-TBSUB-001 |
| ui:WorldEditor/toolbar-button/toolbarBasicTools/Move | subsumed-by | same QAction object: the World Editor tool loop in 0x14028f370 creates one action per module tool (text = tool name) and adds that one object to toolbarBasicTools (this+0x608, addAction 0x14028fbdc) and to the &Tools menu (this+0x5e8, addAction 0x14028fbec); toolbar-button vs menu-item, so subsumed-by (precedent EV-F4R3SUB-001) | EV-TBSUB-001 |
| ui:WorldEditor/toolbar-button/toolbarBasicTools/Navmesh Tool | subsumed-by | same QAction object: the World Editor tool loop in 0x14028f370 creates one action per module tool (text = tool name) and adds that one object to toolbarBasicTools (this+0x608, addAction 0x14028fbdc) and to the &Tools menu (this+0x5e8, addAction 0x14028fbec); toolbar-button vs menu-item, so subsumed-by (precedent EV-F4R3SUB-001) | EV-TBSUB-001 |
| ui:WorldEditor/toolbar-button/toolbarBasicTools/RoadNetwork Tool | subsumed-by | same QAction object: the World Editor tool loop in 0x14028f370 creates one action per module tool (text = tool name) and adds that one object to toolbarBasicTools (this+0x608, addAction 0x14028fbdc) and to the &Tools menu (this+0x5e8, addAction 0x14028fbec); toolbar-button vs menu-item, so subsumed-by (precedent EV-F4R3SUB-001) | EV-TBSUB-001 |
| ui:WorldEditor/toolbar-button/toolbarBasicTools/Rotate | subsumed-by | same QAction object: the World Editor tool loop in 0x14028f370 creates one action per module tool (text = tool name) and adds that one object to toolbarBasicTools (this+0x608, addAction 0x14028fbdc) and to the &Tools menu (this+0x5e8, addAction 0x14028fbec); toolbar-button vs menu-item, so subsumed-by (precedent EV-F4R3SUB-001) | EV-TBSUB-001 |
| ui:WorldEditor/toolbar-button/toolbarBasicTools/Scale | subsumed-by | same QAction object: the World Editor tool loop in 0x14028f370 creates one action per module tool (text = tool name) and adds that one object to toolbarBasicTools (this+0x608, addAction 0x14028fbdc) and to the &Tools menu (this+0x5e8, addAction 0x14028fbec); toolbar-button vs menu-item, so subsumed-by (precedent EV-F4R3SUB-001) | EV-TBSUB-001 |
| ui:WorldEditor/toolbar-button/toolbarBasicTools/Terrain Tool | subsumed-by | same QAction object: the World Editor tool loop in 0x14028f370 creates one action per module tool (text = tool name) and adds that one object to toolbarBasicTools (this+0x608, addAction 0x14028fbdc) and to the &Tools menu (this+0x5e8, addAction 0x14028fbec); toolbar-button vs menu-item, so subsumed-by (precedent EV-F4R3SUB-001) | EV-TBSUB-001 |
| ui:WorldEditor/toolbar-button/toolbarBasicTools/Vector Tool | subsumed-by | same QAction object: the World Editor tool loop in 0x14028f370 creates one action per module tool (text = tool name) and adds that one object to toolbarBasicTools (this+0x608, addAction 0x14028fbdc) and to the &Tools menu (this+0x5e8, addAction 0x14028fbec); toolbar-button vs menu-item, so subsumed-by (precedent EV-F4R3SUB-001) | EV-TBSUB-001 |
| ui:WorldEditor/toolbar-button/toolbarScriptedTools/Autospawner Tool | subsumed-by | same QAction object: the World Editor tool loop in 0x14028f370 creates one action per module tool (text = tool name) and adds that one object to toolbarScriptedTools (this+0x610, addAction 0x14028fbdc) and to the &Tools menu (this+0x5e8, addAction 0x14028fbec); toolbar-button vs menu-item, so subsumed-by (precedent EV-F4R3SUB-001) | EV-TBSUB-001 |
| ui:WorldEditor/toolbar-button/toolbarScriptedTools/Autotest Tool | subsumed-by | same QAction object: the World Editor tool loop in 0x14028f370 creates one action per module tool (text = tool name) and adds that one object to toolbarScriptedTools (this+0x610, addAction 0x14028fbdc) and to the &Tools menu (this+0x5e8, addAction 0x14028fbec); toolbar-button vs menu-item, so subsumed-by (precedent EV-F4R3SUB-001) | EV-TBSUB-001 |
| ui:WorldEditor/toolbar-button/toolbarScriptedTools/Bake MLOD Texture | excluded-policy | Deny-list floor: the row's own label "Bake MLOD Texture" equals the label "Bake MLOD Texture" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/toolbar-button/toolbarScriptedTools/Batch prefabs operations tool | subsumed-by | same QAction object: the World Editor tool loop in 0x14028f370 creates one action per module tool (text = tool name) and adds that one object to toolbarScriptedTools (this+0x610, addAction 0x14028fbdc) and to the &Tools menu (this+0x5e8, addAction 0x14028fbec); toolbar-button vs menu-item, so subsumed-by (precedent EV-F4R3SUB-001) | EV-TBSUB-001 |
| ui:WorldEditor/toolbar-button/toolbarScriptedTools/Coords Tool | subsumed-by | same QAction object: the World Editor tool loop in 0x14028f370 creates one action per module tool (text = tool name) and adds that one object to toolbarScriptedTools (this+0x610, addAction 0x14028fbdc) and to the &Tools menu (this+0x5e8, addAction 0x14028fbec); toolbar-button vs menu-item, so subsumed-by (precedent EV-F4R3SUB-001) | EV-TBSUB-001 |
| ui:WorldEditor/toolbar-button/toolbarScriptedTools/Destructible Prefab Finder Tool | subsumed-by | same QAction object: the World Editor tool loop in 0x14028f370 creates one action per module tool (text = tool name) and adds that one object to toolbarScriptedTools (this+0x610, addAction 0x14028fbdc) and to the &Tools menu (this+0x5e8, addAction 0x14028fbec); toolbar-button vs menu-item, so subsumed-by (precedent EV-F4R3SUB-001) | EV-TBSUB-001 |
| ui:WorldEditor/toolbar-button/toolbarScriptedTools/Destruction indices assign tool | subsumed-by | same QAction object: the World Editor tool loop in 0x14028f370 creates one action per module tool (text = tool name) and adds that one object to toolbarScriptedTools (this+0x610, addAction 0x14028fbdc) and to the &Tools menu (this+0x5e8, addAction 0x14028fbec); toolbar-button vs menu-item, so subsumed-by (precedent EV-F4R3SUB-001) | EV-TBSUB-001 |
| ui:WorldEditor/toolbar-button/toolbarScriptedTools/Entity Replacer | subsumed-by | same QAction object: the World Editor tool loop in 0x14028f370 creates one action per module tool (text = tool name) and adds that one object to toolbarScriptedTools (this+0x610, addAction 0x14028fbdc) and to the &Tools menu (this+0x5e8, addAction 0x14028fbec); toolbar-button vs menu-item, so subsumed-by (precedent EV-F4R3SUB-001) | EV-TBSUB-001 |
| ui:WorldEditor/toolbar-button/toolbarScriptedTools/Export Map data | excluded-policy | Deny-list floor: the row's own label "Export Map data" equals the label "Export Map data" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:WorldEditor/toolbar-button/toolbarScriptedTools/Measure Tool | subsumed-by | same QAction object: the World Editor tool loop in 0x14028f370 creates one action per module tool (text = tool name) and adds that one object to toolbarScriptedTools (this+0x610, addAction 0x14028fbdc) and to the &Tools menu (this+0x5e8, addAction 0x14028fbec); toolbar-button vs menu-item, so subsumed-by (precedent EV-F4R3SUB-001) | EV-TBSUB-001 |
| ui:WorldEditor/toolbar-button/toolbarScriptedTools/Object Brush | subsumed-by | same QAction object: the World Editor tool loop in 0x14028f370 creates one action per module tool (text = tool name) and adds that one object to toolbarScriptedTools (this+0x610, addAction 0x14028fbdc) and to the &Tools menu (this+0x5e8, addAction 0x14028fbec); toolbar-button vs menu-item, so subsumed-by (precedent EV-F4R3SUB-001) | EV-TBSUB-001 |
| ui:WorldEditor/toolbar-button/toolbarScriptedTools/Object Selection Brush | subsumed-by | same QAction object: the World Editor tool loop in 0x14028f370 creates one action per module tool (text = tool name) and adds that one object to toolbarScriptedTools (this+0x610, addAction 0x14028fbdc) and to the &Tools menu (this+0x5e8, addAction 0x14028fbec); toolbar-button vs menu-item, so subsumed-by (precedent EV-F4R3SUB-001) | EV-TBSUB-001 |
| ui:WorldEditor/toolbar-button/toolbarScriptedTools/Parallel Shape Tool | subsumed-by | same QAction object: the World Editor tool loop in 0x14028f370 creates one action per module tool (text = tool name) and adds that one object to toolbarScriptedTools (this+0x610, addAction 0x14028fbdc) and to the &Tools menu (this+0x5e8, addAction 0x14028fbec); toolbar-button vs menu-item, so subsumed-by (precedent EV-F4R3SUB-001) | EV-TBSUB-001 |
| ui:WorldEditor/toolbar-button/toolbarScriptedTools/Prefab Bone-Snapping Tool | subsumed-by | same QAction object: the World Editor tool loop in 0x14028f370 creates one action per module tool (text = tool name) and adds that one object to toolbarScriptedTools (this+0x610, addAction 0x14028fbdc) and to the &Tools menu (this+0x5e8, addAction 0x14028fbec); toolbar-button vs menu-item, so subsumed-by (precedent EV-F4R3SUB-001) | EV-TBSUB-001 |
| ui:WorldEditor/toolbar-button/toolbarScriptedTools/Prefab Destruction Setup Tool | subsumed-by | same QAction object: the World Editor tool loop in 0x14028f370 creates one action per module tool (text = tool name) and adds that one object to toolbarScriptedTools (this+0x610, addAction 0x14028fbdc) and to the &Tools menu (this+0x5e8, addAction 0x14028fbec); toolbar-button vs menu-item, so subsumed-by (precedent EV-F4R3SUB-001) | EV-TBSUB-001 |
| ui:WorldEditor/toolbar-button/toolbarScriptedTools/Prefab Management Tool | subsumed-by | same QAction object: the World Editor tool loop in 0x14028f370 creates one action per module tool (text = tool name) and adds that one object to toolbarScriptedTools (this+0x610, addAction 0x14028fbdc) and to the &Tools menu (this+0x5e8, addAction 0x14028fbec); toolbar-button vs menu-item, so subsumed-by (precedent EV-F4R3SUB-001) | EV-TBSUB-001 |
| ui:WorldEditor/toolbar-button/toolbarScriptedTools/Shape Area Tool | subsumed-by | same QAction object: the World Editor tool loop in 0x14028f370 creates one action per module tool (text = tool name) and adds that one object to toolbarScriptedTools (this+0x610, addAction 0x14028fbdc) and to the &Tools menu (this+0x5e8, addAction 0x14028fbec); toolbar-button vs menu-item, so subsumed-by (precedent EV-F4R3SUB-001) | EV-TBSUB-001 |
| ui:WorldEditor/toolbar-button/toolbarScriptedTools/Shape Brush Tool | subsumed-by | same QAction object: the World Editor tool loop in 0x14028f370 creates one action per module tool (text = tool name) and adds that one object to toolbarScriptedTools (this+0x610, addAction 0x14028fbdc) and to the &Tools menu (this+0x5e8, addAction 0x14028fbec); toolbar-button vs menu-item, so subsumed-by (precedent EV-F4R3SUB-001) | EV-TBSUB-001 |
| ui:WorldEditor/toolbar-button/toolbarScriptedTools/Windows Prefabs Generator Tool | subsumed-by | same QAction object: the World Editor tool loop in 0x14028f370 creates one action per module tool (text = tool name) and adds that one object to toolbarScriptedTools (this+0x610, addAction 0x14028fbdc) and to the &Tools menu (this+0x5e8, addAction 0x14028fbec); toolbar-button vs menu-item, so subsumed-by (precedent EV-F4R3SUB-001) | EV-TBSUB-001 |
| ui:WorldEditor/toolbar/Entity select filter | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| ui:WorldEditor/toolbar/Go to world file | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| ui:WorldEditor/toolbar/Select parent entities | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| ui:WorldEditor/toolbar/Toggle gizmo space | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
