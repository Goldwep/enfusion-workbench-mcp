# Census: ResourceManager

6742 rows (49 aggregate excluded).

## What it is

Module ResourceManager: api 536, cli 33, file 9, link 2, mcp 24, net 119, plugin 245, schema 5072, setting 78, ui 624. Seen in builds 1.8.0.13 to 1.9.0.42.

Surfaces:

- class AddonBuildInfoTool (api:AddonBuildInfoTool)
- class BakeMLODPlugin (api:BakeMLODPlugin)
- class BatchTextureProcessorPlugin (api:BatchTextureProcessorPlugin)
- class EBTConfigPlugin (api:EBTConfigPlugin)
- class NewMlodBakerPlugin (api:NewMlodBakerPlugin)
- class ResaveMetaPlugin (api:ResaveMetaPlugin)
- class ResavePlugin (api:ResavePlugin)
- class ResourceImportPlugin (api:ResourceImportPlugin)
- class ResourceManager (api:ResourceManager)
- class ResourceManagerPlugin (api:ResourceManagerPlugin): Import pipeline hooks: OnRegisterResource, OnBuildResource, OnRenameResource, OnGetMaterialGenerateDir, OnGetMaterialClassName, OnMaterialCreated
- class ResourceProcessorPlugin (api:ResourceProcessorPlugin)
- class SCR_BIKIBulletHelper (api:SCR_BIKIBulletHelper)
- ... 158 more

## By dimension and tier

| dim | T0 | T1 | T2 | T3 | T4 | T5 | total |
| --- | --- | --- | --- | --- | --- | --- | --- |
| api | 47 | 6 | 477 | 1 | 0 | 5 | 536 |
| cli | 11 | 1 | 21 | 0 | 0 | 0 | 33 |
| file | 6 | 0 | 1 | 2 | 0 | 0 | 9 |
| link | 0 | 0 | 2 | 0 | 0 | 0 | 2 |
| mcp | 2 | 0 | 3 | 13 | 0 | 6 | 24 |
| net | 0 | 9 | 104 | 6 | 0 | 0 | 119 |
| plugin | 38 | 4 | 203 | 0 | 0 | 0 | 245 |
| schema | 34 | 0 | 5038 | 0 | 0 | 0 | 5072 |
| setting | 13 | 0 | 65 | 0 | 0 | 0 | 78 |
| ui | 82 | 147 | 376 | 16 | 0 | 3 | 624 |

## By kind

- attribute: 12
- canvas-gesture: 3
- class: 74
- cli-switch: 33
- context-item: 47
- context-menu: 27
- control: 111
- dialog: 4
- dock: 3
- enum: 4
- enum-value: 16
- event: 6
- file-type: 9
- handler-action: 12
- link-format: 2
- mcp-action: 10
- mcp-tool: 2
- menu: 54
- menu-item: 121
- method: 301
- module: 1
- net-field: 103
- net-handler: 16
- option: 100
- panel: 17
- plugin: 86
- plugin-button: 58
- plugin-cli-arg: 11
- plugin-setting: 90
- property: 34
- property-group: 26
- region: 23
- schema-class: 64
- schema-key: 4974
- setting-key: 78
- shortcut: 65
- static-method: 123
- status-item: 5
- tab: 12
- toolbar-button: 3
- window: 2

## By risk

- credential: 7
- destructive: 72
- external: 30
- mutating: 1017
- safe: 5616

## Rows by kind

### attribute (12)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| api:SCR_DataToSpreadsheetTemplates#attr:m_aAttributesArray | T2/T2 | candidate: net-api-handler | none |
| api:SCR_DataToSpreadsheetTemplates#attr:m_aPrefabsArray | T2/T2 | candidate: net-api-handler | none |
| api:SCR_DataToSpreadsheetTemplatesAttribute#attr:m_eAttributeType | T2/T2 | candidate: net-api-handler | none |
| api:SCR_DataToSpreadsheetTemplatesAttribute#attr:m_sAttributeName | T2/T2 | candidate: net-api-handler | none |
| api:SCR_DataToSpreadsheetTemplatesComponent#attr:m_aAttributesArray | T2/T2 | candidate: net-api-handler | none |
| api:SCR_DataToSpreadsheetTemplatesComponent#attr:m_sComponentName | T2/T2 | candidate: net-api-handler | none |
| api:SCR_DataToSpreadsheetTemplatesObject#attr:m_aAttributesArray | T2/T2 | candidate: net-api-handler | none |
| api:SCR_DataToSpreadsheetTemplatesObject#attr:m_sObjectName | T2/T2 | candidate: net-api-handler | none |
| api:SCR_DataToSpreadsheetTemplatesObjectArray#attr:m_AttributesArray | T2/T2 | candidate: net-api-handler | none |
| api:SCR_DataToSpreadsheetTemplatesObjectArray#attr:m_ObjectName | T2/T2 | candidate: net-api-handler | none |
| api:SCR_DataToSpreadsheetTemplatesObjectIndex#attr:m_aAttributesArray | T2/T2 | candidate: net-api-handler | none |
| api:SCR_DataToSpreadsheetTemplatesObjectIndex#attr:m_iObjectIndex | T2/T2 | candidate: net-api-handler | none |

### canvas-gesture (3)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:ResourceManager/canvas-gesture/Drag config object into browser | T0/T2 | candidate: gui-automation | none |
| ui:ResourceManager/canvas-gesture/Drag file onto a property | T0/T2 | candidate: gui-automation, net-api-handler | none |
| ui:ResourceManager/canvas-gesture/Property grid: reset to default | T0/T2 | candidate: net-api-handler | none |

### class (74)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| api:AddonBuildInfoTool | T2/T2 | candidate: none-known | none |
| api:BakeMLODPlugin | T2/T2 | candidate: none-known | none |
| api:BatchTextureProcessorPlugin | T2/T2 | candidate: none-known | none |
| api:EBTConfigPlugin | T2/T2 | candidate: none-known | none |
| api:NewMlodBakerPlugin | T2/T2 | candidate: none-known | none |
| api:ResaveMetaPlugin | T2/T2 | candidate: none-known | none |
| api:ResavePlugin | T2/T2 | candidate: none-known | none |
| api:ResourceImportPlugin | T2/T2 | candidate: none-known | none |
| api:ResourceManager | T2/T2 | candidate: none-known | none |
| api:ResourceManagerPlugin | T2/T2 | candidate: none-known | none |
| api:ResourceProcessorPlugin | T2/T2 | candidate: none-known | none |
| api:SCR_BIKIBulletHelper | T2/T2 | candidate: none-known | none |
| api:SCR_BIKIExportBasePlugin | T2/T2 | candidate: none-known | none |
| api:SCR_BIKIExportTerrainStatisticsPlugin | T2/T2 | candidate: none-known | none |
| api:SCR_BIKIExportTerrainStatisticsPlugin_LoadProcessCancel | T2/T2 | candidate: none-known | none |
| api:SCR_BIKIFactionAssetsExportPlugin | T2/T2 | candidate: none-known | none |
| api:SCR_BIKIGearHelper | T2/T2 | candidate: none-known | none |
| api:SCR_BIKIGeneralHelper | T2/T2 | candidate: none-known | none |
| api:SCR_BIKIMagazineHelper | T2/T2 | candidate: none-known | none |
| api:SCR_BIKIStringBuilder | T2/T2 | candidate: none-known | none |
| api:SCR_BIKIVehicleHelper | T2/T2 | candidate: none-known | none |
| api:SCR_BIKIWeaponHelper | T2/T2 | candidate: none-known | none |
| api:SCR_BookmarkPlugin0 | T2/T2 | candidate: none-known | none |
| api:SCR_BookmarkPlugin1 | T2/T2 | candidate: none-known | none |
| api:SCR_BookmarkPlugin2 | T2/T2 | candidate: none-known | none |
| api:SCR_BookmarkPlugin3 | T2/T2 | candidate: none-known | none |
| api:SCR_BookmarkPlugin4 | T2/T2 | candidate: none-known | none |
| api:SCR_BookmarkPlugin5 | T2/T2 | candidate: none-known | none |
| api:SCR_BookmarkPlugin6 | T2/T2 | candidate: none-known | none |
| api:SCR_BookmarkPlugin7 | T2/T2 | candidate: none-known | none |
| api:SCR_BookmarkPlugin8 | T2/T2 | candidate: none-known | none |
| api:SCR_BookmarkPlugin9 | T2/T2 | candidate: none-known | none |
| api:SCR_BookmarkPluginPrompt | T2/T2 | candidate: none-known | none |
| api:SCR_BookmarkSettingsPlugin | T2/T2 | candidate: none-known | none |
| api:SCR_CheckRuinModelsAndUsagePlugin | T2/T2 | candidate: none-known | none |
| api:SCR_CreateEditablePrefabsPluginResourceManager | T2/T2 | candidate: none-known | none |
| api:SCR_DataToSpreadsheetElement | T2/T2 | candidate: none-known | none |
| api:SCR_DataToSpreadsheetPlugin | T2/T2 | candidate: none-known | none |
| api:SCR_DataToSpreadsheetTemplates | T2/T2 | candidate: none-known | none |
| api:SCR_DataToSpreadsheetTemplatesAttribute | T2/T2 | candidate: none-known | none |

34 more: wb_census find with module=ResourceManager kind=class.

### cli-switch (33)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| cli:-builddata | T2/T5 | cli | [mod.build](../tools/mod.md) drive, [wb_build_data.poll](../tools/wb_build_data.md) read, [wb_build_data.run](../tools/wb_build_data.md) drive, [wb_build_data.start](../tools/wb_build_data.md) drive |
| cli:-excludetypes | T2/T5 | candidate: cli | none |
| cli:-filterpath | T2/T5 | cli | [mod.build](../tools/mod.md) drive |
| cli:-filtertags | T2/T5 | cli | none |
| cli:-imagesetbuild | T2/T5 | candidate: cli | none |
| cli:-imagesettexture | T2/T5 | candidate: cli | none |
| cli:-includetypes | T2/T5 | cli | none |
| cli:-loadbuiltdata | T2/T5 | candidate: cli | none |
| cli:-metafiles | T2/T5 | cli | none |
| cli:-packaddon | T2/T5 | candidate: cli | [wb_cli_run.packAddon](../tools/wb_cli_run.md) drive |
| cli:-packaddoncachedir | T2/T5 | candidate: cli | none |
| cli:-packaddondir | T2/T5 | candidate: cli | none |
| cli:-publishaddon | T2/T2 | candidate: cli | [wb_cli_run.publishAddon](../tools/wb_cli_run.md) drive |
| cli:-publishaddoncachedir | T2/T2 | candidate: cli | none |
| cli:-publishaddonchangenote | T2/T2 | candidate: cli | none |
| cli:-publishaddonchangenotefile | T2/T2 | candidate: cli | none |
| cli:-publishaddondir | T2/T2 | candidate: cli | none |
| cli:-publishaddonpreviewimage | T2/T2 | candidate: cli | none |
| cli:-publishaddonscreenshots | T2/T2 | candidate: cli | none |
| cli:-publishaddonversion | T2/T2 | candidate: cli | none |
| cli:-resavedata | T2/T5 | candidate: cli | none |
| cli:-wbbackendlogin | T1/T2 | candidate: cli | none |
| cli:cli-switch/Backend login | T0/T2 | candidate: cli | none |
| cli:cli-switch/Build data | T0/T5 | candidate: cli | none |
| cli:cli-switch/Build option: -filterPath | T0/T5 | candidate: cli | none |
| cli:cli-switch/Build option: -loadBuiltData | T0/T5 | candidate: cli | none |
| cli:cli-switch/Build option: -metaFiles | T0/T5 | candidate: cli | none |
| cli:cli-switch/Pack addon | T0/T5 | candidate: cli | none |
| cli:cli-switch/Plugin from CLI | T0/T5 | candidate: cli | none |
| cli:cli-switch/Publish addon (update only) | T0/T2 | candidate: cli | none |
| cli:cli-switch/Resave data | T0/T5 | candidate: cli | none |
| cli:cli-switch/Script authorisation | T0/T5 | candidate: cli | none |
| cli:cli-switch/Settings control | T0/T5 | candidate: cli | none |

### context-item (47)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:ResourceManager/context-item/File view/Copy File Path(s) | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/context-item/File view/Copy Link | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/context-item/File view/Copy Resource GUID(s) | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/context-item/File view/Copy Resource Name(s) | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/context-item/File view/Delete | T1/T2 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/context-item/File view/Duplicate to... | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/context-item/File view/Edit Prefab(s) | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/context-item/File view/Find References | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/context-item/File view/Inherit in... | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/context-item/File view/Navigate to Ancestor | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/context-item/File view/Navigate to Folder | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/context-item/File view/Navigate to Original | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/context-item/File view/Navigate to Override | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/context-item/File view/Open File in New Tab | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/context-item/File view/Override in... | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/context-item/File view/Refresh Thumbnail(s) | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/context-item/File view/Register | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/context-item/File view/Register and Import | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/context-item/File view/Reimport | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/context-item/File view/Rename | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/context-item/File view/Revert changes | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/context-item/File view/SVN/Add | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/context-item/File view/SVN/Commit | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/context-item/File view/SVN/Remove | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/context-item/File view/SVN/Revert | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/context-item/File view/SVN/Update | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/context-item/File view/Save changes | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/context-item/File view/Show in Explorer | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/context-item/File view/Transfer to... | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/context-item/Tabs/Close All But This | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/context-item/Tabs/Close All Tabs | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/context-item/Tabs/Close Tab | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/context-item/Tabs/Navigate to File | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/context-item/Tabs/Reopen Closed Tabs | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/context-item/Tabs/Show in Explorer | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/context-item/Tree view/Copy Resource GUID(s) | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/context-item/Tree view/Copy Resource Name(s) | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/context-item/Tree view/Delete | T1/T2 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/context-item/Tree view/Edit Properties | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/context-item/Tree view/Register | T1/T5 | candidate: execute-action, gui-automation | none |

7 more: wb_census find with module=ResourceManager kind=context-item.

### context-menu (27)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:ResourceManager/context-menu/Context: Copy File Path(s) | T0/T3 | candidate: net-api-handler | none |
| ui:ResourceManager/context-menu/Context: Copy Link | T0/T3 | candidate: file-format | none |
| ui:ResourceManager/context-menu/Context: Copy Resource GUID(s) | T0/T3 | candidate: file-format, net-api-handler | none |
| ui:ResourceManager/context-menu/Context: Copy Resource Name(s) | T0/T3 | candidate: net-api-handler | none |
| ui:ResourceManager/context-menu/Context: Delete | T0/T3 | candidate: file-format, gui-automation | none |
| ui:ResourceManager/context-menu/Context: Rename | T0/T3 | candidate: file-format, gui-automation | none |
| ui:ResourceManager/context-menu/File context: Duplicate to <addon> | T0/T3 | candidate: gui-automation | none |
| ui:ResourceManager/context-menu/File context: Edit Prefab(s) | T0/T3 | candidate: gui-automation, plugin-run | none |
| ui:ResourceManager/context-menu/File context: Find References | T0/T3 | candidate: gui-automation | none |
| ui:ResourceManager/context-menu/File context: Navigate to Folder | T0/T3 | candidate: gui-automation | none |
| ui:ResourceManager/context-menu/File context: Open File in New Tab | T0/T3 | candidate: net-api-handler | none |
| ui:ResourceManager/context-menu/File context: Override in <addon> | T0/T3 | candidate: file-format, gui-automation | none |
| ui:ResourceManager/context-menu/File context: Plugins/(context plugins) | T0/T3 | candidate: plugin-run | none |
| ui:ResourceManager/context-menu/File context: Refresh Thumbnail(s) | T0/T3 | candidate: gui-automation | none |
| ui:ResourceManager/context-menu/File context: Register | T0/T3 | candidate: net-api-handler | none |
| ui:ResourceManager/context-menu/File context: Register and Import | T0/T3 | candidate: net-api-handler | none |
| ui:ResourceManager/context-menu/File context: Reimport | T0/T3 | candidate: net-api-handler | none |
| ui:ResourceManager/context-menu/File context: Transfer to <addon> | T0/T3 | candidate: gui-automation | none |
| ui:ResourceManager/context-menu/File view | T1/T3 | candidate: gui-automation | none |
| ui:ResourceManager/context-menu/File view/SVN | T1/T3 | candidate: gui-automation | none |
| ui:ResourceManager/context-menu/Property grid: Copy property path | T0/T3 | candidate: net-api-handler | none |
| ui:ResourceManager/context-menu/Tabs | T1/T3 | candidate: gui-automation | none |
| ui:ResourceManager/context-menu/Tree context: Edit Properties (folder) | T0/T3 | candidate: file-format, gui-automation | none |
| ui:ResourceManager/context-menu/Tree context: Register (folder) | T0/T3 | candidate: gui-automation | none |
| ui:ResourceManager/context-menu/Tree context: Show in Explorer | T0/T3 | candidate: gui-automation | none |
| ui:ResourceManager/context-menu/Tree view | T1/T3 | candidate: gui-automation | none |
| ui:ResourceManager/context-menu/Tree view/SVN | T1/T3 | candidate: gui-automation | none |

### control (111)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:ResourceManager/control/#Maximize-Restore | T2/T5 | candidate: gui-automation | none |
| ui:ResourceManager/control/#Minimize-Restore | T2/T5 | candidate: gui-automation | none |
| ui:ResourceManager/control/#ScriptConsole | T2/T5 | candidate: gui-automation | none |
| ui:ResourceManager/control/#filterButton | T2/T5 | candidate: gui-automation | none |
| ui:ResourceManager/control/#navigateBackward | T2/T5 | candidate: gui-automation | none |
| ui:ResourceManager/control/#navigateForward | T2/T5 | candidate: gui-automation | none |
| ui:ResourceManager/control/#navigateUp | T2/T5 | candidate: gui-automation | none |
| ui:ResourceManager/control/Close | T2/T5 | candidate: gui-automation | none |
| ui:ResourceManager/control/Filter by Category | T0/T5 | candidate: net-api-handler | none |
| ui:ResourceManager/control/Filter: Show Runtime files only | T0/T5 | candidate: gui-automation | none |
| ui:ResourceManager/control/Filter: Show unregistered sources only | T0/T5 | candidate: file-format, gui-automation | none |
| ui:ResourceManager/control/Game Project: project selector + image Set%2FClear | T0/T5 | candidate: file-format, gui-automation | none |
| ui:ResourceManager/control/Import Settings/Edit also selected files | T1/T5 | candidate: gui-automation | none |
| ui:ResourceManager/control/Import Settings: Apply changes to all platforms | T0/T5 | candidate: net-api-handler | none |
| ui:ResourceManager/control/Import Settings: Edit also selected files | T0/T5 | candidate: net-api-handler | none |
| ui:ResourceManager/control/LINKS/@QListWidget.1 | T2/T5 | candidate: gui-automation | none |
| ui:ResourceManager/control/LINKS/@QListWidget.1/@ListItem.1 | T2/T5 | candidate: gui-automation | none |
| ui:ResourceManager/control/LINKS/@QListWidget.1/@ListItem.2 | T2/T5 | candidate: gui-automation | none |
| ui:ResourceManager/control/LINKS/@QListWidget.1/@ListItem.3 | T2/T5 | candidate: gui-automation | none |
| ui:ResourceManager/control/LINKS/@QListWidget.1/@ListItem.4 | T2/T5 | candidate: gui-automation | none |
| ui:ResourceManager/control/LINKS/@QListWidget.1/@ListItem.5 | T2/T5 | candidate: gui-automation | none |
| ui:ResourceManager/control/LINKS/@QListWidget.1/@ListItem.6 | T2/T5 | candidate: gui-automation | none |
| ui:ResourceManager/control/LINKS/@QListWidget.1/@ListItem.7 | T2/T5 | candidate: gui-automation | none |
| ui:ResourceManager/control/Login/Create Account | T1/T2 | candidate: gui-automation | none |
| ui:ResourceManager/control/Login/Forgot Password? | T1/T2 | candidate: gui-automation | none |
| ui:ResourceManager/control/Login/Login | T1/T2 | candidate: gui-automation | none |
| ui:ResourceManager/control/Login/email | T1/T2 | candidate: gui-automation | none |
| ui:ResourceManager/control/Login/password | T1/T2 | candidate: gui-automation | none |
| ui:ResourceManager/control/NEWS/@QListWidget.1 | T2/T5 | candidate: gui-automation | none |
| ui:ResourceManager/control/NEWS/@QListWidget.1/@ListItem.1 | T2/T5 | candidate: gui-automation | none |
| ui:ResourceManager/control/NEWS/@QListWidget.1/@ListItem.2 | T2/T5 | candidate: gui-automation | none |
| ui:ResourceManager/control/NEWS/@QListWidget.1/@ListItem.3 | T2/T5 | candidate: gui-automation | none |
| ui:ResourceManager/control/Option: Expand All on Search | T0/T5 | candidate: gui-automation | none |
| ui:ResourceManager/control/Option: Icons Scale | T0/T5 | candidate: gui-automation | none |
| ui:ResourceManager/control/Options/Animation Editor/@QPushButton.1 | T2/T5 | candidate: gui-automation | none |
| ui:ResourceManager/control/Options/Animation Editor/@WBEditBox.1 | T2/T5 | candidate: gui-automation | none |
| ui:ResourceManager/control/Options/Animation Editor/@WBEditBox.1/@QLineEditIconButton.1 | T2/T5 | candidate: gui-automation | none |
| ui:ResourceManager/control/Options/Audio Editor/@QPushButton.1 | T2/T5 | candidate: gui-automation | none |
| ui:ResourceManager/control/Options/Audio Editor/@WBEditBox.1 | T2/T5 | candidate: gui-automation | none |
| ui:ResourceManager/control/Options/Audio Editor/@WBEditBox.1/@QLineEditIconButton.1 | T2/T5 | candidate: gui-automation | none |

71 more: wb_census find with module=ResourceManager kind=control.

### dialog (4)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:ResourceManager/dialog/FBX register dialog | T0/T3 | candidate: gui-automation | none |
| ui:ResourceManager/dialog/Login | T1/T2 | candidate: gui-automation | none |
| ui:ResourceManager/dialog/Options | T2/T3 | candidate: gui-automation | none |
| ui:ResourceManager/dialog/Publish Project | T1/T2 | candidate: gui-automation | none |

### dock (3)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:ResourceManager/dock/#consoleDock | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:ResourceManager/dock/#resourceBrowserDock | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:ResourceManager/dock/#resourceBrowserDock2 | T1/T3 | candidate: gui-automation | none |

### enum (4)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| api:SCR_EDataToSpreadsheetDataType | T2/T2 | candidate: none-known | none |
| api:SCR_EGenerateControlsSchemeType | T2/T2 | candidate: none-known | none |
| api:SCR_ESearchXOBPluginLayerFilter | T2/T2 | candidate: none-known | none |
| api:SCR_ESearchXOBPluginSearchType | T2/T2 | candidate: none-known | none |

### enum-value (16)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| api:SCR_EDataToSpreadsheetDataType.FLOAT | T2/T2 | candidate: none-known | none |
| api:SCR_EDataToSpreadsheetDataType.INT | T2/T2 | candidate: none-known | none |
| api:SCR_EDataToSpreadsheetDataType.RESOURCE | T2/T2 | candidate: none-known | none |
| api:SCR_EDataToSpreadsheetDataType.STRING | T2/T2 | candidate: none-known | none |
| api:SCR_EGenerateControlsSchemeType.GAMEPAD | T2/T2 | candidate: none-known | none |
| api:SCR_EGenerateControlsSchemeType.KEYBOARD | T2/T2 | candidate: none-known | none |
| api:SCR_EGenerateControlsSchemeType.MOUSE | T2/T2 | candidate: none-known | none |
| api:SCR_ESearchXOBPluginLayerFilter.ALL | T2/T2 | candidate: none-known | none |
| api:SCR_ESearchXOBPluginLayerFilter.ANY | T2/T2 | candidate: none-known | none |
| api:SCR_ESearchXOBPluginLayerFilter.EXACT | T2/T2 | candidate: none-known | none |
| api:SCR_ESearchXOBPluginLayerFilter.NONE | T2/T2 | candidate: none-known | none |
| api:SCR_ESearchXOBPluginSearchType.InvalidMask | T2/T2 | candidate: none-known | none |
| api:SCR_ESearchXOBPluginSearchType.LayerMask | T2/T2 | candidate: none-known | none |
| api:SCR_ESearchXOBPluginSearchType.LayerPreset | T2/T2 | candidate: none-known | none |
| api:SCR_ESearchXOBPluginSearchType.ListAllXOBs | T2/T2 | candidate: none-known | none |
| api:SCR_ESearchXOBPluginSearchType.LoadAllXOBs | T2/T2 | candidate: none-known | none |

### event (6)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| api:ResourceManagerPlugin.OnBuildResource/5 | T2/T5 | candidate: net-api-handler | none |
| api:ResourceManagerPlugin.OnGetMaterialClassName/2 | T2/T5 | candidate: net-api-handler | none |
| api:ResourceManagerPlugin.OnGetMaterialGenerateDir/1 | T2/T5 | candidate: net-api-handler | none |
| api:ResourceManagerPlugin.OnMaterialCreated/3 | T2/T5 | candidate: net-api-handler | none |
| api:ResourceManagerPlugin.OnRegisterResource/2 | T2/T5 | candidate: net-api-handler | none |
| api:ResourceManagerPlugin.OnRenameResource/3 | T2/T5 | candidate: net-api-handler | none |

### file-type (9)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| file:.dlg | T0/T3 | candidate: file-format | none |
| file:.emat | T3/T3 | candidate: file-format | [asset_search.run](../tools/asset_search.md) read, [find_broken_refs.run](../tools/find_broken_refs.md) read, [find_references.run](../tools/find_references.md) read, [find_unused_resources.run](../tools/find_unused_resources.md) read, [inheritance_chain.run](../tools/inheritance_chain.md) read, [list_resources.run](../tools/list_resources.md) read, [material_diff.run](../tools/material_diff.md) read, [material_find_unused_textures.run](../tools/material_find_unused_textures.md) read, [material_inspect.run](../tools/material_inspect.md) read, [project_index_status.run](../tools/project_index_status.md) read, [refactor_remove_unused.run](../tools/refactor_remove_unused.md) read, [resolve_guid.run](../tools/resolve_guid.md) read |
| file:.fbxa | T0/T3 | candidate: file-format | none |
| file:.meta | T3/T3 | candidate: file-format | [meta_file.clear](../tools/meta_file.md) drive, [meta_file.read](../tools/meta_file.md) read, [meta_file.scan](../tools/meta_file.md) drive, [meta_file.set](../tools/meta_file.md) drive, [meta_file.setAncestor](../tools/meta_file.md) drive, [refactor_merge_duplicate_guids.run](../tools/refactor_merge_duplicate_guids.md) read, [refactor_move_resource_path.run](../tools/refactor_move_resource_path.md) read |
| file:.ragdoll | T2/T3 | candidate: file-format | none |
| file:file-type/.adeb (.adbg in the other page) | T0/T3 | candidate: file-format | none |
| file:file-type/.meta file format | T0/T3 | candidate: file-format | none |
| file:file-type/Packed addon layout | T0/T3 | candidate: file-format | none |
| file:file-type/resourceDatabase.rdb | T0/T3 | candidate: cli | none |

### handler-action (12)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| mcp:handler-action/EMCP_WB_Anim.aeRead | T3/T5 | candidate: net-api-handler | [wb_anim.aeRead](../tools/wb_anim.md) read |
| mcp:handler-action/EMCP_WB_Anim.check | T3/T5 | candidate: net-api-handler | [wb_anim.check](../tools/wb_anim.md) drive |
| mcp:handler-action/EMCP_WB_Anim.txaChannels | T3/T5 | candidate: net-api-handler | [wb_anim.txaChannels](../tools/wb_anim.md) read |
| mcp:handler-action/EMCP_WB_Anim.txaEdit | T3/T5 | candidate: net-api-handler | [wb_anim.txaEdit](../tools/wb_anim.md) drive |
| mcp:handler-action/EMCP_WB_Anim.txaExport | T3/T5 | candidate: net-api-handler | [wb_anim.txaExport](../tools/wb_anim.md) drive |
| mcp:handler-action/EMCP_WB_Anim.txaProfiles | T3/T5 | candidate: net-api-handler | [wb_anim.txaProfiles](../tools/wb_anim.md) read |
| mcp:handler-action/EMCP_WB_Anim.txaRead | T3/T5 | candidate: net-api-handler | [wb_anim.txaRead](../tools/wb_anim.md) read |
| mcp:handler-action/EMCP_WB_Resources.browse | T0/T5 | candidate: net-api-handler | none |
| mcp:handler-action/EMCP_WB_Resources.open | T0/T5 | candidate: net-api-handler | [wb_resources.open](../tools/wb_resources.md) read |
| mcp:handler-action/EMCP_WB_Validate.fixTexture | T5/T5 | net-api-handler | [wb_validate.fixTexture](../tools/wb_validate.md) drive, [wb_validate.fixTexture](../tools/wb_validate.md) read |
| mcp:handler-action/EMCP_WB_Validate.material | T5/T5 | net-api-handler | [wb_validate.material](../tools/wb_validate.md) drive, [wb_validate.material](../tools/wb_validate.md) read |
| mcp:handler-action/EMCP_WB_Validate.texture | T5/T5 | net-api-handler | [wb_validate.texture](../tools/wb_validate.md) drive, [wb_validate.texture](../tools/wb_validate.md) read |

### link-format (2)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| link:enfusion://ResourceManager | T2/T5 | candidate: cli | [wb_link.build](../tools/wb_link.md) read, [wb_link.open](../tools/wb_link.md) drive, [wb_link.parse](../tools/wb_link.md) read |
| link:https://community.bistudio.com/wiki/Arma_Reforger:Resource_Manager | T2/T5 | candidate: file-format | none |

### mcp-action (10)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| mcp:action/wb_anim.aeRead | T2/T5 | candidate: none-known | none |
| mcp:action/wb_anim.check | T3/T5 | candidate: none-known | [wb_anim.check](../tools/wb_anim.md) drive |
| mcp:action/wb_anim.txaChannels | T3/T5 | candidate: none-known | [wb_anim.txaChannels](../tools/wb_anim.md) drive |
| mcp:action/wb_anim.txaEdit | T3/T5 | candidate: none-known | [wb_anim.txaEdit](../tools/wb_anim.md) drive |
| mcp:action/wb_anim.txaExport | T3/T5 | candidate: none-known | [wb_anim.txaExport](../tools/wb_anim.md) drive |
| mcp:action/wb_anim.txaProfiles | T3/T5 | candidate: none-known | [wb_anim.txaProfiles](../tools/wb_anim.md) drive |
| mcp:action/wb_anim.txaRead | T3/T5 | candidate: none-known | [wb_anim.txaRead](../tools/wb_anim.md) drive |
| mcp:action/wb_validate.fixTexture | T5/T5 | net-api-handler | [wb_validate.fixTexture](../tools/wb_validate.md) drive |
| mcp:action/wb_validate.material | T5/T5 | net-api-handler | [wb_validate.material](../tools/wb_validate.md) drive |
| mcp:action/wb_validate.texture | T5/T5 | net-api-handler | [wb_validate.texture](../tools/wb_validate.md) drive |

### mcp-tool (2)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| mcp:tool/wb_anim | T2/T2 | candidate: none-known | none |
| mcp:tool/wb_validate | T2/T2 | candidate: none-known | none |

### menu (54)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:ResourceManager/menu/Create button | T0/T3 | candidate: file-format, net-api-handler | none |
| ui:ResourceManager/menu/Edit | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:ResourceManager/menu/Edit/Edit prefab (Ctrl+E) | T0/T3 | candidate: execute-action | none |
| ui:ResourceManager/menu/Edit/Locate file in resource browser (Ctrl+B) | T0/T3 | candidate: execute-action | none |
| ui:ResourceManager/menu/Edit/Reimport resource (F5) | T0/T3 | candidate: execute-action, net-api-handler | none |
| ui:ResourceManager/menu/Editors | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:ResourceManager/menu/File | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:ResourceManager/menu/Help | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:ResourceManager/menu/Help/About | T0/T3 | candidate: gui-automation | none |
| ui:ResourceManager/menu/Plugins | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:ResourceManager/menu/Plugins/(plugin entries and category submenus) | T0/T3 | candidate: execute-action, plugin-run | none |
| ui:ResourceManager/menu/Plugins/BIKI | T2/T3 | candidate: gui-automation | none |
| ui:ResourceManager/menu/Plugins/Bookmarks | T2/T3 | candidate: gui-automation | none |
| ui:ResourceManager/menu/Plugins/EBT Validation | T2/T3 | candidate: gui-automation | none |
| ui:ResourceManager/menu/Plugins/In-game Editor | T2/T3 | candidate: gui-automation | none |
| ui:ResourceManager/menu/Plugins/Prefabs | T2/T3 | candidate: gui-automation | none |
| ui:ResourceManager/menu/Plugins/QA | T2/T3 | candidate: gui-automation | none |
| ui:ResourceManager/menu/Plugins/SVN | T1/T3 | candidate: gui-automation | none |
| ui:ResourceManager/menu/Plugins/Settings | T2/T3 | candidate: gui-automation | none |
| ui:ResourceManager/menu/Plugins/Settings/(per-plugin entries) | T0/T3 | candidate: file-format, plugin-run | none |
| ui:ResourceManager/menu/Plugins/Settings/Clear All Settings | T0/T2 | candidate: execute-action | none |
| ui:ResourceManager/menu/Plugins/Settings/List world resources | T0/T3 | candidate: execute-action | none |
| ui:ResourceManager/menu/Plugins/Settings/Material Import | T0/T3 | candidate: gui-automation | none |
| ui:ResourceManager/menu/Plugins/Settings/Reload WB Scripts (Ctrl+Shift+R) | T0/T3 | candidate: execute-action | none |
| ui:ResourceManager/menu/Plugins/Tools | T2/T3 | candidate: gui-automation | none |
| ui:ResourceManager/menu/Plugins/User Settings | T2/T3 | candidate: gui-automation | none |
| ui:ResourceManager/menu/Plugins/Version Control System | T2/T3 | candidate: gui-automation | none |
| ui:ResourceManager/menu/Utilities | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:ResourceManager/menu/Utilities/File system sources (File system dump) | T0/T3 | candidate: execute-action | none |
| ui:ResourceManager/menu/Utilities/Generate GUID | T0/T3 | candidate: execute-action, net-api-handler | none |
| ui:ResourceManager/menu/Utilities/LSP Tests | T1/T3 | candidate: gui-automation | none |
| ui:ResourceManager/menu/Utilities/LSP Tests/BaseTests | T1/T3 | candidate: gui-automation | none |
| ui:ResourceManager/menu/Utilities/LSP Tests/DidChange | T1/T3 | candidate: gui-automation | none |
| ui:ResourceManager/menu/Utilities/LSP Tests/OpenClose | T1/T3 | candidate: gui-automation | none |
| ui:ResourceManager/menu/Utilities/LSP Tests/SignatureHelp | T1/T3 | candidate: gui-automation | none |
| ui:ResourceManager/menu/Utilities/LSP Tests/TestingFrameworkItself | T1/T3 | candidate: gui-automation | none |
| ui:ResourceManager/menu/Utilities/Qt introspection tool | T0/T3 | candidate: gui-automation | none |
| ui:ResourceManager/menu/Utilities/Resource Tests | T1/T3 | candidate: gui-automation | none |
| ui:ResourceManager/menu/Utilities/Resource Tests/Texture Tests | T1/T3 | candidate: gui-automation | none |
| ui:ResourceManager/menu/View | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |

14 more: wb_census find with module=ResourceManager kind=menu.

### menu-item (121)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:ResourceManager/menu-item/Edit/Edit Prefab | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/menu-item/Edit/Locate File in Resource Browser | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/menu-item/Edit/Redo | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/menu-item/Edit/Reimport Resource | T2/T2 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/menu-item/Edit/Undo | T3/T5 | candidate: execute-action, gui-automation | [wb_module.action](../tools/wb_module.md) drive |
| ui:ResourceManager/menu-item/Editors/Animation Editor | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/menu-item/Editors/Audio Editor | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/menu-item/Editors/Behavior Editor | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/menu-item/Editors/Particle Editor | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/menu-item/Editors/Procedural Animation Editor | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/menu-item/Editors/Script Editor | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/menu-item/Editors/String Editor | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/menu-item/Editors/World Editor | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/menu-item/File/@QWidgetAction.1 | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/menu-item/File/Check Pending Invitations | T2/T2 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/menu-item/File/Exit | T2/T2 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/menu-item/File/Options... | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/menu-item/File/Project Settings... | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/menu-item/File/Publish to Workshop | T2/T2 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/menu-item/File/Remove from Workshop | T2/T2 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/menu-item/File/Save | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/menu-item/File/Save All | T2/T2 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/menu-item/File/User Profile | T2/T2 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/menu-item/Help/About | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/menu-item/Help/View Help | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/menu-item/Plugins/BIKI/Export Assets | T2/T2 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/menu-item/Plugins/BIKI/Export Terrain Statistics | T2/T2 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/menu-item/Plugins/Batch resource processor | T2/T2 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/menu-item/Plugins/Batch texture processor | T2/T2 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/menu-item/Plugins/Bookmarks | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/menu-item/Plugins/Bookmarks/Bookmark 1 | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/menu-item/Plugins/Bookmarks/Bookmark 10 | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/menu-item/Plugins/Bookmarks/Bookmark 2 | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/menu-item/Plugins/Bookmarks/Bookmark 3 | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/menu-item/Plugins/Bookmarks/Bookmark 4 | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/menu-item/Plugins/Bookmarks/Bookmark 5 | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/menu-item/Plugins/Bookmarks/Bookmark 6 | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/menu-item/Plugins/Bookmarks/Bookmark 7 | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/menu-item/Plugins/Bookmarks/Bookmark 8 | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager/menu-item/Plugins/Bookmarks/Bookmark 9 | T2/T5 | candidate: execute-action, gui-automation | none |

81 more: wb_census find with module=ResourceManager kind=menu-item.

### method (301)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| api:AddonBuildInfoTool.GenerateCiInfo/4 | T2/T5 | candidate: net-api-handler | none |
| api:AddonBuildInfoTool.OnEntFileFound/2 | T2/T5 | candidate: net-api-handler | none |
| api:AddonBuildInfoTool.Run/0 | T2/T5 | candidate: net-api-handler | none |
| api:AddonBuildInfoTool.RunCommandline/0 | T2/T2 | candidate: net-api-handler | none |
| api:AddonBuildInfoTool.TryExtractGUID/2 | T2/T5 | candidate: net-api-handler | none |
| api:BakeMLODPlugin.BakeMLODPlugin/0 | T2/T5 | candidate: net-api-handler | none |
| api:BakeMLODPlugin.ButtonOK/0 | T2/T5 | candidate: net-api-handler | none |
| api:BakeMLODPlugin.Configure/0 | T2/T5 | candidate: net-api-handler | none |
| api:BakeMLODPlugin.OnResourceContextMenu/1 | T2/T5 | candidate: net-api-handler | none |
| api:BakeMLODPlugin.StartBake/1 | T2/T5 | candidate: net-api-handler | none |
| api:BakeMLODPlugin.VoidPrint/1 | T2/T5 | candidate: net-api-handler | none |
| api:BatchTextureProcessorPlugin.Cancel/0 | T2/T5 | candidate: net-api-handler | none |
| api:BatchTextureProcessorPlugin.Find/2 | T2/T5 | candidate: net-api-handler | none |
| api:BatchTextureProcessorPlugin.OK/0 | T2/T5 | candidate: net-api-handler | none |
| api:BatchTextureProcessorPlugin.Run/0 | T2/T5 | candidate: net-api-handler | none |
| api:BatchTextureProcessorPlugin.TestAgainstFilter/1 | T2/T5 | candidate: net-api-handler | none |
| api:EBTConfigPlugin.ButtonOK/0 | T2/T5 | candidate: net-api-handler | none |
| api:EBTConfigPlugin.ButtonUpdateDropdownMenu/0 | T1/T5 | candidate: net-api-handler | none |
| api:EBTConfigPlugin.Configure/0 | T2/T5 | candidate: net-api-handler | none |
| api:EBTConfigPlugin.EBTConfigPlugin/0 | T2/T5 | candidate: net-api-handler | none |
| api:NewMlodBakerPlugin.CreateBakeRequest/2 | T2/T5 | candidate: net-api-handler | none |
| api:NewMlodBakerPlugin.GetMlodMaterial/1 | T2/T5 | candidate: net-api-handler | none |
| api:NewMlodBakerPlugin.OnResourceContextMenu/1 | T2/T5 | candidate: net-api-handler | none |
| api:NewMlodBakerPlugin.ValidateXOBResource/1 | T2/T5 | candidate: net-api-handler | none |
| api:ResaveMetaPlugin.Cancel/0 | T2/T5 | candidate: net-api-handler | none |
| api:ResaveMetaPlugin.Find/2 | T2/T5 | candidate: net-api-handler | none |
| api:ResaveMetaPlugin.OK/0 | T2/T5 | candidate: net-api-handler | none |
| api:ResaveMetaPlugin.Resave/0 | T2/T5 | candidate: net-api-handler | none |
| api:ResaveMetaPlugin.Run/0 | T2/T5 | candidate: net-api-handler | none |
| api:ResaveMetaPlugin.RunCommandline/0 | T2/T2 | candidate: net-api-handler | none |
| api:ResavePlugin.Cancel/0 | T2/T5 | candidate: net-api-handler | none |
| api:ResavePlugin.Find/1 | T2/T5 | candidate: net-api-handler | none |
| api:ResavePlugin.OK/0 | T2/T5 | candidate: net-api-handler | none |
| api:ResavePlugin.Resave/0 | T2/T5 | candidate: net-api-handler | none |
| api:ResavePlugin.Run/0 | T2/T5 | candidate: net-api-handler | none |
| api:ResavePlugin.RunCommandline/0 | T2/T2 | candidate: net-api-handler | none |
| api:ResourceImportPlugin.Configure/0 | T2/T5 | candidate: net-api-handler | none |
| api:ResourceImportPlugin.OkButton/0 | T2/T5 | candidate: net-api-handler | none |
| api:ResourceImportPlugin.OnGetMaterialGenerateDir/1 | T2/T5 | candidate: net-api-handler | none |
| api:ResourceImportPlugin.OnRegisterResource/2 | T2/T5 | candidate: net-api-handler | none |

261 more: wb_census find with module=ResourceManager kind=method.

### module (1)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:ResourceManager/module/ResourceManager | T1/T5 | candidate: builtin-net-handler, net-api-handler | [wb_module.info](../tools/wb_module.md) drive |

### net-field (103)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| net:handler/ExportFBXResource#req:exportMorphs | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/ExportFBXResource#req:exportSceneHierarchy | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/ExportFBXResource#req:exportSkinning | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/ExportFBXResource#req:materialOverrides | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/ExportFBXResource#req:resourcePath | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/ExportFBXResource#req:validationMode | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/ExportFBXResource#resp:message | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/ExportFBXResource#resp:resourcePath | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/ExportFBXResource#resp:status | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/ExportMaterialResource#req:create | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/ExportMaterialResource#req:data | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/ExportMaterialResource#req:resourceName | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/ExportMaterialResource#req:resourcePath | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/ExportMaterialResource#req:type | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/ExportMaterialResource#resp:message | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/ExportMaterialResource#resp:resourcePath | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/ExportMaterialResource#resp:status | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/ExportTXAResource#req:DiffData | T1/T2 | candidate: builtin-net-handler | none |
| net:handler/ExportTXAResource#req:Fps | T1/T2 | candidate: builtin-net-handler | none |
| net:handler/ExportTXAResource#req:KeyData | T1/T2 | candidate: builtin-net-handler | none |
| net:handler/ExportTXAResource#req:NumChannels | T1/T2 | candidate: builtin-net-handler | none |
| net:handler/ExportTXAResource#req:NumKeyframes | T1/T2 | candidate: builtin-net-handler | none |
| net:handler/ExportTXAResource#req:Profile | T1/T2 | candidate: builtin-net-handler | none |
| net:handler/ExportTXAResource#req:ProfileDirectory | T1/T2 | candidate: builtin-net-handler | none |
| net:handler/ExportTXAResource#req:SourceFile | T1/T2 | candidate: builtin-net-handler | none |
| net:handler/ExportTXAResource#req:TargetFile | T1/T2 | candidate: builtin-net-handler | none |
| net:handler/ExportTXAResource#req:diffData | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/ExportTXAResource#req:fps | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/ExportTXAResource#req:keyData | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/ExportTXAResource#req:numberOfChannels | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/ExportTXAResource#req:numberOfKeyframes | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/ExportTXAResource#req:profile | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/ExportTXAResource#req:sourceFile | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/ExportTXAResource#req:targetFile | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/ExportTXAResource#resp:message | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/ExportTXAResource#resp:resourcePath | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/ExportTXAResource#resp:status | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/ExportTextureResource#req:destinationPath | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/ExportTextureResource#req:sourcePath | T2/T2 | candidate: builtin-net-handler | none |
| net:handler/ExportTextureResource#resp:message | T2/T2 | candidate: builtin-net-handler | none |

63 more: wb_census find with module=ResourceManager kind=net-field.

### net-handler (16)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| net:handler/ExportFBXResource | T2/T5 | candidate: builtin-net-handler | [wb_bi.describe](../tools/wb_bi.md) read, [wb_bi.list](../tools/wb_bi.md) read |
| net:handler/ExportMaterialResource | T2/T5 | candidate: builtin-net-handler | [wb_bi.describe](../tools/wb_bi.md) read, [wb_bi.list](../tools/wb_bi.md) read |
| net:handler/ExportTXAResource | T2/T5 | candidate: builtin-net-handler | [wb_bi.describe](../tools/wb_bi.md) read, [wb_bi.list](../tools/wb_bi.md) read |
| net:handler/ExportTextureResource | T2/T5 | candidate: builtin-net-handler | [wb_bi.describe](../tools/wb_bi.md) read, [wb_bi.list](../tools/wb_bi.md) read |
| net:handler/GetPortalMat | T2/T5 | candidate: builtin-net-handler | [wb_bi.describe](../tools/wb_bi.md) read, [wb_bi.list](../tools/wb_bi.md) read |
| net:handler/GetPrefabChildInfo | T3/T5 | candidate: builtin-net-handler | [wb_bi.call](../tools/wb_bi.md) read, [wb_bi.describe](../tools/wb_bi.md) read, [wb_bi.list](../tools/wb_bi.md) read |
| net:handler/GetPrefabGUID | T3/T5 | candidate: builtin-net-handler | [wb_bi.call](../tools/wb_bi.md) read, [wb_bi.describe](../tools/wb_bi.md) read, [wb_bi.list](../tools/wb_bi.md) read, [wb_prefabs.getGuid](../tools/wb_prefabs.md) read |
| net:handler/GetRelativePath | T3/T5 | candidate: builtin-net-handler | [wb_bi.call](../tools/wb_bi.md) read, [wb_bi.describe](../tools/wb_bi.md) read, [wb_bi.list](../tools/wb_bi.md) read |
| net:handler/GetResourceInfo | T3/T5 | candidate: builtin-net-handler | [wb_bi.call](../tools/wb_bi.md) read, [wb_bi.describe](../tools/wb_bi.md) read, [wb_bi.list](../tools/wb_bi.md) read, [wb_resources.getInfo](../tools/wb_resources.md) read |
| net:handler/MaterialValidator | T2/T5 | candidate: builtin-net-handler | [wb_bi.describe](../tools/wb_bi.md) read, [wb_bi.list](../tools/wb_bi.md) read, [wb_validate.material](../tools/wb_validate.md) read |
| net:handler/OpenXOB | T2/T5 | candidate: builtin-net-handler | [wb_bi.describe](../tools/wb_bi.md) read, [wb_bi.list](../tools/wb_bi.md) read |
| net:handler/PrefabImporter | T3/T5 | candidate: builtin-net-handler | [wb_bi.call](../tools/wb_bi.md) read, [wb_bi.describe](../tools/wb_bi.md) read, [wb_bi.list](../tools/wb_bi.md) read |
| net:handler/PrefabImporterBake | T2/T5 | candidate: builtin-net-handler | [wb_bi.describe](../tools/wb_bi.md) read, [wb_bi.list](../tools/wb_bi.md) read |
| net:handler/RegisterResource | T2/T5 | candidate: builtin-net-handler | [wb_bi.describe](../tools/wb_bi.md) read, [wb_bi.list](../tools/wb_bi.md) read |
| net:handler/TextureValidation | T3/T5 | candidate: builtin-net-handler | [wb_bi.call](../tools/wb_bi.md) read, [wb_bi.describe](../tools/wb_bi.md) read, [wb_bi.list](../tools/wb_bi.md) read |
| net:handler/TextureValidator | T2/T5 | candidate: builtin-net-handler | [wb_bi.describe](../tools/wb_bi.md) read, [wb_bi.list](../tools/wb_bi.md) read, [wb_validate.texture](../tools/wb_validate.md) read |

### option (100)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:ResourceManager/option/Options/Animation Editor/Animation Preview/Event Filter | T2/T5 | candidate: file-format, gui-automation | none |
| ui:ResourceManager/option/Options/Animation Editor/Animation Preview/Loop Animation | T2/T5 | candidate: file-format, gui-automation | none |
| ui:ResourceManager/option/Options/Animation Editor/Animation Preview/Snap To Keyframes | T2/T5 | candidate: file-format, gui-automation | none |
| ui:ResourceManager/option/Options/Animation Editor/General/Export Profile Directory | T2/T5 | candidate: file-format, gui-automation | none |
| ui:ResourceManager/option/Options/Animation Editor/Graph Preview/Preview Selected Node | T2/T5 | candidate: file-format, gui-automation | none |
| ui:ResourceManager/option/Options/Animation Editor/Graph Preview/Show Aux Output | T2/T5 | candidate: file-format, gui-automation | none |
| ui:ResourceManager/option/Options/Animation Editor/Graph Preview/Show Gizmos | T2/T5 | candidate: file-format, gui-automation | none |
| ui:ResourceManager/option/Options/Animation Editor/Graph Preview/Show Node Debug Details | T2/T5 | candidate: file-format, gui-automation | none |
| ui:ResourceManager/option/Options/Animation Editor/Node Colors | T1/T5 | candidate: file-format, gui-automation | none |
| ui:ResourceManager/option/Options/Audio Editor/General/Default Audio Listener Model | T2/T5 | candidate: file-format, gui-automation | none |
| ui:ResourceManager/option/Options/Audio Editor/General/Default Final Mix | T2/T5 | candidate: file-format, gui-automation | none |
| ui:ResourceManager/option/Options/Behavior Editor/General/Restore Session On Startup | T2/T5 | candidate: file-format, gui-automation | none |
| ui:ResourceManager/option/Options/General/Autosave/Delay | T2/T5 | candidate: file-format, gui-automation | none |
| ui:ResourceManager/option/Options/General/Autosave/Enabled | T2/T5 | candidate: file-format, gui-automation | none |
| ui:ResourceManager/option/Options/General/General/Auto Rebuild Scripts | T2/T5 | candidate: file-format, gui-automation | none |
| ui:ResourceManager/option/Options/General/General/Auto Register FBX As Model | T2/T5 | candidate: file-format, gui-automation | none |
| ui:ResourceManager/option/Options/General/General/Auto Reimport With Inactive Window | T2/T5 | candidate: file-format, gui-automation | none |
| ui:ResourceManager/option/Options/General/General/FPS Limit | T2/T5 | candidate: file-format, gui-automation | none |
| ui:ResourceManager/option/Options/General/General/FPS Limit Enabled | T2/T5 | candidate: file-format, gui-automation | none |
| ui:ResourceManager/option/Options/General/General/Invert Mouse | T2/T5 | candidate: file-format, gui-automation | none |
| ui:ResourceManager/option/Options/General/General/Use SVN Integration | T2/T5 | candidate: file-format, gui-automation | none |
| ui:ResourceManager/option/Options/General/General/V Sync | T2/T5 | candidate: file-format, gui-automation | none |
| ui:ResourceManager/option/Options/General/Language Server Protocol/Enabled | T2/T5 | candidate: file-format, gui-automation | none |
| ui:ResourceManager/option/Options/General/Language Server Protocol/Port | T2/T5 | candidate: file-format, gui-automation | none |
| ui:ResourceManager/option/Options/General/Net API/Enabled | T2/T5 | candidate: file-format, gui-automation | none |
| ui:ResourceManager/option/Options/General/Net API/Port | T2/T5 | candidate: file-format, gui-automation | none |
| ui:ResourceManager/option/Options/Script Editor/General/Append Closing Bracket | T2/T5 | candidate: file-format, gui-automation | none |
| ui:ResourceManager/option/Options/Script Editor/General/Font Family | T2/T5 | candidate: file-format, gui-automation | none |
| ui:ResourceManager/option/Options/Script Editor/General/Font Size | T2/T5 | candidate: file-format, gui-automation | none |
| ui:ResourceManager/option/Options/Script Editor/General/Scroll Bar Overlays | T2/T5 | candidate: file-format, gui-automation | none |
| ui:ResourceManager/option/Options/Script Editor/General/Tab Size | T2/T5 | candidate: file-format, gui-automation | none |
| ui:ResourceManager/option/Options/Workbench/Export settings | T1/T5 | candidate: file-format, gui-automation | none |
| ui:ResourceManager/option/Options/Workbench/Qt Style Sheet | T1/T5 | candidate: file-format, gui-automation | none |
| ui:ResourceManager/option/Options/Workbench/Register "enfusion:%2F%2F" protocol | T1/T5 | candidate: file-format, gui-automation | none |
| ui:ResourceManager/option/Options/World Editor/Compass/Enabled | T2/T5 | candidate: file-format, gui-automation | none |
| ui:ResourceManager/option/Options/World Editor/Compass/Show Axis | T2/T5 | candidate: file-format, gui-automation | none |
| ui:ResourceManager/option/Options/World Editor/General/Undo Steps | T2/T5 | candidate: file-format, gui-automation | none |
| ui:ResourceManager/option/Options/World Editor/Selection Outlines/Enabled | T2/T5 | candidate: file-format, gui-automation | none |
| ui:ResourceManager/option/Options/World Editor/Selection Outlines/Fill Occluded Parts | T2/T5 | candidate: file-format, gui-automation | none |
| ui:ResourceManager/option/Options/World Editor/Selection Outlines/Fill Opacity | T2/T5 | candidate: file-format, gui-automation | none |

60 more: wb_census find with module=ResourceManager kind=option.

### panel (17)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:ResourceManager/panel/#consoleDockContents | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:ResourceManager/panel/#resourceBrowserDockContents | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:ResourceManager/panel/#statusbar | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:ResourceManager/panel/Details tab | T0/T3 | candidate: gui-automation, net-api-handler | none |
| ui:ResourceManager/panel/Directory tree + file pane | T0/T3 | candidate: file-format, net-api-handler | none |
| ui:ResourceManager/panel/Favorites | T0/T3 | candidate: gui-automation | none |
| ui:ResourceManager/panel/Import Settings tab | T0/T3 | candidate: file-format, net-api-handler | none |
| ui:ResourceManager/panel/LINKS | T2/T3 | candidate: gui-automation | none |
| ui:ResourceManager/panel/Log Console | T1/T3 | candidate: gui-automation | none |
| ui:ResourceManager/panel/Log Console: level filters | T0/T3 | candidate: gui-automation | none |
| ui:ResourceManager/panel/Main Window | T1/T3 | candidate: gui-automation | none |
| ui:ResourceManager/panel/NEWS | T2/T3 | candidate: gui-automation | none |
| ui:ResourceManager/panel/QUICK LAUNCH | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:ResourceManager/panel/RM script console | T0/T3 | candidate: gui-automation | none |
| ui:ResourceManager/panel/Resource Browser | T1/T3 | candidate: gui-automation | none |
| ui:ResourceManager/panel/Status bar: version + backend | T0/T3 | candidate: gui-automation | none |
| ui:ResourceManager/panel/Welcome tab | T0/T3 | candidate: file-format | none |

### plugin (86)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| plugin:AddonBuildInfoTool | T2/T2 | candidate: plugin-run | none |
| plugin:BakeMLODPlugin | T2/T5 | candidate: plugin-run | none |
| plugin:BatchTextureProcessorPlugin | T2/T2 | candidate: plugin-run | none |
| plugin:EBTConfigPlugin | T2/T5 | candidate: plugin-run | none |
| plugin:NewMlodBakerPlugin | T2/T5 | candidate: plugin-run | none |
| plugin:ResaveMetaPlugin | T2/T2 | candidate: plugin-run | none |
| plugin:ResavePlugin | T2/T2 | candidate: plugin-run | none |
| plugin:ResourceImportPlugin | T2/T5 | candidate: plugin-run | none |
| plugin:ResourceProcessorPlugin | T2/T2 | candidate: plugin-run | none |
| plugin:SCR_AutotestConfigValidationPlugin | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_BIKIFactionAssetsExportPlugin | T2/T2 | candidate: plugin-run | none |
| plugin:SCR_BookmarkPlugin0 | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_BookmarkPlugin1 | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_BookmarkPlugin2 | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_BookmarkPlugin3 | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_BookmarkPlugin4 | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_BookmarkPlugin5 | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_BookmarkPlugin6 | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_BookmarkPlugin7 | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_BookmarkPlugin8 | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_BookmarkPlugin9 | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_BookmarkSettingsPlugin | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_CheckRuinModelsAndUsagePlugin | T2/T5 | candidate: plugin-run | [wb_plugin.run](../tools/wb_plugin.md) drive |
| plugin:SCR_CreateEditablePrefabsPluginResourceManager | T2/T2 | candidate: plugin-run | none |
| plugin:SCR_DataToSpreadsheetPlugin | T2/T2 | candidate: plugin-run | none |
| plugin:SCR_FindResourcesPlugin | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_GenerateControlsSchemePlugin | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_GenerateLayoutClassPlugin | T2/T2 | candidate: plugin-run | none |
| plugin:SCR_ImageSetGenerator | T2/T2 | candidate: plugin-run | none |
| plugin:SCR_LocParserPlugin | T2/T2 | candidate: plugin-run | none |
| plugin:SCR_MultiPhaseDestructionSoundlessPrefabSearchPlugin | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_PrefabEditingPluginResourceManager | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_PrefabTemplateClassCheckPlugin | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_PrefabValidatorPlugin | T2/T2 | candidate: plugin-run | none |
| plugin:SCR_ReforgerEngineSettingsPlugin | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_ReforgerGameSettingsPlugin | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_RegisterPlaceableEntitiesPlugin | T2/T2 | candidate: plugin-run | none |
| plugin:SCR_SocketSpawnerPlugin | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_VCSBlameResourceManagerPlugin | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_VCSCommitResourceManagerPlugin | T2/T2 | candidate: plugin-run | none |

46 more: wb_census find with module=ResourceManager kind=plugin.

### plugin-button (58)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| plugin:BakeMLODPlugin#button:ButtonOK | T2/T5 | candidate: plugin-run | none |
| plugin:BatchTextureProcessorPlugin#button:Cancel | T2/T5 | candidate: plugin-run | none |
| plugin:BatchTextureProcessorPlugin#button:OK | T2/T5 | candidate: plugin-run | none |
| plugin:EBTConfigPlugin#button:ButtonOK | T2/T5 | candidate: plugin-run | none |
| plugin:EBTConfigPlugin#button:ButtonUpdateDropdownMenu | T1/T5 | candidate: plugin-run | none |
| plugin:ResaveMetaPlugin#button:Cancel | T2/T5 | candidate: plugin-run | none |
| plugin:ResaveMetaPlugin#button:OK | T2/T5 | candidate: plugin-run | none |
| plugin:ResavePlugin#button:Cancel | T2/T5 | candidate: plugin-run | none |
| plugin:ResavePlugin#button:OK | T2/T5 | candidate: plugin-run | none |
| plugin:ResourceImportPlugin#button:OkButton | T2/T5 | candidate: plugin-run | none |
| plugin:ResourceProcessorPlugin#button:Cancel | T2/T5 | candidate: plugin-run | none |
| plugin:ResourceProcessorPlugin#button:OK | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_BIKIFactionAssetsExportPlugin#button:ButtonCancel | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_BIKIFactionAssetsExportPlugin#button:ButtonOK | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_BookmarkPlugin0#button:ButtonClose | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_BookmarkPlugin1#button:ButtonClose | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_BookmarkPlugin2#button:ButtonClose | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_BookmarkPlugin3#button:ButtonClose | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_BookmarkPlugin4#button:ButtonClose | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_BookmarkPlugin5#button:ButtonClose | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_BookmarkPlugin6#button:ButtonClose | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_BookmarkPlugin7#button:ButtonClose | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_BookmarkPlugin8#button:ButtonClose | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_BookmarkPlugin9#button:ButtonClose | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_BookmarkSettingsPlugin#button:ButtonCancel | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_BookmarkSettingsPlugin#button:ButtonSave | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_CheckRuinModelsAndUsagePlugin#button:CloseButton | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_CreateEditablePrefabsPluginResourceManager#button:ButtonClose | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_DataToSpreadsheetPlugin#button:CancelButton | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_DataToSpreadsheetPlugin#button:ExportButton | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_DataToSpreadsheetPlugin#button:ImportButton | T2/T2 | candidate: plugin-run | none |
| plugin:SCR_FindResourcesPlugin#button:Cancel | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_FindResourcesPlugin#button:OK | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_GenerateControlsSchemePlugin#button:ButtonCancel | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_GenerateControlsSchemePlugin#button:ButtonOK | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_GenerateLayoutClassPlugin#button:ButtonCancel | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_GenerateLayoutClassPlugin#button:ButtonOK | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_ImageSetGenerator#button:ButtonCancel | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_ImageSetGenerator#button:ButtonOK | T2/T5 | candidate: plugin-run | none |
| plugin:SCR_LocParserPlugin#button:ButtonCancel | T2/T5 | candidate: plugin-run | none |

18 more: wb_census find with module=ResourceManager kind=plugin-button.

### plugin-cli-arg (11)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| plugin:AddonBuildInfoTool#cli:-addonpath | T2/T5 | candidate: cli | none |
| plugin:AddonBuildInfoTool#cli:-ciinfodst | T2/T5 | candidate: cli | none |
| plugin:ResaveMetaPlugin#cli:-addonpath | T2/T5 | candidate: cli | none |
| plugin:ResaveMetaPlugin#cli:-extension | T2/T5 | candidate: cli | none |
| plugin:ResavePlugin#cli:-addonpath | T2/T5 | candidate: cli | none |
| plugin:ResavePlugin#cli:-extension | T2/T5 | candidate: cli | none |
| plugin:ResourceProcessorPlugin#cli:-filetypes | T2/T5 | candidate: cli | none |
| plugin:ResourceProcessorPlugin#cli:-pathcontains | T2/T5 | candidate: cli | none |
| plugin:ResourceProcessorPlugin#cli:-pathendswith | T2/T5 | candidate: cli | none |
| plugin:ResourceProcessorPlugin#cli:-pathstartswith | T2/T5 | candidate: cli | none |
| plugin:SCR_PrefabValidatorPlugin#cli:-validatepaths | T2/T5 | candidate: cli | none |

### plugin-setting (90)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| plugin:BakeMLODPlugin#attr:m_bRunInBackground | T2/T4 | candidate: plugin-run | none |
| plugin:BakeMLODPlugin#attr:m_iNumberOfSamples | T2/T4 | candidate: plugin-run | none |
| plugin:BatchTextureProcessorPlugin#attr:CheckAncestors | T2/T4 | candidate: plugin-run | none |
| plugin:BatchTextureProcessorPlugin#attr:CheckConfigurations | T2/T4 | candidate: plugin-run | none |
| plugin:BatchTextureProcessorPlugin#attr:CheckSuspiciousNonPcSetting | T2/T4 | candidate: plugin-run | none |
| plugin:BatchTextureProcessorPlugin#attr:CheckWrongPropertyValues | T2/T4 | candidate: plugin-run | none |
| plugin:BatchTextureProcessorPlugin#attr:PathContains | T2/T4 | candidate: plugin-run | none |
| plugin:BatchTextureProcessorPlugin#attr:PathEndsWith | T2/T4 | candidate: plugin-run | none |
| plugin:BatchTextureProcessorPlugin#attr:PathStartsWith | T2/T4 | candidate: plugin-run | none |
| plugin:BatchTextureProcessorPlugin#attr:ReimportChanged | T2/T4 | candidate: plugin-run | none |
| plugin:BatchTextureProcessorPlugin#attr:ReportMissingMetaFile | T2/T4 | candidate: plugin-run | none |
| plugin:BatchTextureProcessorPlugin#attr:UnnecessarySettingInPc | T2/T4 | candidate: plugin-run | none |
| plugin:EBTConfigPlugin#attr:m_aBlenderPaths | T1/T4 | candidate: plugin-run | none |
| plugin:EBTConfigPlugin#attr:m_bCopyToClipboard | T1/T4 | candidate: plugin-run | none |
| plugin:EBTConfigPlugin#attr:m_iDefaultPath | T1/T4 | candidate: plugin-run | none |
| plugin:EBTConfigPlugin#attr:m_sPath | T2/T4 | candidate: plugin-run | none |
| plugin:ResaveMetaPlugin#attr:Extensions | T2/T4 | candidate: plugin-run | none |
| plugin:ResaveMetaPlugin#attr:RootPath | T2/T4 | candidate: plugin-run | none |
| plugin:ResavePlugin#attr:Extensions | T2/T4 | candidate: plugin-run | none |
| plugin:ResavePlugin#attr:RootPath | T2/T4 | candidate: plugin-run | none |
| plugin:ResourceImportPlugin#attr:Enabled | T2/T4 | candidate: plugin-run | none |
| plugin:ResourceProcessorPlugin#attr:FileTypes | T2/T4 | candidate: plugin-run | none |
| plugin:ResourceProcessorPlugin#attr:FixCustomPropertyValues | T2/T4 | candidate: plugin-run | none |
| plugin:ResourceProcessorPlugin#attr:FixMetaFile | T2/T4 | candidate: plugin-run | none |
| plugin:ResourceProcessorPlugin#attr:ForceResaveMetaFile | T2/T4 | candidate: plugin-run | none |
| plugin:ResourceProcessorPlugin#attr:PathContains | T2/T4 | candidate: plugin-run | none |
| plugin:ResourceProcessorPlugin#attr:PathEndsWith | T2/T4 | candidate: plugin-run | none |
| plugin:ResourceProcessorPlugin#attr:PathStartsWith | T2/T4 | candidate: plugin-run | none |
| plugin:ResourceProcessorPlugin#attr:ReportCustomPropertyValues | T2/T4 | candidate: plugin-run | none |
| plugin:ResourceProcessorPlugin#attr:ReportMissingConfigurations | T2/T4 | candidate: plugin-run | none |
| plugin:ResourceProcessorPlugin#attr:ReportMissingMetaFile | T2/T4 | candidate: plugin-run | none |
| plugin:SCR_BIKIFactionAssetsExportPlugin#attr:m_aFactionConfigs | T2/T4 | candidate: plugin-run | none |
| plugin:SCR_BIKIFactionAssetsExportPlugin#attr:m_bExportCharacters | T2/T4 | candidate: plugin-run | none |
| plugin:SCR_BIKIFactionAssetsExportPlugin#attr:m_bExportGroups | T2/T4 | candidate: plugin-run | none |
| plugin:SCR_BIKIFactionAssetsExportPlugin#attr:m_bExportVehicles | T2/T4 | candidate: plugin-run | none |
| plugin:SCR_BIKIFactionAssetsExportPlugin#attr:m_bExportWeaponTripods | T2/T4 | candidate: plugin-run | none |
| plugin:SCR_BIKIFactionAssetsExportPlugin#attr:m_bExportWeapons | T2/T4 | candidate: plugin-run | none |
| plugin:SCR_BookmarkSettingsPlugin#attr:m_sBookmark_1 | T2/T4 | candidate: plugin-run | none |
| plugin:SCR_BookmarkSettingsPlugin#attr:m_sBookmark_10 | T2/T4 | candidate: plugin-run | none |
| plugin:SCR_BookmarkSettingsPlugin#attr:m_sBookmark_2 | T2/T4 | candidate: plugin-run | none |

50 more: wb_census find with module=ResourceManager kind=plugin-setting.

### property (34)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| schema:property/Game Project: Dependencies | T0/T2 | candidate: file-format | none |
| schema:property/Model import: COM Autocenter | T0/T2 | candidate: file-format, net-api-handler | none |
| schema:property/Model import: Export Morphs | T0/T2 | candidate: net-api-handler | none |
| schema:property/Model import: Export Scene Hierarchy | T0/T2 | candidate: net-api-handler | none |
| schema:property/Model import: Export Skinning | T0/T2 | candidate: builtin-net-handler, net-api-handler | none |
| schema:property/Model import: Geometry Params | T0/T2 | candidate: builtin-net-handler, net-api-handler | none |
| schema:property/Model import: Legacy Support | T0/T2 | candidate: file-format, net-api-handler | none |
| schema:property/Model import: Material Assigns | T0/T2 | candidate: builtin-net-handler, file-format, net-api-handler | none |
| schema:property/Model import: Merge Meshes | T0/T2 | candidate: file-format, net-api-handler | none |
| schema:property/Model import: Merge Tri Meshes | T0/T2 | candidate: file-format, net-api-handler | none |
| schema:property/Model import: Modify material names | T0/T2 | candidate: file-format, net-api-handler | none |
| schema:property/Model import: No Optimize | T0/T2 | candidate: file-format, net-api-handler | none |
| schema:property/Model import: Phys Material Assigns | T0/T2 | candidate: net-api-handler | none |
| schema:property/Model import: Present | T0/T2 | candidate: file-format, net-api-handler | none |
| schema:property/Model import: Remove LODs | T0/T2 | candidate: file-format, net-api-handler | none |
| schema:property/Model import: Source File | T0/T2 | candidate: file-format, net-api-handler | none |
| schema:property/Model import: Volume Params | T0/T2 | candidate: file-format, net-api-handler | none |
| schema:property/Publish dialog: Contributors | T0/T2 | candidate: gui-automation | none |
| schema:property/Publish dialog: Project Name | T0/T2 | candidate: file-format, gui-automation | none |
| schema:property/Publish dialog: Version | T0/T2 | candidate: cli, gui-automation | none |
| schema:property/Publish dialog: Working Dir | T0/T2 | candidate: gui-automation | none |
| schema:property/Texture import: Color Space | T0/T2 | candidate: net-api-handler | none |
| schema:property/Texture import: Compress Threshold | T0/T2 | candidate: net-api-handler | none |
| schema:property/Texture import: Conversion | T0/T2 | candidate: net-api-handler | none |
| schema:property/Texture import: Conversion Quality | T0/T2 | candidate: net-api-handler | none |
| schema:property/Texture import: Format Compress | T0/T2 | candidate: net-api-handler | none |
| schema:property/Texture import: Max Size | T0/T2 | candidate: net-api-handler | none |
| schema:property/Texture import: Mip Map Filter | T0/T2 | candidate: net-api-handler | none |
| schema:property/Texture import: Mip Map Function | T0/T2 | candidate: net-api-handler | none |
| schema:property/Texture import: Original Pixel Bit Depth | T0/T2 | candidate: net-api-handler | none |
| schema:property/Texture import: Remove Mips | T0/T2 | candidate: net-api-handler | none |
| schema:property/Texture import: Swizzling | T0/T2 | candidate: net-api-handler | none |
| schema:property/Texture import: Target Format | T0/T2 | candidate: file-format, net-api-handler | none |
| schema:property/World build tags | T0/T2 | candidate: file-format, net-api-handler | none |

### property-group (26)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:ResourceManager/property-group/Model import: BSP options | T0/T3 | candidate: file-format, net-api-handler | none |
| ui:ResourceManager/property-group/Model import: Common | T0/T3 | candidate: file-format, net-api-handler | none |
| ui:ResourceManager/property-group/Model import: Transform | T0/T3 | candidate: file-format, net-api-handler | none |
| ui:ResourceManager/property-group/Modules: Chimera Global Config | T0/T3 | candidate: file-format | none |
| ui:ResourceManager/property-group/Modules: Input Manager Settings | T0/T3 | candidate: file-format | none |
| ui:ResourceManager/property-group/Modules: Physics Settings | T0/T3 | candidate: builtin-net-handler, file-format | none |
| ui:ResourceManager/property-group/Modules: Script Project Manager Settings | T0/T3 | candidate: file-format | none |
| ui:ResourceManager/property-group/Modules: Wetness Render Settings | T0/T3 | candidate: file-format | none |
| ui:ResourceManager/property-group/Modules: Widget Manager Settings | T0/T3 | candidate: file-format | none |
| ui:ResourceManager/property-group/Options/Animation Editor/Animation Preview | T2/T3 | candidate: gui-automation | none |
| ui:ResourceManager/property-group/Options/Animation Editor/General | T2/T3 | candidate: gui-automation | none |
| ui:ResourceManager/property-group/Options/Animation Editor/Graph Preview | T2/T3 | candidate: gui-automation | none |
| ui:ResourceManager/property-group/Options/Audio Editor/General | T2/T3 | candidate: gui-automation | none |
| ui:ResourceManager/property-group/Options/Behavior Editor/General | T2/T3 | candidate: gui-automation | none |
| ui:ResourceManager/property-group/Options/General/Autosave | T2/T3 | candidate: gui-automation | none |
| ui:ResourceManager/property-group/Options/General/General | T2/T3 | candidate: gui-automation | none |
| ui:ResourceManager/property-group/Options/General/Language Server Protocol | T2/T3 | candidate: gui-automation | none |
| ui:ResourceManager/property-group/Options/General/Net API | T2/T3 | candidate: gui-automation | none |
| ui:ResourceManager/property-group/Options/General/Node Graphs | T1/T3 | candidate: gui-automation | none |
| ui:ResourceManager/property-group/Options/Script Editor/General | T2/T3 | candidate: gui-automation | none |
| ui:ResourceManager/property-group/Options/Shortcuts/Camera | T2/T3 | candidate: gui-automation | none |
| ui:ResourceManager/property-group/Options/Shortcuts/Common | T1/T3 | candidate: gui-automation | none |
| ui:ResourceManager/property-group/Options/World Editor/Compass | T2/T3 | candidate: gui-automation | none |
| ui:ResourceManager/property-group/Options/World Editor/General | T2/T3 | candidate: gui-automation | none |
| ui:ResourceManager/property-group/Options/World Editor/Selection Outlines | T2/T3 | candidate: gui-automation | none |
| ui:ResourceManager/property-group/Options/World Editor/Terrain Cursor Colors | T1/T3 | candidate: gui-automation | none |

### region (23)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:ResourceManager/region/#SystemMenuBar | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/region/#menubar | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/region/#qt_scrollarea_hcontainer | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/region/#qt_scrollarea_viewport | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/region/#qt_splithandle_ | T1/T2 | candidate: gui-automation | none |
| ui:ResourceManager/region/#qt_splithandle_gridPanel | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/region/@TitleBar.1 | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/region/consoleDock/consoleDockContents/@QScrollBar.1 | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/region/consoleDock/consoleDockContents/@QScrollBar.2 | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/region/consoleDock/consoleDockContents/@QSplitterHandle.1 | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/region/consoleDock/consoleDockContents/@QWidget.1 | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/region/consoleDock/consoleDockContents/@QWidget.2 | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/region/consoleDock/consoleDockContents/ScriptConsole/@QScrollBar.1 | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/region/consoleDock/consoleDockContents/ScriptConsole/@QWidget.1 | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/region/consoleDock/consoleDockContents/ScriptConsole/@QWidget.2 | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/region/consoleDock/consoleDockContents/ScriptConsole/@QWidget.3 | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/region/resourceBrowserDock/resourceBrowserDockContents/@BreadcrumbTrailWidget.1 | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/region/statusbar/@QLabel.1 | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/region/statusbar/@QLabel.2 | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/region/statusbar/@QLabel.3 | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/region/statusbar/@QLabel.4 | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/region/statusbar/@QLabel.5 | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/region/statusbar/@QSizeGrip.1 | T2/T2 | candidate: gui-automation | none |

### schema-class (64)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| schema:ChromAberEffect | T2/T2 | candidate: file-format | none |
| schema:ColorsEffect | T2/T2 | candidate: file-format | none |
| schema:DepthOfFieldAdvancedEffect | T2/T2 | candidate: file-format | none |
| schema:DepthOfFieldBokehEffect | T2/T2 | candidate: file-format | none |
| schema:DepthOfFieldEffect | T2/T2 | candidate: file-format | none |
| schema:FXAAEffect | T2/T2 | candidate: file-format | none |
| schema:FilmGrainEffect | T2/T2 | candidate: file-format | none |
| schema:GaussFilterEffect | T2/T2 | candidate: file-format | none |
| schema:GodRaysEffect | T2/T2 | candidate: file-format | none |
| schema:Grass | T2/T2 | candidate: file-format | none |
| schema:HBAOEffect | T2/T2 | candidate: file-format | none |
| schema:HDREffect | T2/T2 | candidate: file-format | none |
| schema:HeightmapAOEffect | T2/T2 | candidate: file-format | none |
| schema:MatAtmosphere | T2/T2 | candidate: file-format | none |
| schema:MatCommon | T2/T2 | candidate: file-format | none |
| schema:MatDeferredDecals | T2/T2 | candidate: file-format | none |
| schema:MatDistantClouds | T2/T2 | candidate: file-format | none |
| schema:MatDummy | T2/T2 | candidate: file-format | none |
| schema:MatLensFlare | T2/T2 | candidate: file-format | none |
| schema:MatLightPortal | T2/T2 | candidate: file-format | none |
| schema:MatLightSource | T2/T2 | candidate: file-format | none |
| schema:MatOcean | T2/T2 | candidate: file-format | none |
| schema:MatPBR2Layers | T2/T2 | candidate: file-format | none |
| schema:MatPBRBasic | T2/T2 | candidate: file-format | none |
| schema:MatPBRBasicGlass | T2/T2 | candidate: file-format | none |
| schema:MatPBRCable | T2/T2 | candidate: file-format | none |
| schema:MatPBRCamo | T2/T2 | candidate: file-format | none |
| schema:MatPBRDecal | T2/T2 | candidate: file-format | none |
| schema:MatPBRMulti | T2/T2 | candidate: file-format | none |
| schema:MatPBRRoad | T2/T2 | candidate: file-format | none |
| schema:MatPBRRoadEnd | T2/T2 | candidate: file-format | none |
| schema:MatPBRSkinProfile | T2/T2 | candidate: file-format | none |
| schema:MatPBRTreeCrown | T2/T2 | candidate: file-format | none |
| schema:MatPBRTreeTrunk | T2/T2 | candidate: file-format | none |
| schema:MatRiver | T2/T2 | candidate: file-format | none |
| schema:MatSkyBox | T2/T2 | candidate: file-format | none |
| schema:MatSkyColor | T2/T2 | candidate: file-format | none |
| schema:MatSkyMoon | T2/T2 | candidate: file-format | none |
| schema:MatSkySun | T2/T2 | candidate: file-format | none |
| schema:MatStarDome | T2/T2 | candidate: file-format | none |

24 more: wb_census find with module=ResourceManager kind=schema-class.

### schema-key (4974)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| schema:ChromAberEffect.Enabled | T2/T2 | candidate: file-format | none |
| schema:ChromAberEffect.PowerX | T2/T2 | candidate: file-format | none |
| schema:ChromAberEffect.PowerY | T2/T2 | candidate: file-format | none |
| schema:ChromAberEffect.Refs | T2/T2 | candidate: file-format | none |
| schema:ColorsEffect.Brightness | T2/T2 | candidate: file-format | none |
| schema:ColorsEffect.ColorizationColor | T2/T2 | candidate: file-format | none |
| schema:ColorsEffect.Contrast | T2/T2 | candidate: file-format | none |
| schema:ColorsEffect.DesaturationWeights | T2/T2 | candidate: file-format | none |
| schema:ColorsEffect.Enabled | T2/T2 | candidate: file-format | none |
| schema:ColorsEffect.Gamma | T2/T2 | candidate: file-format | none |
| schema:ColorsEffect.ImageOffset | T2/T2 | candidate: file-format | none |
| schema:ColorsEffect.OverlayColor | T2/T2 | candidate: file-format | none |
| schema:ColorsEffect.OverlayFactor | T2/T2 | candidate: file-format | none |
| schema:ColorsEffect.Refs | T2/T2 | candidate: file-format | none |
| schema:ColorsEffect.Saturation | T2/T2 | candidate: file-format | none |
| schema:DepthOfFieldAdvancedEffect.Enabled | T2/T2 | candidate: file-format | none |
| schema:DepthOfFieldAdvancedEffect.FStop | T2/T2 | candidate: file-format | none |
| schema:DepthOfFieldAdvancedEffect.FarBlurSize | T2/T2 | candidate: file-format | none |
| schema:DepthOfFieldAdvancedEffect.FarBlurSizeLimit | T2/T2 | candidate: file-format | none |
| schema:DepthOfFieldAdvancedEffect.FarFocusedAreaSize | T2/T2 | candidate: file-format | none |
| schema:DepthOfFieldAdvancedEffect.FarTransitionCoef | T2/T2 | candidate: file-format | none |
| schema:DepthOfFieldAdvancedEffect.FarTransitionSize | T2/T2 | candidate: file-format | none |
| schema:DepthOfFieldAdvancedEffect.FlickerReduction | T2/T2 | candidate: file-format | none |
| schema:DepthOfFieldAdvancedEffect.FocalLength | T2/T2 | candidate: file-format | none |
| schema:DepthOfFieldAdvancedEffect.FocalLengthAutomatic | T2/T2 | candidate: file-format | none |
| schema:DepthOfFieldAdvancedEffect.FocusDistance | T2/T2 | candidate: file-format | none |
| schema:DepthOfFieldAdvancedEffect.NearBlurSize | T2/T2 | candidate: file-format | none |
| schema:DepthOfFieldAdvancedEffect.NearBlurSizeLimit | T2/T2 | candidate: file-format | none |
| schema:DepthOfFieldAdvancedEffect.NearFocusedAreaSize | T2/T2 | candidate: file-format | none |
| schema:DepthOfFieldAdvancedEffect.NearTransitionCoef | T2/T2 | candidate: file-format | none |
| schema:DepthOfFieldAdvancedEffect.NearTransitionSize | T2/T2 | candidate: file-format | none |
| schema:DepthOfFieldAdvancedEffect.Quality | T2/T2 | candidate: file-format | none |
| schema:DepthOfFieldAdvancedEffect.SensorSize | T2/T2 | candidate: file-format | none |
| schema:DepthOfFieldAdvancedEffect.UseCustomSettings | T2/T2 | candidate: file-format | none |
| schema:DepthOfFieldBokehEffect.Enabled | T2/T2 | candidate: file-format | none |
| schema:DepthOfFieldBokehEffect.FStop | T2/T2 | candidate: file-format | none |
| schema:DepthOfFieldBokehEffect.FStopMax | T2/T2 | candidate: file-format | none |
| schema:DepthOfFieldBokehEffect.FStopMin | T2/T2 | candidate: file-format | none |
| schema:DepthOfFieldBokehEffect.FocalLength | T2/T2 | candidate: file-format | none |
| schema:DepthOfFieldBokehEffect.FocalLengthNear | T2/T2 | candidate: file-format | none |

4934 more: wb_census find with module=ResourceManager kind=schema-key.

### setting-key (78)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| setting:Resource Manager%2FConsoleEditBox/Text | T2/T3 | candidate: file-format | none |
| setting:Resource Manager%2FFBXExportDialog/exportSceneHierarchy | T2/T3 | candidate: file-format | none |
| setting:Resource Manager%2FFBXExportDialog/exportSkinning | T2/T3 | candidate: file-format | none |
| setting:Resource Manager%2FFBXExportDialog/exportXOB | T2/T3 | candidate: file-format | none |
| setting:Resource Manager%2FFBXExportDialog/mergeMeshes | T2/T3 | candidate: file-format | none |
| setting:Resource Manager%2FFBXExportDialog/modifyMaterialNames | T2/T3 | candidate: file-format | none |
| setting:Resource Manager%2FFBXExportDialog/triangulateByFBX | T2/T3 | candidate: file-format | none |
| setting:Resource Manager%2FLogWidget%2FLogView/ContextMask | T2/T3 | candidate: file-format | none |
| setting:Resource Manager%2FLogWidget%2FLogView/LogLevel_1 | T2/T3 | candidate: file-format | none |
| setting:Resource Manager%2FLogWidget%2FLogView/LogLevel_16 | T2/T3 | candidate: file-format | none |
| setting:Resource Manager%2FLogWidget%2FLogView/LogLevel_2 | T2/T3 | candidate: file-format | none |
| setting:Resource Manager%2FLogWidget%2FLogView/LogLevel_32 | T2/T3 | candidate: file-format | none |
| setting:Resource Manager%2FLogWidget%2FLogView/LogLevel_4 | T2/T3 | candidate: file-format | none |
| setting:Resource Manager%2FLogWidget%2FLogView/LogLevel_64 | T2/T3 | candidate: file-format | none |
| setting:Resource Manager%2FLogWidget%2FLogView/LogLevel_8 | T2/T3 | candidate: file-format | none |
| setting:Resource Manager%2FLogWidget/errorsOnly | T2/T3 | candidate: file-format | none |
| setting:Resource Manager%2FLogWidget/fontSize | T2/T3 | candidate: file-format | none |
| setting:Resource Manager%2FLogWidget/infosOnly | T2/T3 | candidate: file-format | none |
| setting:Resource Manager%2FLogWidget/showOnlyMatchingLinesAtSearch | T2/T3 | candidate: file-format | none |
| setting:Resource Manager%2FLogWidget/warningsOnly | T2/T3 | candidate: file-format | none |
| setting:Resource Manager%2FPerspectives%2Fdefault/Geometry | T2/T3 | candidate: file-format | none |
| setting:Resource Manager%2FPerspectives%2Fdefault/State | T2/T3 | candidate: file-format | none |
| setting:Resource Manager%2FResourceBrowser%2FResourceBrowser/ascendingOrder | T2/T3 | candidate: file-format | none |
| setting:Resource Manager%2FResourceBrowser%2FResourceBrowser/currentItem | T2/T3 | candidate: file-format | none |
| setting:Resource Manager%2FResourceBrowser%2FResourceBrowser/expandAll | T2/T3 | candidate: file-format | none |
| setting:Resource Manager%2FResourceBrowser%2FResourceBrowser/favorites | T2/T3 | candidate: file-format | none |
| setting:Resource Manager%2FResourceBrowser%2FResourceBrowser/gridZoom | T2/T3 | candidate: file-format | none |
| setting:Resource Manager%2FResourceBrowser%2FResourceBrowser/listModeEnabled | T2/T3 | candidate: file-format | none |
| setting:Resource Manager%2FResourceBrowser%2FResourceBrowser/locked | T2/T3 | candidate: file-format | none |
| setting:Resource Manager%2FResourceBrowser%2FResourceBrowser/orientation | T2/T3 | candidate: file-format | none |
| setting:Resource Manager%2FResourceBrowser%2FResourceBrowser/recursiveMode | T2/T3 | candidate: file-format | none |
| setting:Resource Manager%2FResourceBrowser%2FResourceBrowser/root | T2/T3 | candidate: file-format | none |
| setting:Resource Manager%2FResourceBrowser%2FResourceBrowser/runtimeFilterOn | T2/T3 | candidate: file-format | none |
| setting:Resource Manager%2FResourceBrowser%2FResourceBrowser/showFavorites | T2/T3 | candidate: file-format | none |
| setting:Resource Manager%2FResourceBrowser%2FResourceBrowser/showFavoritesFullPath | T2/T3 | candidate: file-format | none |
| setting:Resource Manager%2FResourceBrowser%2FResourceBrowser/sortFavorites | T2/T3 | candidate: file-format | none |
| setting:Resource Manager%2FResourceBrowser%2FResourceBrowser/sortingMethod | T2/T3 | candidate: file-format | none |
| setting:Resource Manager%2FResourceBrowser%2FResourceBrowser/splitterState | T2/T3 | candidate: file-format | none |
| setting:Resource Manager%2FResourceBrowser%2FResourceBrowser/splitterState2 | T2/T3 | candidate: file-format | none |
| setting:Resource Manager%2FResourceBrowser%2FResourceBrowser/tagsMatchAll | T2/T3 | candidate: file-format | none |

38 more: wb_census find with module=ResourceManager kind=setting-key.

### shortcut (65)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:ResourceManager/shortcut/Edit/Redo | T1/T2 | candidate: gui-automation | none |
| ui:ResourceManager/shortcut/Edit/Undo | T1/T2 | candidate: gui-automation | none |
| ui:ResourceManager/shortcut/New Folder | T0/T2 | candidate: file-format, net-api-handler | none |
| ui:ResourceManager/shortcut/Next tab | T1/T2 | candidate: gui-automation | none |
| ui:ResourceManager/shortcut/Plugins/Localize Selected Files | T1/T2 | candidate: gui-automation | none |
| ui:ResourceManager/shortcut/Plugins/Settings/Reload WB Scripts | T1/T2 | candidate: gui-automation | none |
| ui:ResourceManager/shortcut/Previous tab | T1/T2 | candidate: gui-automation | none |
| ui:ResourceManager/shortcut/Resource Manager Plugins/Batch resource processor | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/shortcut/Resource Manager Plugins/Batch texture processor | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/shortcut/Resource Manager Plugins/Bookmark 1 | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/shortcut/Resource Manager Plugins/Bookmark 10 | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/shortcut/Resource Manager Plugins/Bookmark 2 | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/shortcut/Resource Manager Plugins/Bookmark 3 | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/shortcut/Resource Manager Plugins/Bookmark 4 | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/shortcut/Resource Manager Plugins/Bookmark 5 | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/shortcut/Resource Manager Plugins/Bookmark 6 | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/shortcut/Resource Manager Plugins/Bookmark 7 | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/shortcut/Resource Manager Plugins/Bookmark 8 | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/shortcut/Resource Manager Plugins/Bookmark 9 | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/shortcut/Resource Manager Plugins/Check Ruin Models and Usage | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/shortcut/Resource Manager Plugins/Create%2FUpdate Selected Editable Prefabs | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/shortcut/Resource Manager Plugins/Data To Spreadsheet plugin | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/shortcut/Resource Manager Plugins/Edit Engine Settings | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/shortcut/Resource Manager Plugins/Edit Game Settings | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/shortcut/Resource Manager Plugins/Edit Selected Prefab(s) | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/shortcut/Resource Manager Plugins/Export Assets | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/shortcut/Resource Manager Plugins/File(s) VCS Changelog | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/shortcut/Resource Manager Plugins/Find Linked Resources | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/shortcut/Resource Manager Plugins/Generate Class from Layout | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/shortcut/Resource Manager Plugins/Generate Controls Scheme | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/shortcut/Resource Manager Plugins/Image Set Generator | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/shortcut/Resource Manager Plugins/Localise Selected Files | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/shortcut/Resource Manager Plugins/Maintain Editable Entities | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/shortcut/Resource Manager Plugins/MultiPhase Destruction Soundless Prefab Search | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/shortcut/Resource Manager Plugins/Normal-Aligned Floaters Finder | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/shortcut/Resource Manager Plugins/Prefab Template Class Check | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/shortcut/Resource Manager Plugins/Re-Save Meta Tool | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/shortcut/Resource Manager Plugins/Re-Save Tool | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/shortcut/Resource Manager Plugins/Register Placeable Entities... | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/shortcut/Resource Manager Plugins/Run Tracy Profiler | T2/T2 | candidate: gui-automation | none |

25 more: wb_census find with module=ResourceManager kind=shortcut.

### static-method (123)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| api:AddonBuildInfoTool.FindAddonByAbsolutePath/4 | T2/T5 | candidate: net-api-handler | none |
| api:BakeMLODPlugin.GetInstance/0 | T2/T5 | candidate: net-api-handler | none |
| api:BakeMLODPlugin.GetOperatorDescription/4 | T2/T5 | candidate: net-api-handler | none |
| api:EBTConfigPlugin.CopyToClipboard/0 | T1/T5 | candidate: net-api-handler | none |
| api:EBTConfigPlugin.GetBlenderPath/1 | T2/T5 | candidate: net-api-handler | none |
| api:EBTConfigPlugin.GetBlenderPathFromEnumIndex/2 | T1/T5 | candidate: net-api-handler | none |
| api:EBTConfigPlugin.GetBlenderPathOrWarn/1 | T2/T5 | candidate: net-api-handler | none |
| api:EBTConfigPlugin.GetDefaultBlenderPath/1 | T2/T5 | candidate: net-api-handler | none |
| api:EBTConfigPlugin.GetRegisteredBlenderExecutables/0 | T1/T5 | candidate: net-api-handler | none |
| api:EBTConfigPlugin.HasBlenderRegistered/0 | T2/T5 | candidate: net-api-handler | none |
| api:EBTConfigPlugin.Update/0 | T1/T5 | candidate: net-api-handler | none |
| api:EBTConfigPlugin.UpdateRegisteredBlenderExecutables/0 | T1/T5 | candidate: net-api-handler | none |
| api:NewMlodBakerPlugin.ResolveRenderPasses/1 | T2/T5 | candidate: net-api-handler | none |
| api:ResourceProcessorPlugin.FixIssue/5 | T2/T5 | candidate: net-api-handler | none |
| api:ResourceProcessorPlugin.FixMeshObjectMetaFile/2 | T2/T5 | candidate: net-api-handler | none |
| api:ResourceProcessorPlugin.FixParticleEffectMetaFile/2 | T2/T5 | candidate: net-api-handler | none |
| api:ResourceProcessorPlugin.FixSoundMetaFile/2 | T2/T5 | candidate: net-api-handler | none |
| api:ResourceProcessorPlugin.IsMeshObject/1 | T2/T5 | candidate: net-api-handler | none |
| api:ResourceProcessorPlugin.IsParticleEffect/1 | T2/T5 | candidate: net-api-handler | none |
| api:ResourceProcessorPlugin.IsSound/1 | T2/T5 | candidate: net-api-handler | none |
| api:ResourceProcessorPlugin.ReportIssue/2 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_BIKIBulletHelper.GetInitialSpeed/1 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_BIKIExportTerrainStatisticsPlugin.AddToMapResult/3 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_BIKIExportTerrainStatisticsPlugin.GetClosestLocationName/2 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_BIKIExportTerrainStatisticsPlugin.GetEntityStatistics/0 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_BIKIExportTerrainStatisticsPlugin.GetPolylineShapeArea/1 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_BIKIExportTerrainStatisticsPlugin.GetShapeLength/1 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_BIKIExportTerrainStatisticsPlugin.GetTimeAndWeatherInfo/3 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_BIKIExportTerrainStatisticsPlugin.SetBiggestValue/3 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_BIKIFactionAssetsExportPlugin.AddFactionCatalogString/3 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_BIKIFactionAssetsExportPlugin.AddFactionWeaponString/2 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_BIKIFactionAssetsExportPlugin.GetCategoryResourceNames/3 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_BIKIFactionAssetsExportPlugin.GetCharacterDetails/1 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_BIKIFactionAssetsExportPlugin.GetCountedSortedStringArray/1 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_BIKIFactionAssetsExportPlugin.GetDetails/1 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_BIKIFactionAssetsExportPlugin.GetEnginePowerInfo/1 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_BIKIFactionAssetsExportPlugin.GetFuelInfo/1 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_BIKIFactionAssetsExportPlugin.GetGearboxInfo/1 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_BIKIFactionAssetsExportPlugin.GetGroupDetails/1 | T2/T5 | candidate: net-api-handler | none |
| api:SCR_BIKIFactionAssetsExportPlugin.GetHelicopterDetails/1 | T2/T5 | candidate: net-api-handler | none |

83 more: wb_census find with module=ResourceManager kind=static-method.

### status-item (5)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:ResourceManager/status-item/statusbar/Ready | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/status-item/statusbar/Version (production) | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager/status-item/statusbar/Version 1.8.0.13 (production) | T1/T2 | candidate: gui-automation | none |
| ui:ResourceManager/status-item/statusbar/Version 1.9.0.37 (production) | T1/T2 | candidate: gui-automation | none |
| ui:ResourceManager/status-item/statusbar/Version 1.9.0.42 (production) | T2/T2 | candidate: gui-automation | none |

### tab (12)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:ResourceManager/tab/Details | T1/T3 | candidate: gui-automation | none |
| ui:ResourceManager/tab/Import Settings | T1/T3 | candidate: gui-automation | none |
| ui:ResourceManager/tab/Options/Animation Editor | T1/T3 | candidate: gui-automation | none |
| ui:ResourceManager/tab/Options/Audio Editor | T1/T3 | candidate: gui-automation | none |
| ui:ResourceManager/tab/Options/Behavior Editor | T1/T3 | candidate: gui-automation | none |
| ui:ResourceManager/tab/Options/Game Project | T1/T3 | candidate: gui-automation | none |
| ui:ResourceManager/tab/Options/General | T1/T3 | candidate: gui-automation | none |
| ui:ResourceManager/tab/Options/Music Editor | T1/T3 | candidate: gui-automation | none |
| ui:ResourceManager/tab/Options/Script Editor | T1/T3 | candidate: gui-automation | none |
| ui:ResourceManager/tab/Options/Shortcuts | T1/T3 | candidate: gui-automation | none |
| ui:ResourceManager/tab/Options/Workbench | T1/T3 | candidate: gui-automation | none |
| ui:ResourceManager/tab/Options/World Editor | T1/T3 | candidate: gui-automation | none |

### toolbar-button (3)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:ResourceManager/toolbar-button/Reimport resource button | T0/T5 | candidate: net-api-handler | none |
| ui:ResourceManager/toolbar-button/Workbench: Export settings | T0/T5 | candidate: gui-automation | none |
| ui:ResourceManager/toolbar-button/Workbench: Register "enfusion:%2F%2F" protocol | T0/T5 | candidate: gui-automation | none |

### window (2)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:ResourceManager/window/#ResourceManagerMain | T1/T3 | candidate: gui-automation | none |
| ui:ResourceManager/window/Qt Introspection Tool | T1/T3 | candidate: gui-automation | none |

## Below target (1338)

- T0 to T2: 47
- T0 to T3: 78
- T0 to T5: 108
- T1 to T2: 53
- T1 to T3: 36
- T1 to T4: 3
- T1 to T5: 75
- T2 to T3: 95
- T2 to T4: 87
- T2 to T5: 734
- T3 to T5: 22

| id | tier | path |
| --- | --- | --- |
| api:AddonBuildInfoTool.FindAddonByAbsolutePath/4 | T2/T5 | candidate: net-api-handler |
| api:AddonBuildInfoTool.GenerateCiInfo/4 | T2/T5 | candidate: net-api-handler |
| api:AddonBuildInfoTool.OnEntFileFound/2 | T2/T5 | candidate: net-api-handler |
| api:AddonBuildInfoTool.Run/0 | T2/T5 | candidate: net-api-handler |
| api:AddonBuildInfoTool.TryExtractGUID/2 | T2/T5 | candidate: net-api-handler |
| api:BakeMLODPlugin.BakeMLODPlugin/0 | T2/T5 | candidate: net-api-handler |
| api:BakeMLODPlugin.ButtonOK/0 | T2/T5 | candidate: net-api-handler |
| api:BakeMLODPlugin.Configure/0 | T2/T5 | candidate: net-api-handler |
| api:BakeMLODPlugin.GetInstance/0 | T2/T5 | candidate: net-api-handler |
| api:BakeMLODPlugin.GetOperatorDescription/4 | T2/T5 | candidate: net-api-handler |
| api:BakeMLODPlugin.OnResourceContextMenu/1 | T2/T5 | candidate: net-api-handler |
| api:BakeMLODPlugin.StartBake/1 | T2/T5 | candidate: net-api-handler |
| api:BakeMLODPlugin.VoidPrint/1 | T2/T5 | candidate: net-api-handler |
| api:BatchTextureProcessorPlugin.Cancel/0 | T2/T5 | candidate: net-api-handler |
| api:BatchTextureProcessorPlugin.Find/2 | T2/T5 | candidate: net-api-handler |
| api:BatchTextureProcessorPlugin.OK/0 | T2/T5 | candidate: net-api-handler |
| api:BatchTextureProcessorPlugin.Run/0 | T2/T5 | candidate: net-api-handler |
| api:BatchTextureProcessorPlugin.TestAgainstFilter/1 | T2/T5 | candidate: net-api-handler |
| api:EBTConfigPlugin.ButtonOK/0 | T2/T5 | candidate: net-api-handler |
| api:EBTConfigPlugin.ButtonUpdateDropdownMenu/0 | T1/T5 | candidate: net-api-handler |
| api:EBTConfigPlugin.Configure/0 | T2/T5 | candidate: net-api-handler |
| api:EBTConfigPlugin.CopyToClipboard/0 | T1/T5 | candidate: net-api-handler |
| api:EBTConfigPlugin.EBTConfigPlugin/0 | T2/T5 | candidate: net-api-handler |
| api:EBTConfigPlugin.GetBlenderPath/1 | T2/T5 | candidate: net-api-handler |
| api:EBTConfigPlugin.GetBlenderPathFromEnumIndex/2 | T1/T5 | candidate: net-api-handler |
| api:EBTConfigPlugin.GetBlenderPathOrWarn/1 | T2/T5 | candidate: net-api-handler |
| api:EBTConfigPlugin.GetDefaultBlenderPath/1 | T2/T5 | candidate: net-api-handler |
| api:EBTConfigPlugin.GetRegisteredBlenderExecutables/0 | T1/T5 | candidate: net-api-handler |
| api:EBTConfigPlugin.HasBlenderRegistered/0 | T2/T5 | candidate: net-api-handler |
| api:EBTConfigPlugin.Update/0 | T1/T5 | candidate: net-api-handler |
| api:EBTConfigPlugin.UpdateRegisteredBlenderExecutables/0 | T1/T5 | candidate: net-api-handler |
| api:NewMlodBakerPlugin.CreateBakeRequest/2 | T2/T5 | candidate: net-api-handler |
| api:NewMlodBakerPlugin.GetMlodMaterial/1 | T2/T5 | candidate: net-api-handler |
| api:NewMlodBakerPlugin.OnResourceContextMenu/1 | T2/T5 | candidate: net-api-handler |
| api:NewMlodBakerPlugin.ResolveRenderPasses/1 | T2/T5 | candidate: net-api-handler |
| api:NewMlodBakerPlugin.ValidateXOBResource/1 | T2/T5 | candidate: net-api-handler |
| api:ResaveMetaPlugin.Cancel/0 | T2/T5 | candidate: net-api-handler |
| api:ResaveMetaPlugin.Find/2 | T2/T5 | candidate: net-api-handler |
| api:ResaveMetaPlugin.OK/0 | T2/T5 | candidate: net-api-handler |
| api:ResaveMetaPlugin.Resave/0 | T2/T5 | candidate: net-api-handler |
| api:ResaveMetaPlugin.Run/0 | T2/T5 | candidate: net-api-handler |
| api:ResavePlugin.Cancel/0 | T2/T5 | candidate: net-api-handler |
| api:ResavePlugin.Find/1 | T2/T5 | candidate: net-api-handler |
| api:ResavePlugin.OK/0 | T2/T5 | candidate: net-api-handler |
| api:ResavePlugin.Resave/0 | T2/T5 | candidate: net-api-handler |
| api:ResavePlugin.Run/0 | T2/T5 | candidate: net-api-handler |
| api:ResourceImportPlugin.Configure/0 | T2/T5 | candidate: net-api-handler |
| api:ResourceImportPlugin.OkButton/0 | T2/T5 | candidate: net-api-handler |
| api:ResourceImportPlugin.OnGetMaterialGenerateDir/1 | T2/T5 | candidate: net-api-handler |
| api:ResourceImportPlugin.OnRegisterResource/2 | T2/T5 | candidate: net-api-handler |
| api:ResourceImportPlugin.ResourceImportPlugin/0 | T2/T5 | candidate: net-api-handler |
| api:ResourceManager.GetResourceBrowserSelection/2 | T3/T5 | candidate: net-api-handler |
| api:ResourceManagerPlugin.OnBuildResource/5 | T2/T5 | candidate: net-api-handler |
| api:ResourceManagerPlugin.OnGetMaterialClassName/2 | T2/T5 | candidate: net-api-handler |
| api:ResourceManagerPlugin.OnGetMaterialGenerateDir/1 | T2/T5 | candidate: net-api-handler |
| api:ResourceManagerPlugin.OnMaterialCreated/3 | T2/T5 | candidate: net-api-handler |
| api:ResourceManagerPlugin.OnRegisterResource/2 | T2/T5 | candidate: net-api-handler |
| api:ResourceManagerPlugin.OnRenameResource/3 | T2/T5 | candidate: net-api-handler |
| api:ResourceProcessorPlugin.Cancel/0 | T2/T5 | candidate: net-api-handler |
| api:ResourceProcessorPlugin.CheckContainersVar/5 | T2/T5 | candidate: net-api-handler |

1278 more: wb_census find with module=ResourceManager.

## Dispositions (383)

| id | kind | why | evidence |
| --- | --- | --- | --- |
| api:AddonBuildInfoTool.FindAddonByAbsolutePath/4 | subsumed-by | subsumed-by plugin:AddonBuildInfoTool (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:AddonBuildInfoTool at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:AddonBuildInfoTool.GenerateCiInfo/4 | subsumed-by | subsumed-by plugin:AddonBuildInfoTool (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:AddonBuildInfoTool at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:AddonBuildInfoTool.OnEntFileFound/2 | subsumed-by | subsumed-by plugin:AddonBuildInfoTool (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:AddonBuildInfoTool at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:AddonBuildInfoTool.Run/0 | subsumed-by | subsumed-by plugin:AddonBuildInfoTool (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:AddonBuildInfoTool at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:AddonBuildInfoTool.RunCommandline/0 | excluded-policy | DEC-056 ruling 15: risk destructive (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| api:AddonBuildInfoTool.TryExtractGUID/2 | subsumed-by | subsumed-by plugin:AddonBuildInfoTool (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:AddonBuildInfoTool at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:BakeMLODPlugin.BakeMLODPlugin/0 | excluded-policy | member of a process-launching plugin (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-004 |
| api:BakeMLODPlugin.ButtonOK/0 | excluded-policy | member of a process-launching plugin (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-004 |
| api:BakeMLODPlugin.Configure/0 | excluded-policy | member of a process-launching plugin (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-004 |
| api:BakeMLODPlugin.GetInstance/0 | excluded-policy | member of a process-launching plugin (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-004 |
| api:BakeMLODPlugin.GetOperatorDescription/4 | excluded-policy | member of a process-launching plugin (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-004 |
| api:BakeMLODPlugin.OnResourceContextMenu/1 | excluded-policy | member of a process-launching plugin (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-004 |
| api:BakeMLODPlugin.StartBake/1 | excluded-policy | member of a process-launching plugin (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-004 |
| api:BakeMLODPlugin.VoidPrint/1 | excluded-policy | member of a process-launching plugin (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-004 |
| api:EBTConfigPlugin.GetBlenderPath/1 | subsumed-by | subsumed-by plugin:EBTConfigPlugin: declared in EnfusionBlenderTools/EBTConfig.c (L27); member or helper of the plugin's own call path (F4 D4, class E) | EV-F4D4-001 |
| api:EBTConfigPlugin.GetBlenderPathOrWarn/1 | subsumed-by | subsumed-by plugin:EBTConfigPlugin: declared in EnfusionBlenderTools/EBTConfig.c (L46); member or helper of the plugin's own call path (F4 D4, class E) | EV-F4D4-001 |
| api:NewMlodBakerPlugin.CreateBakeRequest/2 | subsumed-by | subsumed-by plugin:NewMlodBakerPlugin: declared in EnfusionBlenderTools/XobMlodBaker.c (L259); member or helper of the plugin's own call path (F4 D4, class E) | EV-F4D4-001 |
| api:NewMlodBakerPlugin.GetMlodMaterial/1 | subsumed-by | subsumed-by plugin:NewMlodBakerPlugin: declared in EnfusionBlenderTools/XobMlodBaker.c (L210); member or helper of the plugin's own call path (F4 D4, class E) | EV-F4D4-001 |
| api:NewMlodBakerPlugin.OnResourceContextMenu/1 | subsumed-by | subsumed-by plugin:NewMlodBakerPlugin: declared in EnfusionBlenderTools/XobMlodBaker.c (L280); member or helper of the plugin's own call path (F4 D4, class E) | EV-F4D4-001 |
| api:NewMlodBakerPlugin.ResolveRenderPasses/1 | subsumed-by | subsumed-by plugin:NewMlodBakerPlugin: declared in EnfusionBlenderTools/XobMlodBaker.c (L199); member or helper of the plugin's own call path (F4 D4, class E) | EV-F4D4-001 |
| api:NewMlodBakerPlugin.ValidateXOBResource/1 | subsumed-by | subsumed-by plugin:NewMlodBakerPlugin: declared in EnfusionBlenderTools/XobMlodBaker.c (L239); member or helper of the plugin's own call path (F4 D4, class E) | EV-F4D4-001 |
| api:ResaveMetaPlugin.Cancel/0 | subsumed-by | subsumed-by plugin:ResaveMetaPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:ResaveMetaPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:ResaveMetaPlugin.Find/2 | subsumed-by | subsumed-by plugin:ResaveMetaPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:ResaveMetaPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:ResaveMetaPlugin.OK/0 | subsumed-by | subsumed-by plugin:ResaveMetaPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:ResaveMetaPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:ResaveMetaPlugin.Resave/0 | subsumed-by | subsumed-by plugin:ResaveMetaPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:ResaveMetaPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:ResaveMetaPlugin.Run/0 | subsumed-by | subsumed-by plugin:ResaveMetaPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:ResaveMetaPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:ResaveMetaPlugin.RunCommandline/0 | excluded-policy | DEC-056 ruling 15: risk destructive (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| api:ResavePlugin.Cancel/0 | subsumed-by | subsumed-by plugin:ResavePlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:ResavePlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:ResavePlugin.Find/1 | subsumed-by | subsumed-by plugin:ResavePlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:ResavePlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:ResavePlugin.OK/0 | subsumed-by | subsumed-by plugin:ResavePlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:ResavePlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:ResavePlugin.Resave/0 | subsumed-by | subsumed-by plugin:ResavePlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:ResavePlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:ResavePlugin.Run/0 | subsumed-by | subsumed-by plugin:ResavePlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:ResavePlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:ResavePlugin.RunCommandline/0 | excluded-policy | DEC-056 ruling 15: risk destructive (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| api:ResourceProcessorPlugin.Cancel/0 | subsumed-by | subsumed-by plugin:ResourceProcessorPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:ResourceProcessorPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:ResourceProcessorPlugin.CheckContainersVar/5 | subsumed-by | subsumed-by plugin:ResourceProcessorPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:ResourceProcessorPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:ResourceProcessorPlugin.Execute/0 | subsumed-by | subsumed-by plugin:ResourceProcessorPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:ResourceProcessorPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:ResourceProcessorPlugin.Find/2 | subsumed-by | subsumed-by plugin:ResourceProcessorPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:ResourceProcessorPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:ResourceProcessorPlugin.FixIssue/5 | subsumed-by | subsumed-by plugin:ResourceProcessorPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:ResourceProcessorPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:ResourceProcessorPlugin.FixMeshObjectMetaFile/2 | subsumed-by | subsumed-by plugin:ResourceProcessorPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:ResourceProcessorPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:ResourceProcessorPlugin.FixParticleEffectMetaFile/2 | subsumed-by | subsumed-by plugin:ResourceProcessorPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:ResourceProcessorPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:ResourceProcessorPlugin.FixSoundMetaFile/2 | subsumed-by | subsumed-by plugin:ResourceProcessorPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:ResourceProcessorPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:ResourceProcessorPlugin.IsMeshObject/1 | subsumed-by | subsumed-by plugin:ResourceProcessorPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:ResourceProcessorPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:ResourceProcessorPlugin.IsParticleEffect/1 | subsumed-by | subsumed-by plugin:ResourceProcessorPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:ResourceProcessorPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:ResourceProcessorPlugin.IsSound/1 | subsumed-by | subsumed-by plugin:ResourceProcessorPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:ResourceProcessorPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:ResourceProcessorPlugin.OK/0 | subsumed-by | subsumed-by plugin:ResourceProcessorPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:ResourceProcessorPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:ResourceProcessorPlugin.ReportIssue/2 | subsumed-by | subsumed-by plugin:ResourceProcessorPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:ResourceProcessorPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:ResourceProcessorPlugin.ResourceProcessorPlugin/0 | subsumed-by | subsumed-by plugin:ResourceProcessorPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:ResourceProcessorPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:ResourceProcessorPlugin.Run/0 | subsumed-by | subsumed-by plugin:ResourceProcessorPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:ResourceProcessorPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:ResourceProcessorPlugin.RunCommandline/0 | excluded-policy | DEC-056 ruling 15: risk destructive (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| api:ResourceProcessorPlugin.TestAgainstFilter/1 | subsumed-by | subsumed-by plugin:ResourceProcessorPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:ResourceProcessorPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_CheckRuinModelsAndUsagePlugin.Run/0 | blocked | blocked:P-W6-05 until this class passes [ledger work_item W2] (DEC-087 ruling 3) | EV-P6-BK2-003 |
| api:SCR_CreateEditablePrefabsPluginResourceManager.GetSelected/1 | subsumed-by | subsumed-by plugin:SCR_CreateEditablePrefabsPluginResourceManager (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_CreateEditablePrefabsPluginResourceManager at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_PrefabValidatorPlugin.Run/0 | subsumed-by | subsumed-by plugin:SCR_PrefabValidatorPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_PrefabValidatorPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_PrefabValidatorPlugin.RunCommandline/0 | excluded-policy | DEC-056 ruling 15: risk destructive (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| api:SCR_PrefabValidatorPlugin.ValidateEntitySource/3 | subsumed-by | subsumed-by plugin:SCR_PrefabValidatorPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_PrefabValidatorPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_PrefabValidatorPlugin.ValidatePrefabs/1 | subsumed-by | subsumed-by plugin:SCR_PrefabValidatorPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_PrefabValidatorPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_ReforgerEngineSettingsPlugin.Run/0 | blocked | blocked:P-W6-05 until this class passes [ledger work_item W2] (DEC-087 ruling 3) | EV-P6-BK2-003 |
| api:SCR_ReforgerGameSettingsPlugin.Run/0 | blocked | blocked:P-W6-05 until this class passes [ledger work_item W2] (DEC-087 ruling 3) | EV-P6-BK2-003 |
| api:SCR_RegisterPlaceableEntitiesPlugin.Cancel/0 | subsumed-by | subsumed-by plugin:SCR_RegisterPlaceableEntitiesPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_RegisterPlaceableEntitiesPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_RegisterPlaceableEntitiesPlugin.OK/0 | subsumed-by | subsumed-by plugin:SCR_RegisterPlaceableEntitiesPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_RegisterPlaceableEntitiesPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_RegisterPlaceableEntitiesPlugin.Run/0 | subsumed-by | subsumed-by plugin:SCR_RegisterPlaceableEntitiesPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_RegisterPlaceableEntitiesPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_RegisterPlaceableEntitiesPlugin.RunCommandline/0 | excluded-policy | DEC-056 ruling 15: risk destructive (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| api:SCR_RegisterPlaceableEntitiesPlugin.Scan/0 | subsumed-by | subsumed-by plugin:SCR_RegisterPlaceableEntitiesPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_RegisterPlaceableEntitiesPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_SearchXOBFunctor.PrintHeader/0 | subsumed-by | subsumed-by plugin:SearchXOBPlugin (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SearchXOBPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_SearchXOBFunctor.PrintResults/0 | subsumed-by | subsumed-by plugin:SearchXOBPlugin (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SearchXOBPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_SearchXOBFunctor.ProcessFile/1 | subsumed-by | subsumed-by plugin:SearchXOBPlugin (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SearchXOBPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_SearchXOBFunctor.SCR_SearchXOBFunctor/4 | subsumed-by | subsumed-by plugin:SearchXOBPlugin (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SearchXOBPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_SearchXOBFunctor.Search/0 | subsumed-by | subsumed-by plugin:SearchXOBPlugin (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SearchXOBPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_SearchXOBInvalidMaskFunctor.PrintHeader/0 | subsumed-by | subsumed-by plugin:SearchXOBPlugin (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SearchXOBPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_SearchXOBInvalidMaskFunctor.PrintResults/0 | subsumed-by | subsumed-by plugin:SearchXOBPlugin (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SearchXOBPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_SearchXOBInvalidMaskFunctor.ProcessFile/1 | subsumed-by | subsumed-by plugin:SearchXOBPlugin (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SearchXOBPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_SearchXOBLayerMaskFunctor.PrintHeader/0 | subsumed-by | subsumed-by plugin:SearchXOBPlugin (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SearchXOBPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_SearchXOBLayerMaskFunctor.PrintResults/0 | subsumed-by | subsumed-by plugin:SearchXOBPlugin (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SearchXOBPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_SearchXOBLayerMaskFunctor.ProcessFile/1 | subsumed-by | subsumed-by plugin:SearchXOBPlugin (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SearchXOBPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_SearchXOBLayerMaskFunctor.SCR_SearchXOBLayerMaskFunctor/6 | subsumed-by | subsumed-by plugin:SearchXOBPlugin (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SearchXOBPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_SearchXOBListAllFunctor.PrintHeader/0 | subsumed-by | subsumed-by plugin:SearchXOBPlugin (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SearchXOBPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_SearchXOBListAllFunctor.PrintResults/0 | subsumed-by | subsumed-by plugin:SearchXOBPlugin (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SearchXOBPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_SearchXOBListAllFunctor.ProcessFile/1 | subsumed-by | subsumed-by plugin:SearchXOBPlugin (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SearchXOBPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_SearchXOBLoadAllFunctor.PrintHeader/0 | subsumed-by | subsumed-by plugin:SearchXOBPlugin (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SearchXOBPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_SearchXOBLoadAllFunctor.PrintResults/0 | subsumed-by | subsumed-by plugin:SearchXOBPlugin (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SearchXOBPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_SearchXOBLoadAllFunctor.ProcessFile/1 | subsumed-by | subsumed-by plugin:SearchXOBPlugin (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SearchXOBPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SCR_VCSBlameResourceManagerPlugin.GetCommandLine/0 | excluded-policy | member of a process-launching plugin (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-004 |
| api:SCR_VCSCommitResourceManagerPlugin.GetCommandLine/0 | excluded-policy | member of a process-launching plugin (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-004 |
| api:SCR_VCSDiffResourceManagerPlugin.GetCommandLine/0 | excluded-policy | member of a process-launching plugin (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-004 |
| api:SCR_VCSLogResourceManagerPlugin.GetCommandLine/0 | excluded-policy | member of a process-launching plugin (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-004 |
| api:SearchXOBPlugin.Cancel/0 | subsumed-by | subsumed-by plugin:SearchXOBPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SearchXOBPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SearchXOBPlugin.CreateFunctor/0 | subsumed-by | subsumed-by plugin:SearchXOBPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SearchXOBPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SearchXOBPlugin.GetLayerMask/0 | subsumed-by | subsumed-by plugin:SearchXOBPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SearchXOBPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SearchXOBPlugin.OK/0 | subsumed-by | subsumed-by plugin:SearchXOBPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SearchXOBPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SearchXOBPlugin.Run/0 | subsumed-by | subsumed-by plugin:SearchXOBPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SearchXOBPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:SearchXOBPlugin.RunCommandline/0 | excluded-policy | DEC-056 ruling 15: risk destructive (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| api:SendToBlenderPlugin.ButtonCancel/0 | excluded-policy | member of a process-launching plugin (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-004 |
| api:SendToBlenderPlugin.ButtonOK/0 | excluded-policy | member of a process-launching plugin (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-004 |
| api:SendToBlenderPlugin.GetPathToResource/2 | excluded-policy | member of a process-launching plugin (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-004 |
| api:SendToBlenderPlugin.OnResourceContextMenu/1 | excluded-policy | member of a process-launching plugin (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-004 |
| api:SendToBlenderPlugin.OpenFBXWithBlender/2 | subsumed-by | subsumed-by plugin:SendToBlenderPlugin: declared in EnfusionBlenderTools/SendToBlender.c (L30); member or helper of the plugin's own call path (F4 D4, class E) | EV-F4D4-001 |
| api:SendToBlenderPlugin.OpenPrefabWithBlender/2 | subsumed-by | subsumed-by plugin:SendToBlenderPlugin: declared in EnfusionBlenderTools/SendToBlender.c (L39); member or helper of the plugin's own call path (F4 D4, class E) | EV-F4D4-001 |
| api:ValidateFBXPlugin.Cancel/0 | subsumed-by | subsumed-by plugin:ValidateFBXPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:ValidateFBXPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:ValidateFBXPlugin.FillAssetTypes/0 | subsumed-by | subsumed-by plugin:ValidateFBXPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:ValidateFBXPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:ValidateFBXPlugin.GetAssetTypes/0 | subsumed-by | subsumed-by plugin:ValidateFBXPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:ValidateFBXPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:ValidateFBXPlugin.OK/0 | subsumed-by | subsumed-by plugin:ValidateFBXPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:ValidateFBXPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:ValidateFBXPlugin.OnResourceContextMenu/1 | subsumed-by | subsumed-by plugin:ValidateFBXPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:ValidateFBXPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:ValidateFBXPlugin.Run/0 | subsumed-by | subsumed-by plugin:ValidateFBXPlugin (no method parameter, DEC-048) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:ValidateFBXPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| api:method/Build hook | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/Close RM module | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/Execute RM menu action | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/Get meta file of a resource | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/Import hook: particle | subsumed-by | recon_resolution duplicate-of api:ResourceProcessorPlugin.FixParticleEffectMetaFile/2 (EV-s001-003); that row is subsumed-by plugin:ResourceProcessorPlugin, so this row is subsumed-by the chain end | EV-LB-001 |
| api:method/Import hook: sound | subsumed-by | recon_resolution duplicate-of api:ResourceProcessorPlugin.FixSoundMetaFile/2 (EV-s001-003); that row is subsumed-by plugin:ResourceProcessorPlugin, so this row is subsumed-by the chain end | EV-LB-001 |
| api:method/Import hook: terrain | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/Open resource in RM | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/Read CLI argument | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/Resource id of a meta | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/Save active RM resource | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/Save meta | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| api:method/Texture checks | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| cli:-publishaddon | excluded-policy | DEC-056 ruling 15: risk external (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| cli:-publishaddoncachedir | excluded-policy | DEC-056 ruling 15: risk external (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| cli:-publishaddonchangenote | excluded-policy | DEC-056 ruling 15: risk external (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| cli:-publishaddonchangenotefile | excluded-policy | DEC-056 ruling 15: risk external (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| cli:-publishaddondir | excluded-policy | DEC-056 ruling 15: risk external (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| cli:-publishaddonpreviewimage | excluded-policy | DEC-056 ruling 15: risk external (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| cli:-publishaddonscreenshots | excluded-policy | DEC-056 ruling 15: risk external (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| cli:-publishaddonversion | excluded-policy | DEC-056 ruling 15: risk external (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| cli:-wbbackendlogin | excluded-policy | DEC-056 ruling 15: risk credential (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| cli:cli-switch/Backend login | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-002 | EV-LB-001 |
| cli:cli-switch/Pack addon | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| cli:cli-switch/Publish addon (update only) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| cli:cli-switch/Script authorisation | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-002 | EV-LB-001 |
| cli:cli-switch/Settings control | excluded-policy | -clearSettings wipes registry settings; owner rule 5.7 (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-004 |
| file:.dlg | blocked | Only the executable holds the .dlg extension; whether the Dialogue Editor is reachable in this build and whether anything consumes .dlg is P-U23. | EV-s001-003 |
| file:.fbxa | blocked | The executable holds the .fbxa extension as a string and no static source describes it; which editor opens or writes it is P-FILETYPES-EXE. | EV-s001-003 |
| file:.ragdoll | blocked | blocked:P-W2-24 (BaseContainer text? then config_edit.read) (DEC-087 ruling 3) | EV-P6-BK2-003 |
| file:file-type/.meta file format | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| file:file-type/Packed addon layout | not-automatable | binary engine cache or source asset; header read only, PLAN 1.4; consumed by the W2 import path (wave proposal, DEC-076 OI-W8-2, docs/v2/inbox/w8/rows.jsonl); owner signed the not-automatable class, DEC-123 R3 | EV-DEC123-004 |
| file:file-type/resourceDatabase.rdb | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| mcp:handler-action/EMCP_WB_Resources.browse | absent-in-build | Removed since 1.8.0.13: only an E11@1.8.0.13 source; E11 re-run on 1.9.0.42 (scratch re-run against HEAD dea29e47 sources) emits 238 handler-action rows and not this one; the action string is not dispatched in mod/Scripts/WorkbenchGame/EnfusionMCP. | EV-ES-002 |
| mcp:handler-action/EMCP_WB_Resources.open | absent-in-build | Removed since 1.8.0.13: only an E11@1.8.0.13 source; E11 re-run on 1.9.0.42 (scratch re-run against HEAD dea29e47 sources) emits 238 handler-action rows and not this one; the action string is not dispatched in mod/Scripts/WorkbenchGame/EnfusionMCP. | EV-ES-002 |
| net:handler/ExportMaterialResource | subsumed-by | subsumed-by wb_resources.create (proposal docs/v2/inbox/w2/remainder.jsonl; reference resolved as MCP tool action name; mcp:action/wb_resources.create at T5, target T5, on 1.9.0.37) | EV-P6-BK1-007 |
| net:handler/ExportTXAResource#req:DiffData | absent-in-build | absent-in-build: 1.8 request field; 1.9.0.37 renamed the request (sourceFile, targetFile, profile, numberOfChannels, ...) and dropped ProfileDirectory (proposal docs/v2/inbox/w4/remainder.jsonl; last seen 1.8.0.13; E04 ran on 1.9.0.37: data/census/observations/<E>/1.9.0.37.jsonl, row not observed) | EV-P6-BK1-001 |
| net:handler/ExportTXAResource#req:Fps | absent-in-build | absent-in-build: 1.8 request field; 1.9.0.37 renamed the request (sourceFile, targetFile, profile, numberOfChannels, ...) and dropped ProfileDirectory (proposal docs/v2/inbox/w4/remainder.jsonl; last seen 1.8.0.13; E04 ran on 1.9.0.37: data/census/observations/<E>/1.9.0.37.jsonl, row not observed) | EV-P6-BK1-001 |
| net:handler/ExportTXAResource#req:KeyData | absent-in-build | absent-in-build: 1.8 request field; 1.9.0.37 renamed the request (sourceFile, targetFile, profile, numberOfChannels, ...) and dropped ProfileDirectory (proposal docs/v2/inbox/w4/remainder.jsonl; last seen 1.8.0.13; E04 ran on 1.9.0.37: data/census/observations/<E>/1.9.0.37.jsonl, row not observed) | EV-P6-BK1-001 |
| net:handler/ExportTXAResource#req:NumChannels | absent-in-build | absent-in-build: 1.8 request field; 1.9.0.37 renamed the request (sourceFile, targetFile, profile, numberOfChannels, ...) and dropped ProfileDirectory (proposal docs/v2/inbox/w4/remainder.jsonl; last seen 1.8.0.13; E04 ran on 1.9.0.37: data/census/observations/<E>/1.9.0.37.jsonl, row not observed) | EV-P6-BK1-001 |
| net:handler/ExportTXAResource#req:NumKeyframes | absent-in-build | absent-in-build: 1.8 request field; 1.9.0.37 renamed the request (sourceFile, targetFile, profile, numberOfChannels, ...) and dropped ProfileDirectory (proposal docs/v2/inbox/w4/remainder.jsonl; last seen 1.8.0.13; E04 ran on 1.9.0.37: data/census/observations/<E>/1.9.0.37.jsonl, row not observed) | EV-P6-BK1-001 |
| net:handler/ExportTXAResource#req:Profile | absent-in-build | absent-in-build: 1.8 request field; 1.9.0.37 renamed the request (sourceFile, targetFile, profile, numberOfChannels, ...) and dropped ProfileDirectory (proposal docs/v2/inbox/w4/remainder.jsonl; last seen 1.8.0.13; E04 ran on 1.9.0.37: data/census/observations/<E>/1.9.0.37.jsonl, row not observed) | EV-P6-BK1-001 |
| net:handler/ExportTXAResource#req:ProfileDirectory | absent-in-build | absent-in-build: 1.8 request field; 1.9.0.37 renamed the request (sourceFile, targetFile, profile, numberOfChannels, ...) and dropped ProfileDirectory (proposal docs/v2/inbox/w4/remainder.jsonl; last seen 1.8.0.13; E04 ran on 1.9.0.37: data/census/observations/<E>/1.9.0.37.jsonl, row not observed) | EV-P6-BK1-001 |
| net:handler/ExportTXAResource#req:SourceFile | absent-in-build | absent-in-build: 1.8 request field; 1.9.0.37 renamed the request (sourceFile, targetFile, profile, numberOfChannels, ...) and dropped ProfileDirectory (proposal docs/v2/inbox/w4/remainder.jsonl; last seen 1.8.0.13; E04 ran on 1.9.0.37: data/census/observations/<E>/1.9.0.37.jsonl, row not observed) | EV-P6-BK1-001 |
| net:handler/ExportTXAResource#req:TargetFile | absent-in-build | absent-in-build: 1.8 request field; 1.9.0.37 renamed the request (sourceFile, targetFile, profile, numberOfChannels, ...) and dropped ProfileDirectory (proposal docs/v2/inbox/w4/remainder.jsonl; last seen 1.8.0.13; E04 ran on 1.9.0.37: data/census/observations/<E>/1.9.0.37.jsonl, row not observed) | EV-P6-BK1-001 |
| net:handler/ExportTextureResource | subsumed-by | subsumed-by wb_resources.import (P-W2-25 confirms the body) (proposal docs/v2/inbox/w2/remainder.jsonl; reference resolved as MCP tool action name; mcp:action/wb_resources.import at T5, target T5, on 1.9.0.37) | EV-P6-BK1-007 |
| net:handler/GetPortalMat | blocked | blocked:P-W6-11 (unbounded queue time: Resource.Load on every .emat) [ledger work_item W2] (DEC-087 ruling 3) | EV-P6-BK2-003 |
| net:handler/MaterialValidator | subsumed-by | subsumed-by wb_validate.material (handler indexes a dialog-only static array) (proposal docs/v2/inbox/w2/remainder.jsonl; reference resolved as MCP tool action name; mcp:action/wb_validate.material at T5, target T5, on 1.9.0.37) | EV-P6-BK1-007 |
| net:handler/OpenXOB | excluded-policy | Enfusion Blender Tools (pak scripts/WorkbenchGameCommon/EnfusionBlenderTools), a Blender plugin: excluded-policy by DEC-069 OD-14 (the process-launching plugins VCS, Tracy, WorldRun, Blender; plan Appendix B); re-pointed in round 4 from risk_overrides.external, which does not apply (row risk mutating); Blender bridge write or window open; wb_bi.callMutating stays GATED (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-006 |
| net:handler/PrefabImporterBake | excluded-policy | Enfusion Blender Tools (pak scripts/WorkbenchGameCommon/EnfusionBlenderTools), a Blender plugin: excluded-policy by DEC-069 OD-14 (the process-launching plugins VCS, Tracy, WorldRun, Blender; plan Appendix B); re-pointed in round 4 from risk_overrides.external, which does not apply (row risk mutating); Blender bridge write or window open; wb_bi.callMutating stays GATED (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-006 |
| net:handler/RegisterResource | subsumed-by | subsumed-by wb_resources.import (proposal docs/v2/inbox/w2/remainder.jsonl; reference resolved as MCP tool action name; mcp:action/wb_resources.import at T5, target T5, on 1.9.0.37) | EV-P6-BK1-007 |
| net:handler/TextureValidator | subsumed-by | subsumed-by wb_validate.texture (findings go only to the log) (proposal docs/v2/inbox/w2/remainder.jsonl; reference resolved as MCP tool action name; mcp:action/wb_validate.texture at T5, target T5, on 1.9.0.37) | EV-P6-BK1-007 |
| plugin:AddonBuildInfoTool | excluded-policy | DEC-056 ruling 15: risk destructive (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| plugin:BakeMLODPlugin | excluded-policy | starts an external process: Workbench.RunCmd, RunProcess or Blender; plan Appendix B (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-004 |
| plugin:BakeMLODPlugin#button:ButtonOK | excluded-policy | button of a process-launching plugin (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-004 |
| plugin:BatchTextureProcessorPlugin | excluded-policy | Deny-list floor: the row's own label "Batch texture processor" equals the label "Batch texture processor" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| plugin:NewMlodBakerPlugin | excluded-policy | starts an external process: Workbench.RunCmd, RunProcess or Blender; plan Appendix B (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-004 |
| plugin:ResaveMetaPlugin | excluded-policy | DEC-056 ruling 15: risk destructive (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| plugin:ResaveMetaPlugin#button:Cancel | subsumed-by | subsumed-by plugin:ResaveMetaPlugin (dialog button) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:ResaveMetaPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| plugin:ResaveMetaPlugin#button:OK | subsumed-by | subsumed-by plugin:ResaveMetaPlugin (dialog button) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:ResaveMetaPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| plugin:ResaveMetaPlugin#cli:-addonpath | blocked | blocked:P-W6-08 until the headless run passes (DEC-087 ruling 3) | EV-P6-BK2-003 |
| plugin:ResaveMetaPlugin#cli:-extension | blocked | blocked:P-W6-08 until the headless run passes (DEC-087 ruling 3) | EV-P6-BK2-003 |
| plugin:ResavePlugin | excluded-policy | DEC-056 ruling 15: risk destructive (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| plugin:ResavePlugin#button:Cancel | subsumed-by | subsumed-by plugin:ResavePlugin (dialog button) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:ResavePlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| plugin:ResavePlugin#button:OK | subsumed-by | subsumed-by plugin:ResavePlugin (dialog button) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:ResavePlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| plugin:ResavePlugin#cli:-addonpath | blocked | blocked:P-W6-08 until the headless run passes (DEC-087 ruling 3) | EV-P6-BK2-003 |
| plugin:ResavePlugin#cli:-extension | blocked | blocked:P-W6-08 until the headless run passes (DEC-087 ruling 3) | EV-P6-BK2-003 |
| plugin:ResourceProcessorPlugin | excluded-policy | DEC-056 ruling 15: risk destructive (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| plugin:ResourceProcessorPlugin#button:Cancel | subsumed-by | subsumed-by plugin:ResourceProcessorPlugin (dialog button) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:ResourceProcessorPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| plugin:ResourceProcessorPlugin#button:OK | subsumed-by | subsumed-by plugin:ResourceProcessorPlugin (dialog button) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:ResourceProcessorPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| plugin:ResourceProcessorPlugin#cli:-filetypes | blocked | blocked:P-W6-08 until the headless run passes (DEC-087 ruling 3) | EV-P6-BK2-003 |
| plugin:ResourceProcessorPlugin#cli:-pathcontains | blocked | blocked:P-W6-08 until the headless run passes (DEC-087 ruling 3) | EV-P6-BK2-003 |
| plugin:ResourceProcessorPlugin#cli:-pathendswith | blocked | blocked:P-W6-08 until the headless run passes (DEC-087 ruling 3) | EV-P6-BK2-003 |
| plugin:ResourceProcessorPlugin#cli:-pathstartswith | blocked | blocked:P-W6-08 until the headless run passes (DEC-087 ruling 3) | EV-P6-BK2-003 |
| plugin:SCR_BIKIFactionAssetsExportPlugin | excluded-policy | Deny-list floor: the row's own label "Export Assets" equals the label "Export Assets" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| plugin:SCR_CheckRuinModelsAndUsagePlugin | blocked | blocked:P-W6-05 until this class passes its run probe (DEC-087 ruling 3) | EV-P6-BK2-003 |
| plugin:SCR_CreateEditablePrefabsPluginResourceManager | excluded-policy | DEC-056 ruling 15: risk destructive (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| plugin:SCR_CreateEditablePrefabsPluginResourceManager#button:ButtonClose | subsumed-by | subsumed-by plugin:SCR_CreateEditablePrefabsPluginResourceManager (dialog button) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_CreateEditablePrefabsPluginResourceManager at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| plugin:SCR_DataToSpreadsheetPlugin | excluded-policy | Deny-list floor: the row's own label "Data To Spreadsheet plugin" equals the label "Data To Spreadsheet plugin" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| plugin:SCR_DataToSpreadsheetPlugin#button:ImportButton | excluded-policy | Deny-list floor: the row's own label "Import" equals the label "Import" on policy deny_lists.openers_main_never_invokes.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| plugin:SCR_GenerateLayoutClassPlugin | excluded-policy | Deny-list floor: the row's own label "Generate Class from Layout" equals the label "Generate Class from Layout" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| plugin:SCR_ImageSetGenerator | excluded-policy | Deny-list floor: the row's own label "Image Set Generator" equals the label "Image Set Generator" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| plugin:SCR_LocParserPlugin | excluded-policy | Deny-list floor: the row's own label "Localise Selected Files" equals the label "Localise Selected Files" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| plugin:SCR_PrefabValidatorPlugin | excluded-policy | DEC-056 ruling 15: risk destructive (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| plugin:SCR_PrefabValidatorPlugin#cli:-validatepaths | blocked | blocked:P-W6-08 until the headless run passes (DEC-087 ruling 3) | EV-P6-BK2-003 |
| plugin:SCR_ReforgerEngineSettingsPlugin | blocked | blocked:P-W6-05 until this class passes its run probe (DEC-087 ruling 3) | EV-P6-BK2-003 |
| plugin:SCR_ReforgerGameSettingsPlugin | blocked | blocked:P-W6-05 until this class passes its run probe (DEC-087 ruling 3) | EV-P6-BK2-003 |
| plugin:SCR_RegisterPlaceableEntitiesPlugin | excluded-policy | DEC-056 ruling 15: risk destructive (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| plugin:SCR_RegisterPlaceableEntitiesPlugin#button:Cancel | subsumed-by | subsumed-by plugin:SCR_RegisterPlaceableEntitiesPlugin (dialog button) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_RegisterPlaceableEntitiesPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| plugin:SCR_RegisterPlaceableEntitiesPlugin#button:OK | subsumed-by | subsumed-by plugin:SCR_RegisterPlaceableEntitiesPlugin (dialog button) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_RegisterPlaceableEntitiesPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| plugin:SCR_VCSBlameResourceManagerPlugin | excluded-policy | starts an external process: Workbench.RunCmd, RunProcess or Blender; plan Appendix B (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-004 |
| plugin:SCR_VCSCommitResourceManagerPlugin | excluded-policy | Deny-list floor: the row's own label "VCS Commit" equals the label "VCS Commit" on policy deny_lists.never_invoked_by_any_tool.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3. The wave proposal agrees (starts an external process: Workbench.RunCmd, RunProcess or Blender; plan Appendix B; DEC-069 OI-W6-2) | EV-DEC123-003 |
| plugin:SCR_VCSDiffResourceManagerPlugin | excluded-policy | starts an external process: Workbench.RunCmd, RunProcess or Blender; plan Appendix B (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-004 |
| plugin:SCR_VCSLogResourceManagerPlugin | excluded-policy | starts an external process: Workbench.RunCmd, RunProcess or Blender; plan Appendix B (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-004 |
| plugin:SearchXOBPlugin | excluded-policy | DEC-056 ruling 15: risk destructive (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| plugin:SearchXOBPlugin#button:Cancel | subsumed-by | subsumed-by plugin:SearchXOBPlugin (dialog button) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SearchXOBPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| plugin:SearchXOBPlugin#button:OK | subsumed-by | subsumed-by plugin:SearchXOBPlugin (dialog button) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SearchXOBPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| plugin:SendToBlenderPlugin | excluded-policy | starts an external process: Workbench.RunCmd, RunProcess or Blender; plan Appendix B (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-004 |
| plugin:SendToBlenderPlugin#button:ButtonCancel | excluded-policy | button of a process-launching plugin (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-004 |
| plugin:SendToBlenderPlugin#button:ButtonOK | excluded-policy | button of a process-launching plugin (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-004 |
| plugin:ValidateFBXPlugin | excluded-policy | DEC-056 ruling 15: risk destructive (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| plugin:ValidateFBXPlugin#button:Cancel | subsumed-by | subsumed-by plugin:ValidateFBXPlugin (dialog button) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:ValidateFBXPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| plugin:ValidateFBXPlugin#button:OK | subsumed-by | subsumed-by plugin:ValidateFBXPlugin (dialog button) (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:ValidateFBXPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| plugin:plugin/BIKI > Export Assets (SCR_BIKIFactionAssetsExportPlugin) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-P4-exit-001 | EV-LB-001 |
| plugin:plugin/BIKI > terrain statistics (SCR_BIKIExportTerrainStatisticsPlugin) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-P4-exit-001 | EV-LB-001 |
| plugin:plugin/Batch resource processor (ResourceProcessorPlugin) | duplicate-of | duplicate-of:plugin:ResourceProcessorPlugin (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:ResourceProcessorPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| plugin:plugin/Batch texture processor (BatchTextureProcessorPlugin) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-P4-exit-001 | EV-LB-001 |
| plugin:plugin/Bookmarks Configuration (SCR_BookmarkSettingsPlugin) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-P4-exit-001 | EV-LB-001 |
| plugin:plugin/Build shore map (BuildShoreMap) | duplicate-of | duplicate-of:plugin:BuildShoreMap (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:BuildShoreMap at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| plugin:plugin/Convert to%2Ffrom Editable Entities... (Ctrl+Shift+E) | absent-in-build | the plugin class sits wholly inside a block comment in its pak script (no live declaration), no L08 line, no exe string; checks in EV-LB-002 | EV-LB-002 |
| plugin:plugin/Create%2FUpdate Selected Editable Prefabs (Ctrl+Shift+U) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| plugin:plugin/Data To Spreadsheet (SCR_DataToSpreadsheetPlugin, Alt+Shift+E) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| plugin:plugin/Edit Selected Prefab(s) (SCR_PrefabEditingPluginResourceManager, Ctrl+Shift+E) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| plugin:plugin/Find Linked Resources (SCR_FindResourcesPlugin) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-P4-exit-001 | EV-LB-001 |
| plugin:plugin/Generate Class from Layout (SCR_GenerateLayoutClassPlugin, v0.5.1) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| plugin:plugin/Generate Controls Scheme (SCR_GenerateControlsSchemePlugin) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-P4-exit-001 | EV-LB-001 |
| plugin:plugin/Generate addon.ci-info files (AddonBuildInfoTool) | duplicate-of | duplicate-of:plugin:AddonBuildInfoTool (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:AddonBuildInfoTool at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| plugin:plugin/Image Set Generator (SCR_ImageSetGenerator) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-P4-exit-001 | EV-LB-001 |
| plugin:plugin/Localise Selected Files (SCR_LocParserPlugin, Ctrl+Alt+L) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| plugin:plugin/Maintain Editable Entities | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| plugin:plugin/Model Import (ResourceImportPlugin) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-P4-exit-001 | EV-LB-001 |
| plugin:plugin/MultiPhase Destruction Soundless Prefab Search | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| plugin:plugin/Prefab Template Class Check (SCR_PrefabTemplateClassCheckPlugin) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-P4-exit-001 | EV-LB-001 |
| plugin:plugin/Re-Save Meta Tool (ResaveMetaPlugin) | duplicate-of | duplicate-of:plugin:ResaveMetaPlugin (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:ResaveMetaPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| plugin:plugin/Re-Save Tool (ResavePlugin) | duplicate-of | duplicate-of:plugin:ResavePlugin (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:ResavePlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| plugin:plugin/Regenerate river flow-maps (GenerateFlowMaps) | duplicate-of | duplicate-of:plugin:GenerateFlowMaps (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:GenerateFlowMaps at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| plugin:plugin/Register Placeable Entities... (SCR_RegisterPlaceableEntitiesPlugin) | duplicate-of | duplicate-of:plugin:SCR_RegisterPlaceableEntitiesPlugin (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_RegisterPlaceableEntitiesPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| plugin:plugin/ResourceTest Plugin (ResourceTestPlugin) | duplicate-of | duplicate-of:plugin:ResourceTestPlugin (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:ResourceTestPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| plugin:plugin/Run Tracy Profiler (SCR_TracyPlugin) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-P4-exit-001 | EV-LB-001 |
| plugin:plugin/Socket Spawner (SCR_SocketSpawnerPlugin, category Tools) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| plugin:plugin/Terrain Import (TerrainImportPlugin) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-P4-exit-001 | EV-LB-001 |
| plugin:plugin/Texture Import (TextureImportPlugin) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-P4-exit-001 | EV-LB-001 |
| plugin:plugin/Update All Editable Prefabs | duplicate-of | duplicate-of:plugin:SCR_UpdateAllEditablePrefabsPlugin (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_UpdateAllEditablePrefabsPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| plugin:plugin/VCS Configuration (SCR_VCSSettingsPlugin) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-P4-exit-001 | EV-LB-001 |
| plugin:plugin/Validate Behavior Trees (SCR_ValidateBehaviorTreesPlugin) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-P4-exit-001 | EV-LB-001 |
| plugin:plugin/Validate Prefabs (SCR_PrefabValidatorPlugin) | duplicate-of | duplicate-of:plugin:SCR_PrefabValidatorPlugin (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:SCR_PrefabValidatorPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| plugin:plugin/World Data Export Plugin (WorldDataExport) | duplicate-of | duplicate-of:plugin:WorldDataExport (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldDataExport at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| plugin:plugin/WorldTest Plugin (WorldTestPlugin) | duplicate-of | duplicate-of:plugin:WorldTestPlugin (proposal docs/v2/inbox/w6/remainder.jsonl; plugin:WorldTestPlugin at T2, target T2, on 1.9.0.37) | EV-P6-BK1-001 |
| setting:setting-key/Workbench: FPS limit | blocked | Only the executable declares the FPSLimit option and the registry export holds no saved value for it; the Options walk of P-U38 reads it live. | EV-s001-003 |
| setting:setting-key/Workbench: Invert mouse | blocked | Only the executable declares the InvertMouse option and the registry export holds no saved value for it; the Options walk of P-U38 reads it live. | EV-s001-003 |
| setting:setting-key/Workbench: Qt Style Sheet | blocked | The wiki names a Qt Style Sheet field in the Options dialog, but no option identifier for it is in the executable strings; the Options walk of P-U38 reads it live. | EV-s001-003 |
| setting:setting-key/Workbench: Use SVN integration | blocked | Only the executable declares the UseSVNIntegration option and the registry export holds no saved value for it; the Options walk of P-U38 reads it live. | EV-s001-003 |
| ui:ResourceManager/context-item/File view/Delete | excluded-policy | DEC-056 ruling 15: risk destructive (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:ResourceManager/context-item/Tree view/Delete | excluded-policy | DEC-056 ruling 15: risk destructive (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:ResourceManager/context-menu/Context: Copy File Path(s) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-003 | EV-LB-001 |
| ui:ResourceManager/context-menu/Context: Copy Link | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-003 | EV-LB-001 |
| ui:ResourceManager/context-menu/Context: SVN/Update %2F Commit %2F Add %2F Remove %2F Revert | excluded-policy | external process: VCS or profiler (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-004 |
| ui:ResourceManager/context-menu/File context: Duplicate to <addon> | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-003 | EV-LB-001 |
| ui:ResourceManager/context-menu/File context: Edit Prefab(s) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-003 | EV-LB-001 |
| ui:ResourceManager/context-menu/File context: Find References | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-003 | EV-LB-001 |
| ui:ResourceManager/context-menu/File context: Navigate to Folder | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-003 | EV-LB-001 |
| ui:ResourceManager/context-menu/File context: Open File in New Tab | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-003 | EV-LB-001 |
| ui:ResourceManager/context-menu/File context: Override in <addon> | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-003 | EV-LB-001 |
| ui:ResourceManager/context-menu/File context: Refresh Thumbnail(s) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-003 | EV-LB-001 |
| ui:ResourceManager/context-menu/File context: Register | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-003 | EV-LB-001 |
| ui:ResourceManager/context-menu/File context: Register and Import | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-003 | EV-LB-001 |
| ui:ResourceManager/context-menu/File context: Reimport | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-003 | EV-LB-001 |
| ui:ResourceManager/context-menu/File context: Transfer to <addon> | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-003 | EV-LB-001 |
| ui:ResourceManager/context-menu/File view/SVN | excluded-policy | external process: VCS or profiler (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-004 |
| ui:ResourceManager/context-menu/Tree context: Edit Properties (folder) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-003 | EV-LB-001 |
| ui:ResourceManager/context-menu/Tree context: Register (folder) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-003 | EV-LB-001 |
| ui:ResourceManager/context-menu/Tree context: Show in Explorer | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-003 | EV-LB-001 |
| ui:ResourceManager/control/Login/Create Account | excluded-policy | DEC-056 ruling 15: risk external (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:ResourceManager/control/Login/Forgot Password? | excluded-policy | DEC-056 ruling 15: risk external (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:ResourceManager/control/Login/Login | excluded-policy | DEC-056 ruling 15: risk credential (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:ResourceManager/control/Login/email | excluded-policy | DEC-056 ruling 15: risk credential (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:ResourceManager/control/Login/password | excluded-policy | DEC-056 ruling 15: risk credential (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:ResourceManager/control/Publish Project/Category | excluded-policy | DEC-056 ruling 15: risk external (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:ResourceManager/control/Publish Project/Change Notes | excluded-policy | DEC-056 ruling 15: risk external (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:ResourceManager/control/Publish Project/Contributors | excluded-policy | DEC-056 ruling 15: risk external (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:ResourceManager/control/Publish Project/Description | excluded-policy | DEC-056 ruling 15: risk external (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:ResourceManager/control/Publish Project/License | excluded-policy | DEC-056 ruling 15: risk external (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:ResourceManager/control/Publish Project/Preview Image | excluded-policy | DEC-056 ruling 15: risk external (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:ResourceManager/control/Publish Project/Project Name | excluded-policy | DEC-056 ruling 15: risk external (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:ResourceManager/control/Publish Project/Publish | excluded-policy | DEC-056 ruling 15: risk external (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:ResourceManager/control/Publish Project/Screenshots | excluded-policy | DEC-056 ruling 15: risk external (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:ResourceManager/control/Publish Project/Summary | excluded-policy | DEC-056 ruling 15: risk external (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:ResourceManager/control/Publish Project/Tags | excluded-policy | DEC-056 ruling 15: risk external (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:ResourceManager/control/Publish Project/Version | excluded-policy | DEC-056 ruling 15: risk external (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:ResourceManager/control/Publish Project/Visibility | excluded-policy | DEC-056 ruling 15: risk external (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:ResourceManager/control/Publish Project/Working Dir | excluded-policy | DEC-056 ruling 15: risk external (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:ResourceManager/control/resourceBrowserDock/resourceBrowserDockContents/Import | excluded-policy | Deny-list floor: the row's own label "Import" equals the label "Import" on policy deny_lists.openers_main_never_invokes.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:ResourceManager/control/resourceBrowserDock/resourceBrowserDockContents/N items | duplicate-of | g2.md K9 (refuter CONFIRMED) and the D5 precedent (EV-F4D5-001) for the pre-C3 ids: the resource browser's item-count readout (label '<n> items', keyed 'N items' by the C3 volatile-key rule) is a read-only label of the list view ui:ResourceManager/control/resourceBrowserDock/resourceBrowserDockContents/@ResourceListView.1 (same parent, L01 1.9.0.42); nothing to drive. Closes G2 (M3) and G9 | EV-F4R3RESTUI-001 |
| ui:ResourceManager/dialog/Login | excluded-policy | DEC-056 ruling 15: risk credential (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:ResourceManager/dialog/Publish Project | excluded-policy | DEC-056 ruling 15: risk external (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:ResourceManager/menu-item/Edit/Reimport Resource | excluded-policy | Deny-list floor: the row's own label "Reimport resource" equals the label "Reimport resource" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:ResourceManager/menu-item/File/Check Pending Invitations | excluded-policy | Deny-list floor: the row's own label "Check Pending Invitations" equals the label "Check Pending Invitations" on policy deny_lists.never_invoked_by_any_tool.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:ResourceManager/menu-item/File/Exit | excluded-policy | DEC-056 ruling 15: risk destructive (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:ResourceManager/menu-item/File/Publish to Workshop | excluded-policy | DEC-056 ruling 15: risk external (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:ResourceManager/menu-item/File/Remove from Workshop | excluded-policy | DEC-056 ruling 15: risk destructive (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:ResourceManager/menu-item/File/Save All | excluded-policy | Deny-list floor: the row's own label "Save All" equals the label "Save All" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:ResourceManager/menu-item/File/User Profile | excluded-policy | Deny-list floor: the row's own label "User Profile" equals the label "User Profile" on policy deny_lists.openers_main_never_invokes.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:ResourceManager/menu-item/Plugins/BIKI/Export Assets | excluded-policy | Deny-list floor: the row's own label "Export Assets" equals the label "Export Assets" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:ResourceManager/menu-item/Plugins/BIKI/Export Terrain Statistics | excluded-policy | Deny-list floor: the row's own label "Export Terrain Statistics" equals the label "Export Terrain Statistics" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:ResourceManager/menu-item/Plugins/Batch resource processor | blocked | blocked:P-W6-08 until the headless run passes [ledger work_item W2] (DEC-087 ruling 3) | EV-P6-BK2-003 |
| ui:ResourceManager/menu-item/Plugins/Batch texture processor | excluded-policy | Deny-list floor: the row's own label "Batch texture processor" equals the label "Batch texture processor" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:ResourceManager/menu-item/Plugins/Check Ruin Models and Usage | blocked | blocked:P-W6-05 until this class passes its run probe [ledger work_item W2] (DEC-087 ruling 3) | EV-P6-BK2-003 |
| ui:ResourceManager/menu-item/Plugins/Data To Spreadsheet plugin | excluded-policy | Deny-list floor: the row's own label "Data To Spreadsheet plugin" equals the label "Data To Spreadsheet plugin" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:ResourceManager/menu-item/Plugins/Generate Class from Layout | excluded-policy | Deny-list floor: the row's own label "Generate Class from Layout" equals the label "Generate Class from Layout" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:ResourceManager/menu-item/Plugins/Image Set Generator | excluded-policy | Deny-list floor: the row's own label "Image Set Generator" equals the label "Image Set Generator" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:ResourceManager/menu-item/Plugins/In-game Editor/Create%2FUpdate Selected Editable Prefabs | excluded-policy | Deny-list floor: the row's own label "Create/Update Selected Editable Prefabs" equals the label "Create/Update Selected Editable Prefabs" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:ResourceManager/menu-item/Plugins/In-game Editor/Register Placeable Entities... | excluded-policy | Deny-list floor: the row's own label "Register Placeable Entities..." equals the label "Register Placeable Entities..." on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:ResourceManager/menu-item/Plugins/In-game Editor/Update All Editable Prefabs | excluded-policy | Deny-list floor: the row's own label "Update All Editable Prefabs" equals the label "Update All Editable Prefabs" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:ResourceManager/menu-item/Plugins/Localise Selected Files | excluded-policy | Deny-list floor: the row's own label "Localise Selected Files" equals the label "Localise Selected Files" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:ResourceManager/menu-item/Plugins/Prefabs/Validate Prefabs | blocked | blocked:P-W6-08 until the headless run passes [ledger work_item W2] (DEC-087 ruling 3) | EV-P6-BK2-003 |
| ui:ResourceManager/menu-item/Plugins/Re-Save Meta Tool | blocked | blocked:P-W6-08 until the headless run passes [ledger work_item W2] (DEC-087 ruling 3) | EV-P6-BK2-003 |
| ui:ResourceManager/menu-item/Plugins/Re-Save Tool | blocked | blocked:P-W6-08 until the headless run passes [ledger work_item W2] (DEC-087 ruling 3) | EV-P6-BK2-003 |
| ui:ResourceManager/menu-item/Plugins/Run Tracy Profiler | excluded-policy | external process: VCS or profiler (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-004 |
| ui:ResourceManager/menu-item/Plugins/Search Tool (XOBs) | blocked | blocked:P-W6-08 until the headless run passes [ledger work_item W2] (DEC-087 ruling 3) | EV-P6-BK2-003 |
| ui:ResourceManager/menu-item/Plugins/Settings/Clear All Settings | excluded-policy | DEC-056 ruling 15: risk destructive (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:ResourceManager/menu-item/Plugins/Settings/Create%2FUpdate Selected Editable Prefabs | excluded-policy | Deny-list floor: the row's own label "Create/Update Selected Editable Prefabs" equals the label "Create/Update Selected Editable Prefabs" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:ResourceManager/menu-item/Plugins/Settings/Data To Spreadsheet plugin | excluded-policy | Deny-list floor: the row's own label "Data To Spreadsheet plugin" equals the label "Data To Spreadsheet plugin" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:ResourceManager/menu-item/Plugins/Settings/VCS Configuration | excluded-policy | external process: VCS or profiler (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-004 |
| ui:ResourceManager/menu-item/Plugins/User Settings/Edit Engine Settings | blocked | blocked:P-W6-05 until this class passes its run probe [ledger work_item W2] (DEC-087 ruling 3) | EV-P6-BK2-003 |
| ui:ResourceManager/menu-item/Plugins/User Settings/Edit Game Settings | blocked | blocked:P-W6-05 until this class passes its run probe [ledger work_item W2] (DEC-087 ruling 3) | EV-P6-BK2-003 |
| ui:ResourceManager/menu-item/Plugins/Version Control System/File(s) VCS Changelog | excluded-policy | external process: VCS or profiler (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-004 |
| ui:ResourceManager/menu-item/Plugins/Version Control System/VCS Blame | excluded-policy | external process: VCS or profiler (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-004 |
| ui:ResourceManager/menu-item/Plugins/Version Control System/VCS Commit | excluded-policy | Deny-list floor: the row's own label "VCS Commit" equals the label "VCS Commit" on policy deny_lists.never_invoked_by_any_tool.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3. The wave proposal agrees (external process: VCS or profiler; DEC-069 OI-W6-2) | EV-DEC123-003 |
| ui:ResourceManager/menu-item/Plugins/Version Control System/VCS Diff | excluded-policy | external process: VCS or profiler (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-004 |
| ui:ResourceManager/menu-item/Utilities/File System Dump | excluded-policy | Deny-list floor: the row's own label "File System Dump" equals the label "File System Dump" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:ResourceManager/menu-item/Window/Reset Default Layouts | excluded-policy | DEC-056 ruling 15: risk destructive (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:ResourceManager/menu-item/Workbench/Check Pending Invitation | excluded-policy | DEC-056 ruling 15: risk external (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:ResourceManager/menu-item/Workbench/Login%2FLogout | excluded-policy | DEC-056 ruling 15: risk credential (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:ResourceManager/menu-item/Workbench/Publish Project | excluded-policy | DEC-056 ruling 15: risk external (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:ResourceManager/menu/Edit/Edit prefab (Ctrl+E) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| ui:ResourceManager/menu/Edit/Locate file in resource browser (Ctrl+B) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| ui:ResourceManager/menu/Edit/Reimport resource (F5) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| ui:ResourceManager/menu/Help/About | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| ui:ResourceManager/menu/Plugins/Settings/Clear All Settings | excluded-policy | risk destructive; never invoked by a tool, Appendix B; owner sign-off OI-W8-2 (wave proposal, DEC-076 OI-W8-2, docs/v2/inbox/w8/rows.jsonl); owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-004 |
| ui:ResourceManager/menu/Plugins/Settings/List world resources | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| ui:ResourceManager/menu/Plugins/Settings/Material Import | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| ui:ResourceManager/menu/Plugins/Settings/Reload WB Scripts (Ctrl+Shift+R) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| ui:ResourceManager/menu/Utilities/File system sources (File system dump) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| ui:ResourceManager/menu/Utilities/Generate GUID | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| ui:ResourceManager/menu/Utilities/Qt introspection tool | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| ui:ResourceManager/menu/View/Normal view | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| ui:ResourceManager/menu/View/Text view | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| ui:ResourceManager/menu/Window/Log Console (F1) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| ui:ResourceManager/menu/Workbench/Exit | excluded-policy | risk destructive; never invoked by a tool, Appendix B; owner sign-off OI-W8-2 (wave proposal, DEC-076 OI-W8-2, docs/v2/inbox/w8/rows.jsonl); owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-004 |
| ui:ResourceManager/menu/Workbench/Login%2FLogout | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| ui:ResourceManager/menu/Workbench/Options | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| ui:ResourceManager/menu/Workbench/Publish Project | excluded-policy | risk destructive; never invoked by a tool, Appendix B; owner sign-off OI-W8-2 (wave proposal, DEC-076 OI-W8-2, docs/v2/inbox/w8/rows.jsonl); owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-004 |
| ui:ResourceManager/menu/Workbench/Remove from Workshop | excluded-policy | risk destructive; never invoked by a tool, Appendix B; owner sign-off OI-W8-2 (wave proposal, DEC-076 OI-W8-2, docs/v2/inbox/w8/rows.jsonl); owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-004 |
| ui:ResourceManager/menu/Workbench/Save (Ctrl+S) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| ui:ResourceManager/menu/Workbench/Save All (Ctrl+Shift+S) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| ui:ResourceManager/option/Options/Animation Editor/Node Colors | absent-in-build | R4-options-shortcuts: the 1.9.0.42 Options > Animation Editor page was read in full (PropertyGridBC gridRowCount 11, 11 TreeItems held: General, Export Profile Directory, Animation Preview, Event Filter, Loop Animation, Snap To Keyframes, Graph Preview, Show Aux Output, Show Gizmos, Show Node Debug Details, Preview Selected Node; walk p4-l04-hand-options-animation-editor-walk.json, EV-F4-L1-030) and holds no Node Colors row; the exe's AnimEditorOptions field-key block (E05 ascii.tsv lines 645199-645214, 0x2c59168..0x2c59378: ExportProfileDirectory, Animation Preview, EventFilter, LoopAnimation, SnapToKeyframes, Graph Preview, ShowAuxOutput, ShowGizmos, ShowNodeDebugDetails, PreviewSelectedNode, with their tooltips) matches the 11 rows and has no NodeColors key. The exe keeps NodeColors2 (0x2eb0e48) beside the node-graph context strings Custom Color / Change Color... / Reset Color, i.e. node colours are set per node from the graph context menu, not by an Options field. Absence proved by a full walk (g9ui K04/K11 rule, EXECUTION P4) | EV-F4R4-OPTSC-002 |
| ui:ResourceManager/option/Options/Workbench/Export settings | subsumed-by | F4 R3-options: the wiki's Export settings is the Options dialog's Export All Settings button on 1.9.0.42 (walk EV-F4-L1-027: a dialog button, not a page field) | EV-F4R3OPT-001 |
| ui:ResourceManager/option/Options/Workbench/Qt Style Sheet | absent-in-build | R4-options-shortcuts (main's ruling R-9; R3-options.md item 4b): the wiki's Workbench page is the 1.9.0.42 Options > General page. Its walk (p4-l04-hand-options-general-walk.json, EV-F4-L1-027, completed, not partial) read 19 of gridRowCount 26 rows: General, Use SVN Integration, Auto Rebuild Scripts, FPS Limit Enabled, FPS Limit, V Sync, Invert Mouse, Auto Register FBX As Model, Auto Reimport With Inactive Window, Net API, Enabled, Port, Language Server Protocol, Enabled, Port, Autosave, Enabled, Delay, Node Graphs. The 18 after the General header are, in order, the WorkbenchOptionsClass keys and headers of E05 options-strings.tsv lines 24-56; the class's remaining keys (lines 57-72: NodeGraph_DrawBackgroundGrid, NodeGraph_SnapToGrid, NodeGraph_ArrowKeysNavigation, NodeGraph_Panning, NodeGraph_ZoomSpeed, the Directories header, DirTemporaryFiles) are exactly the 7 unread rows (19 + 7 = 26) and the class ends at line 72. No style-sheet key exists: E05 ascii.tsv hits only xml-stylesheet (line 702031) and Qt's setStyleSheet imports (lines 799663, 800580). Absence proved by the walk plus the exe's ordered key list | EV-F4R4-OPTSC-004 |
| ui:ResourceManager/option/Options/Workbench/Register "enfusion:%2F%2F" protocol | subsumed-by | F4 R3-options: the wiki's protocol option is the Options dialog's Register "enfusion://" Protocol button on 1.9.0.42 (walk EV-F4-L1-027: a dialog button, not a page field) | EV-F4R3OPT-001 |
| ui:ResourceManager/option/Resource Browser/Filters/Filter by Category | subsumed-by | F4 R3-options: the wiki's category filter is the Resource Browser filter button whose drop-down L04 read item by item (the category rows' parent) | EV-F4R3OPT-001 |
| ui:ResourceManager/shortcut/Edit/Redo | subsumed-by | F4 D2 (shared-label rule): wiki shortcut 'Redo' [Ctrl+Y] is the same action as live 1.9.0.42 menu-item 'Redo' [Ctrl+Y] in ResourceManager (same key, shared label word, read and agreed). A shortcut row is driven through the action it binds. | EV-F4D2-001 |
| ui:ResourceManager/shortcut/Edit/Undo | subsumed-by | F4 D2 (shared-label rule): wiki shortcut 'Undo' [Ctrl+Z] is the same action as live 1.9.0.42 menu-item 'Undo' [Ctrl+Z] in ResourceManager (same key, shared label word, read and agreed). A shortcut row is driven through the action it binds. | EV-F4D2-001 |
| ui:ResourceManager/shortcut/Next tab | subsumed-by | F4 D2 (hand read): same action, wiki keys swapped: 1.9.0.42 Window > Next Tab is Ctrl+PgDown and Ctrl+PgUp is Previous Tab, so the key match (Previous Tab) is not the target. A shortcut row is driven through the action it binds; that live row (L02 at 1.9.0.42) carries it. | EV-F4D2-001 |
| ui:ResourceManager/shortcut/Plugins/Localize Selected Files | subsumed-by | F4 D2 (shared-label rule): wiki shortcut 'Localize Selected Files' [Ctrl+Alt+L] is the same action as live 1.9.0.42 menu-item 'Localise Selected Files' [Ctrl+Alt+L] in ResourceManager (same key, shared label word, read and agreed). A shortcut row is driven through the action it binds. | EV-F4D2-001 |
| ui:ResourceManager/shortcut/Plugins/Settings/Reload WB Scripts | subsumed-by | F4 D2 (shared-label rule): wiki shortcut 'Reload WB Scripts' [Ctrl+Shift+R] is the same action as live 1.9.0.42 menu-item 'Reload WB Scripts' [Ctrl+Shift+R] in ResourceManager (same key, shared label word, read and agreed). A shortcut row is driven through the action it binds. | EV-F4D2-001 |
| ui:ResourceManager/shortcut/Previous tab | subsumed-by | F4 D2 (hand read): same action, wiki keys swapped: 1.9.0.42 Window > Previous Tab is Ctrl+PgUp and Ctrl+PgDown is Next Tab, so the key match (Next Tab) is not the target. A shortcut row is driven through the action it binds; that live row (L02 at 1.9.0.42) carries it. | EV-F4D2-001 |
| ui:ResourceManager/shortcut/Resource Manager Plugins/Batch resource processor | excluded-policy | Deny-list floor: the row's own label "Batch resource processor" equals the label "Batch resource processor" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:ResourceManager/shortcut/Resource Manager Plugins/Batch texture processor | excluded-policy | Deny-list floor: the row's own label "Batch texture processor" equals the label "Batch texture processor" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:ResourceManager/shortcut/Resource Manager Plugins/Create%2FUpdate Selected Editable Prefabs | excluded-policy | Deny-list floor: the row's own label "Create/Update Selected Editable Prefabs" equals the label "Create/Update Selected Editable Prefabs" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:ResourceManager/shortcut/Resource Manager Plugins/Data To Spreadsheet plugin | excluded-policy | Deny-list floor: the row's own label "Data To Spreadsheet plugin" equals the label "Data To Spreadsheet plugin" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:ResourceManager/shortcut/Resource Manager Plugins/Export Assets | excluded-policy | Deny-list floor: the row's own label "Export Assets" equals the label "Export Assets" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:ResourceManager/shortcut/Resource Manager Plugins/Generate Class from Layout | excluded-policy | Deny-list floor: the row's own label "Generate Class from Layout" equals the label "Generate Class from Layout" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:ResourceManager/shortcut/Resource Manager Plugins/Image Set Generator | excluded-policy | Deny-list floor: the row's own label "Image Set Generator" equals the label "Image Set Generator" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:ResourceManager/shortcut/Resource Manager Plugins/Localise Selected Files | excluded-policy | Deny-list floor: the row's own label "Localise Selected Files" equals the label "Localise Selected Files" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:ResourceManager/shortcut/Resource Manager Plugins/Re-Save Meta Tool | excluded-policy | Deny-list floor: the row's own label "Re-Save Meta Tool" equals the label "Re-Save Meta Tool" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:ResourceManager/shortcut/Resource Manager Plugins/Re-Save Tool | excluded-policy | Deny-list floor: the row's own label "Re-Save Tool" equals the label "Re-Save Tool" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:ResourceManager/shortcut/Resource Manager Plugins/Register Placeable Entities... | excluded-policy | Deny-list floor: the row's own label "Register Placeable Entities..." equals the label "Register Placeable Entities..." on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:ResourceManager/shortcut/Resource Manager Plugins/Update All Editable Prefabs | excluded-policy | Deny-list floor: the row's own label "Update All Editable Prefabs" equals the label "Update All Editable Prefabs" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:ResourceManager/shortcut/Resource Manager Plugins/VCS Commit | excluded-policy | Deny-list floor: the row's own label "VCS Commit" equals the label "VCS Commit" on policy deny_lists.never_invoked_by_any_tool.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:ResourceManager/shortcut/Resource Manager/Save All | excluded-policy | Deny-list floor: the row's own label "Save All" equals the label "Save All" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:ResourceManager/shortcut/Saves resource in active tab | subsumed-by | F4 D2 (hand read): same action: the wiki row is a description of File > Save [Ctrl+S] (1.9.0.42 menu item, same key). A shortcut row is driven through the action it binds; that live row (L02 at 1.9.0.42) carries it. | EV-F4D2-001 |
| ui:ResourceManager/shortcut/Window/Close Current Tab | subsumed-by | F4 D2 (shared-label rule): wiki shortcut 'Close Current Tab' [Ctrl+W] is the same action as live 1.9.0.42 menu-item 'Close Tab' [Ctrl+W] in ResourceManager (same key, shared label word, read and agreed). A shortcut row is driven through the action it binds. | EV-F4D2-001 |
| ui:ResourceManager/shortcut/Window/Cycle Tabs | subsumed-by | F4 D2 (shared-label rule): wiki shortcut 'Cycle Tabs' [Ctrl+Tab] is the same action as live 1.9.0.42 menu-item 'Cycle Tabs' [Ctrl+Tab] in ResourceManager (same key, shared label word, read and agreed). A shortcut row is driven through the action it binds. | EV-F4D2-001 |
| ui:ResourceManager/shortcut/Window/Log Console | subsumed-by | F4 D2 (shared-label rule): wiki shortcut 'Log Console' [F1] is the same action as live 1.9.0.42 menu-item 'Log Console' [F1] in ResourceManager (same key, shared label word, read and agreed). A shortcut row is driven through the action it binds. | EV-F4D2-001 |
| ui:ResourceManager/shortcut/Window/Next Tab | subsumed-by | F4 D2 (shared-label rule): wiki shortcut 'Next Tab' [Ctrl+PageDown] is the same action as live 1.9.0.42 menu-item 'Next Tab' [Ctrl+PageDown] in ResourceManager (same key, shared label word, read and agreed). A shortcut row is driven through the action it binds. | EV-F4D2-001 |
| ui:ResourceManager/shortcut/Window/Prev Tab | subsumed-by | F4 D2 (shared-label rule): wiki shortcut 'Prev Tab' [Ctrl+PageUp] is the same action as live 1.9.0.42 menu-item 'Previous Tab' [Ctrl+PgUp] in ResourceManager (same key, shared label word, read and agreed). A shortcut row is driven through the action it binds. | EV-F4D2-001 |
| ui:ResourceManager/shortcut/Window/Resource Browser | subsumed-by | F4 D2 (shared-label rule): wiki shortcut 'Resource Browser' [F3] is the same action as live 1.9.0.42 menu-item 'Resource Browser' [F3] in ResourceManager (same key, shared label word, read and agreed). A shortcut row is driven through the action it binds. | EV-F4D2-001 |
| ui:ResourceManager/shortcut/Window/Undo Close Tab | subsumed-by | F4 D2 (hand read): renamed action: 1.9.0.42 Window > Reopen Closed Tab [Ctrl+Shift+T], same key. A shortcut row is driven through the action it binds; that live row (L02 at 1.9.0.42) carries it. | EV-F4D2-001 |
| ui:ResourceManager/status-item/statusbar/Version 1.8.0.13 (production) | absent-in-build | Status-bar version text is part of the id; this build's string is gone and the same widget's 'Version 1.9.0.42 (production)' row exists with L01+L03 sources on 1.9.0.42; listed in diff-builds rows.removed (EV-F4D1-001). | EV-F4D1-001 |
| ui:ResourceManager/status-item/statusbar/Version 1.9.0.37 (production) | absent-in-build | Status-bar version text is part of the id; this build's string is gone and the same widget's 'Version 1.9.0.42 (production)' row exists with L01+L03 sources on 1.9.0.42; listed in diff-builds rows.removed (EV-F4D1-001). | EV-F4D1-001 |
