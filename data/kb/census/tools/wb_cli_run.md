# Tool: wb_cli_run

4 curated commands: openProject, navmeshGenerate, buildScripts, forceSaveAll

This description predates the removal of navmeshGenerate; the table below is current.

Row: mcp:tool/wb_cli_run. Tier T2/T2.

## Actions (7)

| action | risk | what |
| --- | --- | --- |
| buildScripts | mutating | mcp action 'wb_cli_run.buildScripts' in none under wb_cli_run |
| forceSaveAll | mutating | mcp action 'wb_cli_run.forceSaveAll' in none under wb_cli_run |
| navmeshBake | mutating | mcp action 'wb_cli_run.navmeshBake' in none under wb_cli_run |
| openProject | mutating | mcp action 'wb_cli_run.openProject' in none under wb_cli_run |
| packAddon | mutating | mcp action 'wb_cli_run.packAddon' in none under wb_cli_run |
| plugin | mutating | mcp action 'wb_cli_run.plugin' in none under wb_cli_run |
| publishAddon | external | mcp action 'wb_cli_run.publishAddon' in none under wb_cli_run |

Removed, no longer accepted: navmeshGenerate.

## Rows linked to this tool (17)

- cli:-autogenerate (navmeshBake drive)
- cli:-exitafterinit (openProject drive)
- cli:-forcesaveall (forceSaveAll drive)
- cli:-gproj (buildScripts drive, forceSaveAll drive, navmeshBake drive, openProject drive, packAddon drive, plugin drive, publishAddon drive)
- cli:-load (forceSaveAll drive)
- cli:-packaddon (packAddon drive)
- cli:-plugin (plugin drive)
- cli:-publishaddon (publishAddon drive)
- cli:-run (forceSaveAll drive, navmeshBake drive)
- cli:-validate (buildScripts drive)
- cli:-wbmodule (forceSaveAll drive, navmeshBake drive, packAddon drive, publishAddon drive)
- mcp:action/wb_cli_run.buildScripts (buildScripts drive)
- mcp:action/wb_cli_run.forceSaveAll (forceSaveAll drive)
- mcp:action/wb_cli_run.navmeshBake (navmeshBake drive)
- mcp:action/wb_cli_run.openProject (openProject drive)
- mcp:action/wb_cli_run.packAddon (packAddon drive)
- mcp:action/wb_cli_run.plugin (plugin drive)
