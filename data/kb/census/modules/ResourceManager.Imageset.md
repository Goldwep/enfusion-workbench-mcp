# Census: ResourceManager.Imageset

91 rows (3 aggregate excluded).

## What it is

Module ResourceManager.Imageset: cli 1, file 2, plugin 1, schema 20, ui 67. Seen in builds 1.8.0.13 to 1.9.0.42.

Surfaces:

- file-type .imageset (file:.imageset): Defines a set of images by cuts from a texture
- file-type .imageset file format (file:file-type/.imageset file format): ImageSetClass { RefSize w h [Textures { ImageSetTextureClass { mpix 1 directory "path" } }] Groups { ImageSetGroupClass "name" { Name "..." Images { ImageSetDefClass name { Name "..." Pos x y Size w h Flags 0 } } } } }
- schema-class ImageSetClass (schema:ImageSetClass): 142 instances in 142 .imageset files of the 1.9.0.42 paks; root
- schema-class ImageSetDefClass (schema:ImageSetDefClass): 9740 instances in 142 .imageset files of the 1.9.0.42 paks; nested
- schema-class ImageSetGroupClass (schema:ImageSetGroupClass): 123 instances in 18 .imageset files of the 1.9.0.42 paks; nested
- schema-class ImageSetTextureClass (schema:ImageSetTextureClass): 394 instances in 142 .imageset files of the 1.9.0.42 paks; nested
- panel ImageSet (ui:ResourceManager.Imageset/panel/#ImageSetEditorDetails.tabWidget.qt_tabwidget_tabbar)
- panel withheld (D4): 15 chars, sha256 d311b66e25661915 (withheld (D4): 45 chars, sha256 05a4253134e83ad2)
- panel Details (ui:ResourceManager.Imageset/panel/#qt_tabwidget_tabbar)
- panel ImageSet (ui:ResourceManager.Imageset/panel/@QTabBar.1)
- panel Details (ui:ResourceManager.Imageset/panel/@QTabBar.2)
- panel Details (ui:ResourceManager.Imageset/panel/Details)
- ... 5 more

## By dimension and tier

| dim | T0 | T1 | T2 | T3 | T4 | T5 | total |
| --- | --- | --- | --- | --- | --- | --- | --- |
| cli | 1 | 0 | 0 | 0 | 0 | 0 | 1 |
| file | 1 | 0 | 0 | 1 | 0 | 0 | 2 |
| plugin | 1 | 0 | 0 | 0 | 0 | 0 | 1 |
| schema | 1 | 0 | 19 | 0 | 0 | 0 | 20 |
| ui | 5 | 26 | 30 | 6 | 0 | 0 | 67 |

## By kind

- cli-switch: 1
- control: 18
- file-type: 2
- menu: 1
- menu-item: 4
- panel: 10
- plugin: 1
- property: 1
- region: 7
- schema-class: 4
- schema-key: 15
- tab: 13
- toolbar: 2
- toolbar-button: 11
- window: 1

## By risk

- destructive: 3
- mutating: 32
- safe: 56

## Rows by kind

### cli-switch (1)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| cli:cli-switch/Imageset texture rebuild | T0/T5 | candidate: cli | none |

### control (18)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| withheld (D4): 49 chars, sha256 171cf73b431defc5 | T2/T5 | candidate: gui-automation | none |
| ui:ResourceManager.Imageset/control/#addFromFilesButton | T2/T5 | candidate: gui-automation | none |
| withheld (D4): 51 chars, sha256 3917c0d0457c4c26 | T2/T5 | candidate: gui-automation | none |
| withheld (D4): 51 chars, sha256 f2ba171d56004a88 | T2/T5 | candidate: gui-automation | none |
| ui:ResourceManager.Imageset/control/#addTextureButton | T2/T5 | candidate: gui-automation | none |
| withheld (D4): 54 chars, sha256 fc5b5415243cc003 | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager.Imageset/control/#groupCombo | T2/T5 | candidate: gui-automation | none |
| ui:ResourceManager.Imageset/control/#hTileCheckBox | T2/T5 | candidate: gui-automation | none |
| ui:ResourceManager.Imageset/control/#imageNameEdit | T2/T5 | candidate: gui-automation | none |
| withheld (D4): 46 chars, sha256 60f956fb7e3befba | T2/T5 | candidate: gui-automation | none |
| ui:ResourceManager.Imageset/control/#vTileCheckBox | T2/T5 | candidate: gui-automation | none |
| ui:ResourceManager.Imageset/control/@QPushButton.1 | T2/T5 | candidate: gui-automation | none |
| ui:ResourceManager.Imageset/control/@QTreeWidget.1 | T2/T5 | candidate: gui-automation | none |
| ui:ResourceManager.Imageset/control/@QTreeWidget.1/@TreeItem.1 | T2/T5 | candidate: gui-automation | none |
| ui:ResourceManager.Imageset/control/@QTreeWidget.1/UI%2FTextures%2FIcons%2Ficons_keyboard_32_atlas.edds | T2/T5 | candidate: gui-automation | none |
| ui:ResourceManager.Imageset/control/ImageSet Tab/Remove | T1/T5 | candidate: gui-automation | none |
| ui:ResourceManager.Imageset/control/Quad Properties/Position and Dimensions | T1/T5 | candidate: gui-automation | none |
| ui:ResourceManager.Imageset/control/Resource Variants | T2/T5 | candidate: gui-automation | none |

### file-type (2)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| file:.imageset | T3/T3 | candidate: file-format | [imageset.addGroup](../tools/imageset.md) drive, [imageset.addQuad](../tools/imageset.md) drive, [imageset.addTexture](../tools/imageset.md) drive, [imageset.create](../tools/imageset.md) drive, [imageset.read](../tools/imageset.md) read, [imageset.remove](../tools/imageset.md) drive, [imageset.removeTexture](../tools/imageset.md) drive, [imageset.setQuad](../tools/imageset.md) drive |
| file:file-type/.imageset file format | T0/T3 | candidate: file-format | none |

### menu (1)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:ResourceManager.Imageset/menu/ImageSet | T3/T3 | candidate: gui-automation | [wb_menu.list](../tools/wb_menu.md) read |

### menu-item (4)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:ResourceManager.Imageset/menu-item/ImageSet/Add 3x3 | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager.Imageset/menu-item/ImageSet/Add Group | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager.Imageset/menu-item/ImageSet/Add Image | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager.Imageset/menu-item/ImageSet/Delete Image | T2/T2 | candidate: execute-action, gui-automation | none |

### panel (10)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:ResourceManager.Imageset/panel/#ImageSetEditorDetails.tabWidget.qt_tabwidget_tabbar | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| withheld (D4): 45 chars, sha256 05a4253134e83ad2 | T1/T3 | candidate: gui-automation | none |
| ui:ResourceManager.Imageset/panel/#qt_tabwidget_tabbar | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:ResourceManager.Imageset/panel/@QTabBar.1 | T1/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:ResourceManager.Imageset/panel/@QTabBar.2 | T1/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:ResourceManager.Imageset/panel/Details | T1/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:ResourceManager.Imageset/panel/ImageSet | T1/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:ResourceManager.Imageset/panel/Quad Properties | T1/T3 | candidate: gui-automation | none |
| ui:ResourceManager.Imageset/panel/Quads List | T1/T3 | candidate: gui-automation | none |
| ui:ResourceManager.Imageset/panel/Quads tab: list by group | T0/T3 | candidate: file-format | none |

### plugin (1)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| plugin:plugin/Image Set Generator plugin | T0/T5 | candidate: file-format, plugin-run | none |

### property (1)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| schema:property/Import Settings: tags | T0/T2 | candidate: file-format, net-api-handler | none |

### region (7)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:ResourceManager.Imageset/region/#ImageSetEditorDetails | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager.Imageset/region/#label_2 | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager.Imageset/region/@ImageSetPreviewWidget.1 | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager.Imageset/region/@QSplitterHandle.1 | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager.Imageset/region/@QTreeWidget.1/@Header.1 | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager.Imageset/region/@QTreeWidget.1/@Header.2 | T2/T2 | candidate: gui-automation | none |
| ui:ResourceManager.Imageset/region/@QWidget.1 | T2/T2 | candidate: gui-automation | none |

### schema-class (4)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| schema:ImageSetClass | T2/T2 | candidate: file-format | none |
| schema:ImageSetDefClass | T2/T2 | candidate: file-format | none |
| schema:ImageSetGroupClass | T2/T2 | candidate: file-format | none |
| schema:ImageSetTextureClass | T2/T2 | candidate: file-format | none |

### schema-key (15)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| schema:ImageSetClass.Groups | T2/T2 | candidate: file-format | none |
| schema:ImageSetClass.Images | T2/T2 | candidate: file-format | none |
| schema:ImageSetClass.RefSize | T2/T2 | candidate: file-format | none |
| schema:ImageSetClass.Textures | T2/T2 | candidate: file-format | none |
| schema:ImageSetDefClass.Flags | T2/T2 | candidate: file-format | none |
| schema:ImageSetDefClass.Name | T2/T2 | candidate: file-format | none |
| schema:ImageSetDefClass.Offset | T2/T2 | candidate: file-format | none |
| schema:ImageSetDefClass.Pos | T2/T2 | candidate: file-format | none |
| schema:ImageSetDefClass.Size | T2/T2 | candidate: file-format | none |
| schema:ImageSetGroupClass.Images | T2/T2 | candidate: file-format | none |
| schema:ImageSetGroupClass.Name | T2/T2 | candidate: file-format | none |
| schema:ImageSetTextureClass.mpix | T2/T2 | candidate: file-format | none |
| schema:ImageSetTextureClass.path | T2/T2 | candidate: file-format | none |
| schema:ImageSetTextureClass.screenSize | T2/T2 | candidate: file-format | none |
| schema:ImageSetTextureClass.size | T2/T2 | candidate: file-format | none |

### tab (13)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:ResourceManager.Imageset/tab/#DockingTabBar | T1/T3 | candidate: gui-automation | none |
| ui:ResourceManager.Imageset/tab/@QTabBar.1/ImageSet | T1/T3 | candidate: gui-automation | none |
| ui:ResourceManager.Imageset/tab/@QTabBar.1/Quads | T1/T3 | candidate: gui-automation | none |
| ui:ResourceManager.Imageset/tab/@QTabBar.2/Details | T1/T3 | candidate: gui-automation | none |
| ui:ResourceManager.Imageset/tab/@QTabBar.2/Import Settings | T1/T3 | candidate: gui-automation | none |
| ui:ResourceManager.Imageset/tab/Details/Details | T1/T3 | candidate: gui-automation | none |
| ui:ResourceManager.Imageset/tab/Details/Import Settings | T1/T3 | candidate: gui-automation | none |
| ui:ResourceManager.Imageset/tab/ImageSet/ImageSet | T1/T3 | candidate: gui-automation | none |
| ui:ResourceManager.Imageset/tab/ImageSet/Quads | T1/T3 | candidate: gui-automation | none |
| ui:ResourceManager.Imageset/tab/ImageSetEditorDetails.tabWidget.qt_tabwidget_tabbar/ImageSet | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:ResourceManager.Imageset/tab/ImageSetEditorDetails.tabWidget.qt_tabwidget_tabbar/Quads | T1/T3 | candidate: gui-automation | none |
| ui:ResourceManager.Imageset/tab/qt_tabwidget_tabbar/Details | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:ResourceManager.Imageset/tab/qt_tabwidget_tabbar/Import Settings | T1/T3 | candidate: gui-automation | none |

### toolbar (2)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:ResourceManager.Imageset/toolbar/@QToolBar.1 | T3/T3 | candidate: gui-automation | [wb_gui.tree](../tools/wb_gui.md) read |
| ui:ResourceManager.Imageset/toolbar/Quads Buttons | T1/T3 | candidate: gui-automation | none |

### toolbar-button (11)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:ResourceManager.Imageset/toolbar-button/@QToolBar.1/Reload Image | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager.Imageset/toolbar-button/@QToolBar.1/Reset View | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager.Imageset/toolbar-button/@QToolBar.1/Reset Zoom | T2/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager.Imageset/toolbar-button/Quads Buttons/Add | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager.Imageset/toolbar-button/Quads Buttons/Add 3×3 | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager.Imageset/toolbar-button/Quads Buttons/Add Group | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager.Imageset/toolbar-button/Quads Buttons/Delete | T1/T2 | candidate: execute-action, gui-automation | none |
| ui:ResourceManager.Imageset/toolbar-button/Quads: Add | T0/T5 | candidate: file-format, gui-automation | none |
| ui:ResourceManager.Imageset/toolbar-button/Quads: Add 3x3 | T0/T5 | candidate: file-format, gui-automation | none |
| ui:ResourceManager.Imageset/toolbar-button/Quads: Add Group | T0/T5 | candidate: file-format, gui-automation | none |
| ui:ResourceManager.Imageset/toolbar-button/Quads: Delete | T0/T5 | candidate: file-format, gui-automation | none |

### window (1)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:ResourceManager.Imageset/window/Open imageset | T1/T3 | candidate: net-api-handler | none |

## Below target (56)

- T0 to T2: 1
- T0 to T3: 2
- T0 to T5: 6
- T1 to T2: 1
- T1 to T3: 20
- T1 to T5: 5
- T2 to T5: 21

| id | tier | path |
| --- | --- | --- |
| cli:cli-switch/Imageset texture rebuild | T0/T5 | candidate: cli |
| file:file-type/.imageset file format | T0/T3 | candidate: file-format |
| plugin:plugin/Image Set Generator plugin | T0/T5 | candidate: file-format, plugin-run |
| schema:property/Import Settings: tags | T0/T2 | candidate: file-format, net-api-handler |
| withheld (D4): 49 chars, sha256 171cf73b431defc5 | T2/T5 | candidate: gui-automation |
| ui:ResourceManager.Imageset/control/#addFromFilesButton | T2/T5 | candidate: gui-automation |
| withheld (D4): 51 chars, sha256 3917c0d0457c4c26 | T2/T5 | candidate: gui-automation |
| withheld (D4): 51 chars, sha256 f2ba171d56004a88 | T2/T5 | candidate: gui-automation |
| ui:ResourceManager.Imageset/control/#addTextureButton | T2/T5 | candidate: gui-automation |
| ui:ResourceManager.Imageset/control/#groupCombo | T2/T5 | candidate: gui-automation |
| ui:ResourceManager.Imageset/control/#hTileCheckBox | T2/T5 | candidate: gui-automation |
| ui:ResourceManager.Imageset/control/#imageNameEdit | T2/T5 | candidate: gui-automation |
| withheld (D4): 46 chars, sha256 60f956fb7e3befba | T2/T5 | candidate: gui-automation |
| ui:ResourceManager.Imageset/control/#vTileCheckBox | T2/T5 | candidate: gui-automation |
| ui:ResourceManager.Imageset/control/@QPushButton.1 | T2/T5 | candidate: gui-automation |
| ui:ResourceManager.Imageset/control/@QTreeWidget.1 | T2/T5 | candidate: gui-automation |
| ui:ResourceManager.Imageset/control/@QTreeWidget.1/@TreeItem.1 | T2/T5 | candidate: gui-automation |
| ui:ResourceManager.Imageset/control/@QTreeWidget.1/UI%2FTextures%2FIcons%2Ficons_keyboard_32_atlas.edds | T2/T5 | candidate: gui-automation |
| ui:ResourceManager.Imageset/control/ImageSet Tab/Remove | T1/T5 | candidate: gui-automation |
| ui:ResourceManager.Imageset/control/Quad Properties/Position and Dimensions | T1/T5 | candidate: gui-automation |
| ui:ResourceManager.Imageset/control/Resource Variants | T2/T5 | candidate: gui-automation |
| ui:ResourceManager.Imageset/menu-item/ImageSet/Add 3x3 | T2/T5 | candidate: execute-action, gui-automation |
| ui:ResourceManager.Imageset/menu-item/ImageSet/Add Group | T2/T5 | candidate: execute-action, gui-automation |
| ui:ResourceManager.Imageset/menu-item/ImageSet/Add Image | T2/T5 | candidate: execute-action, gui-automation |
| withheld (D4): 45 chars, sha256 05a4253134e83ad2 | T1/T3 | candidate: gui-automation |
| ui:ResourceManager.Imageset/panel/@QTabBar.1 | T1/T3 | candidate: gui-automation |
| ui:ResourceManager.Imageset/panel/@QTabBar.2 | T1/T3 | candidate: gui-automation |
| ui:ResourceManager.Imageset/panel/Details | T1/T3 | candidate: gui-automation |
| ui:ResourceManager.Imageset/panel/ImageSet | T1/T3 | candidate: gui-automation |
| ui:ResourceManager.Imageset/panel/Quad Properties | T1/T3 | candidate: gui-automation |
| ui:ResourceManager.Imageset/panel/Quads List | T1/T3 | candidate: gui-automation |
| ui:ResourceManager.Imageset/panel/Quads tab: list by group | T0/T3 | candidate: file-format |
| ui:ResourceManager.Imageset/tab/#DockingTabBar | T1/T3 | candidate: gui-automation |
| ui:ResourceManager.Imageset/tab/@QTabBar.1/ImageSet | T1/T3 | candidate: gui-automation |
| ui:ResourceManager.Imageset/tab/@QTabBar.1/Quads | T1/T3 | candidate: gui-automation |
| ui:ResourceManager.Imageset/tab/@QTabBar.2/Details | T1/T3 | candidate: gui-automation |
| ui:ResourceManager.Imageset/tab/@QTabBar.2/Import Settings | T1/T3 | candidate: gui-automation |
| ui:ResourceManager.Imageset/tab/Details/Details | T1/T3 | candidate: gui-automation |
| ui:ResourceManager.Imageset/tab/Details/Import Settings | T1/T3 | candidate: gui-automation |
| ui:ResourceManager.Imageset/tab/ImageSet/ImageSet | T1/T3 | candidate: gui-automation |
| ui:ResourceManager.Imageset/tab/ImageSet/Quads | T1/T3 | candidate: gui-automation |
| ui:ResourceManager.Imageset/tab/ImageSetEditorDetails.tabWidget.qt_tabwidget_tabbar/Quads | T1/T3 | candidate: gui-automation |
| ui:ResourceManager.Imageset/tab/qt_tabwidget_tabbar/Import Settings | T1/T3 | candidate: gui-automation |
| ui:ResourceManager.Imageset/toolbar-button/@QToolBar.1/Reload Image | T2/T5 | candidate: execute-action, gui-automation |
| ui:ResourceManager.Imageset/toolbar-button/@QToolBar.1/Reset View | T2/T5 | candidate: execute-action, gui-automation |
| ui:ResourceManager.Imageset/toolbar-button/@QToolBar.1/Reset Zoom | T2/T5 | candidate: execute-action, gui-automation |
| ui:ResourceManager.Imageset/toolbar-button/Quads Buttons/Add | T1/T5 | candidate: execute-action, gui-automation |
| ui:ResourceManager.Imageset/toolbar-button/Quads Buttons/Add 3×3 | T1/T5 | candidate: execute-action, gui-automation |
| ui:ResourceManager.Imageset/toolbar-button/Quads Buttons/Add Group | T1/T5 | candidate: execute-action, gui-automation |
| ui:ResourceManager.Imageset/toolbar-button/Quads Buttons/Delete | T1/T2 | candidate: execute-action, gui-automation |
| ui:ResourceManager.Imageset/toolbar-button/Quads: Add | T0/T5 | candidate: file-format, gui-automation |
| ui:ResourceManager.Imageset/toolbar-button/Quads: Add 3x3 | T0/T5 | candidate: file-format, gui-automation |
| ui:ResourceManager.Imageset/toolbar-button/Quads: Add Group | T0/T5 | candidate: file-format, gui-automation |
| ui:ResourceManager.Imageset/toolbar-button/Quads: Delete | T0/T5 | candidate: file-format, gui-automation |
| ui:ResourceManager.Imageset/toolbar/Quads Buttons | T1/T3 | candidate: gui-automation |
| ui:ResourceManager.Imageset/window/Open imageset | T1/T3 | candidate: net-api-handler |

## Dispositions (22)

| id | kind | why | evidence |
| --- | --- | --- | --- |
| file:file-type/.imageset file format | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| plugin:plugin/Image Set Generator plugin | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| withheld (D4): 54 chars, sha256 fc5b5415243cc003 | excluded-policy | Deny-list floor: the row's own label "withheld (D4): 6 chars, sha256 e2d0a54968ead24e" (E05 1.9.0.42, form text read from withheld (D4): 21 chars, sha256 e3d850910c27ce42 retranslate) equals the label "withheld (D4): 6 chars, sha256 e2d0a54968ead24e" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented read-only and never committed by a tool. Same disposition as ui:ResourceManager.Layout/menu-item/Preview/Delete (EV-F4R4-SUBEDITORS-004); owner signed the excluded-policy class, DEC-123 R3 and item 8 (EV-APPLY-001). | EV-APPLY-001 |
| ui:ResourceManager.Imageset/menu-item/ImageSet/Delete Image | excluded-policy | Deny-list floor: the row's own label "Delete Image" equals the label "Delete Image" on policy deny_lists.local_destructive_confirmation_required.labels, the deny list the owner signed as proposed (DEC-123 R2; docs/v2/inbox/phase7/deny-list-proposal.md section 5); risk destructive by that floor (build-ledger.ts denyFloor), so the row is documented and walked read-only, never committed by a tool; owner signed the excluded-policy class, DEC-123 R3 | EV-DEC123-003 |
| ui:ResourceManager.Imageset/panel/@QTabBar.1 | duplicate-of | id churn: the 1.9.0.42 rewalk (EV-W8-rewalk-025-028) re-keyed this panel; ui:ResourceManager.Imageset/panel/#ImageSetEditorDetails.tabWidget.qt_tabwidget_tabbar has the same locator automationId and label and an L01/L03 1.9.0.42 source; this row's live sources stop at 1.9.0.37 | EV-F4R3SUB-001 |
| ui:ResourceManager.Imageset/panel/@QTabBar.2 | duplicate-of | id churn: the 1.9.0.42 rewalk (EV-W8-rewalk-025-028) re-keyed this panel; ui:ResourceManager.Imageset/panel/#qt_tabwidget_tabbar has the same locator automationId and label and an L01/L03 1.9.0.42 source; this row's live sources stop at 1.9.0.37 | EV-F4R3SUB-001 |
| ui:ResourceManager.Imageset/panel/Details | duplicate-of | id churn: the 1.9.0.42 rewalk (EV-W8-rewalk-025-028) re-keyed this panel; ui:ResourceManager.Imageset/panel/#qt_tabwidget_tabbar has the same locator automationId and label and an L01/L03 1.9.0.42 source; this row's live sources stop at 1.9.0.37 | EV-F4R3SUB-001 |
| ui:ResourceManager.Imageset/panel/ImageSet | duplicate-of | id churn: the 1.9.0.42 rewalk (EV-W8-rewalk-025-028) re-keyed this panel; ui:ResourceManager.Imageset/panel/#ImageSetEditorDetails.tabWidget.qt_tabwidget_tabbar has the same locator automationId and label and an L01/L03 1.9.0.42 source; this row's live sources stop at 1.9.0.37 | EV-F4R3SUB-001 |
| ui:ResourceManager.Imageset/panel/Quads List | subsumed-by | wiki Quads tab "Quads List" ("List the images, by group") is ImageSetEditorDetails QTreeWidget withheld (D4): 9 chars, sha256 9877f6a224ba1fed (E05 1.9.0.42); panel vs control | EV-F4R3SUB-001 |
| ui:ResourceManager.Imageset/panel/Quads tab: list by group | subsumed-by | recon_resolution duplicate-of ui:ResourceManager.Imageset/panel/Quads List (EV-F4D7-003); that row is subsumed-by withheld (D4): 46 chars, sha256 60f956fb7e3befba, so this row is subsumed-by the chain end | EV-LB-001 |
| ui:ResourceManager.Imageset/tab/@QTabBar.1/ImageSet | duplicate-of | id churn: the 1.9.0.42 rewalk (EV-W8-rewalk-025-028) re-keyed this tab; ui:ResourceManager.Imageset/tab/ImageSetEditorDetails.tabWidget.qt_tabwidget_tabbar/ImageSet has the same locator automationId and label and an L01/L03 1.9.0.42 source; this row's live sources stop at 1.9.0.37 | EV-F4R3SUB-001 |
| ui:ResourceManager.Imageset/tab/@QTabBar.1/Quads | duplicate-of | id churn: the 1.9.0.42 rewalk (EV-W8-rewalk-025-028) re-keyed this tab; ui:ResourceManager.Imageset/tab/ImageSetEditorDetails.tabWidget.qt_tabwidget_tabbar/Quads has the same locator automationId and label and an L01/L03 1.9.0.42 source; this row's live sources stop at 1.9.0.37 | EV-F4R3SUB-001 |
| ui:ResourceManager.Imageset/tab/@QTabBar.2/Details | duplicate-of | id churn: the 1.9.0.42 rewalk (EV-W8-rewalk-025-028) re-keyed this tab; ui:ResourceManager.Imageset/tab/qt_tabwidget_tabbar/Details has the same locator automationId and label and an L01/L03 1.9.0.42 source; this row's live sources stop at 1.9.0.37 | EV-F4R3SUB-001 |
| ui:ResourceManager.Imageset/tab/@QTabBar.2/Import Settings | duplicate-of | id churn: the 1.9.0.42 rewalk (EV-W8-rewalk-025-028) re-keyed this tab; ui:ResourceManager.Imageset/tab/qt_tabwidget_tabbar/Import Settings has the same locator automationId and label and an L01/L03 1.9.0.42 source; this row's live sources stop at 1.9.0.37 | EV-F4R3SUB-001 |
| ui:ResourceManager.Imageset/tab/Details/Details | duplicate-of | id churn: the 1.9.0.42 rewalk (EV-W8-rewalk-025-028) re-keyed this tab; ui:ResourceManager.Imageset/tab/qt_tabwidget_tabbar/Details has the same locator automationId and label and an L01/L03 1.9.0.42 source; this row's live sources stop at 1.9.0.37 | EV-F4R3SUB-001 |
| ui:ResourceManager.Imageset/tab/Details/Import Settings | duplicate-of | id churn: the 1.9.0.42 rewalk (EV-W8-rewalk-025-028) re-keyed this tab; ui:ResourceManager.Imageset/tab/qt_tabwidget_tabbar/Import Settings has the same locator automationId and label and an L01/L03 1.9.0.42 source; this row's live sources stop at 1.9.0.37 | EV-F4R3SUB-001 |
| ui:ResourceManager.Imageset/tab/ImageSet/ImageSet | duplicate-of | id churn: the 1.9.0.42 rewalk (EV-W8-rewalk-025-028) re-keyed this tab; ui:ResourceManager.Imageset/tab/ImageSetEditorDetails.tabWidget.qt_tabwidget_tabbar/ImageSet has the same locator automationId and label and an L01/L03 1.9.0.42 source; this row's live sources stop at 1.9.0.37 | EV-F4R3SUB-001 |
| ui:ResourceManager.Imageset/tab/ImageSet/Quads | duplicate-of | id churn: the 1.9.0.42 rewalk (EV-W8-rewalk-025-028) re-keyed this tab; ui:ResourceManager.Imageset/tab/ImageSetEditorDetails.tabWidget.qt_tabwidget_tabbar/Quads has the same locator automationId and label and an L01/L03 1.9.0.42 source; this row's live sources stop at 1.9.0.37 | EV-F4R3SUB-001 |
| ui:ResourceManager.Imageset/toolbar-button/Quads Buttons/Add | subsumed-by | wiki Quads toolbar "Add" (an image) is ImageSetEditorDetails QPushButton withheld (D4): 14 chars, sha256 f423333272ec42ff (E05 1.9.0.42): the form's other add buttons, addTextureButton and addFromFilesButton, are the ImageSet tab "Add"/"From files" (aliased, EV-F4D3-001), and add3x3/addGroup are the other two Quads buttons; cross kind | EV-F4R3SUB-001 |
| ui:ResourceManager.Imageset/toolbar-button/Quads Buttons/Add 3×3 | subsumed-by | wiki Quads toolbar "Add 3×3" is the exe form ImageSetEditorDetails QPushButton withheld (D4): 12 chars, sha256 83110f40da7add1e (E05 1.9.0.42); toolbar-button vs control, so subsumed-by, not an alias | EV-F4R3SUB-001 |
| ui:ResourceManager.Imageset/toolbar-button/Quads Buttons/Add Group | subsumed-by | wiki Quads toolbar "Add Group" is ImageSetEditorDetails QPushButton withheld (D4): 14 chars, sha256 12ca753bdb8b634e (E05 1.9.0.42); cross kind | EV-F4R3SUB-001 |
| ui:ResourceManager.Imageset/toolbar-button/Quads Buttons/Delete | excluded-policy | DEC-056 ruling 15: risk destructive (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
