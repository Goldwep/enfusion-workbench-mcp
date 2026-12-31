/**
 * The repo pointer generator (scripts/census/pointers/gen-repo.ts) on an in-memory handler and API:
 * the action a chain runs under, the MCP action it maps to, and the records PROOF-RULES.md 1.3
 * asks for. The E11 action index is built by hand here; E11's own reading has its own test.
 */
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it, expect } from "vitest";
import {
  actionIndex,
  actionOfChain,
  declaredDispatchRules,
  generateRepo,
  HANDLER_DIR,
  ledgerActionLinks,
  MECH_NET_API_HANDLER,
  MECH_PLUGIN_RUN,
} from "../../scripts/census/pointers/gen-repo.js";
import { CodeModel, codeFile, findChain, openRows } from "../../scripts/census/pointers/gen-script.js";
import type { Row } from "../../src/census/schemas.js";

const CORE = `class Class
{
	proto static Class Cast(Class from);
}
class Managed
{
}
class JsonApiStruct : Managed
{
}
class NetApiHandler
{
	JsonApiStruct GetRequest();
	JsonApiStruct GetResponse(JsonApiStruct request);
}
sealed class Workbench
{
	static proto WBModuleDef GetModule(typename type);
}
class WBModuleDef
{
}
class WorldEditor : WBModuleDef
{
	proto external WorldEditorAPI GetApi();
}
class WorldEditorAPI
{
	proto external bool BeginEntityAction(string name = "");
	proto external int GetSelectedEntitiesCount();
}
`;

const HANDLER = `class EMCP_WB_TRequest : JsonApiStruct
{
	string action;
}

class EMCP_WB_T : NetApiHandler
{
	override JsonApiStruct GetRequest()
	{
		return new EMCP_WB_TRequest();
	}

	override JsonApiStruct GetResponse(JsonApiStruct request)
	{
		EMCP_WB_TRequest req = EMCP_WB_TRequest.Cast(request);
		if (!req)
			return null;
		WorldEditor we = Workbench.GetModule(WorldEditor);
		WorldEditorAPI api = we.GetApi();
		if (req.action == "begin")
			Begin(api);
		else if (req.action == "count")
			api.GetSelectedEntitiesCount();
		return null;
	}

	protected void Begin(WorldEditorAPI api)
	{
		api.BeginEntityAction();
	}
}
`;

const FILE = `${HANDLER_DIR}/EMCP_WB_T.c`;
const lineOf = (needle: string): number => HANDLER.split("\n").findIndex((l) => l.includes(needle)) + 1;

function model(): CodeModel {
  return new CodeModel([
    codeFile("pak", "core/data.pak", "scripts/Core/proto/Types.c", CORE),
    codeFile("repo", "", FILE, HANDLER),
  ]);
}

const IDX = actionIndex({
  handlers: [
    {
      cls: "EMCP_WB_T",
      file: FILE,
      line: lineOf("class EMCP_WB_T :"),
      getModules: [],
      runtimeModuleArgs: [],
      actions: [
        { action: "begin", line: lineOf('"begin"'), placeholder: false, apiCalls: [], synthetic: false },
        { action: "count", line: lineOf('"count"'), placeholder: false, apiCalls: [], synthetic: false },
      ],
    },
  ],
  toolActions: [
    { tool: "wb_t", value: "begin", links: [{ handler: "EMCP_WB_T", action: "begin" }] },
    { tool: "wb_t", value: "count", links: [{ handler: "EMCP_WB_T", action: "count" }] },
    { tool: "wb_u", value: "count", links: [{ handler: "EMCP_WB_T", action: "count" }] },
  ] as never,
});

function row(id: string, dim = "api", kind = "method"): Row {
  return {
    id,
    dim,
    kind,
    tier: "T2",
    target_tier: "T5",
    paths: [{ path: "net-api-handler", status: "candidate" }],
    aggregate: false,
  } as unknown as Row;
}

const ROWS = [
  row("api:WorldEditorAPI.BeginEntityAction/1"),
  row("api:WorldEditorAPI.GetSelectedEntitiesCount/0"),
  row("api:Workbench.GetModule/1", "api", "static-method"),
  row("mcp:handler-action/EMCP_WB_T.begin", "mcp", "handler-action"),
  row("mcp:handler-action/EMCP_WB_T.count", "mcp", "handler-action"),
  row("net:handler/EMCP_WB_T", "net", "net-handler"),
];
const ALL_IDS = new Set([...ROWS.map((r) => r.id), "mcp:action/wb_t.begin", "mcp:action/wb_t.count", "mcp:action/wb_u.count"]);
const GEN = { name: "repo", version: "1.0.0", commit: "a".repeat(40) };

function run(dirty: Set<string> = new Set()) {
  return generateRepo(model(), IDX, openRows(ROWS, []), ALL_IDS, "1.9.0.42", "a".repeat(40), dirty, GEN, "2026-12-18T00:00:00.000Z");
}

describe("MCP actions from the ledger's links (review defect 2)", () => {
  // E11 links every action of a tool to the handler action (wb_entity_modify.addArrayItem to
  // ModifyEntity.listArrayItems, f0bf8335); the ledger row's own links name the real sender.
  const e11 = actionIndex({
    handlers: [
      {
        cls: "EMCP_WB_T",
        file: FILE,
        line: lineOf("class EMCP_WB_T :"),
        getModules: [],
        runtimeModuleArgs: [],
        actions: [
          { action: "begin", line: lineOf('"begin"'), placeholder: false, apiCalls: [], synthetic: false },
          { action: "count", line: lineOf('"count"'), placeholder: false, apiCalls: [], synthetic: false },
        ],
      },
    ],
    toolActions: [
      { tool: "wb_a", value: "addItem", links: [{ handler: "EMCP_WB_T", action: "begin" }, { handler: "EMCP_WB_T", action: "count" }] },
      { tool: "wb_t", value: "begin", links: [{ handler: "EMCP_WB_T", action: "begin" }] },
      { tool: "wb_t", value: "count", links: [{ handler: "EMCP_WB_T", action: "count" }] },
    ] as never,
  });
  const ledger = [
    { id: "mcp:handler-action/EMCP_WB_T.begin", mcp: [{ action: "mcp:action/wb_t.begin", role: "read" as const }] },
    {
      id: "mcp:handler-action/EMCP_WB_T.count",
      mcp: [
        { action: "mcp:action/wb_t.count", role: "read" as const },
        { action: "mcp:action/wb_u.count", role: "drive" as const },
      ],
    },
    { id: "api:X.y/0", mcp: [{ action: "mcp:action/wb_t.begin", role: "read" as const }] },
  ];
  const ids = new Set([...ALL_IDS, "mcp:action/wb_a.addItem"]);
  const gen = (idx: typeof e11) => generateRepo(model(), idx, openRows(ROWS, []), ids, "1.9.0.42", "a".repeat(40), new Set(), GEN, "2026-12-18T00:00:00.000Z");

  it("reads handler-action rows only, drive links first", () => {
    expect([...ledgerActionLinks(ledger)]).toEqual([
      ["EMCP_WB_T.begin", ["mcp:action/wb_t.begin"]],
      ["EMCP_WB_T.count", ["mcp:action/wb_u.count", "mcp:action/wb_t.count"]],
    ]);
  });

  it("E11's alphabetical first match names another tool's action; the ledger's links do not", () => {
    const begin = (r: ReturnType<typeof gen>) =>
      r.pointers.find((p) => p.row === "mcp:handler-action/EMCP_WB_T.begin" && p.claim === "dispatches")?.mcp_action;
    expect(begin(gen(e11))).toBe("mcp:action/wb_a.addItem");
    const fixed = gen({ ...e11, mcp: ledgerActionLinks(ledger) });
    expect(begin(fixed)).toBe("mcp:action/wb_t.begin");
    expect(fixed.pointers.find((p) => p.row === "api:WorldEditorAPI.GetSelectedEntitiesCount/0")?.mcp_action).toBe("mcp:action/wb_u.count");
    expect(fixed.pointers.every((p) => p.mcp_action !== "mcp:action/wb_a.addItem")).toBe(true);
  });

  it("a branch line naming two actions gives no handler action", () => {
    const h = e11.handlers.get("EMCP_WB_T")!;
    const same = { ...e11, handlers: new Map([["EMCP_WB_T", { ...h, actions: h.actions.map((a) => ({ ...a, line: lineOf('"begin"') })) }]]) };
    const m = model();
    const begin = m.classes.get("EMCP_WB_T")?.methods.get("Begin")?.[0];
    const c = begin?.calls.find((x) => x.name === "BeginEntityAction");
    const ch = findChain(m, begin as never, c?.tok as number, (x) => x.name === "GetResponse");
    if ("hops" in ch) expect(actionOfChain(same, ch.hops)).toBe("two action branches on one line");
    else throw new Error(ch.reason);
  });
});

describe("actionOfChain", () => {
  it("reads the action from the branch guard of the handler hop", () => {
    const m = model();
    const begin = m.classes.get("EMCP_WB_T")?.methods.get("Begin")?.[0];
    const c = begin?.calls.find((x) => x.name === "BeginEntityAction");
    const ch = findChain(m, begin as never, c?.tok as number, (x) => x.name === "GetResponse");
    expect("hops" in ch).toBe(true);
    if ("hops" in ch) expect(actionOfChain(IDX, ch.hops)).toEqual({ handler: "EMCP_WB_T", action: "begin" });
  });
});

describe("generateRepo", () => {
  const res = run();
  const by = (r: string, claim: string) => res.pointers.filter((p) => p.row === r && p.claim === claim);

  it("emits calls with receiver, callee, handler and the MCP action of the branch", () => {
    const [p] = by("api:WorldEditorAPI.BeginEntityAction/1", "calls");
    expect(p).toMatchObject({
      kind: "repo",
      file: FILE,
      line: lineOf("api.BeginEntityAction()"),
      commit: "a".repeat(40),
      symbol: "BeginEntityAction",
      mcp_action: "mcp:action/wb_t.begin",
      handler: { class: "EMCP_WB_T", method: "Begin" },
      enclosing: { class: "EMCP_WB_T", member: "Begin", visibility: "protected" },
      receiver_type: "WorldEditorAPI",
      callee: "api:WorldEditorAPI.BeginEntityAction/1",
      confidence: "V",
    });
    const chain = p.chain as { at: string; guards: { cond: string; side: string }[] }[];
    expect(chain[0].at.endsWith("@EMCP_WB_T.GetResponse")).toBe(true);
    expect(chain[0].guards).toEqual([
      expect.objectContaining({ cond: "!req", side: "else" }),
      expect.objectContaining({ cond: 'req.action == "begin"', side: "then" }),
    ]);
  });

  it("names the first MCP action and counts the others", () => {
    const [p] = by("api:WorldEditorAPI.GetSelectedEntitiesCount/0", "calls");
    expect(p.mcp_action).toBe("mcp:action/wb_t.count");
    expect(String(p.notes)).toContain("1 more MCP action");
  });

  it("gives no pointer to a line every action reaches", () => {
    expect(by("api:Workbench.GetModule/1", "calls")).toHaveLength(0);
    expect(res.skipped["calls (call sites): line runs before the action dispatch (every action reaches it)"]).toBe(1);
  });

  it("emits dispatches on the branch line for each handler action", () => {
    const [b] = by("mcp:handler-action/EMCP_WB_T.begin", "dispatches");
    expect(b).toMatchObject({ line: lineOf('"begin"'), symbol: "begin", mcp_action: "mcp:action/wb_t.begin" });
    const [c] = by("mcp:handler-action/EMCP_WB_T.count", "dispatches");
    const guards = (c.chain as { guards: { cond: string; side: string }[] }[])[0].guards;
    expect(guards.map((g) => `${g.side}:${g.cond}`)).toEqual(["else:!req", 'else:req.action == "begin"']);
  });

  it("emits declares for the handler class", () => {
    const [d] = by("net:handler/EMCP_WB_T", "declares");
    expect(d).toMatchObject({ symbol: "EMCP_WB_T", chain: [], mcp_action: "mcp:action/wb_t.begin" });
  });

  it("cites no line of a file that differs from HEAD", () => {
    const dirty = run(new Set([FILE]));
    expect(dirty.pointers).toHaveLength(0);
  });
});

describe("mechanism pointers", () => {
  it("anchors each handler's GetResponse as its dispatcher, under the proposed id when no rule is declared", () => {
    const res = run();
    expect(res.pointers.some((p) => String(p.row).startsWith("mech:"))).toBe(false);
    const [m] = res.mech.filter((p) => p.row === `mech:${MECH_NET_API_HANDLER}`);
    expect(m).toMatchObject({
      claim: "dispatches",
      line: lineOf("override JsonApiStruct GetResponse"),
      symbol: "GetResponse",
      mechanism: MECH_NET_API_HANDLER,
      mcp_action: "mcp:action/wb_t.begin",
      enclosing: { class: "EMCP_WB_T", member: "GetResponse", visibility: "public" },
    });
    const chain = m.chain as { at: string; to: string; guards: unknown[] }[];
    expect(chain).toHaveLength(1);
    expect(chain[0].at.endsWith("@EMCP_WB_T.GetResponse")).toBe(true);
    expect(chain[0].guards).toEqual([]);
  });

  it("takes the rule id mechanisms.json declares for the handler", () => {
    const res = generateRepo(model(), IDX, openRows(ROWS, []), ALL_IDS, "1.9.0.42", "a".repeat(40), new Set(), GEN, "2026-12-18T00:00:00.000Z", new Map([["EMCP_WB_T", "M-net-api-t-1"]]));
    expect(res.mech.map((p) => [p.row, p.mechanism])).toEqual([["mech:M-net-api-t-1", "M-net-api-t-1"]]);
  });

  it("stamps a declared handler's rule on row pointers whose chain starts at its GetResponse", () => {
    const declared = new Map([["EMCP_WB_T", "M-net-api-t-1"]]);
    const res = generateRepo(model(), IDX, openRows(ROWS, []), ALL_IDS, "1.9.0.42", "a".repeat(40), new Set(), GEN, "2026-12-18T00:00:00.000Z", declared);
    const rows = res.pointers.filter((p) => p.claim === "calls" || p.claim === "dispatches");
    expect(rows.length).toBeGreaterThan(0);
    for (const p of rows) {
      expect((p.chain as { at: string }[])[0].at.endsWith("@EMCP_WB_T.GetResponse")).toBe(true);
      expect(p.mechanism).toBe("M-net-api-t-1");
    }
    // Stamped row pointers stay with the row pointers; only mech: rows are staged apart.
    expect(res.pointers.every((p) => !String(p.row).startsWith("mech:"))).toBe(true);
    expect(res.mech.every((p) => String(p.row).startsWith("mech:"))).toBe(true);
    expect(res.covered.calls).toBe(run().covered.calls);
    expect(res.covered.dispatches).toBe(run().covered.dispatches);
    // A declares pointer has no chain to a dispatcher and keeps null.
    expect(res.pointers.filter((p) => p.claim === "declares").every((p) => p.mechanism === null)).toBe(true);
    // Ids do not move: pointerId excludes mechanism.
    expect(res.pointers.map((p) => p.id).sort()).toEqual(run().pointers.map((p) => p.id).sort());
  });

  it("keeps mechanism null for a handler no rule is declared for", () => {
    const res = generateRepo(model(), IDX, openRows(ROWS, []), ALL_IDS, "1.9.0.42", "a".repeat(40), new Set(), GEN, "2026-12-18T00:00:00.000Z", new Map([["EMCP_WB_Other", "M-net-api-o-1"]]));
    expect(res.pointers.length).toBeGreaterThan(0);
    expect(res.pointers.every((p) => p.mechanism === null)).toBe(true);
  });

  it("reads the declared dispatcher rules by the class their what names", () => {
    const dir = mkdtempSync(join(tmpdir(), "mech-"));
    const file = join(dir, "mechanisms.json");
    writeFileSync(
      file,
      JSON.stringify([
        { id: "M-net-api-t-1", what: "EMCP_WB_T.GetResponse dispatches on req.action to the action method." },
        { id: "M-cli-x-1", what: "The engine command-line parser." },
      ]),
    );
    expect([...declaredDispatchRules(file)]).toEqual([["EMCP_WB_T", "M-net-api-t-1"]]);
    expect(declaredDispatchRules(join(dir, "absent.json")).size).toBe(0);
    rmSync(dir, { recursive: true, force: true });
  });

  it("anchors the plugin Run call with its receiver, callee and chain", () => {
    const core = `${CORE}
class WorkbenchPlugin
{
	void Run();
}
`;
    const handler = `class EMCP_WB_PRequest : JsonApiStruct
{
	string action;
}

class EMCP_WB_P : NetApiHandler
{
	override JsonApiStruct GetResponse(JsonApiStruct request)
	{
		EMCP_WB_PRequest req = EMCP_WB_PRequest.Cast(request);
		WorkbenchPlugin plugin = new WorkbenchPlugin();
		if (req.action == "run")
			plugin.Run();
		return null;
	}
}
`;
    const file = `${HANDLER_DIR}/EMCP_WB_P.c`;
    const line = handler.split("\n").findIndex((l) => l.includes("plugin.Run()")) + 1;
    const m = new CodeModel([codeFile("pak", "core/data.pak", "scripts/Core/proto/Types.c", core), codeFile("repo", "", file, handler)]);
    const idx = actionIndex({
      handlers: [
        {
          cls: "EMCP_WB_P",
          file,
          line: 6,
          getModules: [],
          runtimeModuleArgs: [],
          actions: [{ action: "run", line: line - 1, placeholder: false, apiCalls: [], synthetic: false }],
        },
      ],
      toolActions: [{ tool: "wb_plugin", value: "run", links: [{ handler: "EMCP_WB_P", action: "run" }] }] as never,
    });
    const res = generateRepo(m, idx, new Map(), new Set(["mcp:action/wb_plugin.run"]), "1.9.0.42", "a".repeat(40), new Set(), GEN, "2026-12-18T00:00:00.000Z");
    const [p] = res.mech.filter((x) => x.row === `mech:${MECH_PLUGIN_RUN}`);
    expect(p).toMatchObject({
      claim: "calls",
      line,
      symbol: "Run",
      receiver_type: "WorkbenchPlugin",
      callee: "api:WorkbenchPlugin.Run/0",
      mechanism: MECH_PLUGIN_RUN,
      mcp_action: "mcp:action/wb_plugin.run",
    });
    const guards = (p.chain as { guards: { cond: string; side: string }[] }[])[0].guards;
    expect(guards).toEqual([expect.objectContaining({ cond: 'req.action == "run"', side: "then" })]);
  });
});
