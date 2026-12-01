# Terrain tools (L7)

Three terrain tools. Their current implementations differ, so each section says what it calls:

- `terrain_inspect` calls the `EMCP_WB_Terrain.c` Enforce handler (`inspect` action) over the NET API.
- `terrain_navmesh_status` is an alias of `wb_navmesh status` (handler `EMCP_WB_Navmesh`). It is listed only under `ENFUSION_TOOLSET=all`.
- `terrain_road_export_graph` is built on the Node side from `wb_generator list` and `wb_shape points`. It does not call `EMCP_WB_Terrain`.

**Status of `EMCP_WB_Terrain.c`:** it dispatches six actions. `info`, `heights` and `tile` (used by `wb_terrain`) and `inspect` (used by `terrain_inspect`) read the open world through Workbench APIs. `navmesh_status` and `road_export_graph` are 1.x placeholders that answer `status: "error"` with a message starting `not implemented:`; `terrain_navmesh_status` and `terrain_road_export_graph` no longer call them (see below). Any other action is refused with `INVALID_ARGUMENT` ("unknown action"). The 1.x `wb_terrain` names `getHeight` and `getBounds` are mapped by the TypeScript tool, not by the handler.

## Common preconditions

- **Workbench must be running** with a world open in Edit mode. A `wb_*` tool auto-launches Workbench only when a default mod is known and the no-autolaunch marker does not exist. The default mod comes from `ENFUSION_DEFAULT_MOD` or the config-file key `defaultMod`, and `wb_launch` sets it for the rest of the session once it opens an addon under the project path. With no default mod the call fails ("no defaultMod is configured"); launch it yourself with `wb_launch` and a `gprojPath`.
- **The EMCP handlers must be deployed** to the active mod's `Scripts/WorkbenchGame/EnfusionMCP/` directory. `wb_launch` does this automatically; `wb_cleanup` removes them.
- **The NET API must be enabled** in Workbench (File -> Options -> General -> Net API).

If the `EMCP_WB_Terrain` handler isn't deployed, `terrain_inspect` surfaces an `EMCP_WB_Terrain handler not deployed` message rather than an opaque RPC timeout.

## terrain_inspect

Returns the terrain bounds of the world that is open in the World Editor. The handler returns only `bounds` (or null when the world has no terrain) and the name of the world it read; tile count, layer textures, road and river counts, biome and navmesh bake time are not returned (the formatter has rows for them, but the handler does not fill them). For tiles, resolution and land area use `wb_terrain info`.

`world_path` is required and must name the open world: the tool asks `EMCP_WB_World` state which world is open and refuses (with an error response) when it is a different one, or when no world is open.

**Input:**

```json
{ "world_path": "worlds/MP/MyMap.ent" }
```

**Sample output (excerpt):**

```
## terrain_inspect: worlds/MP/MyMap.ent

- **Open world:** worlds/MP/MyMap.ent
- **Bounds:** {"min":[-4096,0,-4096],"max":[4096,512,4096]}
```

**Known limits:**

- Bounds only. Tile and texture data: `wb_terrain info` / `tile`.
- The world must already be loaded in the editor; the tool does not open worlds. Open it first with `wb_module setResource`.
- Returns the data as markdown text, not structured content.

## terrain_navmesh_status

Alias of `wb_navmesh status`: navmesh tile coverage (loaded, valid, requested) of the world open in the World Editor, read through its AIWorld. Useful for pre-flight checks before a multiplayer scenario goes live. Listed only under `ENFUSION_TOOLSET=all`.

**Input** (all optional):

```json
{ "project": "<navmesh project>", "step": "<grid step in metres>", "cursor": "<cursor from the last page>", "limit": 100 }
```

`world_path` is the 1.x key and is **refused** (`INVALID_ARGUMENT`, "no equivalent"): the tool reads the open world, so open the world first (`wb_module setResource`) and omit `world_path`. Output is the `wb_navmesh status` result, paged by `cursor` and `limit`; see `wb_navmesh` for the full field list.

**Known limits:**

- Reads the open world only; it cannot be pointed at another world.
- A large map is paged (`cursor`, `limit`) rather than returned in one call.

## terrain_road_export_graph

Exports the open world's road network as a graph (nodes and edges with length). Output is raw JSON or a Mermaid graph. Use for mission-planning audits (where can vehicles drive?) or road-validation runs.

How it is built: `wb_generator list` gives every generator; the rows whose class is `RoadGeneratorEntity` or a subclass are the roads. Each road's parent shape is read once with `wb_shape points` (tesselated, world space), so a spline road is its curve and not only its anchors. Points within 1 m of each other become one node, so roads that meet share a node; each pair of neighbouring points is an edge, and a closed shape gets its closing edge.

**Input:**

```json
{ "format": "json" }
```

`world_path` is optional; when given it must name the open world (another world is refused with `INVALID_ARGUMENT`). `format` is `json` (default) or `mermaid`.

**Sample output (`format: "json"`, shape of the result):**

````
## terrain_road_export_graph: (open world) (json)

```json
{
  "roads": [
    {"id": "...", "shape": "...", "className": "...", "prefab": "...", "closed": false, "points": 12}
  ],
  "nodes": [
    {"id": "n0", "x": -123.4, "y": 10.2, "z": 456.7}
  ],
  "edges": [
    {"from": "n0", "to": "n1", "road": "...", "length": 142.5}
  ]
}
```

Roads: 1, Nodes: 2, Edges: 1
Note: road width is not read: the generator API gives none, so edges carry no width
````

**Sample output (`format: "mermaid"`):**

````
## terrain_road_export_graph: (open world) (mermaid)

```mermaid
graph LR
  n0 -->|142.5m| n1
```
````

**Known limits:**

- No road width: the generator API gives none, so edges carry no width.
- Roads that cross without a shared point are not joined.
- At most 300 road shapes are read per call; the result carries a note when more exist.
- Mermaid output writes one line per edge and truncates nothing, so a large map gives a diagram too big to render usefully; use `format: "json"` for large maps.
- No junction prefab refs, traffic-direction metadata or per-segment surface types.

## Why three tools instead of one

The terrain cluster could have been one omnibus `terrain` tool with an `action` field, mirroring the Enforce-side dispatch. The Node-side intentionally splits into three so:

1. **LLM tool-picking** works against tight, single-purpose tool descriptions rather than one mega-tool with a huge enum.
2. **Future schema divergence** is cheap: `terrain_road_export_graph` already has a `format: "json" | "mermaid"` field that wouldn't fit cleanly on a shared schema.
3. **Per-tool error UX** stays consistent: each tool reports its own refusals in its own terms.

The Enforce-side dispatcher pattern is documented in `docs/L7-PLAN.md` §L7-1 (one handler per domain, `action` field as discriminator, the old ≤15 handler-file cap is gone: 37 files declare a `NetApiHandler` today, per `npx tsx scripts/count-inventory.ts`).
