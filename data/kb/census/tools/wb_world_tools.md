# Tool: wb_world_tools

mcp tool 'wb_world_tools' in WorldEditor

Row: mcp:tool/wb_world_tools. Tier T2/T2.

## Actions (8)

| action | risk | what |
| --- | --- | --- |
| exportObjects | mutating | mcp action 'wb_world_tools.exportObjects' in WorldEditor under wb_world_tools |
| floaters | mutating | mcp action 'wb_world_tools.floaters' in WorldEditor under wb_world_tools |
| goToCoords | mutating | mcp action 'wb_world_tools.goToCoords' in WorldEditor under wb_world_tools |
| importObjects | mutating | mcp action 'wb_world_tools.importObjects' in WorldEditor under wb_world_tools |
| replaceEntities | mutating | mcp action 'wb_world_tools.replaceEntities' in WorldEditor under wb_world_tools |
| resetFlags | mutating | mcp action 'wb_world_tools.resetFlags' in WorldEditor under wb_world_tools |
| snapToTerrain | mutating | mcp action 'wb_world_tools.snapToTerrain' in WorldEditor under wb_world_tools |
| stats | mutating | mcp action 'wb_world_tools.stats' in WorldEditor under wb_world_tools |

## Rows linked to this tool (17)

- api:WorldEditorAPI.GetTerrainSurfaceY/2 (importObjects read)
- mcp:action/wb_world_tools.exportObjects (exportObjects drive)
- mcp:action/wb_world_tools.floaters (floaters drive)
- mcp:action/wb_world_tools.goToCoords (goToCoords drive)
- mcp:action/wb_world_tools.importObjects (importObjects drive)
- mcp:action/wb_world_tools.replaceEntities (replaceEntities drive)
- mcp:action/wb_world_tools.resetFlags (resetFlags drive)
- mcp:action/wb_world_tools.snapToTerrain (snapToTerrain drive)
- mcp:action/wb_world_tools.stats (stats drive)
- mcp:handler-action/EMCP_WB_WorldTools.exportObjects (exportObjects drive, exportObjects read)
- mcp:handler-action/EMCP_WB_WorldTools.floaters (floaters drive, floaters read)
- mcp:handler-action/EMCP_WB_WorldTools.goToCoords (goToCoords drive, goToCoords drive)
- mcp:handler-action/EMCP_WB_WorldTools.importObjects (importObjects drive, importObjects drive)
- mcp:handler-action/EMCP_WB_WorldTools.replaceEntities (replaceEntities drive, replaceEntities drive)
- mcp:handler-action/EMCP_WB_WorldTools.resetFlags (resetFlags drive)
- mcp:handler-action/EMCP_WB_WorldTools.snapToTerrain (snapToTerrain drive)
- mcp:handler-action/EMCP_WB_WorldTools.stats (stats drive, stats read)
