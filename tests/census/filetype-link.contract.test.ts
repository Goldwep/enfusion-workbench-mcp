/**
 * File-type rows: the extension is named where the linked tool action handles it (T3 contract).
 *
 * Each case is one file-type ledger row and the tool action linked to it (the link is read).
 * The case passes only while
 *   - the tool registers under ENFUSION_TOOLSET=all and the action is a value of its action
 *     parameter (or the tool has none and the action is run);
 *   - `site` (a literal piece of code, comments dropped, whitespace collapsed) is in the cited
 *     file and quotes the extension: a use in code, never a describe string or a comment;
 *   - every `reach` snippet is in its file: they show the action's dispatch reaching the site.
 * It proves the link and the extension rule are in the code, not that the action works on a real
 * file of that type: T5 needs a live run. Chosen by reading each handler (t3-file-cli, 2026-12-18).
 * .aex and .asy are not listed: their only action, wb_anim check, answers GATED
 * (ANIM_GATES.checkLogMarkers) and sends nothing, so it links neither (review of 2026-12-19).
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { codeOf, norm, registerAll, selectorOf, shapeOf, tokenRe, type ToolDef } from "./t3-link-harness.js";

type Case = [census: string, tool: string, action: string, file: string, site: string, reach: [file: string, snippet: string][]];

const CASES: Case[] = [
  ["census:file:.acp","audio","inspect","src/formats/audio-model.ts","if (p.endsWith(\".acp\")) return \"acp\";",[["src/tools/audio.ts","const kind = kindOfPath(rel);"],["src/tools/audio.ts","const loc = locate(req.path, root);"],["src/tools/audio.ts","inspect: inspectRead,"]]],
  ["census:file:.sig","audio","signal","src/formats/audio-model.ts","if (p.endsWith(\".sig\")) return \"sig\";",[["src/tools/audio.ts","const kind = kindOfPath(rel);"],["src/tools/audio.ts","const loc = locate(req.path, root);"],["src/tools/audio.ts","signal: signalRead,"]]],
  ["census:file:.afm","audio","mixer","src/formats/audio-model.ts","if (p.endsWith(\".afm\")) return \"afm\";",[["src/tools/audio.ts","const kind = kindOfPath(rel);"],["src/tools/audio.ts","const loc = locate(req.path, root);"],["src/tools/audio.ts","mixer: mixerRead,"]]],
  ["census:file:.snd","audio","refs","src/formats/audio-model.ts","if (p.endsWith(\".snd\") || p.endsWith(\".wav\")) return \"sample\";",[["src/tools/audio.ts","refs: refsRead,"],["src/tools/audio.ts","refsOf(c.model).map("]]],
  ["census:file:.agf","animation_graph","inspect","src/tools/animation-graph.ts","else if (ext === \".agf\") summary = formatAgfTree(parseAgfToStruct(content));",[["src/tools/animation-graph.ts","case \"inspect\": return doInspect(a, config);"],["src/tools/animation-graph.ts","if (!INSPECT_EXTENSIONS.includes(ext)) {"]]],
  ["census:file:.agr","animation_graph","inspect","src/tools/animation-graph.ts","if (ext === \".agr\") summary = formatAgrSummary(parseAgrToStruct(content));",[["src/tools/animation-graph.ts","case \"inspect\": return doInspect(a, config);"],["src/tools/animation-graph.ts","if (!INSPECT_EXTENSIONS.includes(ext)) {"]]],
  ["census:file:.ast","animation_graph","inspect","src/tools/animation-graph.ts","else if (ext === \".ast\") summary = formatAstSummary(parseAstToStruct(content));",[["src/tools/animation-graph.ts","case \"inspect\": return doInspect(a, config);"],["src/tools/animation-graph.ts","if (!INSPECT_EXTENSIONS.includes(ext)) {"]]],
  ["census:file:.asi","animation_graph","inspect","src/tools/animation-graph.ts","else if (ext === \".asi\") summary = formatAsiSummary(parseAsiToStruct(content));",[["src/tools/animation-graph.ts","case \"inspect\": return doInspect(a, config);"],["src/tools/animation-graph.ts","if (!INSPECT_EXTENSIONS.includes(ext)) {"]]],
  ["census:file:.aw","animation_graph","inspect","src/tools/animation-graph.ts","const INSPECT_EXTENSIONS = [\".agr\", \".agf\", \".ast\", \".asi\", \".aw\"];",[["src/tools/animation-graph.ts","case \"inspect\": return doInspect(a, config);"],["src/tools/animation-graph.ts","if (!INSPECT_EXTENSIONS.includes(ext)) {"],["src/tools/animation-graph.ts","else summary = formatAwSummary(parseAwToStruct(content));"]]],
  ["census:file:.bt","behavior_tree","inspect","src/tools/behavior-tree.ts","if (!clean.toLowerCase().endsWith(\".bt\"))",[["src/tools/behavior-tree.ts","if (action === \"inspect\" || action === \"validate\") {"],["src/tools/behavior-tree.ts","const src = readSource(path, root, config);"]]],
  ["census:file:.c","script_format","run","src/tools/script-format.ts","if (!script_path.toLowerCase().endsWith(\".c\")) {",[]],
  ["census:file:.conf","navmesh","config","src/tools/navmesh.ts","requireExt(l.rel, [\".conf\"], \"config\");",[["src/tools/navmesh.ts","case \"config\": return doConfig(args, ctx);"]]],
  ["census:file:.edds","material_find_unused_textures","run","src/tools/material-find-unused-textures.ts","const allEdds = walkExtensions(scanRoot, new Set([\".edds\"]));",[]],
  ["census:file:.emat","material_find_unused_textures","run","src/tools/material-find-unused-textures.ts","if (extname(row.file_path).toLowerCase() !== \".emat\") continue;",[]],
  ["census:file:.et","mod","validate","src/tools/mod.ts","const allPrefabs = findFiles(projectPath, \".et\");",[["src/tools/mod.ts","prefabs: () => checkPrefabs(basePath),"]]],
  ["census:file:.gproj","workshop_check_deps","run","src/tools/workshop-check-deps.ts","if (extname(fullPath).toLowerCase() !== \".gproj\") {",[]],
  ["census:file:.imageset","imageset","read","src/tools/imageset.ts","if (!rel.toLowerCase().endsWith(\".imageset\")) bad(",[["src/tools/imageset.ts","const loc = locate(req.path, root);"],["src/tools/imageset.ts","req.action === \"read\" ? readAction(req, loc, config)"]]],
  ["census:file:.ini","wb_settings","stores","src/tools/wb-settings.ts",".filter((f) => f.toLowerCase().endsWith(\".ini\"))",[["src/tools/wb-settings.ts","scratchFiles: scratchFiles(ctx),"],["src/tools/wb-settings.ts","return storesAction(ctx);"]]],
  ["census:file:.layer","world_diff","run","src/tools/world-diff.ts","if (extname(filePath).toLowerCase() !== \".layer\" && nodes.length === 1) return nodes[0];",[["src/tools/world-diff.ts","const beforeNode = parseEntityContainer(beforeText, before_path);"]]],
  ["census:file:.layout","layout_edit","read","src/tools/layout-edit.ts","if (!rel.toLowerCase().endsWith(\".layout\")) throw bad(",[["src/tools/layout-edit.ts","if (a.action === \"read\") { const ctx = loadCtx(a, config, false);"]]],
  ["census:file:.log","logs_list","run","src/logs/parser.ts",".filter((e) => e.isFile() && e.name.toLowerCase().endsWith(\".log\"))",[["src/logs/parser.ts","const logFiles = collectLogFiles(absPath);"],["src/tools/logs-list.ts","const sessions = listSessions(rootPath);"]]],
  ["census:file:.meta","meta_file","read","src/tools/meta-file.ts","if (res.toLowerCase().endsWith(\".meta\")) {",[["src/tools/meta-file.ts","const loc = locateMeta(a.path, root, config, false);"],["src/tools/meta-file.ts","if (a.action === \"read\") return doRead(a, root, config);"]]],
  ["census:file:.nmn","navmesh","tiles","src/tools/navmesh.ts","requireExt(l.rel, [\".nmn\"], \"tiles\");",[["src/tools/navmesh.ts","case \"tiles\": return doTiles(args, ctx);"]]],
  ["census:file:.pak","game_browse","run","src/pak/vfs.ts","extname(e.name).toLowerCase() === \".pak\"",[["src/tools/game-browse.ts","const pakVfs = PakVirtualFS.get(config.gamePath);"]]],
  ["census:file:.pap","procanim","inspect","src/tools/procanim.ts","const ext = rel.toLowerCase().endsWith(\".pap\")",[["src/tools/procanim.ts","const loc = locate(req.path!, root);"],["src/tools/procanim.ts","case \"inspect\": return inspectAction(req, loc, config);"]]],
  ["census:file:.ptc","particle","inspect","src/tools/particle.ts","const isPtc = (s: string) => s.toLowerCase().endsWith(\".ptc\");",[["src/tools/particle.ts","if (!isPtc(rel)) bad("],["src/tools/particle.ts","case \"inspect\": {"]]],
  ["census:file:.st","string_table","create","src/tools/string-table.ts","needExt(rel, \".st\", \"path\");",[["src/tools/string-table.ts","return actionCreate(root, args);"]]],
  ["census:file:.styles","ui_layout_validate","run","src/tools/ui-layout-validate.ts","if (!row.file_path.toLowerCase().endsWith(\".styles\")) continue;",[["src/tools/ui-layout-validate.ts","? collectIndexedStyleNames(index, (p) => readFileSync(p, \"utf-8\"))"]]],
  ["census:file:.ae","wb_anim","aeRead","src/tools/wb-anim.ts","if (extOf(str(p.path)) !== \".ae\") return",[["src/tools/wb-anim.ts","if (action === \"aeRead\") {"]]],
  ["census:file:.txa","wb_anim","txaRead","src/tools/wb-anim.ts","if (extOf(str(p.path)) !== \".txa\") return",[["src/tools/wb-anim.ts","if (action === \"txaRead\" || action === \"txaEdit\") {"]]],
  ["census:file:.siga","procanim","inspect","src/tools/procanim.ts",": rel.toLowerCase().endsWith(\".siga\")",[["src/tools/procanim.ts","const loc = locate(req.path!, root);"],["src/tools/procanim.ts","case \"inspect\": return inspectAction(req, loc, config);"]]],
  ["census:file:.gamemat","config_edit","read","src/tools/config-edit.ts","\".conf\", \".emat\", \".gamemat\", \".physmat\", \".vhcsurf\", \".styles\", ] as const;",[["src/tools/config-edit.ts","if (!(CONFIG_EDIT_EXTENSIONS as readonly string[]).includes(extOf(rel))) {"],["src/tools/config-edit.ts","const l = locate(args.path, root, config, args.action === \"read\");"],["src/tools/config-edit.ts","if (args.action === \"read\") return doRead(args, l, config);"]]],
  ["census:file:.physmat","config_edit","read","src/tools/config-edit.ts","\".conf\", \".emat\", \".gamemat\", \".physmat\", \".vhcsurf\", \".styles\", ] as const;",[["src/tools/config-edit.ts","if (!(CONFIG_EDIT_EXTENSIONS as readonly string[]).includes(extOf(rel))) {"],["src/tools/config-edit.ts","const l = locate(args.path, root, config, args.action === \"read\");"],["src/tools/config-edit.ts","if (args.action === \"read\") return doRead(args, l, config);"]]],
  ["census:file:.vhcsurf","config_edit","read","src/tools/config-edit.ts","\".conf\", \".emat\", \".gamemat\", \".physmat\", \".vhcsurf\", \".styles\", ] as const;",[["src/tools/config-edit.ts","if (!(CONFIG_EDIT_EXTENSIONS as readonly string[]).includes(extOf(rel))) {"],["src/tools/config-edit.ts","const l = locate(args.path, root, config, args.action === \"read\");"],["src/tools/config-edit.ts","if (args.action === \"read\") return doRead(args, l, config);"]]],
];

let defs: Map<string, ToolDef>;
let cleanup: () => void;
beforeAll(() => ({ defs, cleanup } = registerAll()));
afterAll(() => cleanup());

describe("file-type rows name the extension where the linked action handles it", () => {
  it.each(CASES)("%s via %s.%s", (census, tool, action, file, site, reach) => {
    const def = defs.get(tool);
    expect(def, `${tool} is registered`).toBeDefined();
    const shape = shapeOf(def!);
    const param = selectorOf(shape);
    if (param) expect(shape[param].safeParse(action).success, `${tool} accepts ${action}`).toBe(true);
    else expect(action).toBe("run");
    const token = census.replace(/^census:file:/, "");
    expect(site, "the site quotes the extension").toMatch(tokenRe(census, token));
    expect(codeOf(file), `${file} holds the site`).toContain(norm(site));
    for (const [f, s] of reach) expect(codeOf(f), `${f} holds ${s}`).toContain(norm(s));
  });
});
