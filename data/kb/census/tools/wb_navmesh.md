# Tool: wb_navmesh

mcp tool 'wb_navmesh' in WorldEditor

Row: mcp:tool/wb_navmesh. Tier T2/T2.

## Actions (6)

| action | risk | what |
| --- | --- | --- |
| load | mutating | mcp action 'wb_navmesh.load' in WorldEditor under wb_navmesh |
| reachable | mutating | mcp action 'wb_navmesh.reachable' in WorldEditor under wb_navmesh |
| rebuild | mutating | mcp action 'wb_navmesh.rebuild' in WorldEditor under wb_navmesh |
| rebuildEntity | mutating | mcp action 'wb_navmesh.rebuildEntity' in WorldEditor under wb_navmesh |
| status | safe | mcp action 'wb_navmesh.status' in WorldEditor under wb_navmesh |
| tile | mutating | mcp action 'wb_navmesh.tile' in WorldEditor under wb_navmesh |

## Rows linked to this tool (13)

- api:WorldEditorAPI.FindEntityByID/1 (rebuildEntity read)
- mcp:action/wb_navmesh.load (load drive)
- mcp:action/wb_navmesh.reachable (reachable drive)
- mcp:action/wb_navmesh.rebuild (rebuild drive)
- mcp:action/wb_navmesh.rebuildEntity (rebuildEntity drive)
- mcp:action/wb_navmesh.status (status drive)
- mcp:action/wb_navmesh.tile (tile drive)
- mcp:handler-action/EMCP_WB_Navmesh.load (load drive, load drive)
- mcp:handler-action/EMCP_WB_Navmesh.reachable (reachable drive, reachable read)
- mcp:handler-action/EMCP_WB_Navmesh.rebuild (rebuild drive)
- mcp:handler-action/EMCP_WB_Navmesh.rebuildEntity (rebuildEntity drive)
- mcp:handler-action/EMCP_WB_Navmesh.status (status drive, status read)
- mcp:handler-action/EMCP_WB_Navmesh.tile (tile drive, tile read)
