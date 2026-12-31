# Enfusion Workbench MCP

MCP server for Arma Reforger / Enfusion Workbench modding. Describe what you want to build, and Claude handles the rest — API research (9,227 indexed classes), code generation, project scaffolding, project-wide indexing and refactoring, live Workbench control, and in-editor testing.

Originally derived from [`steffenbk/enfusion-mcp-BK`](https://github.com/steffenbk/enfusion-mcp-BK) (MIT) and since grown into a standalone project — see [Credits](#credits) and [docs/FORK-NOTES.md](./docs/FORK-NOTES.md) for lineage.

<!-- counts:start -->

**150 tools with ENFUSION_TOOLSET=all** (26 in the default core set, 137 with extended)

<!-- counts:end -->

**4 guided prompts · 3 MCP resources**

## Install

Clone and build (the reliable path):

```bash
git clone https://github.com/Goldwep/enfusion-workbench-mcp.git
cd enfusion-workbench-mcp
npm install
npm run build
```

### Claude Code

```bash
claude mcp add --scope user enfusion-mcp -e ENFUSION_TOOLSET=all -- node <absolute-path-to-repo>/dist/index.js
```

Restart Claude Code. Verify with `/mcp`.

### Claude Desktop

Add to your `claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "enfusion-mcp": {
      "command": "node",
      "args": ["<absolute-path-to-repo>/dist/index.js"],
      "env": { "ENFUSION_TOOLSET": "all" }
    }
  }
}
```

Restart Claude Desktop. Verify with `/mcp`.

`ENFUSION_TOOLSET=all` lists every tool; leave it out for the core set (see [2.0](#20)).

### Workbench handler scripts

The live Workbench tools (`wb_*`) require handler scripts running inside Workbench. These ship in `mod/Scripts/WorkbenchGame/EnfusionMCP/` and are installed automatically when Claude launches Workbench via `wb_launch`. After an upgrade, close Workbench and start it again through `wb_launch` so the new handler scripts replace the old ones; `wb_launch` does not reinstall into a Workbench that is already running.

### Connecting to a Workbench you opened yourself

If you start Workbench by hand instead of through `wb_launch`, the first `wb_*` call that sends a command to Workbench (for example `wb_state`) finds no handlers and installs them into the addon Workbench has open, under `<addon>/Scripts/WorkbenchGame/EnfusionMCP/`. It then waits about 30 seconds for Workbench to compile them. `wb_connect` and `wb_diagnose` only report that the handlers are missing; they do not install.

- **Reload once.** Workbench often does not pick up the new scripts by itself. Run Plugins > Settings > Reload WB Scripts in the Resource Manager (or restart Workbench), then retry the call. A compile error in your own scripts also stops the handlers from loading, so fix those first.
- **Project path.** The server finds your addon by name under `ENFUSION_PROJECT_PATH` (default `~/Documents/My Games/ArmaReforgerWorkbench/addons`; if Windows has your Documents folder in OneDrive or on another drive, that folder is used). If your addon lives somewhere else, point `ENFUSION_PROJECT_PATH` at the folder that contains it. If the name cannot be matched, nothing is installed and the error names the folder it searched.
- **NET API.** The server talks to Workbench over its NET API. Turn it on in File > Options > General > Net API. If Workbench listens somewhere other than `127.0.0.1:5775`, set `ENFUSION_WORKBENCH_HOST` and `ENFUSION_WORKBENCH_PORT` to match.

If it still does not connect, open an issue with: the first error text you got, the full path of your addon folder, the `ENFUSION_*` variables you set, and the output of `wb_diagnose`.

The `EMCP_WB_*.c` handlers use the documented Arma Reforger / Enfusion Workbench plugin API surface only (`JsonApiStruct`, `NetApiHandler`, `Workbench.GetModule`, etc.) and ship as dev-time scaffolding — `wb_cleanup` removes them before publish, and `workshop_validate_manifest` refuses publish if they're still present. Both are in the extended tier: under the default core toolset, enable them with `ENFUSION_TOOLS=+wb_cleanup,+workshop_validate_manifest` (or `ENFUSION_TOOLSET=extended`). See [docs/FORK-NOTES.md](./docs/FORK-NOTES.md) for the Bohemia Interactive tools-EULA compliance review.

## Usage

Just ask Claude to make a mod:

- _"Create a HUD widget that shows player health and stamina"_
- _"Make a zombie survival game mode with wave spawning"_
- _"Find every reference to this prefab GUID across my mods"_
- _"Rename this resource and update everything that points at it"_
- _"Set up a Conflict scenario on Everon with three bases"_

Or use the guided prompts:

| Prompt                           | Description                                                                 |
| -------------------------------- | --------------------------------------------------------------------------- |
| `/create-mod`                    | Full guided mod creation — from idea to built addon                         |
| `/modify-mod`                    | Modify or extend an existing mod project                                    |
| `/mission_setup`                 | Step-by-step mission/scenario scaffold (template, factions, validation)     |
| `/character_anim_pipeline_guide` | Character animation pipeline explainer (skeleton → AGR → ASI → AGF → clips) |

## Tools

### Offline authoring (no Workbench needed)

| Tool                        | What it does                                                                                                                                                   |
| --------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `api_search`                | Search 9,227 Enfusion/Arma Reforger API classes and methods — inherited members, enum-like class detection, related siblings, `format: 'tree'` ASCII hierarchy |
| `component_search`          | Search ScriptComponent descendants — filter by category (character, vehicle, weapon, damage, inventory, ai, ui, …) and event handlers                          |
| `wiki_search` / `wiki_read` | Search and read 274 pre-downloaded tutorials and guides from the Enfusion docs and BI Community Wiki                                                           |
| `wb_knowledge`              | Search the bundled modding knowledge base — distilled patterns for scripting, audio, weapons, vehicles, AI, UI, game modes, animation, and more                |
| `project`                   | Browse / read / write files in a mod project directory                                                                                                         |
| `mod`                       | Scaffold a new addon, validate it, or build it via the Workbench CLI                                                                                           |
| `script_create`             | Generate Enforce Script (`.c`) — 8 types, including Workbench plugin; auto-fetches overridable parent methods from the API index                               |
| `prefab`                    | Create or inspect Entity Template (`.et`) prefabs — inspect merges the full inheritance chain so you see where every value comes from                          |
| `layout_create`             | Generate UI layout (`.layout`) files — hud, menu, dialog, list, custom                                                                                         |
| `config_create`             | Generate config files — factions, mission headers, entity catalogs, editor placeables                                                                          |
| `server_config`             | Generate a dedicated-server `server.json` for local testing                                                                                                    |

`api_search` and `component_search` end every answer with the build the API index was scraped from
(currently `Index: 1.9.0.42 scrape`), so an answer can be checked against the Workbench version in use.

### Base-game access

| Tool                        | What it does                                                                    |
| --------------------------- | ------------------------------------------------------------------------------- |
| `game_browse` / `game_read` | Browse and read base-game files — loose files and `.pak` archives transparently |
| `asset_search`              | Search game assets by name across loose files and `.pak` archives               |
| `game_duplicate`            | Duplicate a base-game prefab/config into your mod with a fresh GUID             |
| `workshop_info`             | Read Workshop metadata from a mod's `.gproj`                                    |
| `animation_graph`           | Unified vehicle animation-graph tool — inspect, author, validate                |
| `building_setup`            | Set up a destructible building from a Blender export manifest                   |

### Project index & reverse queries

A SQLite-backed index crawls your mods, workshop subscriptions, and the base game, and keeps itself fresh with a file watcher.

| Tool                    | What it does                                                        |
| ----------------------- | ------------------------------------------------------------------- |
| `resolve_guid`          | Any 16-hex GUID → defining file, type, class, inheritance parent    |
| `find_references`       | Paginated list of every file referencing a GUID, filterable by kind |
| `project_index_status`  | Index snapshot — resources, refs, files, per-project counts         |
| `find_unused_resources` | Resources with zero inbound references (pre-publish cleanup)        |
| `find_broken_refs`      | References to GUIDs that don't exist (ship-blocker check)           |
| `inheritance_chain`     | Walk a prefab's parent chain to the root; flags cycles              |
| `list_resources`        | Paginated browse, filter by source / root type / project            |
| `list_dependencies`     | A project's declared dependencies with each GUID resolved           |

### Logs, world & workshop inspection

| Tool                                                                | What it does                                                                                         |
| ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `logs_list` / `logs_tail` / `logs_filter` / `logs_summarize_errors` | Inspect Workbench and game log sessions — crash detection, error-signature grouping, regex filtering |
| `world_compose_summary` / `world_validate_refs` / `world_diff`      | World-file analysis — composition summary, broken-ref check, semantic diff                           |
| `scenario_inspect` / `scenario_diff`                                | Mission/scenario `.conf` inspection and comparison                                                   |
| `workshop_validate_manifest` / `workshop_check_deps`                | Pre-publish checks — manifest completeness, dependency resolution, dev-handler leak guard            |
| `wb_validate_scripts` / `wb_cli_run` / `wb_build_data`              | Headless Workbench CLI wraps — compile check, curated CLI commands, data build                       |
| `server_validate_config` / `project_validate`                       | server.json schema validation (secrets redacted); consolidated mod/scenario/faction lint             |

### Asset inspection

| Tool                                                                                                              | What it does                                                      |
| ----------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `material_inspect` / `material_diff` / `material_find_unused_textures`                                            | `.emat` analysis — texture slots, parameters, unused-texture scan |
| `ui_layout_inspect` / `ui_layout_validate` / `ui_extract_strings` / `ui_styles_inspect` / `ui_localization_audit` | UI layout and localization analysis                               |
| `particle_inspect` / `asset_orphan_scan`                                                                          | Particle effect inspection; generalized orphaned-asset scan       |

### Refactoring

Surgical byte-level edits — never parse-and-rewrite. Every write leaves a `.bak` sidecar, refuses on uncommitted git changes unless forced, and defaults to dry-run where destructive.

| Tool                              | What it does                                                     |
| --------------------------------- | ---------------------------------------------------------------- |
| `refactor_replace_guid`           | Replace a GUID everywhere it appears, index-driven               |
| `refactor_move_resource_path`     | Move/rename a resource file and update every reference           |
| `refactor_rename_project_id`      | Rename a project's ID in its `.gproj`                            |
| `refactor_normalize_dependencies` | Sort, dedupe, and validate a Dependencies block                  |
| `refactor_merge_duplicate_guids`  | Diagnose GUID collisions across projects                         |
| `refactor_remove_unused`          | Emit a reviewed deletion script for orphaned resources (dry-run) |

### Enforce Script analysis

A hand-rolled Enforce Script parser drives static analysis without needing Workbench.

| Tool                            | What it does                                                   |
| ------------------------------- | -------------------------------------------------------------- |
| `script_analyze`                | File → AST: classes, modded classes, methods, attributes       |
| `script_overrides`              | Find every `modded class` chain for a base class               |
| `script_lint` / `script_format` | Style lint (BI conventions) and safe-subset formatter          |
| `script_class_hierarchy`        | Join engine API hierarchy with your modded chains — ASCII tree |
| `script_extract_interface`      | Emit a class's public surface as markdown                      |
| `script_find_rpc_handlers`      | Locate `[RPC]`-attributed methods across a project             |

### Scenario, faction & server management

| Tool                                                                 | What it does                                                                                     |
| -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `scenario_create` / `scenario_create_conflict`                       | Author scenario elements live in Workbench, or generate a complete Conflict MP scenario file-set |
| `scenario_clone_area`                                                | Clone an area of a layer with new GUIDs; may write duplicate component GUIDs (see release notes) |
| `scenario_apply_template`                                            | Stamp curated templates (FOB, checkpoint, patrol grid) at a position                             |
| `faction_create` / `faction_list_units`                              | Scaffold faction configs; group a project's units by faction                                     |
| `gm_spawn_list_export`                                               | Export the Game Master spawn catalog as a per-faction table                                      |
| `animation_find_unused_clips` / `weapon_pose_lint`                   | Animation hygiene — unused clips, missing standard weapon tags                                   |
| `server_launch` / `server_stop`                                      | Managed dedicated-server lifecycle — PID tracking, dry-run default                               |
| `server_mod_list` / `server_scenario_picker` / `server_health_probe` | server.json mod resolution, scenario catalog, live A2S query                                     |

### Live Workbench control

Control a running Workbench over its NET API (TCP). Handler scripts are installed automatically by `wb_launch`.

| Tool                                                                                                                                               | What it does                                                                                                                                                                                                                                                                |
| -------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `wb_launch` / `wb_cleanup`                                                                                                                         | Start Workbench with handlers installed; remove handlers before publish                                                                                                                                                                                                     |
| `wb_connect` / `wb_diagnose` / `wb_state`                                                                                                          | Connection test, full diagnostic, editor state snapshot                                                                                                                                                                                                                     |
| `wb_play` / `wb_stop` / `wb_save` / `wb_undo_redo` / `wb_reload`                                                                                   | Editor lifecycle — play mode, save, undo/redo, script reload                                                                                                                                                                                                                |
| `wb_open_resource` / `wb_execute_action`                                                                                                           | Open a project-relative resource in its editor; run an allow-listed menu path                                                                                                                                                                                               |
| `wb_entity_create` / `wb_entity_delete` / `wb_entity_list` / `wb_entity_inspect` / `wb_entity_modify` / `wb_entity_select` / `wb_entity_duplicate` | Full entity CRUD — create from prefab, inspect components, move/rotate/rename/reparent, property get/set, duplicate locked base-game instances into your mod                                                                                                                |
| `wb_component`                                                                                                                                     | Add, remove, list entity components                                                                                                                                                                                                                                         |
| `wb_terrain`                                                                                                                                       | Terrain height at a coordinate; world bounds                                                                                                                                                                                                                                |
| `wb_layers` / `wb_resources` / `wb_prefabs`                                                                                                        | Layer queries, resource registration/info, prefab templates + GUID lookup                                                                                                                                                                                                   |
| `wb_clipboard` / `wb_script_editor` / `wb_localization` / `wb_projects`                                                                            | Clipboard ops, Script Editor line access, string-table CRUD, project management                                                                                                                                                                                             |
| `wb_validate`                                                                                                                                      | Material/texture validation via Workbench's built-in validators                                                                                                                                                                                                             |
| `terrain_inspect` / `terrain_navmesh_status` / `terrain_road_export_graph`                                                                         | `terrain_inspect` returns the open world's terrain bounds only; `terrain_navmesh_status` is an alias of `wb_navmesh status` (open world only, a world path is refused); `terrain_road_export_graph` is built from `wb_generator list` and `wb_shape points` (no road width) |

### Mod patterns

10 built-in templates for scaffolding:

`game-mode` `custom-faction` `custom-action` `spawn-system` `custom-component` `modded-behavior` `admin-tool` `custom-vehicle` `weapon-reskin` `hud-widget`

### MCP resources

| URI                                | Description                                                      |
| ---------------------------------- | ---------------------------------------------------------------- |
| `enfusion://class/{className}`     | Full class docs with inheritance, methods, ancestors/descendants |
| `enfusion://pattern/{patternName}` | Mod pattern definition with all templates                        |
| `enfusion://group/{groupName}`     | API group with class list                                        |

## 2.0

The current version is **2.0.0**, built and checked against Arma Reforger Tools 1.9.0.42. That version was
run live in December 2026 with earlier builds of the handler scripts. The final handler scripts, a build
through `wb_build_data` and a completed navmesh bake have not been proven live. Features without a live
proof ship switched off: terrain writes, generator attach and regenerate, shapes, animation and audio
edits, diag writes, module save and document read, container edits, entity-reference edits, plugin runs
beyond the three allowed classes, GUI press and set, and navmesh baking.

2.0 covers the Workbench module by module, adds a census of what each module exposes
(`wb_census`), and wraps every call that writes or saves a file in a live safety layer: dry run unless
`confirm: true`, writes only inside the project open in Workbench, allow-lists and deny lists for
menus, plugins and CLI verbs. In-memory World Editor edits (`wb_entity`, `wb_layers`, `wb_component`,
selection, camera) are not dry runs: they apply at once, as one undo step. Every launch passes
`-scriptAuthorizeAll` by default (`ENFUSION_NO_SCRIPT_AUTHORIZE_ALL=1` stops that). The handler build
stamp is `bca78d950ec59bd76f4fe81a8e790a15dbd52683`.

The optional pre-launch checks were not run. The [release notes](./docs/RELEASE-NOTES-2.0.md) list what
was run live, on which build, and what is still unproven.

- What changed, and what it means for a 1.x user: [docs/RELEASE-NOTES-2.0.md](./docs/RELEASE-NOTES-2.0.md)
- The change list: [CHANGELOG.md](./CHANGELOG.md)
- Every tool, its tier and its actions (generated): [docs/tools/reference/index.md](./docs/tools/reference/index.md)

**Toolsets.** The server lists the core tools by default. Set `ENFUSION_TOOLSET` to `extended` for
the rest, or `all` to add the 1.x names that are now aliases; `ENFUSION_TOOLS=+name,-name` adds or
drops single tools. Both are defined in `src/manifest/tiers.ts`. The counts are in the block at the
top of this file.

## Configuration

All optional — sensible defaults are used when nothing is set.

| Environment variable               | Description                                                                                     | Default                                                                                         |
| ---------------------------------- | ----------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `ENFUSION_PROJECT_PATH`            | Mod projects directory (crawled as the `user` source)                                           | `~/Documents/My Games/ArmaReforgerWorkbench/addons` (follows a moved Documents folder)          |
| `ENFUSION_WORKBENCH_PATH`          | Arma Reforger Tools install                                                                     | `C:\Program Files (x86)\Steam\steamapps\common\Arma Reforger Tools`                             |
| `ENFUSION_GAME_PATH`               | Arma Reforger game install (used for base-game data access and as CWD when launching Workbench) | Auto-derived as a sibling of the Tools path                                                     |
| `ENFUSION_WORKSHOP_PATH`           | Workshop addons directory (crawled as the `workshop` source)                                    | Auto-derived from the project path                                                              |
| `ENFUSION_CORE_PATH`               | Base-game core addons (crawled read-only as the `core` source)                                  | Auto-derived from the Tools path                                                                |
| `ENFUSION_PROJECT_INDEX_PATH`      | SQLite project-index location                                                                   | `~/.enfusion-mcp/project-index.db`                                                              |
| `ENFUSION_LOGS_PATH`               | Workbench log sessions directory                                                                | Auto-derived from the project path                                                              |
| `ENFUSION_GAME_LOGS_PATH`          | Game log sessions directory                                                                     | Auto-derived from the project path                                                              |
| `ENFUSION_EXTRACTED_PATH`          | Optional pre-extracted game-data library (checked before `.pak` fallback)                       | unset                                                                                           |
| `ENFUSION_MCP_DATA_DIR`            | Override the bundled data directory                                                             | bundled `data/`                                                                                 |
| `ENFUSION_DEFAULT_MOD`             | Default addon folder name for tools that take a mod context                                     | set automatically by `wb_launch`                                                                |
| `ENFUSION_WORKBENCH_HOST`          | Workbench NET API host                                                                          | `127.0.0.1`                                                                                     |
| `ENFUSION_WORKBENCH_PORT`          | Workbench NET API port                                                                          | `5775`                                                                                          |
| `ENFUSION_TOOLSET`                 | Which tools are listed: `core`, `extended` or `all`                                             | `core`                                                                                          |
| `ENFUSION_TOOLS`                   | Add or drop single tools, `+name,-name`                                                         | unset                                                                                           |
| `ENFUSION_SCRIPT_LSP`              | `1` opens `script_lsp`; without it every action answers GATED                                   | unset                                                                                           |
| `ENFUSION_LSP_PORT`                | Workbench script LSP port (the ini key `LSP_Port`)                                              | `5776`                                                                                          |
| `ENFUSION_GUI`                     | `1` enables `wb_gui` (Windows UI Automation)                                                    | unset                                                                                           |
| `ENFUSION_NO_SCRIPT_AUTHORIZE_ALL` | `1` stops `wb_launch` passing `-scriptAuthorizeAll`                                             | unset                                                                                           |
| `ENFUSION_ARTIFACTS_DIR`           | Census artifacts folder; must lie outside any git working tree                                  | `%LOCALAPPDATA%\enfusion-mcp\artifacts` (Windows), else `~/.local/share/enfusion-mcp/artifacts` |
| `ENFUSION_LEASE_PATH`              | Machine-wide Workbench lease file                                                               | `~/.enfusion-mcp/workbench.lease.json`                                                          |
| `ENFUSION_NO_AUTOLAUNCH_PATH`      | Marker file; while it exists the server never auto-launches Workbench                           | `~/.enfusion-mcp/no-autolaunch`                                                                 |
| `ENFUSION_MCP_DEBUG`               | Any value turns on debug logging to stderr                                                      | unset                                                                                           |
| `ENFUSION_DISABLE_PATTERN_GUARD`   | Any value turns off the nested-quantifier check on `logs_filter` regex patterns                 | unset                                                                                           |

Config can also be loaded from `~/.enfusion-mcp/config.json`. Environment variables take priority.

## Requirements

- **Node.js 20+**
- **Arma Reforger Tools** (Steam) — needed for `mod` builds and all `wb_*` tools

## Documentation

| Doc                                                              | Contents                                                                                         |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| [docs/quickstart.md](./docs/quickstart.md)                       | Install → build → register → first mod walkthrough                                               |
| [docs/ENFUSION-FORMAT-NOTES.md](./docs/ENFUSION-FORMAT-NOTES.md) | Field notes on the Enfusion text-format grammar — GUID encodings, vector forms, serializer rules |
| [docs/WORKBENCH-OPERATIONS.md](./docs/WORKBENCH-OPERATIONS.md)   | Driving a live Workbench — handler lifecycle, NET API pitfalls, recovery                         |
| [docs/UPDATE-PLAYBOOK.md](./docs/UPDATE-PLAYBOOK.md)             | Maintainer checklist for absorbing game updates — re-scrape, GUID re-verify, live re-tests       |
| [docs/TOOLS-\*.md](./docs)                                       | Per-cluster tool references (script, terrain, refactor, scenario, animation)                     |
| [docs/CONVENTIONS.md](./docs/CONVENTIONS.md)                     | Code style guide for contributors                                                                |
| [docs/FORK-NOTES.md](./docs/FORK-NOTES.md)                       | Divergence from upstream + BI tools-EULA compliance review                                       |
| [docs/ERROR-UX.md](./docs/ERROR-UX.md)                           | Per-tool error-state reference                                                                   |

## Development

```bash
git clone https://github.com/Goldwep/enfusion-workbench-mcp.git
cd enfusion-workbench-mcp
npm install
npm run scrape   # Rebuild the API index from your Workbench install's docs
npm run build
npx vitest run --pool=forks --poolOptions.forks.singleFork   # run the test suite
```

See [contributing.md](./contributing.md) for contribution guidelines.

## Credits

Originally created by [steffenbk](https://github.com/steffenbk) ([enfusion-mcp-BK](https://github.com/steffenbk/enfusion-mcp-BK), MIT). This fork by [Goldwep](https://github.com/Goldwep) adds the project-wide GUID/resource index, reverse-query and refactor clusters, Enforce Script analysis, scenario/faction/server tooling, and an expanded live-Workbench surface.

## License

MIT — see [LICENSE](./LICENSE).
