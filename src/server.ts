import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { registerApiSearch } from "./tools/api-search.js";
import { registerComponentSearch } from "./tools/component-search.js";
import { registerWikiSearch } from "./tools/wiki-search.js";
import { registerWikiRead } from "./tools/wiki-read.js";
import { registerProject } from "./tools/project.js";
import { registerScriptCreate } from "./tools/script-create.js";
import { registerPrefab } from "./tools/prefab.js";
import { registerMod } from "./tools/mod.js";
import { registerConfigCreate } from "./tools/config-create.js";
import { registerServerConfig } from "./tools/server-config.js";
import { registerLayoutCreate } from "./tools/layout-create.js";
import { registerCreateModPrompt } from "./prompts/create-mod.js";
import { registerModifyModPrompt } from "./prompts/modify-mod.js";
import { registerClassResource } from "./resources/class-resource.js";
import { registerPatternResource } from "./resources/pattern-resource.js";
import { registerGroupResource } from "./resources/group-resource.js";
import { SearchEngine } from "./index/search-engine.js";
import { PatternLibrary } from "./patterns/loader.js";
import { WorkbenchClient } from "./workbench/client.js";
import { registerWbLaunch } from "./tools/wb-launch.js";
import { registerWbConnect } from "./tools/wb-connect.js";
import { registerWbDiagnose } from "./tools/wb-diagnose.js";
import { registerWbReload } from "./tools/wb-reload.js";
import { registerWbEditorTools } from "./tools/wb-editor.js";
import { registerWbExecuteAction } from "./tools/wb-execute-action.js";
import { registerWbEntityTools } from "./tools/wb-entities.js";
import { registerWbComponent } from "./tools/wb-components.js";
import { registerWbTerrain } from "./tools/wb-terrain.js";
import { registerWbLayers } from "./tools/wb-layers.js";
import { registerWbResources } from "./tools/wb-resources.js";
import { registerWbPrefabs } from "./tools/wb-prefabs.js";
import { registerWbClipboard } from "./tools/wb-clipboard.js";
import { registerWbScriptEditor } from "./tools/wb-script-editor.js";
import { registerWbLocalization } from "./tools/wb-localization.js";
import { registerWbProjects } from "./tools/wb-projects.js";
import { registerWbValidate } from "./tools/wb-validate.js";
import { registerWbMeta } from "./tools/wb-meta.js";
import { registerScriptLsp, closeScriptLspSessions } from "./tools/script-lsp.js";
import { registerWbState } from "./tools/wb-state.js";
import { registerGameBrowse } from "./tools/game-browse.js";
import { registerGameRead } from "./tools/game-read.js";
import { registerAssetSearch } from "./tools/asset-search.js";
import { registerGameDuplicate } from "./tools/game-duplicate.js";
import { registerWbEntityDuplicate } from "./tools/wb-entity-duplicate.js";
import { registerWorkshopInfo } from "./tools/workshop-info.js";
import { registerScenarioTools } from "./tools/wb-scenario.js";
import { registerScenarioCreate } from "./tools/scenario-create.js";
import { registerAnimationGraph } from "./tools/animation-graph.js";
import { registerWbKnowledge } from "./tools/wb-knowledge.js";
import { registerBuildingSetup } from "./tools/building-setup.js";
import { openProjectIndex } from "./project-index/migrate.js";
import { crawlAsync, type CrawlSource } from "./project-index/crawler.js";
import { ProjectIndex } from "./project-index/project-index.js";
import { ProjectWatcher } from "./watch/project-watcher.js";
import { registerResolveGuid } from "./tools/resolve-guid.js";
import { registerFindReferences } from "./tools/find-references.js";
import { registerProjectIndexStatus } from "./tools/project-index-status.js";
import { registerFindUnusedResources } from "./tools/find-unused-resources.js";
import { registerFindBrokenRefs } from "./tools/find-broken-refs.js";
import { registerInheritanceChain } from "./tools/inheritance-chain.js";
import { registerListResources } from "./tools/list-resources.js";
import { registerListDependencies } from "./tools/list-dependencies.js";
import { registerLogsList } from "./tools/logs-list.js";
import { registerLogsTail } from "./tools/logs-tail.js";
import { registerLogsFilter } from "./tools/logs-filter.js";
import { registerLogsSummarizeErrors } from "./tools/logs-summarize-errors.js";
import { registerServerValidateConfig } from "./tools/server-validate-config.js";
import { registerWorldComposeSummary } from "./tools/world-compose-summary.js";
import { registerWorldValidateRefs } from "./tools/world-validate-refs.js";
import { registerWorldDiff } from "./tools/world-diff.js";
import { registerScenarioInspect } from "./tools/scenario-inspect.js";
import { registerScenarioDiff } from "./tools/scenario-diff.js";
import { registerWorkshopValidateManifest } from "./tools/workshop-validate-manifest.js";
import { registerWorkshopCheckDeps } from "./tools/workshop-check-deps.js";
import { registerWbValidateScripts } from "./tools/wb-validate-scripts.js";
import { registerWbCliRun } from "./tools/wb-cli-run.js";
import { registerWbBuildData } from "./tools/wb-build-data.js";
import { registerWbCensus } from "./tools/wb-census.js";
import { registerWbScripts } from "./tools/wb-scripts.js";
import { registerWbModule } from "./tools/wb-module.js";
import { registerWbPluginTool } from "./tools/wb-plugin.js";
import { registerWbContainer } from "./tools/wb-container.js";
import { registerWbEntity } from "./tools/wb-entity.js";
import { registerWbView } from "./tools/wb-view.js";
import { registerWbWorld } from "./tools/wb-world.js";
import { registerWbBiTool } from "./tools/wb-bi.js";
import { registerWbGui } from "./tools/wb-gui.js";
import { registerProjectValidate } from "./tools/project-validate.js";
import { registerMaterialInspect } from "./tools/material-inspect.js";
import { registerMaterialFindUnusedTextures } from "./tools/material-find-unused-textures.js";
import { registerMaterialDiff } from "./tools/material-diff.js";
import { registerUiLayoutInspect } from "./tools/ui-layout-inspect.js";
import { registerUiLocalizationAudit } from "./tools/ui-localization-audit.js";
import { registerUiLayoutValidate } from "./tools/ui-layout-validate.js";
import { registerUiExtractStrings } from "./tools/ui-extract-strings.js";
import { registerUiStylesInspect } from "./tools/ui-styles-inspect.js";
import { registerParticleInspect } from "./tools/particle-inspect.js";
import { registerBehaviorTree } from "./tools/behavior-tree.js";
import { registerMetaFile } from "./tools/meta-file.js";
import { registerImageset } from "./tools/imageset.js";
import { registerLayoutEdit } from "./tools/layout-edit.js";
import { registerConfigEdit } from "./tools/config-edit.js";
import { registerProjectSettings } from "./tools/project-settings.js";
import { registerStringTable } from "./tools/string-table.js";
import { registerAssetOrphanScan } from "./tools/asset-orphan-scan.js";
import { registerRefactorReplaceGuid } from "./tools/refactor-replace-guid.js";
import { registerRefactorRenameProjectId } from "./tools/refactor-rename-project-id.js";
import { registerRefactorNormalizeDependencies } from "./tools/refactor-normalize-dependencies.js";
import { registerRefactorRemoveUnused } from "./tools/refactor-remove-unused.js";
import { registerRefactorMoveResourcePath } from "./tools/refactor-move-resource-path.js";
import { registerScriptAnalyze } from "./tools/script-analyze.js";
import { registerScriptOverrides } from "./tools/script-overrides.js";
import { registerScriptFindRpcHandlers } from "./tools/script-find-rpc-handlers.js";
import { registerScriptExtractInterface } from "./tools/script-extract-interface.js";
import { registerScriptClassHierarchy } from "./tools/script-class-hierarchy.js";
import { registerScriptLint } from "./tools/script-lint.js";
import { registerScriptFormat } from "./tools/script-format.js";
import { registerRefactorMergeDuplicateGuids } from "./tools/refactor-merge-duplicate-guids.js";
import { registerTerrainInspect } from "./tools/terrain-inspect.js";
import { registerTerrainNavmeshStatus } from "./tools/terrain-navmesh-status.js";
import { registerTerrainRoadExportGraph } from "./tools/terrain-road-export-graph.js";
import { registerScenarioCloneArea } from "./tools/scenario-clone-area.js";
import { registerScenarioApplyTemplate } from "./tools/scenario-apply-template.js";
import { registerFactionCreate } from "./tools/faction-create.js";
import { registerFactionListUnits } from "./tools/faction-list-units.js";
import { registerGmSpawnListExport } from "./tools/gm-spawn-list-export.js";
import { registerAnimationFindUnusedClips } from "./tools/animation-find-unused-clips.js";
import { registerWeaponPoseLint } from "./tools/weapon-pose-lint.js";
import { registerServerLaunch } from "./tools/server-launch.js";
import { registerServerModList } from "./tools/server-mod-list.js";
import { registerServerScenarioPicker } from "./tools/server-scenario-picker.js";
import { registerServerHealthProbe } from "./tools/server-health-probe.js";
import { registerServerStop } from "./tools/server-stop.js";
import { registerMissionSetupPrompt } from "./prompts/mission-setup.js";
import { registerCharacterAnimPipelineGuidePrompt } from "./prompts/character-anim-pipeline-guide.js";
import { registerWbAnim } from "./tools/wb-anim.js";
import { registerWbAnimDebug } from "./tools/wb-anim-debug.js";
import { registerAnimationWorkspace } from "./tools/animation-workspace.js";
import { registerAnimationSet } from "./tools/animation-set.js";
import { registerProcAnim } from "./tools/procanim.js";
import { registerAudio } from "./tools/audio.js";
import { registerParticle } from "./tools/particle.js";
import { registerNavmesh } from "./tools/navmesh.js";
import { registerWbAudio } from "./tools/wb-audio.js";
import { registerWbParticle } from "./tools/wb-particle.js";
import { registerWbNavmesh } from "./tools/wb-navmesh.js";
import { registerWbWorldTools } from "./tools/wb-world-tools.js";
import { registerWbShape } from "./tools/wb-shape.js";
import { registerWbTerrainEdit } from "./tools/wb-terrain-edit.js";
import { registerWbGenerator } from "./tools/wb-generator.js";
import { registerWbSettings } from "./tools/wb-settings.js";
import { registerWbLink } from "./tools/wb-link.js";
import { registerWbDiag } from "./tools/wb-diag.js";
import { registerWbMenu } from "./tools/wb-menu.js";
import { logger } from "./utils/logger.js";
import { gateToolRegistration } from "./manifest/tiers.js";
import { existsSync } from "node:fs";
import type { Config } from "./config.js";

export function registerTools(rawServer: McpServer, config: Config): void {
  // ENFUSION_TOOLSET / ENFUSION_TOOLS gate every server.registerTool below (design section 7).
  const { server, stats } = gateToolRegistration(rawServer);
  const searchEngine = new SearchEngine(config.dataDir);
  const patterns = new PatternLibrary(config.patternsDir);

  // Phase 0 tools
  registerApiSearch(server, searchEngine);
  registerComponentSearch(server, searchEngine);
  registerWikiSearch(server, searchEngine);
  registerWikiRead(server, searchEngine);
  registerProject(server, config);

  // Phase 1 tools
  registerMod(server, config, searchEngine, patterns);
  registerScriptCreate(server, config, searchEngine);
  registerPrefab(server, config);

  // Phase 3 tools
  registerConfigCreate(server, config);
  registerServerConfig(server, config);
  registerLayoutCreate(server, config);

  // Workbench Live Control tools (Phase 4)
  const wbClient = new WorkbenchClient(config.workbenchHost, config.workbenchPort, config);
  registerWbLaunch(server, config, wbClient);
  registerWbConnect(server, wbClient, config);
  registerWbDiagnose(server, wbClient);
  registerWbReload(server, wbClient);
  registerWbEditorTools(server, wbClient);
  registerWbExecuteAction(server, wbClient);
  registerWbEntityTools(server, wbClient);
  registerWbComponent(server, wbClient);
  registerWbTerrain(server, wbClient);
  registerWbLayers(server, wbClient);
  registerWbResources(server, wbClient);
  registerWbPrefabs(server, wbClient);
  registerWbClipboard(server, wbClient);
  registerWbScriptEditor(server, wbClient);
  registerWbLocalization(server, wbClient);
  registerWbProjects(server, wbClient);
  registerWbValidate(server, wbClient, config);
  // Wave W2 (DEC-063 OD-2): import settings and material slots of a .meta, core tier.
  registerWbMeta(server, wbClient);
  registerWbState(server, wbClient);
  registerScenarioTools(server, wbClient);
  registerScenarioCreate(server, config);

  // Base game access tools
  registerGameBrowse(server, config);
  registerGameRead(server, config);
  registerAssetSearch(server, config);
  registerGameDuplicate(server, config, wbClient);
  registerWbEntityDuplicate(server, config, wbClient);
  registerWorkshopInfo(server, config);
  registerAnimationGraph(server, config);
  registerWbKnowledge(server);
  registerBuildingSetup(server, config);

  // Project-index tools (L1 — Goldwep fork addition)
  // mkdir the parent so better-sqlite3 doesn't fail opening the .db.
  // A file that cannot be opened (corrupt, a directory, unwritable, locked
  // past the busy timeout) must not take every other tool down with it: fall
  // back to an in-memory index, crawled and watched the same way but not kept
  // across restarts.
  let projectIndexDb: ReturnType<typeof openProjectIndex>;
  try {
    mkdirSync(dirname(config.projectIndexPath), { recursive: true });
    projectIndexDb = openProjectIndex(config.projectIndexPath);
  } catch (e) {
    logger.warn(
      `[server] project index ${config.projectIndexPath} could not be opened ` +
        `(${e instanceof Error ? e.message : String(e)}); using an in-memory index for this session`,
    );
    projectIndexDb = openProjectIndex(":memory:");
  }

  // L2-2: multi-source crawl at startup + watchers per source.
  // Sources that don't exist on disk are silently skipped — the crawler is
  // opportunistic and chokidar would error on a missing root.
  const sources: CrawlSource[] = [];
  if (existsSync(config.projectPath)) {
    sources.push({ path: config.projectPath, kind: "user" });
  }
  if (config.workshopPath && existsSync(config.workshopPath)) {
    sources.push({ path: config.workshopPath, kind: "workshop" });
  }
  if (existsSync(config.corePath)) {
    sources.push({ path: config.corePath, kind: "core" });
  }

  // Audit-fix C-1: defer the initial crawl off the synchronous startup path
  // so server.connect() can complete the MCP handshake within the client's
  // timeout window (Claude Code / Cursor use ~30s). For a multi-source crawl
  // spanning workshop subscriptions the walk can take many seconds; doing
  // it sync used to risk handshake-timeout shutdowns. Watchers below still
  // start synchronously — they're event-driven and don't block.
  // Each source is crawled with crawlAsync, which yields the event loop after
  // every project, so JSON-RPC traffic is read and answered during the walk
  // of a large source (a workshop folder) as well as between sources (A126).
  if (sources.length > 0) {
    logger.info(`[server] initial crawl (async): ${sources.length} source(s)`);
    const totals = { indexed: 0, found: 0, files: 0, refs: 0 };
    const crawlNext = async (i: number): Promise<void> => {
      if (i >= sources.length) {
        logger.info(
          `[server] initial crawl done: ${totals.indexed}/${totals.found} projects, ` +
            `${totals.files} files, ${totals.refs} refs`,
        );
        return;
      }
      try {
        const crawlResult = await crawlAsync(projectIndexDb, [sources[i]]);
        totals.indexed += crawlResult.projectsIndexed;
        totals.found += crawlResult.projectsFound;
        totals.files += crawlResult.files.filesScanned;
        totals.refs += crawlResult.refs.totalExtracted;
      } catch (e) {
        logger.warn(
          `[server] initial crawl of ${sources[i].path} failed (continuing): ${e instanceof Error ? e.message : String(e)}`,
        );
      }
      setImmediate(() => void crawlNext(i + 1));
    };
    setImmediate(() => void crawlNext(0));
  } else {
    logger.info("[server] no project-index sources resolved — index will be empty");
  }

  // Watchers per source. chokidar handles recursive walking. Extensions are
  // filtered inside the watcher; .pak / .rdb / .edds are ignored automatically.
  const watchers: ProjectWatcher[] = [];
  for (const source of sources) {
    const watcher = new ProjectWatcher(projectIndexDb, source.path, source.kind);
    try {
      watcher.start();
      watchers.push(watcher);
    } catch (e) {
      logger.warn(
        `[server] watcher start failed for ${source.path} (continuing): ${e instanceof Error ? e.message : String(e)}`,
      );
    }
  }

  // Clean shutdown: stop watchers + close DB on SIGINT/SIGTERM so file
  // handles release (matters on Windows). One-shot guard so repeated signals
  // don't double-stop the watchers (chokidar's close() handles re-entry but
  // we want a clean exit code regardless). The Workbench lease this server
  // holds (if any) is released first, and again on any process exit; the
  // release is best effort, never throws, and leaves another session's lease
  // alone.
  process.on("exit", () => {
    wbClient.releaseLease();
  });
  let shuttingDown = false;
  const handleShutdown = (): void => {
    if (shuttingDown) return;
    shuttingDown = true;
    wbClient.releaseLease();
    logger.info(`[server] shutting down — stopping ${watchers.length} watcher(s)`);
    Promise.all([...watchers.map((w) => w.stop()), closeScriptLspSessions()])
      .catch((e) => logger.debug(`[server] watcher stop error: ${e}`))
      .finally(() => {
        try {
          projectIndexDb.close();
        } catch {
          /* best-effort */
        }
        process.exit(0);
      });
  };
  process.on("SIGINT", handleShutdown);
  process.on("SIGTERM", handleShutdown);
  // The stdio transport ignores stdin EOF and the persistent watchers would
  // keep an orphan process alive (still holding the Workbench lease) after
  // the client closes the pipe. A Windows client that then terminates the
  // process runs no handler at all, so shut down on EOF ourselves.
  process.stdin.once("end", handleShutdown);
  process.stdin.once("close", handleShutdown);

  registerResolveGuid(server, projectIndexDb);
  registerFindReferences(server, projectIndexDb);
  registerProjectIndexStatus(server, projectIndexDb);

  // L2-4: five reverse-query tools backed by the L2-3 ProjectIndex wrapper.
  const projectIndex = new ProjectIndex(projectIndexDb);
  registerFindUnusedResources(server, projectIndex);
  registerFindBrokenRefs(server, projectIndex);
  registerInheritanceChain(server, projectIndex);
  registerListResources(server, projectIndex);
  registerListDependencies(server, projectIndex);

  // L3-4: logs cluster — pure-FS scan of Workbench/game log session dirs.
  registerLogsList(server, config);
  registerLogsTail(server, config);
  registerLogsFilter(server, config);
  registerLogsSummarizeErrors(server, config);

  // L3-3: server.json validator (uses RedactedServerConfig from L3-2).
  registerServerValidateConfig(server, config);

  // L3-5: world / scenario inspection (pure FS).
  registerWorldComposeSummary(server);
  registerWorldValidateRefs(server, projectIndex);
  registerWorldDiff(server, config);
  registerScenarioInspect(server);
  registerScenarioDiff(server);

  // L3-6: workshop pre-flight.
  registerWorkshopValidateManifest(server);
  registerWorkshopCheckDeps(server, projectIndex, config);

  // L3-7: Workbench CLI thin-wraps.
  registerWbValidateScripts(server, config, wbClient);
  registerWbCliRun(server, config);
  registerWbBuildData(server, config);

  // 2.0 census (Phase 1): offline queries over the ledger in data/census.
  registerWbCensus(server, config);
  // Phase 3 (DEC-048, 3.1 and 3.3): the new live tools; all four are core in src/manifest/tiers.ts.
  registerWbScripts(server, wbClient);
  registerWbModule(server, wbClient);
  registerWbPluginTool(server, wbClient);
  registerWbContainer(server, wbClient);
  // Wave W1 (DEC-061, phase5-w1-spec.md section 2): the World Editor core tools, core tier.
  registerWbEntity(server, wbClient);
  registerWbView(server, wbClient);
  registerWbWorld(server, wbClient, config);
  // Phase 3 (DEC-048, 3.5 and 3.6): extended tier; wb_gui also needs ENFUSION_GUI=1.
  registerWbBiTool(server, wbClient);
  registerWbGui(server);

  // L3-8: consolidated validator dispatcher.
  registerProjectValidate(server);

  // L4-3: material tools (material_inspect needs config for path resolution).
  registerMaterialInspect(server, projectIndex, config);
  registerMaterialFindUnusedTextures(server, projectIndex, config);
  registerMaterialDiff(server);

  // L4-4: UI tools (5).
  registerUiLayoutInspect(server);
  registerUiLocalizationAudit(server);
  registerUiLayoutValidate(server, projectIndex);
  registerUiExtractStrings(server);
  registerUiStylesInspect(server);

  // L4-5: particle inspect + cross-cutting asset orphan scan. particle_inspect is an alias of
  // particle inspect since W5 (DEC-068 OD-1).
  registerParticleInspect(server, projectIndex, config);
  registerAssetOrphanScan(server, projectIndex);

  // Phase 5: behavior trees as files (no script call edits a tree).
  registerBehaviorTree(server, config);
  // Waves W2 and W3 (DEC-063, DEC-065): offline file tools, extended tier.
  registerMetaFile(server, config);
  registerImageset(server, config);
  registerLayoutEdit(server, config);
  registerConfigEdit(server, config);
  registerProjectSettings(server, config);
  registerStringTable(server, config);
  // Wave W3 (DEC-063 OD-6): the Workbench language server client, extended tier; gated on P-W3-23.
  registerScriptLsp(server, config);

  // L5-1: first resource refactor primitive — GUID-replace across project.
  registerRefactorReplaceGuid(server, projectIndexDb, projectIndex, config);

  // L5-3: surgical .gproj ID rename.
  registerRefactorRenameProjectId(server, config);

  // L5-4: Dependencies block sort+dedupe+validate.
  registerRefactorNormalizeDependencies(server, projectIndex, config);

  // L5-6: dry-run removal-script generator for unused resources.
  registerRefactorRemoveUnused(server, projectIndex);

  // L5-2: rename a resource file + update every {GUID}<oldPath> ref.
  registerRefactorMoveResourcePath(server, projectIndexDb, projectIndex, config);

  // L6-3: first script tool using the L6-1/L6-2 mini-parser.
  registerScriptAnalyze(server);

  // L6-4: walks .c files for `modded class` chains.
  registerScriptOverrides(server);

  // L6-9: find [RPC(...)] / [RplProp] / custom-attribute methods.
  registerScriptFindRpcHandlers(server);

  // L6-8: emit a class's public-facing surface.
  registerScriptExtractInterface(server);

  // L6-7: walk class inheritance + modded chains as ASCII tree.
  registerScriptClassHierarchy(server);

  // L6-5: static analysis with 5 rules ported from BI formatter plugin.
  registerScriptLint(server, config);

  // L6-6: safe-subset formatter (trailing ws, blank runs, EOF newline).
  registerScriptFormat(server, config);

  // L5-5: diagnose duplicate-GUID collisions (closes L5).
  registerRefactorMergeDuplicateGuids(server, config);

  // L7-3: first live-Workbench tool — degrades to clear error if the
  // EMCP_WB_Terrain.c Enforce handler isn't deployed yet (see docs/L7-PLAN.md).
  registerTerrainInspect(server, wbClient);

  // L7-3a: navmesh tile coverage; an alias of wb_navmesh status since W5 (DEC-068 OD-1).
  registerTerrainNavmeshStatus(server, wbClient);

  // L7-3b: road graph extraction. Placeholder; wires to RoadNetworkManager next session.
  registerTerrainRoadExportGraph(server, wbClient);

  // L8 Wave 1 — scenario authoring + faction + GM spawn catalog (pure-FS).
  // scenario tools now take `config` to enforce projectPath containment
  // (audit-fix Sec H-3).
  registerScenarioCloneArea(server, config);
  registerScenarioApplyTemplate(server, config);
  registerFactionCreate(server, config);
  registerFactionListUnits(server, config);
  registerGmSpawnListExport(server, config);

  // L8 Wave 2 — animation extensions + server cluster.
  // server_stop added (audit-fix Arch C-2) to terminate the dedicated
  // server spawned by server_launch — closes the orphan-process gap.
  registerAnimationFindUnusedClips(server, config, projectIndex);
  registerWeaponPoseLint(server);
  registerServerLaunch(server, config);
  registerServerStop(server, config);
  registerServerModList(server, projectIndex);
  registerServerScenarioPicker(server, config, projectIndex);
  registerServerHealthProbe(server);

  // Wave W4 (DEC-067): animation, procedural animation; extended tier.
  registerWbAnim(server, wbClient, config);
  registerWbAnimDebug(server, wbClient);
  registerAnimationWorkspace(server, config, wbClient);
  registerAnimationSet(server, config);
  registerProcAnim(server, config);

  // Wave W5 (DEC-068): audio, particle, navmesh; extended tier. The .acp graph actions of audio
  // stay refused until probe P-W5-05 (OD-10).
  registerAudio(server, config);
  registerParticle(server, config);
  registerNavmesh(server, config);
  registerWbAudio(server, wbClient);
  registerWbParticle(server, wbClient);
  registerWbNavmesh(server, wbClient);

  // Wave W6 (DEC-069): World Editor plugin ports and shapes; extended tier.
  registerWbWorldTools(server, config, wbClient);
  registerWbShape(server, wbClient, config);
  // Wave W7 (DEC-075): terrain edits and generators, both extended.
  registerWbTerrainEdit(server, wbClient, config);
  registerWbGenerator(server, wbClient);
  // Wave W8 (DEC-076): settings, links, the Diag Menu and menus, all extended.
  registerWbSettings(server, {
    knownPaths: () => [config.projectPath, config.workbenchPath, config.gamePath].filter(Boolean),
  });
  registerWbLink(server, wbClient);
  registerWbDiag(server, wbClient);
  registerWbMenu(server, wbClient);

  // L8 Wave 3 — interactive prompts (per critic: not tools).
  registerMissionSetupPrompt(server);
  registerCharacterAnimPipelineGuidePrompt(server);

  // MCP Prompts
  registerCreateModPrompt(server, patterns);
  registerModifyModPrompt(server);

  // MCP Resources
  registerClassResource(server, searchEngine);
  registerPatternResource(server, patterns);
  registerGroupResource(server, searchEngine);

  const overrides = process.env.ENFUSION_TOOLS ? ` overrides=${process.env.ENFUSION_TOOLS}` : "";
  logger.info(
    `[server] toolset=${stats.toolset}${overrides}: ${stats.registered.length} tools registered, ${stats.skipped.length} skipped`,
  );
}
