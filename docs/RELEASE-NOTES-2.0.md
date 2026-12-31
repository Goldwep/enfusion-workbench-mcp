# Release notes: 2.0 (2.0.0)

## 2.0.0 (2026-12-31)

2.0.0 is the final 2.0 release. The handler set is frozen at build stamp
`bca78d950ec59bd76f4fe81a8e790a15dbd52683`.

- **What was run live.** Arma Reforger Tools 1.9.0.42 was run live in December 2026, against earlier builds
  of the handler scripts. The final handler scripts got one short check on 2026-12-31: Workbench compiled
  them with no script errors, reported the matching build stamp, and answered seven read calls. The live
  test sets were not repeated on them. See
  "What was run live, and on which build" below.
- **`-scriptAuthorizeAll` is passed on every launch by default.** Set
  `ENFUSION_NO_SCRIPT_AUTHORIZE_ALL=1` to stop that.
- **Some features ship switched off.** They refuse with `GATED` (or are not offered) until a live run proves
  them. They are listed under "Gates that ship closed" below.
- **`scenario_clone_area` has a suspected defect that is not fixed.** It may write duplicate component GUIDs.
  Read the "Known issue that is not fixed" section below before you use it.
- **The optional pre-launch checks were not run.** What that leaves unproven is listed under
  "Checks not run before release" below.
- **Workbench can crash on exit** after some Resource Manager sub-editor tabs were read with
  `wb_gui tree`. It is intermittent and no data was lost when it happened (details below).
- **The first start after the upgrade re-crawls the project index.** On a large addons folder that
  takes more than a minute, and the index tools see no resources until it ends.

## About 2.0

2.0 turns the server from a set of 1.x tools into a toolbox that covers the Workbench module by module,
with a census of what each module exposes and a live safety layer around every call that changes
something. It was built and checked against Arma Reforger Tools 1.9.0.42. The handler set of 2.0.0 is
frozen at stamp `bca78d950ec59bd76f4fe81a8e790a15dbd52683`.

The short list of changes is in [CHANGELOG.md](../CHANGELOG.md). This page says what it means for you.

## What was run live, and on which build

"Live" means a running Workbench answered. Everything else was checked offline only.

**Run live on 1.9.0.42**, with handler scripts older than the final ones:

- The live test sets for each area of the server, in December 2026. Not every step passed: some were skipped,
  blocked or failed.
- The last handler build to be run, `6eece175`, went through five of those sets twice with the same result:
  audio, particle and navmesh; menu toggles; plugin runs; files written by the offline editors and loaded by
  the engine; and read-only checks. Every step that ran passed. One step in the plugin set and one in the
  read-only set were not run.
- Eight Workbench modules were opened and read back. The Dialogue Editor did not open, and the server refuses
  to read the Particle Editor.
- The data build command line, started directly and not through the tool:
  `-wbModule=ResourceManager -builddata PC <existing output folder> <addon ID>` exited 0 and wrote 51 files.
  The path, include-type and tag filters took effect. `-metaFiles` added `.meta` files. `-excludeTypes` was
  accepted but still built the type it named, and `-loadBuiltData` ran with no effect of its own seen.
- The navmesh command line, also started directly: `-wbModule=NavmeshGeneratorMain -run -autogenerate <world>`
  loaded the world and exited -1 because that world has no NavmeshWorld entity. No completed bake has been seen.

**Not proven live on any build:**

- The final handler set, including the last batch of handler fixes. Those fixes are covered by offline tests
  that read the script source; they do not prove what the engine does.
- `wb_build_data` and `mod build` themselves with the corrected command line.
- `wb_cli_run navmeshBake`: neither the tool nor a bake that finishes and writes files. It ships switched off.
- The last server-side fixes: the longer mode check in `wb_play` and `wb_stop`, `wb_launch` leaving an open
  prefab alone, and the wider `wb_scripts reload` check for scripts that replace the server's handlers.

## Known issue that is not fixed: `scenario_clone_area`

`scenario_clone_area` may write duplicate component GUIDs. The tool gives every component of a cloned entity a
new GUID, also when the component overrides one that comes from the prefab. Workbench may then no longer match
the override to the prefab's component and may treat it as a second one. This was found by reading the code and
has not been checked in the engine, so the tool was left as it is. Preview with `dry_run: true`, and check the
components of the cloned entities in Workbench before you keep the result.

## What you get

- **150 tools** when you set `ENFUSION_TOOLSET=all`: 26 core, 111 extended and 13 aliases of 1.x names.
  Every tool has a generated page in [docs/tools/reference/](tools/reference/index.md).
- **Toolsets.** Many MCP clients slow down or cap long tool lists, so the server lists the 26 core tools
  by default. `ENFUSION_TOOLSET=extended` lists 137, `all` lists 150. `ENFUSION_TOOLS=+name,-name`
  adds or drops single tools.
- **Any project.** The live tools that change files work on the project you have open in Workbench,
  as long as the server's handler scripts are installed in it (`wb_launch` does that). They write only
  files that already exist inside that project, never game or dependency files, and every file write
  or save is a dry run unless you pass `confirm: true`. In-memory World Editor edits (`wb_entity`,
  `wb_layers`, `wb_component`, `wb_view`, `wb_clipboard`) have no dry run: they apply at once, each as
  one undo step, and change no file until you save. The one exception is `wb_layers delete` of a layer
  that still holds entities, which is a dry run until `withContents: true` and `confirm: true`.
- **The census.** `wb_census` answers "what is this menu item, panel, setting or diag option, and how do
  I reach it": the tool and action that act on it, its safety, and why nothing can act on it yet when
  that is the case. The data is in `data/census/`; readable pages are in `data/kb/census/`.
- **Per-module tools**, grouped by the waves that built them: World Editor core (`wb_entity`,
  `wb_view`, `wb_world`); Resource Manager, scripts and string tables; animation, procedural animation
  and behavior trees; audio, particles and navmesh; plugins and world tools; terrain, shapes and
  generators (only `list` works, see the gated list below); settings, `enfusion://` links (`open` is
  gated), the Diag Menu and menus; and a menu allow-list of 58 paths, each with a passing live run (48 window
  toggles, 2 view items and 8 earlier entries).
- **Offline editors that keep files byte for byte**: configs, layouts, imagesets, `.meta`, `.gproj`,
  string tables, behavior trees, animation sets and workspaces, procedural animation, audio, particles
  and navmesh files.

## What changes if you use 1.x

1. **Your tool list gets shorter unless you set a toolset.** Add `ENFUSION_TOOLSET=all` to the `env` of
   your MCP registration to see every 1.x name, or `extended` to see the 1.x tools that are not aliases.
2. **Thirteen 1.x tools are aliases** of a 2.0 tool and are listed only under `all`. They still answer:
   - `wb_entity_create`, `wb_entity_delete`, `wb_entity_inspect`, `wb_entity_list`,
     `wb_entity_modify`, `wb_entity_select` route to `wb_entity` and `wb_view`;
   - `wb_save` and `wb_open_resource` route to `wb_module`;
   - `wb_reload` and `wb_validate_scripts` route to `wb_scripts`;
   - `wb_execute_action` routes to `wb_menu run`;
   - `particle_inspect` routes to `particle`, `terrain_navmesh_status` to `wb_navmesh status`.

   A 1.x argument that has no 2.0 equivalent is refused with `INVALID_ARGUMENT` and the name of the tool
   to use. Nothing is silently dropped.

3. **`wb_save` is a dry run** until you pass `confirm: true`, and Save As (`path`) is refused.
4. **The old unguarded save is gone.** The `EMCP_WB_EditorControl` handler's `save` saved whatever world
   was open; it now answers an error that names `wb_module save`.
5. **`wb_open_resource`** opens a file in the editor that owns its type, not always the World Editor.
6. **Menu actions run only from an allow-list.** `wb_execute_action`, `wb_menu run` and
   `wb_module action` run a menu path only if it is one of the 58 allow-listed paths, each with a
   passing live run: 48 Window paths that toggled and restored cleanly, 2 view items (Entities > Focus
   Selection and Select Layer) whose effect was read and restored, and 8 earlier entries (Edit > Undo,
   Utilities > Qt Introspection Tool, and the six Hierarchy and Log Console forms). Anything else answers `NOT_ALLOWLISTED`.
7. **New refusals you may meet:** `NOT_IN_PROJECT` (no single open project carries the handlers, or the
   target is not a file inside it), `ABSOLUTE_PATH`, `NOT_ALLOWLISTED`, `GATED` (built, not proven
   live), `ENGINE_FALSE` (for example `wb_view setVisible` when no undo point opens), `LEASE_HELD`
   (another session holds the Workbench), `SAVE_FAILED` with the read-back that failed.
8. **Backups are numbered** (`.bak`, `.bak2`, ...) and an existing backup is never overwritten.
9. **Every launch passes `-scriptAuthorizeAll`.** Set `ENFUSION_NO_SCRIPT_AUTHORIZE_ALL=1` to stop that.

## Gates that ship closed

These are built and stay closed in 2.0.0. Opening one needs a live run that proves it first:

- **Handler constants (29):** terrain writes, generator, shape, anim, anim-debug, audio, diag, module
  save and document read, container, entity ref. Every action behind them refuses with `GATED`.
- **Plugin runs:** `plugin_run_allow_list` holds three classes (`CameraOrientationTool`,
  `SCR_LocLengthPlugin`, `SCR_CheckRuinModelsAndUsagePlugin`); every other class refuses.
- **Menu actions:** `execute_action.allow_list` holds 58 paths (48 candidates stay not compiled);
  anything else refuses with `NOT_ALLOWLISTED`.
- **Command-line runs:** `wb_cli_run` runs `openProject`, `buildScripts` and the `AddonBuildInfoTool` plugin.
  `navmeshBake` refuses until a completed bake has been seen on a world with a NavmeshWorld entity, and
  `forceSaveAll` refuses too.
- **Diag options:** `diag.set_allow_list` is empty, so `wb_diag` sets nothing.
- **GUI press and set:** `gui.actions_enabled` and `gui.rows_enabled` are empty; `wb_gui` can read
  and screenshot, not invoke, expand or set a value.

## What is gated or not proven

These are built and refuse with `GATED` (or are not offered) until a live run proves them:

- **Terrain writes.** `wb_terrain_edit` reads are proven on a vanilla world. No terrain write has been
  proven, so every write action refuses.
- **Plugin runs.** `wb_plugin` lists plugins and reads their settings. Three classes are on the run
  allow-list and were run live with no dialog and the sandbox unchanged:
  `CameraOrientationTool` (World Editor), `SCR_LocLengthPlugin` (Localization Editor, with a string table
  open) and `SCR_CheckRuinModelsAndUsagePlugin` (Resource Manager). `run` refuses every other class.
- **Driving the GUI.** `wb_gui tree`, `find`, `screenshot` and `modals` read the window through UI
  Automation (opt-in, `ENFUSION_GUI=1`, Windows only). `invoke`, `expand` and `setValue` are gated, and
  no GUI row is enabled.
- **The Particle Editor.** No tool opens it: it crashed Workbench in an early probe. `wb_particle`
  previews an effect in the World Editor world and `particle` edits `.ptc` files offline.
- **Generators.** `wb_generator` `list` works. `attach`, `detach`, `regenerate`, `pointData` and `events`
  refuse with `GATED`: the handler switches for them are off.
- **Links and localization.** `wb_link open` (with `confirm`) refuses with `GATED`. `wb_localization`
  `buildRuntime` and `close` refuse with `GATED`.
- **Script language server.** Every `script_lsp` action answers `GATED` unless the server is started
  with `ENFUSION_SCRIPT_LSP=1`. Beyond that it needs `LSP_Enabled=1` in the Workbench ini, and it has not
  been run live without it.
- **Other limits found live:** Script Editor Save answers false; the AudioSystem does not run in edit
  mode; the three graph editors expose no document to save; `wb_settings` writes have no engine check
  yet; Workbench can crash on exit after some sub-editor tabs were read (below).
- **Known issue: intermittent crash on exit after Resource Manager sub-editors were read through `wb_gui`.**
  Workbench 1.9.0.37 can crash during its own exit, after the windows have closed: Crash Reporter opens
  and reports an access violation in Qt code. The crash is intermittent (the same steps exited cleanly in
  one session and crashed in another). It has been seen only in sessions where an imageset, layout or
  styles sub-editor tab (possibly with others) was opened and read with `wb_gui tree`, never after
  material, model or texture tabs alone. The close itself had completed: in the seven occurrences no data
  was lost and no project or world file changed. Until the cause is fixed, close imageset, layout and
  styles tabs by hand before exiting (the tools cannot close them yet). You can dismiss the Crash Reporter
  with Close or Cancel.
- **Handler build stamp.** On connect the server compares the build stamp the loaded handler scripts
  report with the bundle it ships. A mismatch (handlers from another version still loaded in the
  project) is logged as a warning, and every call that changes something is refused with
  `STAMP_MISMATCH` before anything is sent; read-only calls still answer. The refusal names both stamps.
  After an update, close Workbench and start it again through `wb_launch`, which reinstalls the handlers.
  `wb_launch` does not reinstall into a Workbench that is already running; if the project's handler
  folder already holds the current set, `wb_scripts reload` recompiles it in place. When the stamp cannot be
  read (handlers too old to report one, or Ping not answering), calls go on with the warning only.

## Checks not run before release

These checks were optional and were not run for 2.0.0. Treat what they cover as not proven.

**Offline**
- The full test suite, lint, type check, safety audits and tool-list check had not been run together on the
  final release tree when these notes were written, and neither had the test suite of the published copy.
- An independent check of the census answers by someone who had not seen the data.
- Contract and negative tests, and a confirmed risk class, for every census row.

**With a running Workbench**
- A start of the released server build against Workbench, and any live test set on the final handler set.
- A data build through `wb_build_data`, a completed navmesh bake, the engine check for `scenario_clone_area`,
  and the last batch of handler fixes.
- Loading a `server.json` written by `server_config` in a dedicated server.
- Loading a scratch `.ini` written by `wb_settings`, and restoring terrain files after a terrain write.
- The command-line options that build imagesets and resave data.
- A second clean pass of every live test set, and a trial on a real project.

**With someone at the screen**
- The parts of the live test sets that need a person at the mouse, on the final handler set.
- Context menus, and proof that each menu, toolbar, dialog and control row in the census can be driven.
- Opening an `.acp` file in the Audio Editor, the Behavior Editor screen, the Localization Editor "Columns"
  menu, the Styles menus, and the palette and channel-curve panels.

The census still has 6,975 rows without the proof they were meant to have: 5,598 are waiting for a live proof
and 1,377 have no way to be proven. No GUI control has been proven to work when pressed through the server.
(Counted before the last round of fixes.)

One census check, gate G9, fails with one row: leaving the Workbench command-line switch `-plugin` out of full
coverage is a default that the project owner has not signed off. `wb_cli_run` runs only the allow-listed plugin
through it.

## How to update

1. Close Workbench.
2. In your clone: `git pull`, then `npm install` and `npm run build`.
3. Add `ENFUSION_TOOLSET` to the `env` of your MCP registration if you want more than the core tools
   (for example `"env": { "ENFUSION_TOOLSET": "all" }` in the server's entry; Claude Desktop keeps it in
   `claude_desktop_config.json`). If you registered the server in more than one client, change each one.
4. Restart the MCP client. The server runs from `dist/`; a client keeps the old build until it restarts.
   The first start rebuilds the project index (schema v4 takes resource GUIDs from the `.meta` files):
   on a large addons folder the first answer can take more than a minute, and the index tools see no resources
   until that crawl ends.
5. Launch Workbench through `wb_launch` once so the 2.0 handler scripts replace the 1.x ones in your
   project. If the loaded handlers differ from the server's bundle, the server warns and says to
   restart Workbench through `wb_launch`.
6. Before you publish a mod, run `wb_cleanup` as before; `workshop_validate_manifest` still refuses a
   publish with the handler scripts in it. Both are extended tools: under the default core toolset add
   them with `ENFUSION_TOOLS=+wb_cleanup,+workshop_validate_manifest`.
