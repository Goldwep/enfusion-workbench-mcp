# Tool: wb_entity_duplicate

Save a placed entity, its instance overrides included, as a new .et in the open project (Workbench createTemplate: any prefab source; whether the result inherits from the ancestor or is flattened is unverified), then by default replace the original with an instance of it on the same layer under the same name.

Row: mcp:tool/wb_entity_duplicate. Tier T2/T5.

## Actions (1)

| action | risk | what |
| --- | --- | --- |
| run | mutating | Save a placed entity, its instance overrides included, as a new .et in the open project (Workbench createTemplate: any prefab source; whether the result inherits from the ancestor or is flattened is unverified), then by default replace the original with an instance of it on the same layer under the same name. |

## Rows linked to this tool (6)

- mcp:handler-action/EMCP_WB_CreateEntity.run (run read)
- mcp:handler-action/EMCP_WB_DeleteEntity.run (run read)
- mcp:handler-action/EMCP_WB_ModifyEntity.getProperty (run read)
- mcp:handler-action/EMCP_WB_ModifyEntity.getWorldTransform (run read)
- mcp:handler-action/EMCP_WB_Prefabs.getAncestor (run read)
- mcp:handler-action/EMCP_WB_Resources.register (run read)
