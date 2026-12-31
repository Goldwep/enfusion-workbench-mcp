# Census: no module, kind module

11 rows (0 aggregate excluded).

## What it is

Module none: ui 11. Seen in builds 1.8.0.13 to 1.8.0.13.

Surfaces:

- module Module: Animation Editor (AnimEditor) (ui:none/module/Module: Animation Editor (AnimEditor)): Animation workspace/graph/set editing and live debug
- module Module: Audio Editor (ui:none/module/Module: Audio Editor): Audio project (.acp) node graph, signals, simulation panels
- module Module: Behavior Editor (ui:none/module/Module: Behavior Editor): AI behaviour tree (.bt) editing and debugging
- module Module: Dialogue Editor (ui:none/module/Module: Dialogue Editor): Dialogue graph editing: Import FDX, Export GraphML, Validate current, Start/Stop Preview, Step Preview, Group/Ungroup, node presets
- module Module: Navmesh Generator (NavmeshGeneratorMain) (ui:none/module/Module: Navmesh Generator (NavmeshGeneratorMain)): Navmesh generation client: Load Project, Connect/Disconnect, Generate, Stop Generation, Save/Save as
- module Module: Particle Editor (ui:none/module/Module: Particle Editor): Particle effect (.ptc) authoring with emitter list, timeline, preview
- module Module: Procedural Animation Editor (ProcAnimEditor) (ui:none/module/Module: Procedural Animation Editor (ProcAnimEditor)): Procedural animation node graph (.pap/.siga)
- module Module: Resource Manager (ui:none/module/Module: Resource Manager): Asset browser/importer; hosts sub-editors, Options, build/pack/publish, Editors menu
- module Module: Script Editor (ui:none/module/Module: Script Editor): Enforce script IDE: edit, validate, debug, find
- module Module: String Editor (LocalizationEditor) (ui:none/module/Module: String Editor (LocalizationEditor)): String table (.st) editing, import/export, runtime table build
- module Module: World Editor (ui:none/module/Module: World Editor): World/prefab editing, play mode, terrain, tools

## By dimension and tier

| dim | T0 | T1 | T2 | T3 | T4 | T5 | total |
| --- | --- | --- | --- | --- | --- | --- | --- |
| ui | 0 | 11 | 0 | 0 | 0 | 0 | 11 |

## By kind

- module: 11

## By risk

- safe: 11

## Rows by kind

### module (11)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:none/module/Module: Animation Editor (AnimEditor) | T1/T5 | candidate: execute-action, file-format, gui-automation | none |
| ui:none/module/Module: Audio Editor | T1/T5 | candidate: execute-action, file-format, gui-automation | none |
| ui:none/module/Module: Behavior Editor | T1/T5 | candidate: execute-action, file-format, gui-automation | none |
| ui:none/module/Module: Dialogue Editor | T1/T5 | candidate: execute-action, gui-automation | none |
| ui:none/module/Module: Navmesh Generator (NavmeshGeneratorMain) | T1/T5 | candidate: cli, execute-action | none |
| ui:none/module/Module: Particle Editor | T1/T5 | candidate: execute-action, file-format, gui-automation | none |
| ui:none/module/Module: Procedural Animation Editor (ProcAnimEditor) | T1/T5 | candidate: execute-action, file-format, gui-automation | none |
| ui:none/module/Module: Resource Manager | T1/T5 | candidate: builtin-net-handler, cli, execute-action, net-api-handler | none |
| ui:none/module/Module: Script Editor | T1/T5 | candidate: builtin-net-handler, cli, execute-action, net-api-handler | none |
| ui:none/module/Module: String Editor (LocalizationEditor) | T1/T5 | candidate: cli, execute-action, net-api-handler | none |
| ui:none/module/Module: World Editor | T1/T5 | candidate: cli, execute-action, net-api-handler | none |

## Below target (11)

- T1 to T5: 11

| id | tier | path |
| --- | --- | --- |
| ui:none/module/Module: Animation Editor (AnimEditor) | T1/T5 | candidate: execute-action, file-format, gui-automation |
| ui:none/module/Module: Audio Editor | T1/T5 | candidate: execute-action, file-format, gui-automation |
| ui:none/module/Module: Behavior Editor | T1/T5 | candidate: execute-action, file-format, gui-automation |
| ui:none/module/Module: Dialogue Editor | T1/T5 | candidate: execute-action, gui-automation |
| ui:none/module/Module: Navmesh Generator (NavmeshGeneratorMain) | T1/T5 | candidate: cli, execute-action |
| ui:none/module/Module: Particle Editor | T1/T5 | candidate: execute-action, file-format, gui-automation |
| ui:none/module/Module: Procedural Animation Editor (ProcAnimEditor) | T1/T5 | candidate: execute-action, file-format, gui-automation |
| ui:none/module/Module: Resource Manager | T1/T5 | candidate: builtin-net-handler, cli, execute-action, net-api-handler |
| ui:none/module/Module: Script Editor | T1/T5 | candidate: builtin-net-handler, cli, execute-action, net-api-handler |
| ui:none/module/Module: String Editor (LocalizationEditor) | T1/T5 | candidate: cli, execute-action, net-api-handler |
| ui:none/module/Module: World Editor | T1/T5 | candidate: cli, execute-action, net-api-handler |

## Dispositions (11)

| id | kind | why | evidence |
| --- | --- | --- | --- |
| ui:none/module/Module: Animation Editor (AnimEditor) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-003 | EV-LB-001 |
| ui:none/module/Module: Audio Editor | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-003 | EV-LB-001 |
| ui:none/module/Module: Behavior Editor | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-003 | EV-LB-001 |
| ui:none/module/Module: Dialogue Editor | blocked | duplicate of withheld (D4): 39 chars, sha256 8f4c4bd2e91c2313, now blocked:P-E01-gui-census-feasibility-L665 (DEC-120 item 3, module not open on 1.9.0.42) | EV-F4-L2-036 |
| ui:none/module/Module: Navmesh Generator (NavmeshGeneratorMain) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-003 | EV-LB-001 |
| ui:none/module/Module: Particle Editor | blocked | duplicate of ui:ParticleEditor/module/ParticleEditor, now blocked:P-F4-R6-particleeditor (DEC-120 item 2, R6 default) | EV-F4-L2-038 |
| ui:none/module/Module: Procedural Animation Editor (ProcAnimEditor) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-003 | EV-LB-001 |
| ui:none/module/Module: Resource Manager | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-003 | EV-LB-001 |
| ui:none/module/Module: Script Editor | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-003 | EV-LB-001 |
| ui:none/module/Module: String Editor (LocalizationEditor) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-003 | EV-LB-001 |
| ui:none/module/Module: World Editor | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-003 | EV-LB-001 |
