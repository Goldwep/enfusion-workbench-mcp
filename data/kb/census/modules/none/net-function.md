# Census: no module, kind net-function

14 rows (0 aggregate excluded).

## What it is

Module none: net 14. Seen in builds 1.8.0.13 to 1.9.0.42.

## By dimension and tier

| dim | T0 | T1 | T2 | T3 | T4 | T5 | total |
| --- | --- | --- | --- | --- | --- | --- | --- |
| net | 7 | 0 | 1 | 6 | 0 | 0 | 14 |

## By kind

- net-function: 14

## By risk

- mutating: 12
- safe: 2

## Rows by kind

### net-function (14)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| net:native/BringModuleWindowToFront | T3/T5 | candidate: builtin-net-handler | [wb_module.front](../../tools/wb_module.md) drive |
| net:native/EvaluateScript | T2/T5 | candidate: builtin-net-handler | none |
| net:native/IsWorkbenchRunning | T3/T5 | candidate: builtin-net-handler | [wb_diagnose.run](../../tools/wb_diagnose.md) read, [wb_scripts.reload](../../tools/wb_scripts.md) read, [wb_scripts.status](../../tools/wb_scripts.md) read, [wb_scripts.validate](../../tools/wb_scripts.md) read, [wb_validate_scripts.run](../../tools/wb_validate_scripts.md) read |
| net:native/IsWorldEditorRunning | T3/T5 | candidate: builtin-net-handler | [wb_scripts.status](../../tools/wb_scripts.md) read |
| net:native/OpenResource | T3/T5 | candidate: builtin-net-handler | [wb_module.open](../../tools/wb_module.md) drive |
| net:native/ReloadScripts | T3/T5 | candidate: builtin-net-handler | [wb_scripts.reload](../../tools/wb_scripts.md) read |
| net:native/ValidateScripts | T3/T5 | candidate: builtin-net-handler | [wb_scripts.validate](../../tools/wb_scripts.md) read, [wb_validate_scripts.run](../../tools/wb_validate_scripts.md) read |
| net:net-function/Builtin NET API: BringModuleWindowToFront | T0/T5 | candidate: builtin-net-handler | none |
| net:net-function/Builtin NET API: EvaluateScript | T0/T5 | candidate: builtin-net-handler | none |
| net:net-function/Builtin NET API: IsWorkbenchRunning | T0/T5 | candidate: builtin-net-handler | none |
| net:net-function/Builtin NET API: IsWorldEditorRunning | T0/T5 | candidate: builtin-net-handler | none |
| net:net-function/Builtin NET API: OpenResource | T0/T5 | candidate: builtin-net-handler | none |
| net:net-function/Builtin NET API: ReloadScripts | T0/T5 | candidate: builtin-net-handler | none |
| net:net-function/Builtin NET API: ValidateScripts | T0/T5 | candidate: builtin-net-handler | none |

## Below target (14)

- T0 to T5: 7
- T2 to T5: 1
- T3 to T5: 6

| id | tier | path |
| --- | --- | --- |
| net:native/BringModuleWindowToFront | T3/T5 | candidate: builtin-net-handler |
| net:native/EvaluateScript | T2/T5 | candidate: builtin-net-handler |
| net:native/IsWorkbenchRunning | T3/T5 | candidate: builtin-net-handler |
| net:native/IsWorldEditorRunning | T3/T5 | candidate: builtin-net-handler |
| net:native/OpenResource | T3/T5 | candidate: builtin-net-handler |
| net:native/ReloadScripts | T3/T5 | candidate: builtin-net-handler |
| net:native/ValidateScripts | T3/T5 | candidate: builtin-net-handler |
| net:net-function/Builtin NET API: BringModuleWindowToFront | T0/T5 | candidate: builtin-net-handler |
| net:net-function/Builtin NET API: EvaluateScript | T0/T5 | candidate: builtin-net-handler |
| net:net-function/Builtin NET API: IsWorkbenchRunning | T0/T5 | candidate: builtin-net-handler |
| net:net-function/Builtin NET API: IsWorldEditorRunning | T0/T5 | candidate: builtin-net-handler |
| net:net-function/Builtin NET API: OpenResource | T0/T5 | candidate: builtin-net-handler |
| net:net-function/Builtin NET API: ReloadScripts | T0/T5 | candidate: builtin-net-handler |
| net:net-function/Builtin NET API: ValidateScripts | T0/T5 | candidate: builtin-net-handler |

## Dispositions (7)

| id | kind | why | evidence |
| --- | --- | --- | --- |
| net:net-function/Builtin NET API: BringModuleWindowToFront | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| net:net-function/Builtin NET API: EvaluateScript | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| net:net-function/Builtin NET API: IsWorkbenchRunning | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| net:net-function/Builtin NET API: IsWorldEditorRunning | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| net:net-function/Builtin NET API: OpenResource | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| net:net-function/Builtin NET API: ReloadScripts | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| net:net-function/Builtin NET API: ValidateScripts | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
