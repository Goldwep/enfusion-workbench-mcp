# Census: BehaviorEditor

3032 rows (8 aggregate excluded).

## What it is

Module BehaviorEditor: api 8, diag 1, file 3, link 2, plugin 1, schema 2812, setting 11, ui 194. Seen in builds 1.8.0.13 to 1.9.0.42.

Surfaces:

- class BehaviorEditor (api:BehaviorEditor)
- class Variables (api:Variables): BtVariableEntity, Vector, Scalar, Bool, Object, Integer, String, Typename, ResourceName, Group, AISmartActionComponent (11 types)
- class Flow nodes (api:class/Flow nodes): RootNode 113, Sequence 378, Selector 136, Parallel 61, RunBT 49, ForEachChild 13, Repeater 6, Switch 5, RunOnce 4, RunOnEntity 0, OnEvent 0
- class Native decorators (api:class/Native decorators): Decorator, DecoTestVariable 134, DecoratorEntity 60, DecoIsInVehicle 15, DecoTestDistanceToEntity 10, DecoAiming 4, DecoTestOrder 1, DecoDangerEvent, DecoCheckLOD, DecoratorPathCompletedTest, DecoratorTimedDangerPerception, DecoratorTest* (HasAmmo, HasWeapon, IsWeaponRaised, DamageIsAlive, HasAimRequest, HasMoveRequest, CanPerformSmartActions, IsPerformingSmartAction), DecoratorWeaponObstructed
- class Native tasks (AITask*, 39 non-scripted direct children) (api:class/Native tasks (AITask*, 39 non-scripted direct children)): AITaskIdle 114, AITaskSetVariable 110, AITaskReturnState 178, AITaskMove 34, AITaskGetControlledEntity 25, AITaskCharacterAim 25, AITaskCreatePosition 17, ... full list in API
- class Ports and references (api:class/Ports and references): InPorts / OutPorts with SingleInputPortContainer 943 / SingleOutputPortContainer 593 (Port, PortName), VariableReference 1,186 (VariableType 0-16, EditorPos)
- class Scripted decorators (33 DecoratorScripted descendants, 27 DecoratorTestScripted) (api:class/Scripted decorators (33 DecoratorScripted descendants, 27 DecoratorTestScripted)): TestFunction(owner)
- class Scripted tasks (277 AITaskScripted descendants) (api:class/Scripted tasks (277 AITaskScripted descendants)): SCR_AI* nodes; parameters = [Attribute] members; ports from GetVariablesIn/Out
- file-type .bt (file:.bt): AI behaviour tree
- file-type .fsm (file:.fsm): Appears only as a save-dialog filter string bt;fsm
- file-type .bt file (file:file-type/.bt file): Root BehaviorTree "{guid}path" (some without GUID); 113 files (Soldier 67, Group 20, Waypoints 16, SmartActions 9, Animals 1), max 29 KB, text; properties may follow the Nodes block
- schema-class AIAnimalManagerReactToCloseEntitiesMovement (schema:AIAnimalManagerReactToCloseEntitiesMovement): 1 instances in 1 .bt files of the 1.9.0.42 paks; nested
- ... 374 more

## By dimension and tier

| dim | T0 | T1 | T2 | T3 | T4 | T5 | total |
| --- | --- | --- | --- | --- | --- | --- | --- |
| api | 7 | 0 | 1 | 0 | 0 | 0 | 8 |
| diag | 1 | 0 | 0 | 0 | 0 | 0 | 1 |
| file | 2 | 0 | 0 | 1 | 0 | 0 | 3 |
| link | 0 | 1 | 1 | 0 | 0 | 0 | 2 |
| plugin | 1 | 0 | 0 | 0 | 0 | 0 | 1 |
| schema | 0 | 0 | 2812 | 0 | 0 | 0 | 2812 |
| setting | 0 | 0 | 11 | 0 | 0 | 0 | 11 |
| ui | 15 | 31 | 126 | 19 | 0 | 3 | 194 |

## By kind

- canvas-gesture: 8
- class: 8
- control: 52
- diag-option: 1
- dock: 8
- file-type: 3
- link-format: 2
- menu: 6
- menu-item: 27
- module: 1
- option: 1
- panel: 22
- plugin: 1
- property-group: 4
- region: 17
- schema-class: 343
- schema-key: 2469
- setting-key: 11
- shortcut: 13
- status-item: 2
- tab: 12
- toolbar: 3
- toolbar-button: 17
- window: 1

## By risk

- destructive: 5
- mutating: 123
- safe: 2904

## Rows by kind

### canvas-gesture (8)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:BehaviorEditor/canvas-gesture/Node area/Connect nodes | T1/T2 | candidate: gui-automation | none |
| ui:BehaviorEditor/canvas-gesture/Node area/Disconnect node | T1/T2 | candidate: gui-automation | none |
| ui:BehaviorEditor/canvas-gesture/Node area/Move around behavior tree | T1/T2 | candidate: gui-automation | none |
| ui:BehaviorEditor/canvas-gesture/Node area/Open scripted node script | T1/T2 | candidate: gui-automation | none |
| ui:BehaviorEditor/canvas-gesture/Node area/Organise nodes | T1/T2 | candidate: gui-automation | none |
| ui:BehaviorEditor/canvas-gesture/Node area/Select multiple nodes | T1/T2 | candidate: gui-automation | none |
| ui:BehaviorEditor/canvas-gesture/Node area/Zoom in%2Fout | T1/T2 | candidate: gui-automation | none |
| ui:BehaviorEditor/canvas-gesture/Open scripted node script | T0/T2 | candidate: net-api-handler | none |

### class (8)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| api:BehaviorEditor | T2/T2 | candidate: none-known | none |
| api:Variables | T0/T2 | candidate: file-format | none |
| api:class/Flow nodes | T0/T2 | candidate: file-format | none |
| api:class/Native decorators | T0/T2 | candidate: file-format | none |
| api:class/Native tasks (AITask*, 39 non-scripted direct children) | T0/T2 | candidate: file-format | none |
| api:class/Ports and references | T0/T2 | candidate: file-format | none |
| api:class/Scripted decorators (33 DecoratorScripted descendants, 27 DecoratorTestScripted) | T0/T2 | candidate: none-known | none |
| api:class/Scripted tasks (277 AITaskScripted descendants) | T0/T2 | candidate: none-known | none |

### control (52)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:BehaviorEditor/control/#Maximize-Restore | T2/T5 | candidate: gui-automation | none |
| ui:BehaviorEditor/control/#Minimize-Restore | T2/T5 | candidate: gui-automation | none |
| ui:BehaviorEditor/control/#debugTree | T2/T5 | candidate: gui-automation | none |
| ui:BehaviorEditor/control/#filterButton | T2/T5 | candidate: gui-automation | none |
| ui:BehaviorEditor/control/#m_BehaviorEditorConsole | T2/T5 | candidate: gui-automation | none |
| ui:BehaviorEditor/control/#m_BehaviorEditorPaletteWidget | T2/T5 | candidate: gui-automation | none |
| ui:BehaviorEditor/control/#navigateBackward | T2/T5 | candidate: gui-automation | none |
| ui:BehaviorEditor/control/#navigateForward | T2/T5 | candidate: gui-automation | none |
| ui:BehaviorEditor/control/#navigateUp | T2/T5 | candidate: gui-automation | none |
| ui:BehaviorEditor/control/Close | T2/T5 | candidate: gui-automation | none |
| ui:BehaviorEditor/control/breakpointsPanelDock/@BreakpointsPanel.1 | T2/T5 | candidate: gui-automation | none |
| ui:BehaviorEditor/control/breakpointsPanelDock/@QToolButton.1 | T2/T5 | candidate: gui-automation | none |
| ui:BehaviorEditor/control/breakpointsPanelDock/@QToolButton.2 | T2/T5 | candidate: gui-automation | none |
| ui:BehaviorEditor/control/breakpointsPanelDock/@QToolButton.3 | T2/T5 | candidate: gui-automation | none |
| ui:BehaviorEditor/control/breakpointsPanelDock/@WBEditBox.1 | T2/T5 | candidate: gui-automation | none |
| ui:BehaviorEditor/control/breakpointsPanelDock/@WBEditBox.1/@QLineEditIconButton.1 | T2/T5 | candidate: gui-automation | none |
| ui:BehaviorEditor/control/breakpointsPanelDock/Close | T2/T5 | candidate: gui-automation | none |
| ui:BehaviorEditor/control/breakpointsPanelDock/Float | T2/T5 | candidate: gui-automation | none |
| ui:BehaviorEditor/control/consolePanelDock/Close | T2/T5 | candidate: gui-automation | none |
| ui:BehaviorEditor/control/consolePanelDock/Float | T2/T5 | candidate: gui-automation | none |
| ui:BehaviorEditor/control/debugPanelDock/@WBEditBox.1 | T2/T5 | candidate: gui-automation | none |
| ui:BehaviorEditor/control/debugPanelDock/@WBEditBox.1/@QLineEditIconButton.1 | T2/T5 | candidate: gui-automation | none |
| ui:BehaviorEditor/control/debugPanelDock/Close | T2/T5 | candidate: gui-automation | none |
| ui:BehaviorEditor/control/debugPanelDock/Float | T2/T5 | candidate: gui-automation | none |
| ui:BehaviorEditor/control/itemExplorerPanelDock/@ItemExplorerPanel.1 | T2/T5 | candidate: gui-automation | none |
| ui:BehaviorEditor/control/itemExplorerPanelDock/@WBEditBox.1 | T2/T5 | candidate: gui-automation | none |
| ui:BehaviorEditor/control/itemExplorerPanelDock/@WBEditBox.1/@QLineEditIconButton.1 | T2/T5 | candidate: gui-automation | none |
| ui:BehaviorEditor/control/itemExplorerPanelDock/Float | T2/T5 | candidate: gui-automation | none |
| ui:BehaviorEditor/control/nodeParametersPanelDock/@QPushButton.1 | T2/T5 | candidate: gui-automation | none |
| ui:BehaviorEditor/control/nodeParametersPanelDock/@WBEditBox.1 | T2/T5 | candidate: gui-automation | none |
| ui:BehaviorEditor/control/nodeParametersPanelDock/@WBEditBox.1/@QLineEditIconButton.1 | T2/T5 | candidate: gui-automation | none |
| ui:BehaviorEditor/control/nodeParametersPanelDock/Float | T2/T5 | candidate: gui-automation | none |
| ui:BehaviorEditor/control/nodesPalettePanelDock/@WBEditBox.1 | T2/T5 | candidate: gui-automation | none |
| ui:BehaviorEditor/control/nodesPalettePanelDock/@WBEditBox.1/@QLineEditIconButton.1 | T2/T5 | candidate: gui-automation | none |
| ui:BehaviorEditor/control/nodesPalettePanelDock/Close | T2/T5 | candidate: gui-automation | none |
| ui:BehaviorEditor/control/nodesPalettePanelDock/Float | T2/T5 | candidate: gui-automation | none |
| ui:BehaviorEditor/control/resourceBrowserPanelDock/152 items | T1/T5 | candidate: gui-automation | none |
| ui:BehaviorEditor/control/resourceBrowserPanelDock/@QPushButton.1 | T2/T5 | candidate: gui-automation | none |
| ui:BehaviorEditor/control/resourceBrowserPanelDock/@QPushButton.2 | T2/T5 | candidate: gui-automation | none |
| ui:BehaviorEditor/control/resourceBrowserPanelDock/@ResourceListView.1 | T2/T5 | candidate: gui-automation | none |

12 more: wb_census find with module=BehaviorEditor kind=control.

### diag-option (1)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| diag:diag-option/AI Debug Panel | T0/T2 | candidate: gui-automation | none |

### dock (8)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:BehaviorEditor/dock/#breakpointsPanelDock | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:BehaviorEditor/dock/#consolePanelDock | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:BehaviorEditor/dock/#debugPanelDock | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:BehaviorEditor/dock/#itemExplorerPanelDock | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:BehaviorEditor/dock/#nodeParametersPanelDock | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:BehaviorEditor/dock/#nodesPalettePanelDock | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:BehaviorEditor/dock/#resourceBrowserPanelDock | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:BehaviorEditor/dock/#variablesPanelDock | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |

### file-type (3)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| file:.bt | T3/T3 | candidate: file-format | [behavior_tree.create](../tools/behavior_tree.md) drive, [behavior_tree.diff](../tools/behavior_tree.md) read, [behavior_tree.edit](../tools/behavior_tree.md) drive, [behavior_tree.inspect](../tools/behavior_tree.md) read, [behavior_tree.nodes](../tools/behavior_tree.md) read, [behavior_tree.validate](../tools/behavior_tree.md) read |
| file:.fsm | T0/T3 | candidate: file-format | none |
| file:file-type/.bt file | T0/T3 | candidate: file-format | none |

### link-format (2)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| link:enfusion://BehaviorEditor | T1/T5 | candidate: cli | [wb_link.build](../tools/wb_link.md) read, [wb_link.open](../tools/wb_link.md) drive, [wb_link.parse](../tools/wb_link.md) read |
| link:https://community.bistudio.com/wiki/Arma_Reforger:Behavior_Editor | T2/T5 | candidate: file-format | none |

### menu (6)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:BehaviorEditor/menu/Debug | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:BehaviorEditor/menu/Edit | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:BehaviorEditor/menu/File | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:BehaviorEditor/menu/Help | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:BehaviorEditor/menu/Window | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:BehaviorEditor/menu/Window/Layout | T2/T3 | candidate: gui-automation | none |

### menu-item (27)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:BehaviorEditor/menu-item/Close All Debug Instances | T0/T5 | candidate: execute-action | none |
| ui:BehaviorEditor/menu-item/Debug/Continue | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:BehaviorEditor/menu-item/Debug/Pause | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:BehaviorEditor/menu-item/Debug/Toggle Breakpoint | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:BehaviorEditor/menu-item/Edit/Copy | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:BehaviorEditor/menu-item/Edit/Cut | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:BehaviorEditor/menu-item/Edit/Group | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:BehaviorEditor/menu-item/Edit/Paste | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:BehaviorEditor/menu-item/Edit/Redo | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:BehaviorEditor/menu-item/Edit/Undo | T3/T5 | candidate: execute-action, gui-automation | [wb_module.action](../tools/wb_module.md) drive |
| ui:BehaviorEditor/menu-item/Edit/Ungroup | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:BehaviorEditor/menu-item/File/Exit | T2/T2 | candidate: execute-action, gui-automation | none |
| ui:BehaviorEditor/menu-item/File/New | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:BehaviorEditor/menu-item/File/Open | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:BehaviorEditor/menu-item/File/Options... | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:BehaviorEditor/menu-item/File/Save | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:BehaviorEditor/menu-item/File/Save As | T2/T2 | candidate: execute-action, gui-automation | none |
| ui:BehaviorEditor/menu-item/Help/View Help | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:BehaviorEditor/menu-item/Window/Breakpoints | T5/T5 | execute-action | [wb_module.action](../tools/wb_module.md) drive |
| ui:BehaviorEditor/menu-item/Window/Close Tab | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:BehaviorEditor/menu-item/Window/Debug | T5/T5 | execute-action | [wb_module.action](../tools/wb_module.md) drive |
| ui:BehaviorEditor/menu-item/Window/Layout/Create New Layout | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:BehaviorEditor/menu-item/Window/Layout/edit | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:BehaviorEditor/menu-item/Window/Manage Layouts | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:BehaviorEditor/menu-item/Window/Nodes palette | T5/T5 | execute-action | [wb_module.action](../tools/wb_module.md) drive |
| ui:BehaviorEditor/menu-item/Window/Reopen Closed Tab | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:BehaviorEditor/menu-item/Window/Reset Default Layouts | T2/T2 | candidate: execute-action, gui-automation | none |

### module (1)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:BehaviorEditor/module/BehaviorEditor | T1/T5 | candidate: builtin-net-handler, net-api-handler | [wb_module.info](../tools/wb_module.md) drive |

### option (1)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:BehaviorEditor/option/Option: Restore session | T0/T5 | candidate: gui-automation | none |

### panel (22)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:BehaviorEditor/panel/#dockWidgetContents | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:BehaviorEditor/panel/#qt_tabwidget_tabbar | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:BehaviorEditor/panel/#statusbar | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:BehaviorEditor/panel/@QMainWindowTabBar.1 | T1/T3 | candidate: gui-automation | none |
| ui:BehaviorEditor/panel/@QMainWindowTabBar.2 | T1/T3 | candidate: gui-automation | none |
| ui:BehaviorEditor/panel/@QMainWindowTabBar.3 | T1/T3 | candidate: gui-automation | none |
| ui:BehaviorEditor/panel/Breakpoints (breakpointsPanelDock) | T0/T3 | candidate: gui-automation, net-api-handler | none |
| ui:BehaviorEditor/panel/Console | T1/T3 | candidate: gui-automation | none |
| ui:BehaviorEditor/panel/Console (consolePanelDock) | T0/T3 | candidate: file-format | none |
| ui:BehaviorEditor/panel/Debug | T2/T3 | candidate: gui-automation | none |
| ui:BehaviorEditor/panel/Debug (debugPanelDock) | T0/T3 | candidate: gui-automation | none |
| ui:BehaviorEditor/panel/Item Explorer (itemExplorerPanelDock) | T0/T3 | candidate: file-format | none |
| ui:BehaviorEditor/panel/Item explorer | T2/T3 | candidate: gui-automation | none |
| ui:BehaviorEditor/panel/Node area | T1/T3 | candidate: gui-automation | none |
| ui:BehaviorEditor/panel/Node area (BehaviorEditorGraphEditor) | T0/T3 | candidate: file-format, gui-automation | none |
| ui:BehaviorEditor/panel/Node parameters | T2/T3 | candidate: gui-automation | none |
| ui:BehaviorEditor/panel/Node parameters (nodeParametersPanelDock) | T0/T3 | candidate: file-format | none |
| ui:BehaviorEditor/panel/Nodes palette | T1/T3 | candidate: gui-automation | none |
| ui:BehaviorEditor/panel/Nodes palette (nodesPalettePanelDock) | T0/T3 | candidate: file-format | none |
| ui:BehaviorEditor/panel/Resource Browser (resourceBrowserPanelDock) | T0/T3 | candidate: file-format | none |
| ui:BehaviorEditor/panel/Variables | T1/T3 | candidate: gui-automation | none |
| ui:BehaviorEditor/panel/Variables (variablesPanelDock) | T0/T3 | candidate: file-format | none |

### plugin (1)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| plugin:plugin/Plugin: Validate Behavior Trees | T0/T5 | candidate: cli, plugin-run | none |

### property-group (4)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:BehaviorEditor/property-group/Decorator common parameters | T0/T3 | candidate: file-format | none |
| ui:BehaviorEditor/property-group/In-game setup | T0/T3 | candidate: file-format, net-api-handler | none |
| ui:BehaviorEditor/property-group/Node common keys | T0/T3 | candidate: file-format | none |
| ui:BehaviorEditor/property-group/nodeParametersPanelDock/@PropertyGridBC.1 | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |

### region (17)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:BehaviorEditor/region/#SystemMenuBar | T2/T2 | candidate: gui-automation | none |
| ui:BehaviorEditor/region/#centralwidget | T2/T2 | candidate: gui-automation | none |
| ui:BehaviorEditor/region/#consolePanel | T2/T2 | candidate: gui-automation | none |
| ui:BehaviorEditor/region/#menubar | T2/T2 | candidate: gui-automation | none |
| ui:BehaviorEditor/region/#qt_splithandle_gridPanel | T2/T2 | candidate: gui-automation | none |
| ui:BehaviorEditor/region/#resourceBrowserPanel | T2/T2 | candidate: gui-automation | none |
| ui:BehaviorEditor/region/@TitleBar.1 | T2/T2 | candidate: gui-automation | none |
| ui:BehaviorEditor/region/debugPanelDock/debugTree/@Header.1 | T2/T2 | candidate: gui-automation | none |
| ui:BehaviorEditor/region/debugPanelDock/debugTree/@Header.2 | T2/T2 | candidate: gui-automation | none |
| ui:BehaviorEditor/region/debugPanelDock/debugTree/@Header.3 | T2/T2 | candidate: gui-automation | none |
| ui:BehaviorEditor/region/resourceBrowserPanelDock/@BreadcrumbTrailWidget.1 | T2/T2 | candidate: gui-automation | none |
| ui:BehaviorEditor/region/statusbar/@QSizeGrip.1 | T2/T2 | candidate: gui-automation | none |
| ui:BehaviorEditor/region/toolBar/@QToolBarSeparator.1 | T2/T2 | candidate: gui-automation | none |
| ui:BehaviorEditor/region/toolBar/@QToolBarSeparator.2 | T2/T2 | candidate: gui-automation | none |
| ui:BehaviorEditor/region/toolBar/@QToolBarSeparator.3 | T2/T2 | candidate: gui-automation | none |
| ui:BehaviorEditor/region/variablesPanelDock/dockWidgetContents/@VariablesPanel.1/@Header.1 | T2/T2 | candidate: gui-automation | none |
| ui:BehaviorEditor/region/variablesPanelDock/dockWidgetContents/@VariablesPanel.1/@Header.2 | T2/T2 | candidate: gui-automation | none |

### schema-class (343)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| schema:AIAnimalManagerReactToCloseEntitiesMovement | T2/T2 | candidate: file-format | none |
| schema:AIAnimalReactToDanger | T2/T2 | candidate: file-format | none |
| schema:AITaskAim | T2/T2 | candidate: file-format | none |
| schema:AITaskCallMethod | T2/T2 | candidate: file-format | none |
| schema:AITaskCharacterAim | T2/T2 | candidate: file-format | none |
| schema:AITaskCharacterRaiseWeapon | T2/T2 | candidate: file-format | none |
| schema:AITaskCharacterSetMovementSpeed | T2/T2 | candidate: file-format | none |
| schema:AITaskCharacterStop | T2/T2 | candidate: file-format | none |
| schema:AITaskClearDanger | T2/T2 | candidate: file-format | none |
| schema:AITaskCreatePosition | T2/T2 | candidate: file-format | none |
| schema:AITaskCurrentOrder | T2/T2 | candidate: file-format | none |
| schema:AITaskFindSmartAction | T2/T2 | candidate: file-format | none |
| schema:AITaskFinishOrder | T2/T2 | candidate: file-format | none |
| schema:AITaskFire | T2/T2 | candidate: file-format | none |
| schema:AITaskGetControlledEntity | T2/T2 | candidate: file-format | none |
| schema:AITaskGetCurrentSmartAction | T2/T2 | candidate: file-format | none |
| schema:AITaskGetFormationOffset | T2/T2 | candidate: file-format | none |
| schema:AITaskGetGroupChildren | T2/T2 | candidate: file-format | none |
| schema:AITaskGetInVehicle | T2/T2 | candidate: file-format | none |
| schema:AITaskGetOutVehicle | T2/T2 | candidate: file-format | none |
| schema:AITaskGetSmartActionParams | T2/T2 | candidate: file-format | none |
| schema:AITaskGetWaypoint | T2/T2 | candidate: file-format | none |
| schema:AITaskGroupMove | T2/T2 | candidate: file-format | none |
| schema:AITaskGroupMoveToEntity | T2/T2 | candidate: file-format | none |
| schema:AITaskGroupSetMovementSpeed | T2/T2 | candidate: file-format | none |
| schema:AITaskIdle | T2/T2 | candidate: file-format | none |
| schema:AITaskMove | T2/T2 | candidate: file-format | none |
| schema:AITaskMoveInFormation | T2/T2 | candidate: file-format | none |
| schema:AITaskMoveToEntity | T2/T2 | candidate: file-format | none |
| schema:AITaskMoveToWaypoint | T2/T2 | candidate: file-format | none |
| schema:AITaskPerformSmartAction | T2/T2 | candidate: file-format | none |
| schema:AITaskRequestAction | T2/T2 | candidate: file-format | none |
| schema:AITaskResetPathfindingFilters | T2/T2 | candidate: file-format | none |
| schema:AITaskReturnState | T2/T2 | candidate: file-format | none |
| schema:AITaskSetPathfindingFilters | T2/T2 | candidate: file-format | none |
| schema:AITaskSetVariable | T2/T2 | candidate: file-format | none |
| schema:AITaskThrowGrenade | T2/T2 | candidate: file-format | none |
| schema:BTGroup | T2/T2 | candidate: file-format | none |
| schema:BehaviorTree | T2/T2 | candidate: file-format | none |
| schema:BtVariableAISmartActionComponent | T2/T2 | candidate: file-format | none |

303 more: wb_census find with module=BehaviorEditor kind=schema-class.

### schema-key (2469)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| schema:AIAnimalManagerReactToCloseEntitiesMovement.AbortType | T2/T2 | candidate: file-format | none |
| schema:AIAnimalManagerReactToCloseEntitiesMovement.CarSpeedLimit | T2/T2 | candidate: file-format | none |
| schema:AIAnimalManagerReactToCloseEntitiesMovement.CarTriggerChance | T2/T2 | candidate: file-format | none |
| schema:AIAnimalManagerReactToCloseEntitiesMovement.EditorPos | T2/T2 | candidate: file-format | none |
| schema:AIAnimalManagerReactToCloseEntitiesMovement.ForceNodeResult | T2/T2 | candidate: file-format | none |
| schema:AIAnimalManagerReactToCloseEntitiesMovement.Group | T2/T2 | candidate: file-format | none |
| schema:AIAnimalManagerReactToCloseEntitiesMovement.InPorts | T2/T2 | candidate: file-format | none |
| schema:AIAnimalManagerReactToCloseEntitiesMovement.MaxDistance | T2/T2 | candidate: file-format | none |
| schema:AIAnimalManagerReactToCloseEntitiesMovement.MinDistance | T2/T2 | candidate: file-format | none |
| schema:AIAnimalManagerReactToCloseEntitiesMovement.Name | T2/T2 | candidate: file-format | none |
| schema:AIAnimalManagerReactToCloseEntitiesMovement.NegativeCondition | T2/T2 | candidate: file-format | none |
| schema:AIAnimalManagerReactToCloseEntitiesMovement.Nodes | T2/T2 | candidate: file-format | none |
| schema:AIAnimalManagerReactToCloseEntitiesMovement.OutPorts | T2/T2 | candidate: file-format | none |
| schema:AIAnimalManagerReactToCloseEntitiesMovement.RunSpeedLimit | T2/T2 | candidate: file-format | none |
| schema:AIAnimalManagerReactToCloseEntitiesMovement.RunTriggerChance | T2/T2 | candidate: file-format | none |
| schema:AIAnimalManagerReactToCloseEntitiesMovement.TimeFrecuency | T2/T2 | candidate: file-format | none |
| schema:AIAnimalManagerReactToCloseEntitiesMovement.UseChildResult | T2/T2 | candidate: file-format | none |
| schema:AIAnimalManagerReactToCloseEntitiesMovement.WalkSpeedLimit | T2/T2 | candidate: file-format | none |
| schema:AIAnimalManagerReactToCloseEntitiesMovement.WalkTriggerChance | T2/T2 | candidate: file-format | none |
| schema:AIAnimalReactToDanger.EditorPos | T2/T2 | candidate: file-format | none |
| schema:AIAnimalReactToDanger.Group | T2/T2 | candidate: file-format | none |
| schema:AIAnimalReactToDanger.InPorts | T2/T2 | candidate: file-format | none |
| schema:AIAnimalReactToDanger.Name | T2/T2 | candidate: file-format | none |
| schema:AIAnimalReactToDanger.Nodes | T2/T2 | candidate: file-format | none |
| schema:AIAnimalReactToDanger.OutPorts | T2/T2 | candidate: file-format | none |
| schema:AITaskAim.EditorPos | T2/T2 | candidate: file-format | none |
| schema:AITaskAim.Group | T2/T2 | candidate: file-format | none |
| schema:AITaskAim.InAimAtPosition | T2/T2 | candidate: file-format | none |
| schema:AITaskAim.InAimOffset | T2/T2 | candidate: file-format | none |
| schema:AITaskAim.InAimPoint | T2/T2 | candidate: file-format | none |
| schema:AITaskAim.InEntity | T2/T2 | candidate: file-format | none |
| schema:AITaskAim.InPorts | T2/T2 | candidate: file-format | none |
| schema:AITaskAim.InPrecisionXZ | T2/T2 | candidate: file-format | none |
| schema:AITaskAim.InPrecisionY | T2/T2 | candidate: file-format | none |
| schema:AITaskAim.InTimeout | T2/T2 | candidate: file-format | none |
| schema:AITaskAim.Name | T2/T2 | candidate: file-format | none |
| schema:AITaskAim.Nodes | T2/T2 | candidate: file-format | none |
| schema:AITaskAim.OutPorts | T2/T2 | candidate: file-format | none |
| schema:AITaskAim.PrecisionXZ | T2/T2 | candidate: file-format | none |
| schema:AITaskAim.PrecisionY | T2/T2 | candidate: file-format | none |

2429 more: wb_census find with module=BehaviorEditor kind=schema-key.

### setting-key (11)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| setting:Behavior Editor%2FDEBUG_PANEL_COLUMN%2F1/WIDTH | T2/T3 | candidate: file-format | none |
| setting:Behavior Editor%2FDEBUG_PANEL_COLUMN%2F2/WIDTH | T2/T3 | candidate: file-format | none |
| setting:Behavior Editor%2FDEBUG_PANEL_COLUMN%2F3/WIDTH | T2/T3 | candidate: file-format | none |
| setting:Behavior Editor%2FDEBUG_PANEL_COLUMN/size | T2/T3 | candidate: file-format | none |
| setting:Behavior Editor%2FPerspectives%2Fedit/Geometry | T2/T3 | candidate: file-format | none |
| setting:Behavior Editor%2FPerspectives%2Fedit/State | T2/T3 | candidate: file-format | none |
| setting:Behavior Editor/OPEN_FILES | T2/T3 | candidate: file-format | none |
| setting:Behavior Editor/OPEN_FILE_INDEX | T2/T3 | candidate: file-format | none |
| setting:Behavior Editor/QuickAcess | T2/T3 | candidate: file-format | none |
| setting:Behavior Editor/currentPerspective | T2/T3 | candidate: file-format | none |
| setting:Behavior Editor/legacyOptionsLoaded | T2/T3 | candidate: file-format | none |

### shortcut (13)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:BehaviorEditor/shortcut/Behavior Editor/Continue | T2/T2 | candidate: gui-automation | none |
| ui:BehaviorEditor/shortcut/Behavior Editor/Copy | T2/T2 | candidate: gui-automation | none |
| ui:BehaviorEditor/shortcut/Behavior Editor/Cut | T2/T2 | candidate: gui-automation | none |
| ui:BehaviorEditor/shortcut/Behavior Editor/Group | T2/T2 | candidate: gui-automation | none |
| ui:BehaviorEditor/shortcut/Behavior Editor/Open | T2/T2 | candidate: gui-automation | none |
| ui:BehaviorEditor/shortcut/Behavior Editor/Paste | T2/T2 | candidate: gui-automation | none |
| ui:BehaviorEditor/shortcut/Behavior Editor/Pause | T2/T2 | candidate: gui-automation | none |
| ui:BehaviorEditor/shortcut/Behavior Editor/Save | T2/T2 | candidate: gui-automation | none |
| ui:BehaviorEditor/shortcut/Behavior Editor/Save As | T2/T2 | candidate: gui-automation | none |
| ui:BehaviorEditor/shortcut/Behavior Editor/Toggle Breakpoint | T2/T2 | candidate: gui-automation | none |
| ui:BehaviorEditor/shortcut/Behavior Editor/Ungroup | T2/T2 | candidate: gui-automation | none |
| ui:BehaviorEditor/shortcut/Create%2Fdelete breakpoint | T1/T2 | candidate: gui-automation | none |
| ui:BehaviorEditor/shortcut/Delete node, variable or connection | T1/T2 | candidate: gui-automation | none |

### status-item (2)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:BehaviorEditor/status-item/statusbar/Version (production) | T2/T2 | candidate: gui-automation | none |
| ui:BehaviorEditor/status-item/statusbar/Version 1.8.0.13 (production) | T1/T2 | candidate: gui-automation | none |

### tab (12)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:BehaviorEditor/tab/@QMainWindowTabBar/Breakpoints | T1/T3 | candidate: gui-automation | none |
| ui:BehaviorEditor/tab/@QMainWindowTabBar/Debug | T1/T3 | candidate: gui-automation | none |
| ui:BehaviorEditor/tab/@QMainWindowTabBar/Item explorer | T1/T3 | candidate: gui-automation | none |
| ui:BehaviorEditor/tab/@QMainWindowTabBar/Node parameters | T1/T3 | candidate: gui-automation | none |
| ui:BehaviorEditor/tab/@QMainWindowTabBar/Nodes palette | T1/T3 | candidate: gui-automation | none |
| ui:BehaviorEditor/tab/@QMainWindowTabBar/Resource Browser | T1/T3 | candidate: gui-automation | none |
| ui:BehaviorEditor/tab/Debug/Breakpoints | T1/T3 | candidate: gui-automation | none |
| ui:BehaviorEditor/tab/Debug/Debug | T1/T3 | candidate: gui-automation | none |
| ui:BehaviorEditor/tab/Item explorer/Item explorer | T1/T3 | candidate: gui-automation | none |
| ui:BehaviorEditor/tab/Item explorer/Nodes palette | T1/T3 | candidate: gui-automation | none |
| ui:BehaviorEditor/tab/Node parameters/Node parameters | T1/T3 | candidate: gui-automation | none |
| ui:BehaviorEditor/tab/Node parameters/Resource Browser | T1/T3 | candidate: gui-automation | none |

### toolbar (3)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:BehaviorEditor/toolbar/#toolBar | T2/T3 | candidate: gui-automation | none |
| ui:BehaviorEditor/toolbar/@QToolBar.1 | T2/T3 | candidate: gui-automation | none |
| ui:BehaviorEditor/toolbar/@QToolBar.2 | T2/T3 | candidate: gui-automation | none |

### toolbar-button (17)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:BehaviorEditor/toolbar-button/@QToolBar.1/Parallel | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:BehaviorEditor/toolbar-button/@QToolBar.1/Selector | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:BehaviorEditor/toolbar-button/@QToolBar.1/Sequence | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:BehaviorEditor/toolbar-button/@QToolBar.2/Parallel | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:BehaviorEditor/toolbar-button/@QToolBar.2/Selector | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:BehaviorEditor/toolbar-button/@QToolBar.2/Sequence | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:BehaviorEditor/toolbar-button/toolBar/Continue | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:BehaviorEditor/toolbar-button/toolBar/Copy | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:BehaviorEditor/toolbar-button/toolBar/Cut | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:BehaviorEditor/toolbar-button/toolBar/New | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:BehaviorEditor/toolbar-button/toolBar/Open | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:BehaviorEditor/toolbar-button/toolBar/Paste | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:BehaviorEditor/toolbar-button/toolBar/Pause | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:BehaviorEditor/toolbar-button/toolBar/Redo | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:BehaviorEditor/toolbar-button/toolBar/Save | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:BehaviorEditor/toolbar-button/toolBar/Toggle Breakpoint | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:BehaviorEditor/toolbar-button/toolBar/Undo | T2/T5 | candidate: execute-action, gui-automation | none |

### window (1)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:BehaviorEditor/window/#BehaviorEditorMain | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |

## Below target (164)

- T0 to T2: 9
- T0 to T3: 14
- T0 to T5: 3
- T1 to T2: 10
- T1 to T3: 19
- T1 to T5: 3
- T2 to T3: 18
- T2 to T5: 87
- T3 to T5: 1

| id | tier | path |
| --- | --- | --- |
| api:Variables | T0/T2 | candidate: file-format |
| api:class/Flow nodes | T0/T2 | candidate: file-format |
| api:class/Native decorators | T0/T2 | candidate: file-format |
| api:class/Native tasks (AITask*, 39 non-scripted direct children) | T0/T2 | candidate: file-format |
| api:class/Ports and references | T0/T2 | candidate: file-format |
| api:class/Scripted decorators (33 DecoratorScripted descendants, 27 DecoratorTestScripted) | T0/T2 | candidate: none-known |
| api:class/Scripted tasks (277 AITaskScripted descendants) | T0/T2 | candidate: none-known |
| diag:diag-option/AI Debug Panel | T0/T2 | candidate: gui-automation |
| file:.fsm | T0/T3 | candidate: file-format |
| file:file-type/.bt file | T0/T3 | candidate: file-format |
| link:enfusion://BehaviorEditor | T1/T5 | candidate: cli |
| link:https://community.bistudio.com/wiki/Arma_Reforger:Behavior_Editor | T2/T5 | candidate: file-format |
| plugin:plugin/Plugin: Validate Behavior Trees | T0/T5 | candidate: cli, plugin-run |
| setting:Behavior Editor%2FDEBUG_PANEL_COLUMN%2F1/WIDTH | T2/T3 | candidate: file-format |
| setting:Behavior Editor%2FDEBUG_PANEL_COLUMN%2F2/WIDTH | T2/T3 | candidate: file-format |
| setting:Behavior Editor%2FDEBUG_PANEL_COLUMN%2F3/WIDTH | T2/T3 | candidate: file-format |
| setting:Behavior Editor%2FDEBUG_PANEL_COLUMN/size | T2/T3 | candidate: file-format |
| setting:Behavior Editor%2FPerspectives%2Fedit/Geometry | T2/T3 | candidate: file-format |
| setting:Behavior Editor%2FPerspectives%2Fedit/State | T2/T3 | candidate: file-format |
| setting:Behavior Editor/OPEN_FILES | T2/T3 | candidate: file-format |
| setting:Behavior Editor/OPEN_FILE_INDEX | T2/T3 | candidate: file-format |
| setting:Behavior Editor/QuickAcess | T2/T3 | candidate: file-format |
| setting:Behavior Editor/currentPerspective | T2/T3 | candidate: file-format |
| setting:Behavior Editor/legacyOptionsLoaded | T2/T3 | candidate: file-format |
| ui:BehaviorEditor/canvas-gesture/Node area/Connect nodes | T1/T2 | candidate: gui-automation |
| ui:BehaviorEditor/canvas-gesture/Node area/Disconnect node | T1/T2 | candidate: gui-automation |
| ui:BehaviorEditor/canvas-gesture/Node area/Move around behavior tree | T1/T2 | candidate: gui-automation |
| ui:BehaviorEditor/canvas-gesture/Node area/Open scripted node script | T1/T2 | candidate: gui-automation |
| ui:BehaviorEditor/canvas-gesture/Node area/Organise nodes | T1/T2 | candidate: gui-automation |
| ui:BehaviorEditor/canvas-gesture/Node area/Select multiple nodes | T1/T2 | candidate: gui-automation |
| ui:BehaviorEditor/canvas-gesture/Node area/Zoom in%2Fout | T1/T2 | candidate: gui-automation |
| ui:BehaviorEditor/canvas-gesture/Open scripted node script | T0/T2 | candidate: net-api-handler |
| ui:BehaviorEditor/control/#Maximize-Restore | T2/T5 | candidate: gui-automation |
| ui:BehaviorEditor/control/#Minimize-Restore | T2/T5 | candidate: gui-automation |
| ui:BehaviorEditor/control/#debugTree | T2/T5 | candidate: gui-automation |
| ui:BehaviorEditor/control/#filterButton | T2/T5 | candidate: gui-automation |
| ui:BehaviorEditor/control/#m_BehaviorEditorConsole | T2/T5 | candidate: gui-automation |
| ui:BehaviorEditor/control/#m_BehaviorEditorPaletteWidget | T2/T5 | candidate: gui-automation |
| ui:BehaviorEditor/control/#navigateBackward | T2/T5 | candidate: gui-automation |
| ui:BehaviorEditor/control/#navigateForward | T2/T5 | candidate: gui-automation |
| ui:BehaviorEditor/control/#navigateUp | T2/T5 | candidate: gui-automation |
| ui:BehaviorEditor/control/Close | T2/T5 | candidate: gui-automation |
| ui:BehaviorEditor/control/breakpointsPanelDock/@BreakpointsPanel.1 | T2/T5 | candidate: gui-automation |
| ui:BehaviorEditor/control/breakpointsPanelDock/@QToolButton.1 | T2/T5 | candidate: gui-automation |
| ui:BehaviorEditor/control/breakpointsPanelDock/@QToolButton.2 | T2/T5 | candidate: gui-automation |
| ui:BehaviorEditor/control/breakpointsPanelDock/@QToolButton.3 | T2/T5 | candidate: gui-automation |
| ui:BehaviorEditor/control/breakpointsPanelDock/@WBEditBox.1 | T2/T5 | candidate: gui-automation |
| ui:BehaviorEditor/control/breakpointsPanelDock/@WBEditBox.1/@QLineEditIconButton.1 | T2/T5 | candidate: gui-automation |
| ui:BehaviorEditor/control/breakpointsPanelDock/Close | T2/T5 | candidate: gui-automation |
| ui:BehaviorEditor/control/breakpointsPanelDock/Float | T2/T5 | candidate: gui-automation |
| ui:BehaviorEditor/control/consolePanelDock/Close | T2/T5 | candidate: gui-automation |
| ui:BehaviorEditor/control/consolePanelDock/Float | T2/T5 | candidate: gui-automation |
| ui:BehaviorEditor/control/debugPanelDock/@WBEditBox.1 | T2/T5 | candidate: gui-automation |
| ui:BehaviorEditor/control/debugPanelDock/@WBEditBox.1/@QLineEditIconButton.1 | T2/T5 | candidate: gui-automation |
| ui:BehaviorEditor/control/debugPanelDock/Close | T2/T5 | candidate: gui-automation |
| ui:BehaviorEditor/control/debugPanelDock/Float | T2/T5 | candidate: gui-automation |
| ui:BehaviorEditor/control/itemExplorerPanelDock/@ItemExplorerPanel.1 | T2/T5 | candidate: gui-automation |
| ui:BehaviorEditor/control/itemExplorerPanelDock/@WBEditBox.1 | T2/T5 | candidate: gui-automation |
| ui:BehaviorEditor/control/itemExplorerPanelDock/@WBEditBox.1/@QLineEditIconButton.1 | T2/T5 | candidate: gui-automation |
| ui:BehaviorEditor/control/itemExplorerPanelDock/Float | T2/T5 | candidate: gui-automation |

104 more: wb_census find with module=BehaviorEditor.

## Dispositions (38)

| id | kind | why | evidence |
| --- | --- | --- | --- |
| api:Variables | duplicate-of | G3 frontier: mirrors the recon_resolution duplicate-of already recorded under EV-s001-003 | EV-P4-exit-001 |
| api:class/Flow nodes | duplicate-of | G3 frontier: mirrors the recon_resolution duplicate-of already recorded under EV-s001-003 | EV-P4-exit-001 |
| api:class/Native decorators | duplicate-of | G3 frontier: mirrors the recon_resolution duplicate-of already recorded under EV-s001-003 | EV-P4-exit-001 |
| api:class/Native tasks (AITask*, 39 non-scripted direct children) | duplicate-of | G3 frontier: mirrors the recon_resolution duplicate-of already recorded under EV-s001-003 | EV-P4-exit-001 |
| api:class/Ports and references | duplicate-of | G3 frontier: mirrors the recon_resolution duplicate-of already recorded under EV-s001-003 | EV-P4-exit-001 |
| diag:diag-option/AI Debug Panel | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-002 | EV-LB-001 |
| file:.fsm | blocked | The executable holds the .fsm extension as a string and no static source describes it; which editor opens or writes it is P-FILETYPES-EXE. | EV-s001-003 |
| file:file-type/.bt file | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| plugin:plugin/Plugin: Validate Behavior Trees | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| ui:BehaviorEditor/control/resourceBrowserPanelDock/Import | excluded-policy | Deny-list floor: the row's own label "Import" equals the label "Import" on policy deny_lists.openers_main_never_invokes.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:BehaviorEditor/control/resourceBrowserPanelDock/N items | duplicate-of | g2.md K9 (refuter CONFIRMED) and the D5 precedent (EV-F4D5-001) for the pre-C3 ids: the resource browser's item-count readout (label '<n> items', keyed 'N items' by the C3 volatile-key rule) is a read-only label of the list view ui:BehaviorEditor/control/resourceBrowserPanelDock/@ResourceListView.1 (same parent, L01 1.9.0.42); nothing to drive. Closes G2 (M3) and G9 | EV-F4R3RESTUI-001 |
| ui:BehaviorEditor/menu-item/File/Exit | excluded-policy | DEC-056 ruling 15: risk destructive (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:BehaviorEditor/menu-item/File/Save As | excluded-policy | Deny-list floor: the row's own label "Save As" equals the label "Save As" on policy deny_lists.openers_main_never_invokes.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:BehaviorEditor/menu-item/Window/Reset Default Layouts | excluded-policy | DEC-056 ruling 15: risk destructive (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| ui:BehaviorEditor/panel/Breakpoints (breakpointsPanelDock) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| ui:BehaviorEditor/panel/Console (consolePanelDock) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| ui:BehaviorEditor/panel/Debug (debugPanelDock) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| ui:BehaviorEditor/panel/Item Explorer (itemExplorerPanelDock) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| ui:BehaviorEditor/panel/Node area (BehaviorEditorGraphEditor) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| ui:BehaviorEditor/panel/Node parameters (nodeParametersPanelDock) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| ui:BehaviorEditor/panel/Nodes palette (nodesPalettePanelDock) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| ui:BehaviorEditor/panel/Resource Browser (resourceBrowserPanelDock) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| ui:BehaviorEditor/panel/Variables (variablesPanelDock) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| ui:BehaviorEditor/shortcut/Behavior Editor/Save As | excluded-policy | Deny-list floor: the row's own label "Save As" equals the label "Save As" on policy deny_lists.openers_main_never_invokes.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:BehaviorEditor/shortcut/Create%2Fdelete breakpoint | subsumed-by | F4 D2 (shared-label rule): wiki shortcut 'Create/delete breakpoint' [F9] is the same action as live 1.9.0.42 menu-item 'Toggle Breakpoint' [F9] in BehaviorEditor (same key, shared label word, read and agreed). A shortcut row is driven through the action it binds. | EV-F4D2-001 |
| ui:BehaviorEditor/shortcut/Delete node, variable or connection | not-automatable | g9ui.md K09 / EXECUTION section 4 R3 default: hard-coded editor or canvas key, absent from the shortcut store (no action of this name in the E06 1.9.0.42 export nor in the registry export taken after the F4 launches) and from every live 1.9.0.42 menu and toolbar of the module (D2 per-row check, EV-F4D2-001); wb_gui has no key-send action (READ_ACTIONS tree/find/screenshot/modals/read/context, MUTATING_ACTIONS invoke/expand/toggle/select/setValue/dismiss, src/tools/wb-gui.ts:97-107), so no tool can send or observe this key binding. Owner signed the class: DEC-123 R3. | EV-F4R3RESTUI-003 |
| ui:BehaviorEditor/status-item/statusbar/Version 1.8.0.13 (production) | absent-in-build | Status-bar version text is part of the id; this build's string is gone and the same widget's 'Version 1.9.0.42 (production)' row exists with L01+L03 sources on 1.9.0.42; listed in diff-builds rows.removed (EV-F4D1-001). | EV-F4D1-001 |
| ui:BehaviorEditor/toolbar-button/toolBar/Continue | subsumed-by | same QAction object (this+0x2a8) added to the toolBar toolbar at 0x1411259d6 (0x1411256d0) and to the Debug menu at 0x14112a2aa (0x14112a030); label from entry "Continue" (Def+0x478), bind 0x141129a0e; toolbar-button vs menu-item, so subsumed-by (precedent EV-F4R3SUB-001) | EV-TBSUB-001 |
| ui:BehaviorEditor/toolbar-button/toolBar/Copy | subsumed-by | same QAction object (this+0x280) added to the toolBar toolbar at 0x14112598d (0x1411256d0) and to the Edit menu at 0x14112a216 (0x14112a030); label from entry "Copy" (Def+0x1d8), bind 0x141129554; toolbar-button vs menu-item, so subsumed-by (precedent EV-F4R3SUB-001) | EV-TBSUB-001 |
| ui:BehaviorEditor/toolbar-button/toolBar/Cut | subsumed-by | same QAction object (this+0x288) added to the toolBar toolbar at 0x1411259a1 (0x1411256d0) and to the Edit menu at 0x14112a226 (0x14112a030); label from entry "Cut" (Def+0x248), bind 0x141129648; toolbar-button vs menu-item, so subsumed-by (precedent EV-F4R3SUB-001) | EV-TBSUB-001 |
| ui:BehaviorEditor/toolbar-button/toolBar/New | subsumed-by | same QAction object (this+0x248) added to the toolBar toolbar at 0x14112590f (0x1411256d0) and to the File menu at 0x14112a086 (0x14112a030); label from literal "&New"; toolbar-button vs menu-item, so subsumed-by (precedent EV-F4R3SUB-001) | EV-TBSUB-001 |
| ui:BehaviorEditor/toolbar-button/toolBar/Open | subsumed-by | same QAction object (this+0x250) added to the toolBar toolbar at 0x141125923 (0x1411256d0) and to the File menu at 0x14112a096 (0x14112a030); label from entry Behavior Editor "Open" (Def+0x88), bind 0x141128f62; toolbar-button vs menu-item, so subsumed-by (precedent EV-F4R3SUB-001) | EV-TBSUB-001 |
| ui:BehaviorEditor/toolbar-button/toolBar/Paste | subsumed-by | same QAction object (this+0x290) added to the toolBar toolbar at 0x1411259b5 (0x1411256d0) and to the Edit menu at 0x14112a236 (0x14112a030); label from entry "Paste" (Def+0x2b8), bind 0x14112973c; toolbar-button vs menu-item, so subsumed-by (precedent EV-F4R3SUB-001) | EV-TBSUB-001 |
| ui:BehaviorEditor/toolbar-button/toolBar/Pause | subsumed-by | same QAction object (this+0x2b0) added to the toolBar toolbar at 0x1411259ea (0x1411256d0) and to the Debug menu at 0x14112a2ba (0x14112a030); label from entry "Pause" (Def+0x4e8), bind 0x141129b3f; toolbar-button vs menu-item, so subsumed-by (precedent EV-F4R3SUB-001) | EV-TBSUB-001 |
| ui:BehaviorEditor/toolbar-button/toolBar/Redo | subsumed-by | same QAction object (this+0x278) added to the toolBar toolbar at 0x14112596c (0x1411256d0) and to the Edit menu at 0x14112a1fd (0x14112a030); label from entry Common "Redo" (Workbench+0x3e0), bind 0x141129460; toolbar-button vs menu-item, so subsumed-by (precedent EV-F4R3SUB-001) | EV-TBSUB-001 |
| ui:BehaviorEditor/toolbar-button/toolBar/Save | subsumed-by | same QAction object (this+0x258) added to the toolBar toolbar at 0x141125937 (0x1411256d0) and to the File menu at 0x14112a0a6 (0x14112a030); label from entry "Save" (Def+0xf8), bind 0x14112906c; toolbar-button vs menu-item, so subsumed-by (precedent EV-F4R3SUB-001) | EV-TBSUB-001 |
| ui:BehaviorEditor/toolbar-button/toolBar/Toggle Breakpoint | subsumed-by | same QAction object (this+0x2b8) added to the toolBar toolbar at 0x1411259fe (0x1411256d0) and to the Debug menu at 0x14112a2ca (0x14112a030); label from entry "Toggle Breakpoint" (Def+0x328), bind 0x141129c68; toolbar-button vs menu-item, so subsumed-by (precedent EV-F4R3SUB-001) | EV-TBSUB-001 |
| ui:BehaviorEditor/toolbar-button/toolBar/Undo | subsumed-by | same QAction object (this+0x270) added to the toolBar toolbar at 0x141125958 (0x1411256d0) and to the Edit menu at 0x14112a1ed (0x14112a030); label from entry Common "Undo" (Workbench+0x370), bind 0x141129367; toolbar-button vs menu-item, so subsumed-by (precedent EV-F4R3SUB-001) | EV-TBSUB-001 |
