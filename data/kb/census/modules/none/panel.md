# Census: no module, kind panel

2 rows (0 aggregate excluded).

## What it is

Module none: ui 2. Seen in builds 1.8.0.13 to 1.9.0.42.

Surfaces:

- panel Welcome screen (Resource Manager first tab) (ui:none/panel/Welcome screen (Resource Manager first tab)): Logo link, link list, quick launch buttons, news items; content from Configs/Workbench/welcomeScreen.conf (overridable per project: Welcome Screen Config)
- panel WelcomeScreen (ui:none/panel/WelcomeScreen)

## By dimension and tier

| dim | T0 | T1 | T2 | T3 | T4 | T5 | total |
| --- | --- | --- | --- | --- | --- | --- | --- |
| ui | 2 | 0 | 0 | 0 | 0 | 0 | 2 |

## By kind

- panel: 2

## By risk

- safe: 2

## Rows by kind

### panel (2)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| ui:none/panel/Welcome screen (Resource Manager first tab) | T0/T3 | candidate: file-format | none |
| ui:none/panel/WelcomeScreen | T0/T3 | candidate: file-format | none |

## Below target (2)

- T0 to T3: 2

| id | tier | path |
| --- | --- | --- |
| ui:none/panel/Welcome screen (Resource Manager first tab) | T0/T3 | candidate: file-format |
| ui:none/panel/WelcomeScreen | T0/T3 | candidate: file-format |

## Dispositions (1)

| id | kind | why | evidence |
| --- | --- | --- | --- |
| ui:none/panel/Welcome screen (Resource Manager first tab) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
