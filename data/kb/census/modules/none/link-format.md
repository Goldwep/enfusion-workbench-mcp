# Census: no module, kind link-format

14 rows (0 aggregate excluded).

## What it is

Module none: link 14. Seen in builds 1.8.0.13 to 1.9.0.42.

## By dimension and tier

| dim | T0 | T1 | T2 | T3 | T4 | T5 | total |
| --- | --- | --- | --- | --- | --- | --- | --- |
| link | 4 | 1 | 9 | 0 | 0 | 0 | 14 |

## By kind

- link-format: 14

## By risk

- safe: 14

## Rows by kind

### link-format (14)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| link:Editor-only-links | T0/T5 | candidate: cli, net-api-handler | [wb_link.build](../../tools/wb_link.md) read, [wb_link.open](../../tools/wb_link.md) drive, [wb_link.parse](../../tools/wb_link.md) read |
| link:Resource-Manager-link | T0/T5 | candidate: cli | [wb_link.build](../../tools/wb_link.md) read, [wb_link.open](../../tools/wb_link.md) drive, [wb_link.parse](../../tools/wb_link.md) read |
| link:Script-Editor-link | T0/T5 | candidate: cli | [wb_link.build](../../tools/wb_link.md) read, [wb_link.open](../../tools/wb_link.md) drive, [wb_link.parse](../../tools/wb_link.md) read |
| link:World-Editor-link | T0/T5 | candidate: cli | [wb_link.build](../../tools/wb_link.md) read, [wb_link.fromView](../../tools/wb_link.md) read, [wb_link.open](../../tools/wb_link.md) drive, [wb_link.parse](../../tools/wb_link.md) read |
| link:enfusion:// | T1/T5 | candidate: cli | [wb_link.build](../../tools/wb_link.md) read, [wb_link.open](../../tools/wb_link.md) drive, [wb_link.parse](../../tools/wb_link.md) read |
| link:https://community.bistudio.com/wiki/ | T2/T5 | candidate: file-format | none |
| link:https://community.bistudio.com/wiki/Category:Arma_Reforger/Modding | T2/T5 | candidate: file-format | none |
| link:https://discord.com/invite/arma | T2/T5 | candidate: file-format | none |
| link:https://discord.com/invite/bohemiainteractive | T2/T5 | candidate: file-format | none |
| link:https://enfusionengine.com/api/redirect?to= | T2/T5 | candidate: cli | [wb_link.build](../../tools/wb_link.md) read, [wb_link.parse](../../tools/wb_link.md) read |
| link:https://forums.bohemia.net/ | T2/T5 | candidate: file-format | none |
| link:https://forums.bohemia.net/forums/forum/411-arma-reforger-editing/ | T2/T5 | candidate: file-format | none |
| link:https://reforger.armaplatform.com/ | T2/T5 | candidate: file-format | none |
| link:https://www.bohemia.net/ | T2/T5 | candidate: file-format | none |

## Below target (14)

- T0 to T5: 4
- T1 to T5: 1
- T2 to T5: 9

| id | tier | path |
| --- | --- | --- |
| link:Editor-only-links | T0/T5 | candidate: cli, net-api-handler |
| link:Resource-Manager-link | T0/T5 | candidate: cli |
| link:Script-Editor-link | T0/T5 | candidate: cli |
| link:World-Editor-link | T0/T5 | candidate: cli |
| link:enfusion:// | T1/T5 | candidate: cli |
| link:https://community.bistudio.com/wiki/ | T2/T5 | candidate: file-format |
| link:https://community.bistudio.com/wiki/Category:Arma_Reforger/Modding | T2/T5 | candidate: file-format |
| link:https://discord.com/invite/arma | T2/T5 | candidate: file-format |
| link:https://discord.com/invite/bohemiainteractive | T2/T5 | candidate: file-format |
| link:https://enfusionengine.com/api/redirect?to= | T2/T5 | candidate: cli |
| link:https://forums.bohemia.net/ | T2/T5 | candidate: file-format |
| link:https://forums.bohemia.net/forums/forum/411-arma-reforger-editing/ | T2/T5 | candidate: file-format |
| link:https://reforger.armaplatform.com/ | T2/T5 | candidate: file-format |
| link:https://www.bohemia.net/ | T2/T5 | candidate: file-format |

## Dispositions (3)

| id | kind | why | evidence |
| --- | --- | --- | --- |
| link:Resource-Manager-link | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| link:Script-Editor-link | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
| link:World-Editor-link | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-s001-003 | EV-LB-001 |
