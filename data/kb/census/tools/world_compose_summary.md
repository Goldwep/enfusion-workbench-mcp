# Tool: world_compose_summary

Produce a static markdown summary of a `.ent` world file — total placed-entity count and top entity classes by count (top-level blocks of the `.ent` and of every sibling `*_Layers/*.layer`, a `$grp` group counted per member, SubScene stubs and nested components not counted; a layer that is over 8 MiB or does not parse is listed and not counted), SubScene parent references (worlds that wrap another world via `SubScene { Parent "{GUID}path" }`), sibling `*_Layers/*.layer` file count, and a best-effort XYZ bounding box from any positional properties found.

Row: mcp:tool/world_compose_summary. Tier T2/T5.

## Actions (1)

| action | risk | what |
| --- | --- | --- |
| run | mutating | Produce a static markdown summary of a `.ent` world file — total placed-entity count and top entity classes by count (top-level blocks of the `.ent` and of every sibling `*_Layers/*.layer`, a `$grp` group counted per member, SubScene stubs and nested components not counted; a layer that is over 8 MiB or does not parse is listed and not counted), SubScene parent references (worlds that wrap another world via `SubScene { Parent "{GUID}path" }`), sibling `*_Layers/*.layer` file count, and a best-effort XYZ bounding box from any positional properties found. |

## Rows linked to this tool (2)

- file:.ent (run read)
- file:.layer (run read)
