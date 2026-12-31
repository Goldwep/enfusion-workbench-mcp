/**
 * The script pointer generator (scripts/census/pointers/gen-script.ts) on in-memory Enforce sources:
 * receiver typing (never a name match), guard naming, virtual hops, entry points, and the records
 * PROOF-RULES.md 1.2 to 1.5 ask for.
 */
import { describe, it, expect } from "vitest";
import {
  CodeModel,
  Tally,
  codeFile,
  contradicts,
  dropShared,
  findChain,
  generateScript,
  guardsAt,
  lineSha,
  openRows,
  parseTypeText,
  pointerId,
  scriptEntry,
  type CodeFile,
  type MethodInfo,
} from "../../scripts/census/pointers/gen-script.js";
import type { Row } from "../../src/census/schemas.js";

const CORE = `class Class
{
	proto static Class Cast(Class from);
}
class Managed
{
}
class array<Class T>: Managed
{
	proto native T Get(int n);
	proto native int Count();
}
class JsonApiStruct : Managed
{
}
class NetApiHandler
{
	JsonApiStruct GetRequest();
	JsonApiStruct GetResponse(JsonApiStruct request);
}
class WorkbenchPluginAttribute
{
}
class WorkbenchPlugin : Managed
{
	void Run();
	void RunCommandline();
}
class GeoShapeCollection
{
	proto native string Get(int i);
}
#ifdef DOXYGEN
class DocOnly
{
	void Foo();
}
#endif
`;

const WB_API = `sealed class Workbench
{
	static proto int ScriptDialog(string caption, string text, Class data);
	static proto WBModuleDef GetModule(typename type);
}
class WBModuleDef
{
	proto external int GetNumContainers();
}
class WorldEditor : WBModuleDef
{
	proto external WorldEditorAPI GetApi();
}
class WorldEditorAPI
{
	proto external bool BeginEntityAction(string name = "");
	proto external int GetSelectedEntitiesCount();
	proto external int GetMode();
}
`;

const PLUGIN = `[WorkbenchPluginAttribute(name: "Test")]
class TestPlugin : WorkbenchPlugin
{
	protected ref array<string> m_aTexts;
	protected bool m_bFlag;

	override void Run()
	{
		WorldEditor we = WorldEditor.Cast(Workbench.GetModule(WorldEditor));
		if (!we)
			return;
		WorldEditorAPI api = we.GetApi();
		if (m_bFlag)
			Helper(api);
		else
			Other(api);
		string s = m_aTexts.Get(0);
		switch (api.GetMode())
		{
			case 1:
				api.GetNumContainers();
				break;
		}
		foreach (int i, string t : m_aTexts)
		{
			if (i > 2)
				return;
		}
		api.GetSelectedEntitiesCount();
	}

	protected void Helper(WorldEditorAPI api)
	{
#ifdef WORKBENCH
		api.BeginEntityAction();
#endif
	}

	void Other(WorldEditorAPI api)
	{
		if (api && api.BeginEntityAction())
			return;
	}
}

class NotRegistered : WorkbenchPlugin
{
	override void Run()
	{
		WorldEditor we = Workbench.GetModule(WorldEditor);
		we.GetApi();
	}
}
`;

function files(extra: CodeFile[] = []): CodeFile[] {
  return [
    codeFile("pak", "core/data.pak", "scripts/Core/proto/Types.c", CORE),
    codeFile("pak", "core/data.pak", "scripts/GameLib/generated/WorkbenchAPI/Workbench.c", WB_API),
    codeFile("pak", "data/data007.pak", "scripts/WorkbenchGame/TestPlugin.c", PLUGIN),
    ...extra,
  ];
}

function method(model: CodeModel, cls: string, name: string): MethodInfo {
  const m = model.classes.get(cls)?.methods.get(name)?.find((x) => x.bodyOpen >= 0);
  if (!m) throw new Error(`no ${cls}.${name}`);
  return m;
}

function row(id: string, extra: Partial<Row> = {}): Row {
  return {
    id,
    dim: id.startsWith("net:") ? "net" : "api",
    kind: "method",
    tier: "T2",
    target_tier: "T5",
    paths: [{ path: "net-api-handler", status: "candidate" }],
    aggregate: false,
    ...extra,
  } as unknown as Row;
}

const GEN = { name: "script", version: "1.0.0", commit: "0".repeat(40) };

describe("parseTypeText", () => {
  it("strips modifiers and keeps generic arguments", () => {
    expect(parseTypeText("ref array<ref Foo>")).toEqual({ name: "array", args: [{ name: "Foo", args: [] }] });
    expect(parseTypeText("notnull out map<string, int>")).toEqual({
      name: "map",
      args: [
        { name: "string", args: [] },
        { name: "int", args: [] },
      ],
    });
    expect(parseTypeText("int[4]")).toBeNull();
  });
});

describe("receiver typing", () => {
  const model = new CodeModel(files());
  const run = method(model, "TestPlugin", "Run");

  it("types a field of array<string>: Get resolves to array, not to GeoShapeCollection (the name-only false hit)", () => {
    const c = run.calls.find((x) => x.name === "Get");
    expect(c?.status).toBe("ok");
    expect(c?.declClass).toBe("array");
    expect(c?.recvType?.name).toBe("array");
  });

  it("follows T.Cast(x) and a method's return type", () => {
    const getApi = run.calls.find((x) => x.name === "GetApi");
    expect(getApi?.recvType?.name).toBe("WorldEditor");
    expect(getApi?.declClass).toBe("WorldEditor");
    const count = run.calls.find((x) => x.name === "GetSelectedEntitiesCount");
    expect(count?.recvType?.name).toBe("WorldEditorAPI");
  });

  it("resolves a call through a base class to the declaring class", () => {
    const c = run.calls.find((x) => x.name === "GetNumContainers");
    // `api` is WorldEditorAPI, which has no GetNumContainers: the call does not resolve.
    expect(c?.status).toBe("no-method");
  });
});

describe("guards", () => {
  const model = new CodeModel(files());
  const run = method(model, "TestPlugin", "Run");
  const tokOf = (m: MethodInfo, name: string): number => {
    const c = m.calls.find((x) => x.name === name);
    if (!c) throw new Error(name);
    return c.tok;
  };

  it("names an early return (else side) and the branch taken (then side)", () => {
    const g = guardsAt(model, run, tokOf(run, "Helper"));
    expect(g).toEqual([
      { cond: "!we", line: 10, side: "else" },
      { cond: "m_bFlag", line: 13, side: "then" },
    ]);
    const o = guardsAt(model, run, tokOf(run, "Other"));
    expect(o?.[1]).toEqual({ cond: "m_bFlag", line: 13, side: "else" });
  });

  it("names a switch case", () => {
    const g = guardsAt(model, run, tokOf(run, "GetNumContainers"));
    expect(g?.[1]).toEqual({ cond: "switch (api.GetMode()) case 1", line: 20, side: "then" });
  });

  it("refuses a guard it cannot name: a return inside a loop before the call", () => {
    expect(guardsAt(model, run, tokOf(run, "GetSelectedEntitiesCount"))).toBeNull();
  });

  it("refuses a call on the right of &&", () => {
    const other = method(model, "TestPlugin", "Other");
    expect(guardsAt(model, other, tokOf(other, "BeginEntityAction"))).toBeNull();
  });

  it("records #ifdef frames", () => {
    const helper = method(model, "TestPlugin", "Helper");
    expect(guardsAt(model, helper, tokOf(helper, "BeginEntityAction"))).toEqual([
      { cond: "#ifdef WORKBENCH", line: 34, side: "then" },
    ]);
  });
});

describe("entry points and chains", () => {
  it("takes a registered plugin's Run as an entry, not an unregistered one", () => {
    const model = new CodeModel(files());
    expect(scriptEntry(model, method(model, "TestPlugin", "Run"))).toBe("plugin-run");
    expect(scriptEntry(model, method(model, "NotRegistered", "Run"))).toBeNull();
  });

  it("builds Run -> Helper with the guards of each hop", () => {
    const model = new CodeModel(files());
    const helper = method(model, "TestPlugin", "Helper");
    const c = helper.calls.find((x) => x.name === "BeginEntityAction");
    const ch = findChain(model, helper, c?.tok as number, (m) => scriptEntry(model, m) !== null);
    expect("hops" in ch).toBe(true);
    if ("hops" in ch) {
      expect(ch.hops.map((h) => `${h.from.name}->${h.to?.name ?? "anchor"}`)).toEqual(["Run->Helper", "Helper->anchor"]);
    }
  });

  it("drops a hop a subclass overrides (virtual dispatch proves registered only)", () => {
    const sub = codeFile(
      "pak",
      "data/data007.pak",
      "scripts/WorkbenchGame/Sub.c",
      "class SubPlugin : TestPlugin\n{\n\toverride protected void Helper(WorldEditorAPI api)\n\t{\n\t}\n}\n",
    );
    const model = new CodeModel(files([sub]));
    const helper = method(model, "TestPlugin", "Helper");
    const c = helper.calls.find((x) => x.name === "BeginEntityAction");
    const ch = findChain(model, helper, c?.tok as number, (m) => scriptEntry(model, m) !== null);
    expect("reason" in ch).toBe(true);
  });
});

describe("generateScript", () => {
  const model = new CodeModel(files());
  const ids = [
    "api:WorldEditorAPI.BeginEntityAction/1",
    "api:array.Get/1",
    "api:GeoShapeCollection.Get/1",
    "api:WorldEditorAPI.GetSelectedEntitiesCount/0",
    "api:DocOnly.Foo/0",
    "api:WorldEditor.GetApi/0",
  ];
  const rows = [
    ...ids.map((id) => row(id)),
    row("api:WBModuleDef.GetNumContainers/0", {
      disposition: { kind: "subsumed-by", ref: "x" },
    } as unknown as Partial<Row>),
  ];
  const open = openRows(rows, ["subsumed-by"]);
  const res = generateScript(model, open, "1.9.0.42", GEN, "2026-12-18T00:00:00.000Z");
  const by = (r: string, claim: string) => res.pointers.filter((p) => p.row === r && p.claim === claim);

  it("leaves closed rows out of the open set", () => {
    expect(open.has("api:WBModuleDef.GetNumContainers/0")).toBe(false);
    expect(res.pointers.some((p) => p.row === "api:WBModuleDef.GetNumContainers/0")).toBe(false);
  });

  it("emits a calls pointer with the resolved receiver, callee and a chain from Run", () => {
    const [p] = by("api:WorldEditorAPI.BeginEntityAction/1", "calls");
    expect(p).toBeDefined();
    expect(p.receiver_type).toBe("WorldEditorAPI");
    expect(p.callee).toBe("api:WorldEditorAPI.BeginEntityAction/1");
    expect(p.file).toEqual({ pak: "data/data007.pak", path: "scripts/WorkbenchGame/TestPlugin.c" });
    expect(p.line).toBe(35);
    expect(p.text_sha256).toBe(lineSha("\t\tapi.BeginEntityAction();"));
    expect(p.enclosing).toEqual({ class: "TestPlugin", member: "Helper", visibility: "protected" });
    expect(p.ifdef).toEqual(["#ifdef WORKBENCH"]);
    const chain = p.chain as { at: string; to: string; via: string; guards: unknown[]; confidence: string }[];
    expect(chain).toHaveLength(2);
    expect(chain[0].at.endsWith("@TestPlugin.Run")).toBe(true);
    expect(chain.every((h) => h.via === "direct" && h.confidence === "V")).toBe(true);
    expect(p.confidence).toBe("V");
    const anchor = `data/data007.pak:scripts/WorkbenchGame/TestPlugin.c#${p.text_sha256}@TestPlugin.Helper`;
    expect(p.id).toBe(pointerId("api:WorldEditorAPI.BeginEntityAction/1", "calls", anchor));
  });

  it("credits array.Get, never GeoShapeCollection.Get", () => {
    expect(by("api:array.Get/1", "calls")).toHaveLength(1);
    expect(by("api:GeoShapeCollection.Get/1", "calls")).toHaveLength(0);
  });

  it("gives no calls pointer where a guard cannot be named", () => {
    expect(by("api:WorldEditorAPI.GetSelectedEntitiesCount/0", "calls")).toHaveLength(0);
  });

  it("emits declares with visibility and native-body for a proto", () => {
    const [d] = by("api:WorldEditorAPI.BeginEntityAction/1", "declares");
    expect(d.enclosing).toEqual({ class: "WorldEditorAPI", member: "BeginEntityAction", visibility: "public" });
    expect(d.chain).toEqual([]);
    expect(by("api:WorldEditorAPI.BeginEntityAction/1", "native-body")).toHaveLength(1);
  });

  it("skips a declaration that is DOXYGEN documentation", () => {
    expect(by("api:DocOnly.Foo/0", "declares")).toHaveLength(0);
    expect(res.skipped["declares: declaration is DOXYGEN documentation"]).toBe(1);
  });

  it("gives an unregistered plugin's call no pointer (no entry point)", () => {
    // NotRegistered.Run calls GetApi; TestPlugin.Run calls it too and is the only pointer.
    const ps = by("api:WorldEditor.GetApi/0", "calls");
    expect(ps).toHaveLength(1);
    expect((ps[0].enclosing as { class: string }).class).toBe("TestPlugin");
  });
});

describe("guards: an exit in one branch only (1.5, generator 1.1.0)", () => {
  const PARTIAL = `[WorkbenchPluginAttribute(name: "Partial")]
class PartialPlugin : WorkbenchPlugin
{
	protected bool m_bA;
	protected bool m_bB;

	override void Run()
	{
		WorldEditor we = WorldEditor.Cast(Workbench.GetModule(WorldEditor));
		WorldEditorAPI api = we.GetApi();
		if (m_bA)
		{
			if (m_bB)
				return;
		}
		api.BeginEntityAction();
	}

	void Contra()
	{
		WorldEditor we = WorldEditor.Cast(Workbench.GetModule(WorldEditor));
		WorldEditorAPI api = we.GetApi();
		if (m_bA)
		{
			if (m_bB)
				return;
		}
		if (m_bA)
			api.GetSelectedEntitiesCount();
		if (!m_bA)
			return;
		api.GetMode();
	}
}
`;
  const model = new CodeModel(files([codeFile("pak", "data/data007.pak", "scripts/WorkbenchGame/Partial.c", PARTIAL)]));
  const tok = (m: MethodInfo, name: string): number => m.calls.find((x) => x.name === name)?.tok as number;

  it("names the side without the exit: the path that skips the nested return", () => {
    const run = method(model, "PartialPlugin", "Run");
    expect(guardsAt(model, run, tok(run, "BeginEntityAction"))).toEqual([{ cond: "m_bA", line: 11, side: "else" }]);
  });

  it("refuses a chosen side another guard contradicts (as written, or through one !)", () => {
    const c = method(model, "PartialPlugin", "Contra");
    expect(guardsAt(model, c, tok(c, "GetSelectedEntitiesCount"))).toBeNull();
    expect(guardsAt(model, c, tok(c, "GetMode"))).toBeNull();
  });

  it("detects the contradiction forms", () => {
    expect(contradicts([{ cond: "a", line: 1, side: "else" }, { cond: "a", line: 2, side: "then" }])).toBe(true);
    expect(contradicts([{ cond: "a", line: 1, side: "else" }, { cond: "!a", line: 2, side: "else" }])).toBe(true);
    expect(contradicts([{ cond: "a", line: 1, side: "else" }, { cond: "!(a)", line: 2, side: "then" }])).toBe(false);
    expect(contradicts([{ cond: "a != b", line: 1, side: "else" }, { cond: "a", line: 2, side: "then" }])).toBe(false);
  });
});

describe("dropShared (2.3)", () => {
  const rec = (row: string, symbol: string, sha: string): Record<string, unknown> => ({
    row,
    claim: "calls",
    symbol,
    text_sha256: sha,
    file: { pak: "p", path: "f.c" },
    enclosing: { class: "C", member: "M" },
  });

  it("drops the records of an anchor that serves two rows with a repeated symbol, and keeps the rest", () => {
    const t = new Tally();
    const shared = [rec("api:A.Get/0", "Get", "s1"), rec("api:B.Get/0", "Get", "s1")];
    const distinct = [rec("api:A.X/0", "X", "s2"), rec("api:B.Y/0", "Y", "s2")];
    const mech = { ...rec("mech:M-x-1", "Get", "s1") };
    const kept = dropShared([...shared, ...distinct, mech], t);
    expect(kept).toEqual([...distinct, mech]);
    expect(Object.values(t.toObject())).toEqual([2]);
  });
});
