# Census: no module, kind cli-switch

214 rows (9 aggregate excluded).

## What it is

Module none: cli 214. Seen in builds 1.8.0.13 to 1.9.0.42.

## By dimension and tier

| dim | T0 | T1 | T2 | T3 | T4 | T5 | total |
| --- | --- | --- | --- | --- | --- | --- | --- |
| cli | 43 | 44 | 122 | 5 | 0 | 0 | 214 |

## By kind

- cli-switch: 214

## By risk

- credential: 4
- destructive: 2
- external: 1
- mutating: 207

## Rows by kind

### cli-switch (214)

| id | tier | path | tool actions |
| --- | --- | --- | --- |
| cli:-a2sipaddress | T2/T5 | candidate: cli | none |
| cli:-a2sport | T2/T5 | candidate: cli | none |
| cli:-activeailimit | T2/T5 | candidate: cli | none |
| cli:-addondownloaddir | T2/T5 | candidate: cli | none |
| cli:-addons | T1/T5 | candidate: cli | none |
| cli:-addonsdir | T2/T5 | candidate: cli | none |
| cli:-addonsdownloadpool | T2/T5 | candidate: cli | none |
| cli:-addonsrepair | T1/T5 | candidate: cli | none |
| cli:-addonsverify | T1/T5 | candidate: cli | none |
| cli:-addontempdir | T2/T5 | candidate: cli | none |
| withheld (D4): 9 chars, sha256 ee609948380dded7 | T2/T5 | candidate: cli | none |
| withheld (D4): 18 chars, sha256 6c07b67f6a26e80e | T2/T2 | candidate: cli | none |
| cli:-agones | T2/T5 | candidate: cli | none |
| cli:-agonesalwaysallocated | T2/T5 | candidate: cli | none |
| cli:-ailimit | T1/T5 | candidate: cli | none |
| cli:-aipartialsim | T2/T5 | candidate: cli | none |
| withheld (D4): 20 chars, sha256 6bc9d8ba133d0688 | T2/T5 | candidate: cli | none |
| withheld (D4): 17 chars, sha256 0f57f69d5c43e293 | T2/T5 | candidate: cli | none |
| cli:-animdebugger | T1/T5 | candidate: cli | none |
| cli:-autodeployfaction | T1/T5 | candidate: cli | none |
| cli:-autodeployloadout | T1/T5 | candidate: cli | none |
| cli:-autoreload | T1/T5 | candidate: cli | none |
| cli:-autoshutdown | T1/T5 | candidate: cli | none |
| cli:-autotest | T1/T5 | candidate: cli | none |
| cli:-backenddisablestorage | T2/T5 | candidate: cli | none |
| withheld (D4): 14 chars, sha256 b39011b9a9a083c2 | T2/T5 | candidate: cli | none |
| withheld (D4): 15 chars, sha256 a07e1d4251fe4176 | T2/T5 | candidate: cli | none |
| cli:-backendfreshsession | T2/T5 | candidate: cli | none |
| cli:-backendlocalstorage | T2/T5 | candidate: cli | none |
| withheld (D4): 14 chars, sha256 05cdc942a20da39a | T2/T5 | candidate: cli | none |
| cli:-bindip | T2/T5 | candidate: cli | none |
| cli:-bindport | T2/T5 | candidate: cli | none |
| cli:-cfg | T2/T5 | candidate: cli | none |
| withheld (D4): 11 chars, sha256 fd6628cb047d4f17 | T2/T5 | candidate: cli | none |
| cli:-checkinstance | T2/T5 | candidate: cli | none |
| cli:-clearsettings | T2/T2 | candidate: cli | none |
| cli:-client | T1/T5 | candidate: cli | none |
| cli:-config | T2/T5 | candidate: cli | [server_launch.run](../../tools/server_launch.md) drive |
| cli:-configuration | T1/T5 | candidate: cli | none |
| withheld (D4): 13 chars, sha256 67d93db4b628959e | T2/T5 | candidate: cli | none |

174 more: wb_census find with module=none kind=cli-switch.

## Below target (210)

- T0 to T2: 3
- T0 to T5: 40
- T1 to T5: 44
- T2 to T5: 119
- T3 to T5: 4

| id | tier | path |
| --- | --- | --- |
| cli:-a2sipaddress | T2/T5 | candidate: cli |
| cli:-a2sport | T2/T5 | candidate: cli |
| cli:-activeailimit | T2/T5 | candidate: cli |
| cli:-addondownloaddir | T2/T5 | candidate: cli |
| cli:-addons | T1/T5 | candidate: cli |
| cli:-addonsdir | T2/T5 | candidate: cli |
| cli:-addonsdownloadpool | T2/T5 | candidate: cli |
| cli:-addonsrepair | T1/T5 | candidate: cli |
| cli:-addonsverify | T1/T5 | candidate: cli |
| cli:-addontempdir | T2/T5 | candidate: cli |
| withheld (D4): 9 chars, sha256 ee609948380dded7 | T2/T5 | candidate: cli |
| cli:-agones | T2/T5 | candidate: cli |
| cli:-agonesalwaysallocated | T2/T5 | candidate: cli |
| cli:-ailimit | T1/T5 | candidate: cli |
| cli:-aipartialsim | T2/T5 | candidate: cli |
| withheld (D4): 20 chars, sha256 6bc9d8ba133d0688 | T2/T5 | candidate: cli |
| withheld (D4): 17 chars, sha256 0f57f69d5c43e293 | T2/T5 | candidate: cli |
| cli:-animdebugger | T1/T5 | candidate: cli |
| cli:-autodeployfaction | T1/T5 | candidate: cli |
| cli:-autodeployloadout | T1/T5 | candidate: cli |
| cli:-autoreload | T1/T5 | candidate: cli |
| cli:-autoshutdown | T1/T5 | candidate: cli |
| cli:-autotest | T1/T5 | candidate: cli |
| cli:-backenddisablestorage | T2/T5 | candidate: cli |
| withheld (D4): 14 chars, sha256 b39011b9a9a083c2 | T2/T5 | candidate: cli |
| withheld (D4): 15 chars, sha256 a07e1d4251fe4176 | T2/T5 | candidate: cli |
| cli:-backendfreshsession | T2/T5 | candidate: cli |
| cli:-backendlocalstorage | T2/T5 | candidate: cli |
| withheld (D4): 14 chars, sha256 05cdc942a20da39a | T2/T5 | candidate: cli |
| cli:-bindip | T2/T5 | candidate: cli |
| cli:-bindport | T2/T5 | candidate: cli |
| cli:-cfg | T2/T5 | candidate: cli |
| withheld (D4): 11 chars, sha256 fd6628cb047d4f17 | T2/T5 | candidate: cli |
| cli:-checkinstance | T2/T5 | candidate: cli |
| cli:-client | T1/T5 | candidate: cli |
| cli:-config | T2/T5 | candidate: cli |
| cli:-configuration | T1/T5 | candidate: cli |
| withheld (D4): 13 chars, sha256 67d93db4b628959e | T2/T5 | candidate: cli |
| cli:-createdb | T2/T5 | candidate: cli |
| cli:-debugger | T1/T5 | candidate: cli |
| cli:-debuggerport | T1/T5 | candidate: cli |
| cli:-diagmenu | T2/T5 | candidate: cli |
| cli:-disableai | T2/T5 | candidate: cli |
| withheld (D4): 18 chars, sha256 0f1410955da47e66 | T2/T5 | candidate: cli |
| withheld (D4): 22 chars, sha256 dfc44797fb6499b4 | T2/T5 | candidate: cli |
| cli:-disablecrashreport | T2/T5 | candidate: cli |
| cli:-disablecrashreporter | T1/T5 | candidate: cli |
| withheld (D4): 22 chars, sha256 43b0355945ec46b6 | T2/T5 | candidate: cli |
| withheld (D4): 23 chars, sha256 28256fa52f56580b | T2/T5 | candidate: cli |
| cli:-disablenavmeshstreaming | T2/T5 | candidate: cli |
| cli:-disableshadersbuild | T1/T5 | candidate: cli |
| withheld (D4): 11 chars, sha256 44120ad68585a0b6 | T2/T5 | candidate: cli |
| cli:-enablenightgrain | T1/T5 | candidate: cli |
| cli:-enablewarp | T2/T5 | candidate: cli |
| cli:-exitafterinit | T3/T5 | candidate: cli |
| withheld (D4): 21 chars, sha256 d02ab4755b55c6e7 | T2/T5 | candidate: cli |
| cli:-forcesettings | T3/T5 | candidate: cli |
| cli:-forceupdate | T2/T5 | candidate: cli |
| withheld (D4): 16 chars, sha256 a61b737634e6f531 | T2/T5 | candidate: cli |
| cli:-freezecheck | T2/T5 | candidate: cli |

150 more: wb_census find with module=none.

## Dispositions (74)

| id | kind | why | evidence |
| --- | --- | --- | --- |
| cli:-addons | blocked | blocked:P-W6-09 (Workbench launch switch; wb_launch pass-through, W6) (DEC-087 ruling 3) | EV-P6-BK2-003 |
| cli:-addonsdir | blocked | blocked:P-W6-09 (Workbench launch switch; wb_launch pass-through, W6) (DEC-087 ruling 3) | EV-P6-BK2-003 |
| cli:-addonsrepair | excluded-policy | DEC-125 item 2: no reader in the Workbench or game client image. One string in each image with no code or slot reference; the wiki and Page_CLI say it works on a dedicated server only. Not a Workbench feature (EV-DEC125-002). | EV-DEC125-002 |
| cli:-addonsverify | excluded-policy | DEC-125 item 2: no reader in the Workbench or game client image. One string in each image with no code or slot reference; the wiki and Page_CLI say it works on a dedicated server only. Not a Workbench feature (EV-DEC125-002). | EV-DEC125-002 |
| withheld (D4): 18 chars, sha256 6c07b67f6a26e80e | excluded-policy | DEC-056 ruling 15: risk credential (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion (new E20 row, DEC-124; sign-off owed) | EV-DEC124-003 |
| cli:-ailimit | excluded-policy | DEC-125 item 2: no command-line reader. The Workbench image holds aiLimit only as a server JSON-config key (FUN_141d1d380), declared in the pak's backend/DSConfigSchema.json. The wiki and Page_CLI (Common AI) document a client read that neither image has; documentation-only in this build, not a Workbench feature (EV-DEC125-002). | EV-DEC125-002 |
| cli:-animdebugger | blocked | blocked:P-W8-13 (debugger targets, U40; a debugger attach is an external process) (DEC-087 ruling 3) | EV-P6-BK2-003 |
| cli:-autodeployfaction | not-automatable | game-client switch and no client launcher exists (server_launch runs ArmaReforgerServer.exe); re-point W8 if one lands (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the not-automatable class, DEC-123 R3 | EV-DEC123-004 |
| cli:-autodeployloadout | not-automatable | game-client switch and no client launcher exists (server_launch runs ArmaReforgerServer.exe); re-point W8 if one lands (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the not-automatable class, DEC-123 R3 | EV-DEC123-004 |
| cli:-autotest | not-automatable | game-client switch and no client launcher exists (server_launch runs ArmaReforgerServer.exe); re-point W8 if one lands (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the not-automatable class, DEC-123 R3 | EV-DEC123-004 |
| cli:-checkinstance | blocked | blocked:P-W6-09 (Workbench launch switch; wb_launch pass-through, W6) (DEC-087 ruling 3) | EV-P6-BK2-003 |
| cli:-clearsettings | excluded-policy | DEC-056 ruling 15: risk destructive (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion | EV-P4-exit-002 |
| cli:-client | not-automatable | game-client switch and no client launcher exists (server_launch runs ArmaReforgerServer.exe); re-point W8 if one lands (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the not-automatable class, DEC-123 R3 | EV-DEC123-004 |
| cli:-configuration | not-automatable | game-client switch and no client launcher exists (server_launch runs ArmaReforgerServer.exe); re-point W8 if one lands (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the not-automatable class, DEC-123 R3 | EV-DEC123-004 |
| cli:-debugger | blocked | blocked:P-W8-13 (debugger targets, U40; a debugger attach is an external process) (DEC-087 ruling 3) | EV-P6-BK2-003 |
| cli:-debuggerport | blocked | blocked:P-W8-13 (debugger targets, U40; a debugger attach is an external process) (DEC-087 ruling 3) | EV-P6-BK2-003 |
| cli:-disablecrashreporter | excluded-policy | DEC-125 item 2: no command-line reader. The Workbench image holds disableCrashReporter only as a server JSON-config key (FUN_141d1d380), declared in the pak's backend/DSConfigSchema.json; the CLI switch the engine reads is -disableCrashReport (its own row). Server-only, not a Workbench feature (EV-DEC125-002). | EV-DEC125-002 |
| cli:-disableshadersbuild | excluded-policy | DEC-125 item 2: no string in the Workbench or game client images and no script read; known only from the wiki. Not a Workbench feature (EV-DEC125-002). | EV-DEC125-002 |
| cli:-enablenightgrain | not-automatable | game-client switch and no client launcher exists (server_launch runs ArmaReforgerServer.exe); re-point W8 if one lands (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the not-automatable class, DEC-123 R3 | EV-DEC123-004 |
| cli:-forceupdate | blocked | blocked:P-W6-09 (Workbench launch switch; wb_launch pass-through, W6) (DEC-087 ruling 3) | EV-P6-BK2-003 |
| withheld (D4): 24 chars, sha256 e0d4c18c9c76cd8c | blocked | blocked:P-W6-09 (Workbench launch switch the Workbench itself parses; wb_launch pass-through, W6); replaces not-automatable, whose game-client reason the image contradicts (DEC-124) | EV-DEC124-002 |
| cli:-generateshaders | not-automatable | game-client switch and no client launcher exists (server_launch runs ArmaReforgerServer.exe); re-point W8 if one lands (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the not-automatable class, DEC-123 R3 | EV-DEC123-004 |
| cli:-gprojconfig | blocked | blocked:P-W6-09 (Workbench launch switch; wb_launch pass-through, W6) (DEC-087 ruling 3) | EV-P6-BK2-003 |
| cli:-gpuadapter | not-automatable | window placement switch of a game client or Workbench; no client launcher, W6 OD-11; wb_launch takes no window flags (wave proposal, DEC-076 OI-W8-2, docs/v2/inbox/w8/rows.jsonl); owner signed the not-automatable class, DEC-123 R3 | EV-DEC123-004 |
| withheld (D4): 14 chars, sha256 073f21da96ad06c2 | not-automatable | game-client switch and no client launcher exists (server_launch runs ArmaReforgerServer.exe); re-point W8 if one lands (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the not-automatable class, DEC-123 R3 | EV-DEC123-004 |
| cli:-keepcrashfiles | excluded-policy | DEC-125 item 2: no string in the Workbench or game client images and no script read; known only from the wiki. Not a Workbench feature (EV-DEC125-002). | EV-DEC125-002 |
| cli:-language | blocked | blocked:P-W6-09 (Workbench launch switch; wb_launch pass-through, W6) (DEC-087 ruling 3) | EV-P6-BK2-003 |
| withheld (D4): 9 chars, sha256 15c9607b2131f65b | blocked | blocked:P-W6-09 (Workbench launch switch the Workbench itself parses; wb_launch pass-through, W6); replaces not-automatable, whose game-client reason the image contradicts (DEC-124) | EV-DEC124-002 |
| cli:-load | blocked | blocked:P-W6-09 (Workbench launch switch; wb_launch pass-through, W6) (DEC-087 ruling 3) | EV-P6-BK2-003 |
| withheld (D4): 16 chars, sha256 2a65ee080fbb1f19 | blocked | blocked:P-W6-09 (Workbench launch switch the Workbench itself parses; wb_launch pass-through, W6); replaces not-automatable, whose game-client reason the image contradicts (DEC-124) | EV-DEC124-002 |
| cli:-logcrc | excluded-policy | DEC-125 item 2: no string in the Workbench or game client images and no script read; seen only in the MCP's own allowed-flags list. Not a Workbench feature (EV-DEC125-002). | EV-DEC125-002 |
| cli:-loguinonlocalized | not-automatable | game-client switch and no client launcher exists (server_launch runs ArmaReforgerServer.exe); re-point W8 if one lands (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the not-automatable class, DEC-123 R3 | EV-DEC123-004 |
| cli:-minidump | blocked | blocked:P-W6-09 (Workbench launch switch; wb_launch pass-through, W6) (DEC-087 ruling 3) | EV-P6-BK2-003 |
| cli:-nofocus | not-automatable | window placement switch of a game client or Workbench; no client launcher, W6 OD-11; wb_launch takes no window flags (wave proposal, DEC-076 OI-W8-2, docs/v2/inbox/w8/rows.jsonl); owner signed the not-automatable class, DEC-123 R3 | EV-DEC123-004 |
| cli:-nogamescriptsoninit | blocked | blocked:P-W6-09 (Workbench launch switch; wb_launch pass-through, W6) (DEC-087 ruling 3) | EV-P6-BK2-003 |
| withheld (D4): 23 chars, sha256 e62c50c073dce906 | blocked | blocked:P-W6-09 (Workbench launch switch; wb_launch passes no extra switches today) (DEC-087 ruling 3) | EV-P6-BK2-003 |
| cli:-nosound | not-automatable | window placement switch of a game client or Workbench; no client launcher, W6 OD-11; wb_launch takes no window flags (wave proposal, DEC-076 OI-W8-2, docs/v2/inbox/w8/rows.jsonl); owner signed the not-automatable class, DEC-123 R3 | EV-DEC123-004 |
| cli:-nosplash | not-automatable | game-client switch and no client launcher exists (server_launch runs ArmaReforgerServer.exe); re-point W8 if one lands (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the not-automatable class, DEC-123 R3 | EV-DEC123-004 |
| cli:-nothrow | blocked | blocked:P-W6-09 (Workbench launch switch; wb_launch pass-through, W6) (DEC-087 ruling 3) | EV-P6-BK2-003 |
| cli:-plugin | excluded-policy | DEC-127 D9 default, applied by the maintainer while D9 is unanswered: -plugin=<Class> runs any named plugin's RunCommandline and is destructive by DEC-126 item 3; excluded by policy, awaiting owner sign-off (not signed); wb_cli_run stays limited to its allow-list | EV-DEC127-001 |
| cli:-posx | not-automatable | window placement switch of a game client or Workbench; no client launcher, W6 OD-11; wb_launch takes no window flags (wave proposal, DEC-076 OI-W8-2, docs/v2/inbox/w8/rows.jsonl); owner signed the not-automatable class, DEC-123 R3 | EV-DEC123-004 |
| cli:-posy | not-automatable | window placement switch of a game client or Workbench; no client launcher, W6 OD-11; wb_launch takes no window flags (wave proposal, DEC-076 OI-W8-2, docs/v2/inbox/w8/rows.jsonl); owner signed the not-automatable class, DEC-123 R3 | EV-DEC123-004 |
| withheld (D4): 20 chars, sha256 bf077bcf3c861f70 | blocked | blocked:P-W6-09 (Workbench launch switch the Workbench itself parses; wb_launch pass-through, W6); replaces not-automatable, whose game-client reason the image contradicts (DEC-124) | EV-DEC124-002 |
| withheld (D4): 17 chars, sha256 09c316047ebeb95e | excluded-policy | DEC-056 ruling 15: risk credential (plan 1.4): documented and walked read-only, never committed by a tool; the owner signs the exclusion (new E20 row, DEC-124; sign-off owed) | EV-DEC124-003 |
| cli:-run | blocked | blocked:P-W6-09 (Workbench launch switch; wb_launch pass-through, W6) (DEC-087 ruling 3) | EV-P6-BK2-003 |
| cli:-scrdefine | blocked | blocked:P-W6-09 (Workbench launch switch; wb_launch pass-through, W6) (DEC-087 ruling 3) | EV-P6-BK2-003 |
| cli:-screenheight | not-automatable | window placement switch of a game client or Workbench; no client launcher, W6 OD-11; wb_launch takes no window flags (wave proposal, DEC-076 OI-W8-2, docs/v2/inbox/w8/rows.jsonl); owner signed the not-automatable class, DEC-123 R3 | EV-DEC123-004 |
| cli:-screenwidth | not-automatable | window placement switch of a game client or Workbench; no client launcher, W6 OD-11; wb_launch takes no window flags (wave proposal, DEC-076 OI-W8-2, docs/v2/inbox/w8/rows.jsonl); owner signed the not-automatable class, DEC-123 R3 | EV-DEC123-004 |
| cli:-scrnoinline | blocked | blocked:P-W6-09 (Workbench launch switch; wb_launch pass-through, W6) (DEC-087 ruling 3) | EV-P6-BK2-003 |
| cli:-server | not-automatable | game-client switch and no client launcher exists (server_launch runs ArmaReforgerServer.exe); re-point W8 if one lands (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the not-automatable class, DEC-123 R3 | EV-DEC123-004 |
| cli:-silentcrashreport | blocked | blocked:P-W6-09 (Workbench launch switch; wb_launch pass-through, W6) (DEC-087 ruling 3) | EV-P6-BK2-003 |
| withheld (D4): 8 chars, sha256 f28a936f060dc29a | blocked | blocked:P-W6-09 (Workbench launch switch the Workbench itself parses; wb_launch pass-through, W6); replaces not-automatable, whose game-client reason the image contradicts (DEC-124) | EV-DEC124-002 |
| cli:-username | not-automatable | game-client switch and no client launcher exists (server_launch runs ArmaReforgerServer.exe); re-point W8 if one lands (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the not-automatable class, DEC-123 R3 | EV-DEC123-004 |
| cli:-vmerrormode | blocked | blocked:P-W6-09 (Workbench launch switch; wb_launch pass-through, W6) (DEC-087 ruling 3) | EV-P6-BK2-003 |
| cli:-vsync | not-automatable | game-client switch and no client launcher exists (server_launch runs ArmaReforgerServer.exe); re-point W8 if one lands (wave proposal, DEC-069 OI-W6-2, docs/v2/inbox/w6/rows.jsonl); owner signed the not-automatable class, DEC-123 R3 | EV-DEC123-004 |
| cli:-wbmodule | blocked | blocked:P-W6-09 (Workbench launch switch; wb_launch pass-through, W6) (DEC-087 ruling 3) | EV-P6-BK2-003 |
| withheld (D4): 10 chars, sha256 b8564ac74015e87a | blocked | blocked:P-W6-09 (Workbench launch switch; wb_launch passes no extra switches today) (DEC-087 ruling 3) | EV-P6-BK2-003 |
| cli:-wbsilent | blocked | blocked:P-W6-09 (Workbench launch switch; wb_launch pass-through, W6) (DEC-087 ruling 3) | EV-P6-BK2-003 |
| cli:-window | not-automatable | window placement switch of a game client or Workbench; no client launcher, W6 OD-11; wb_launch takes no window flags (wave proposal, DEC-076 OI-W8-2, docs/v2/inbox/w8/rows.jsonl); owner signed the not-automatable class, DEC-123 R3 | EV-DEC123-004 |
| cli:-worldsystemsconfig | blocked | blocked:P-W6-09 (Workbench launch switch; wb_launch pass-through, W6) (DEC-087 ruling 3) | EV-P6-BK2-003 |
| cli:cli-switch/-config=<platform> as used by the MCP | duplicate-of | names the single switch -config; maps one to one onto cli:-config (EV-LB-004) | EV-LB-004 |
| cli:cli-switch/-forceSaveAll (WorldEditor) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| cli:cli-switch/-forceSettings <ini> | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-P4-exit-001 | EV-LB-001 |
| cli:cli-switch/-gproj <path> | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-P4-exit-001 | EV-LB-001 |
| cli:cli-switch/-gproj PATH | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-P4-exit-001 | EV-LB-001 |
| cli:cli-switch/-plugin=<Class> + plugin args | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-002 | EV-LB-001 |
| cli:cli-switch/-plugin=NAME [-param=value] | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-002 | EV-LB-001 |
| cli:cli-switch/-validate[=CONFIG] (ScriptEditor) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| cli:cli-switch/-wbBackendLogin EMAIL PSW | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-002 | EV-LB-001 |
| cli:cli-switch/-wbProjectPath <path> | absent-in-build | no pak text, no L08 line, no exe string (ASCII or UTF-16) for wbProjectPath; checks in EV-LB-002 | EV-LB-002 |
| cli:cli-switch/CLI: -plugin=<Class> <pluginArguments> | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| cli:cli-switch/CLI: -scriptAuthorizeAll | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| cli:cli-switch/CLI: -validate (ScriptEditor) | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
| cli:cli-switch/CLI: rebuild-database-only | duplicate-of | mirrors recon_resolution duplicate-of recorded under EV-F4D7-001 | EV-LB-001 |
