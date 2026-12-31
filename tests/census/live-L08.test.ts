import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { checkPlan } from "../../scripts/live/dry-run.js";
import { loadPolicy } from "../../scripts/live/policy.js";
import { validateQueue } from "../../scripts/live/preflight.js";
import {
  EXIT,
  StopBattery,
  buildWalkerQueue,
  runWalkerSteps,
  validateLine,
  type WalkerDeps,
  type WalkerToolResponse,
} from "../../scripts/census/live/common.js";
import { mergeObservations, run as normaliseRun } from "../../scripts/census/live/normalise.js";
import {
  ALL_CLASSES,
  CHUNK,
  CLASS_WALK_MARKER,
  holdsClassWalk,
  CLASS_NAME,
  HANDLER,
  buildLines,
  buildSteps,
  chunksOf,
  def,
  describeArgs,
  isTopLevel,
  keyQuote,
  loadE10,
  main,
  makeDef,
  NO_LIMITS_NOTE,
  NO_PLAIN,
  PLAIN_ALL_WHY,
  PLAIN_FIELDS,
  PLAIN_NAMED_WHY,
  plainNote,
  schemaClassesOf,
  selectClasses,
  splitPlainArgs,
  walkClass,
  type ClassWalk,
  type PlainSel,
  type SchemaClass,
  type SchemaRow,
} from "../../scripts/census/live/L08-schema.js";
import {
  COLUMNS,
  LIMITS_OFF_WARNING,
  SCHEMA_COLUMNS,
  prepareRequest,
  rowsToObjects,
} from "../../src/tools/wb-container.js";
import { deriveId } from "../../src/census/ids.js";

const SHA = "a".repeat(64);
const FILE_PARENT = { dim: "file", kind: "file-type", module: "WorldEditor", key: { ext: "et" } };

function e10Line(o: Record<string, unknown>): string {
  return JSON.stringify({ dim: "schema", kind: "schema-class", origin: "vanilla", ...o });
}

const row = (path: string, type = "INTEGER", extra: Partial<SchemaRow> = {}): SchemaRow => ({
  path,
  name: path.split(/[.[\]]/).filter(Boolean).pop()!,
  type,
  default: "0",
  ...extra,
});

function ok(readback: Record<string, unknown>): WalkerToolResponse {
  return { ok: true, action: "describe", readback, warnings: [] };
}

describe("L08 input", () => {
  it("takes E10 schema-class rows with a handler-acceptable class name, once each, sorted by module then class", () => {
    const text = [
      JSON.stringify({ $header: 1, enumerator: "E10" }),
      e10Line({ module: "WorldEditor", key: { class: "Zeta" }, parent_key: FILE_PARENT }),
      e10Line({ module: "AudioEditor", key: { class: "Beta" }, parent_key: null }),
      e10Line({ module: "WorldEditor", key: { class: "$grp" }, parent_key: FILE_PARENT }),
      e10Line({ module: "WorldEditor", key: { class: "Alpha" }, parent_key: FILE_PARENT }),
      e10Line({ module: "ResourceManager", key: { class: "Zeta" }, parent_key: null }),
      JSON.stringify({ kind: "schema-key", module: "WorldEditor", key: { class: "Alpha", key: "x" } }),
      "",
    ].join("\n");
    const { classes, skipped } = schemaClassesOf(text);
    expect(classes.map((c) => `${c.module}/${c.class}`)).toEqual([
      "AudioEditor/Beta",
      "WorldEditor/Alpha",
      "WorldEditor/Zeta",
    ]);
    expect(skipped).toEqual(["$grp"]);
    expect(classes[1].parent_key).toEqual(FILE_PARENT);
  });

  it("chunks per module with stable, zero-padded ids", () => {
    const mk = (module: string, n: number): SchemaClass[] =>
      Array.from({ length: n }, (_, i) => ({ class: `C${String(i).padStart(3, "0")}`, module, parent_key: null }));
    const chunks = chunksOf([...mk("A", 5), ...mk("B", 2)], 2);
    expect(chunks.map((c) => `${c.id}:${c.classes.length}`)).toEqual([
      "l08-A-01:2",
      "l08-A-02:2",
      "l08-A-03:1",
      "l08-B-01:2",
    ]);
  });
});

describe("L08 plan (current build's E10 file)", () => {
  const { classes } = loadE10();
  const steps = def.steps({ module: "ResourceManager", state: {}, allowOwned: false });

  it("walks every class once, each a handler-acceptable name, in chunks of at most CHUNK", () => {
    expect(classes.length).toBeGreaterThan(0);
    for (const c of classes) expect(CLASS_NAME.test(c.class)).toBe(true);
    expect(new Set(classes.map((c) => c.class)).size).toBe(classes.length);
    const planned = steps.flatMap((s) => s.plan({ module: "ResourceManager", state: {}, allowOwned: false }));
    expect(planned).toHaveLength(classes.length);
    expect(steps.every((s) => s.risk === "read-only")).toBe(true);
    expect(Math.max(...steps.map((s) => s.plan({ module: "x", state: {}, allowOwned: false }).length))).toBeLessThanOrEqual(CHUNK);
  });

  it("the dry-run plan passes policy and holds only read-only describe calls on class: targets", () => {
    const plan = steps.flatMap((s) => s.plan({ module: "ResourceManager", state: {}, allowOwned: false }));
    expect(checkPlan(plan, loadPolicy(), { script: def.script }).ok).toBe(true);
    for (const a of plan as unknown as Array<{ kind: string; target: string; params: Record<string, unknown> }>) {
      expect(a.kind).toBe("net-call");
      expect(a.target).toBe(HANDLER);
      expect(a.params.action).toBe("describe");
      expect(String(a.params.target)).toMatch(/^class:/);
    }
  });

  it("the queue validates (read-only steps only)", () => {
    expect(validateQueue(buildWalkerQueue(def, steps), false)).toHaveLength(steps.length);
  });

  it("wb_container's own request check accepts the request: read-only, schema walk, class target", () => {
    const p = prepareRequest(describeArgs(classes[0].class, "200:450"));
    expect(p.ok).toBe(true);
    if (!p.ok) return;
    expect(p.mutating).toBe(false);
    expect(p.schema).toBe(true);
    expect(p.params.target).toBe(`class:${classes[0].class}`);
    expect(p.params.cursor).toBe("200:450");
  });
});

describe("L08 walk of one class (fake tool)", () => {
  const c: SchemaClass = { class: "Foo", module: "WorldEditor", parent_key: FILE_PARENT };

  it("follows the cursor to the last page and keeps every row", async () => {
    const sent: Array<Record<string, unknown>> = [];
    const w = await walkClass(c, async (args) => {
      sent.push(args);
      return args.cursor
        ? ok({ rootClass: "Foo", total: 3, capped: false, rows: [row("c")], nextCursor: null })
        : ok({ rootClass: "Foo", total: 3, capped: false, rows: [row("a"), row("b")], nextCursor: "2:3" });
    });
    expect(w.ok).toBe(true);
    expect(w.pages).toBe(2);
    expect(w.rows!.map((r) => r.path)).toEqual(["a", "b", "c"]);
    expect(sent[1].cursor).toBe("2:3");
    expect(sent.every((s) => s.fields === "schema" && s.mode === "page")).toBe(true);
  });

  it("a refusal of the class is a result with its code; a transport code stops the battery", async () => {
    const refused = await walkClass(c, async () => ({
      ok: false,
      code: "INVALID_ARGUMENT",
      message: "CreateContainer gave no container of class Foo",
    }));
    expect(refused).toMatchObject({ ok: false, code: "INVALID_ARGUMENT" });
    await expect(walkClass(c, async () => ({ ok: false, code: "MODAL_OPEN", message: "a dialog" }))).rejects.toBeInstanceOf(
      StopBattery,
    );
  });
});

describe("L08 lines", () => {
  const walk: ClassWalk = {
    class: "Foo",
    module: "WorldEditor",
    ok: true,
    rootClass: "Foo",
    total: 5,
    capped: false,
    pages: 1,
    rows: [
      row("m_iCount"),
      row("m_Sub", "OBJECT", { objectClass: "Bar", default: "" }),
      row("m_Sub.m_fX", "SCALAR"),
      row("m_aItems", "OBJECT_ARRAY", { objectClass: "Baz", default: "" }),
      row("m_eMode", "INTEGER", { widget: "combobox", enumValues: "A=0|B=1" }),
    ],
  };

  it("one schema-class line and one schema-key line per top-level variable; nested rows stay out", () => {
    expect(isTopLevel(row("a.b"))).toBe(false);
    const lines = buildLines(walk, FILE_PARENT, SHA);
    expect(lines.map((l) => l.kind)).toEqual(["schema-class", "schema-key", "schema-key", "schema-key", "schema-key"]);
    expect(lines[0].children_count).toBe(4);
    const ids = lines.map((l) => deriveId(l as unknown as Parameters<typeof deriveId>[0]));
    expect(ids).toEqual([
      "schema:Foo",
      "schema:Foo.m_iCount",
      "schema:Foo.m_Sub",
      "schema:Foo.m_aItems",
      "schema:Foo.m_eMode",
    ]);
    expect(lines[0].parent_key).toEqual(FILE_PARENT);
    expect(lines[1].parent_key).toEqual({ dim: "schema", kind: "schema-class", module: "WorldEditor", key: { class: "Foo" } });
    expect(lines[1].quote).toBe("INTEGER m_iCount = 0");
    expect(lines[4].unverified?.[0]).toContain("combobox");
  });

  it("every line passes validateLine for L08", () => {
    for (const l of buildLines(walk, FILE_PARENT, SHA)) expect(validateLine(l, "L08")).toEqual([]);
  });

  it("a schema line with the wrong key form or dim is refused", () => {
    const [head, key] = buildLines(walk, FILE_PARENT, SHA);
    expect(validateLine({ ...head, key: { class: "Foo", key: "x" } }, "L08").join()).toContain("exactly {class}");
    expect(validateLine({ ...key, dim: "ui" }, "L08").join()).toContain('dim must be "schema"');
  });

  it("a refused class gives no line; a different rootClass is noted; quotes stay within 200", () => {
    expect(buildLines({ class: "X", module: "WorldEditor", ok: false, code: "INVALID_ARGUMENT" }, null, SHA)).toEqual([]);
    const other = buildLines({ ...walk, rootClass: "FooBase" }, FILE_PARENT, SHA);
    expect(other[0].unverified?.[0]).toContain("rootClass FooBase");
    expect(keyQuote(row("v", "STRING", { default: "x".repeat(400) })).length).toBeLessThanOrEqual(200);
  });
});

describe("L08 through the walker and the merge", () => {
  it("a chunk runs on a fake client, writes its artifact and obs file, and the lines merge with no rejection", async () => {
    const files = new Map<string, string>();
    const classes: SchemaClass[] = [
      { class: "Alpha", module: "WorldEditor", parent_key: FILE_PARENT },
      { class: "Beta", module: "WorldEditor", parent_key: FILE_PARENT },
    ];
    const deps: WalkerDeps = {
      windows: async () => [],
      sleep: async () => undefined,
      now: () => 1_760_000_000_000,
      recordedPid: () => 4242,
      processImage: () => "ArmaReforgerWorkbenchSteamDiag.exe",
      heartbeat: () => undefined,
      exists: (p) => files.has(p),
      writeFile: (p, t) => void files.set(p, t),
      appendFile: (p, t) => void files.set(p, (files.get(p) ?? "") + t),
      log: () => undefined,
      client: {
        tool: async (name, args) => {
          expect(name).toBe("wb_container");
          return args.target === "class:Beta"
            ? { ok: false, code: "INVALID_ARGUMENT", message: "CreateContainer gave no container of class Beta" }
            : ok({ rootClass: "Alpha", total: 2, capped: false, rows: [row("a"), row("b")], nextCursor: null });
        },
        net: async () => {
          throw new Error("no raw net call in L08");
        },
      },
    };
    const { mkdtempSync, rmSync, readdirSync, readFileSync } = await import("node:fs");
    const { tmpdir } = await import("node:os");
    const { join } = await import("node:path");
    const run = mkdtempSync(join(tmpdir(), "emcp-l08-"));
    try {
      const steps = buildSteps(chunksOf(classes), "test");
      const r = await runWalkerSteps(steps, deps, {
        enumerator: "L08",
        script: def.script,
        session: "F2-L08",
        runDir: run,
        module: "ResourceManager",
        state: {},
        allowOwned: false,
        evidenceDir: null,
        ph: { v2: "/nowhere" },
        build: "test",
      });
      expect(r.exit).toBe(EXIT.done);
      expect(r.records[0].status).toBe("observed");
      expect(r.records[0].summary).toContain("1 of 2 class(es) walked");
      const art = readdirSync(run).filter((f) => f.endsWith(".schema.json"));
      expect(art).toEqual(["l08-WorldEditor-01.schema.json"]);
      expect(readFileSync(join(run, art[0]), "utf-8")).toContain("INVALID_ARGUMENT");
      const obs = [...files.keys()].filter((k) => k.endsWith(".obs.jsonl"));
      expect(obs).toHaveLength(1);
      const m = mergeObservations(
        obs.map((k) => ({ source: k, text: files.get(k)! })),
        { enumerator: "L08", build: "t", def: { generator: def.script } },
      );
      expect(m.rejected).toEqual([]);
      expect(m.rows).toBe(3);
    } finally {
      rmSync(run, { recursive: true, force: true });
    }
  });
});

describe("L08 plain reads (--plain-class, --plain-all)", () => {
  const JIGGLE = "AnimSrcJiggleConstraintLinear";
  const named: PlainSel = { all: false, classes: new Set([JIGGLE]) };
  const all: PlainSel = { all: true, classes: new Set() };
  const plans = (sel: PlainSel) => {
    const d = makeDef(sel);
    const steps = d.steps({ module: "ResourceManager", state: {}, allowOwned: false });
    const plan = steps.flatMap((s) => s.plan({ module: "ResourceManager", state: {}, allowOwned: false })) as unknown as Array<{
      params: Record<string, unknown>;
      note: string;
    }>;
    return { d, steps, plan };
  };

  it("splits L08's own options out of argv, in both spellings; a bad name is a usage error", () => {
    const s = splitPlainArgs(["--out", "p.json", "--plain-class", "Foo", "--plain-class=Bar", "--plain-all", "--really"]);
    expect(typeof s).toBe("object");
    if (typeof s === "string") return;
    expect([...s.plain.classes]).toEqual(["Foo", "Bar"]);
    expect(s.plain.all).toBe(true);
    expect(s.rest).toEqual(["--out", "p.json", "--really"]);
    expect(splitPlainArgs(["--plain-class"])).toContain("needs a value");
    expect(splitPlainArgs(["--plain-class", "--really"])).toContain("needs a value");
    expect(splitPlainArgs(["--plain-class", "a.b"])).toContain("not a class name");
    const none = splitPlainArgs(["--out", "x"]);
    expect(typeof none !== "string" && none.plain.all === false && none.plain.classes.size === 0).toBe(true);
  });

  it("without the flags every planned describe asks for the schema columns", () => {
    const { plan } = plans(NO_PLAIN);
    expect(plan.every((a) => a.params.fields === "schema" && !a.note.includes("without schema"))).toBe(true);
  });

  it("--plain-class plans that class plain with its reason, the rest schema; titles say so", () => {
    const { plan, steps } = plans(named);
    const mine = plan.filter((a) => a.params.target === `class:${JIGGLE}`);
    expect(mine).toHaveLength(1);
    expect(mine[0].params.fields).toBe(PLAIN_FIELDS);
    expect(mine[0].note).toContain(plainNote(PLAIN_NAMED_WHY));
    expect(plan.filter((a) => a.params.target !== `class:${JIGGLE}`).every((a) => a.params.fields === "schema")).toBe(true);
    const step = steps.find((s) => s.plan({ module: "x", state: {}, allowOwned: false }).some((a) => (a as unknown as { params: Record<string, unknown> }).params.target === `class:${JIGGLE}`))!;
    expect(step.id).toBe("l08-AnimEditor-01");
    expect(step.title).toContain("fields=schema, 1 plain (no schema columns)");
    expect(steps.filter((s) => s.title.includes("plain"))).toHaveLength(1);
  });

  it("--plain-all plans every class plain; the plan passes policy and the queue validates", () => {
    const { plan, steps, d } = plans(all);
    expect(plan.every((a) => a.params.fields === PLAIN_FIELDS && a.note.includes(plainNote(PLAIN_ALL_WHY)))).toBe(true);
    expect(steps.every((s) => s.title.includes("plain fields (no schema columns)"))).toBe(true);
    expect(checkPlan(plan as never, loadPolicy(), { script: d.script }).ok).toBe(true);
    expect(validateQueue(buildWalkerQueue(d, steps), false)).toHaveLength(steps.length);
  });

  it("the same flags give the same queue; different flags a different one", () => {
    const q = (sel: PlainSel) => JSON.stringify(buildWalkerQueue(makeDef(sel), plans(sel).steps));
    expect(q({ all: false, classes: new Set([JIGGLE]) })).toBe(q(named));
    expect(q(named)).not.toBe(q(NO_PLAIN));
  });

  it("wb_container sends no fields for a plain describe (schema false: the handler calls no GetLimits)", () => {
    const p = prepareRequest(describeArgs(JIGGLE, undefined, true));
    expect(p.ok).toBe(true);
    if (!p.ok) return;
    expect(p.schema).toBe(false);
    expect(p.params.fields).toBeUndefined();
    expect(p.columns).toEqual([...COLUMNS]);
  });

  it("a plain reply (the handler's 8-column rows) gives the schema-class and schema-key lines, with the note", async () => {
    // Row-major cells as EMCP_WB_Container.Walk inserts them with schema false (COLUMN_NAMES order).
    const cells = [
      ["m_fStiffness", "m_fStiffness", "SCALAR", "0.5", "0", "0", "", "0.5"],
      ["m_Sub", "m_Sub", "OBJECT", "", "0", "0", "Bar", ""],
      ["m_Sub.m_fX", "m_fX", "SCALAR", "1", "0", "0", "", "1"],
    ].flat();
    const c: SchemaClass = { class: JIGGLE, module: "AnimEditor", parent_key: FILE_PARENT };
    const sent: Array<Record<string, unknown>> = [];
    const w = await walkClass(
      c,
      async (args) => {
        sent.push(args);
        const p = prepareRequest(args);
        if (!p.ok) throw new Error("request refused");
        // runContainer's own parse of the handler's rows (src/tools/wb-container.ts, describe page).
        const rows = rowsToObjects(cells, p.columns, p.schema ? SCHEMA_COLUMNS : COLUMNS);
        return ok({ rootClass: JIGGLE, total: 3, capped: false, rows, nextCursor: null });
      },
      PLAIN_NAMED_WHY,
    );
    expect(sent.every((s) => s.fields === PLAIN_FIELDS)).toBe(true);
    expect(w.ok).toBe(true);
    expect(w.plain).toBe(plainNote(PLAIN_NAMED_WHY));
    const lines = buildLines(w, FILE_PARENT, SHA);
    expect(lines.map((l) => l.kind)).toEqual(["schema-class", "schema-key", "schema-key"]);
    expect(lines.map((l) => deriveId(l as unknown as Parameters<typeof deriveId>[0]))).toEqual([
      `schema:${JIGGLE}`,
      `schema:${JIGGLE}.m_fStiffness`,
      `schema:${JIGGLE}.m_Sub`,
    ]);
    expect(lines[0].children_count).toBe(2);
    expect(lines[1].quote).toBe("SCALAR m_fStiffness = 0.5");
    expect(lines[0].unverified).toEqual([plainNote(PLAIN_NAMED_WHY)]);
    expect(lines.slice(1).every((l) => l.unverified === undefined)).toBe(true);
    for (const l of lines) expect(validateLine(l, "L08")).toEqual([]);
  });

  it("the note names the plain fields, what is missing and why", () => {
    expect(PLAIN_FIELDS).toBe("path,name,type,default,set,setDirectly,objectClass,value");
    expect(plainNote(PLAIN_NAMED_WHY)).toBe(
      "read without schema columns (fields path,name,type,default,set,setDirectly,objectClass,value; no widget, limits or enum read): GetLimits asserts on this build",
    );
    expect(plainNote(PLAIN_ALL_WHY)).toContain("--plain-all given");
    expect(plainNote(PLAIN_NAMED_WHY).length).toBeLessThanOrEqual(200);
  });

  it("the CLI refuses a --plain-class that is no E10 class, before any plan", async () => {
    const out: string[] = [];
    expect(await main(["--plain-class", "NoSuchClassAtAll"], (l) => out.push(l))).toBe(EXIT.usage);
    expect(out.join("\n")).toContain("NoSuchClassAtAll");
  });
});

describe("L08 limits (DEC-123 item 19: GetLimits asserts on 1.9.0.42)", () => {
  const JIGGLE = "AnimSrcJiggleConstraintLinear";
  const withLimits: PlainSel = { all: false, classes: new Set(), limits: true };
  const plans = (sel: PlainSel) => {
    const d = makeDef(sel);
    const steps = d.steps({ module: "ResourceManager", state: {}, allowOwned: false });
    const plan = steps.flatMap((s) => s.plan({ module: "ResourceManager", state: {}, allowOwned: false })) as unknown as Array<{
      params: Record<string, unknown>;
      note: string;
    }>;
    return { d, steps, plan };
  };

  it("--limits is L08's own option; without it the selection asks for no limits", () => {
    const s = splitPlainArgs(["--limits", "--plain-class", "Foo", "--really"]);
    expect(typeof s).toBe("object");
    if (typeof s === "string") return;
    expect(s.plain.limits).toBe(true);
    expect(s.rest).toEqual(["--really"]);
    const none = splitPlainArgs(["--really"]);
    expect(typeof none !== "string" && none.plain.limits === undefined).toBe(true);
  });

  it("the default walk asks for the schema columns without limits, safe unattended; wb_container sends none", () => {
    const { plan, steps } = plans(NO_PLAIN);
    expect(plan.every((a) => a.params.fields === "schema" && !("limits" in a.params))).toBe(true);
    expect(plan.every((a) => a.note.includes("limits not read"))).toBe(true);
    expect(steps.every((s) => !s.title.includes("limits=true"))).toBe(true);
    const p = prepareRequest(describeArgs(JIGGLE));
    expect(p.ok).toBe(true);
    if (!p.ok) return;
    expect(p.schema).toBe(true);
    expect(p.limits).toBe(false);
    expect(p.params).not.toHaveProperty("limits");
  });

  it("--limits asks every schema describe for limits; a plain class still sends neither", () => {
    const sel: PlainSel = { all: false, classes: new Set([JIGGLE]), limits: true };
    const { plan, steps, d } = plans(sel);
    const mine = plan.filter((a) => a.params.target === `class:${JIGGLE}`);
    expect(mine[0].params.fields).toBe(PLAIN_FIELDS);
    expect(mine[0].params).not.toHaveProperty("limits");
    const rest = plan.filter((a) => a.params.target !== `class:${JIGGLE}`);
    expect(rest.every((a) => a.params.limits === true && a.note.includes("limits read (--limits)"))).toBe(true);
    expect(steps.every((s) => s.title.includes("fields=schema limits=true") || s.title.includes("plain fields"))).toBe(true);
    expect(checkPlan(plan as never, loadPolicy(), { script: d.script }).ok).toBe(true);
    const p = prepareRequest(describeArgs("Foo", undefined, false, true));
    expect(p.ok && p.params.limits).toBe(true);
    const q = (x: PlainSel) => JSON.stringify(buildWalkerQueue(makeDef(x), plans(x).steps));
    expect(q(withLimits)).not.toBe(q(NO_PLAIN));
  });

  it("a schema walk without limits notes it once on the class line and drops the per-page tool warning", async () => {
    const c: SchemaClass = { class: "Foo", module: "WorldEditor", parent_key: FILE_PARENT };
    const sent: Array<Record<string, unknown>> = [];
    const w = await walkClass(c, async (args) => {
      sent.push(args);
      return {
        ok: true,
        action: "describe",
        readback: { rootClass: "Foo", total: 1, capped: false, rows: [row("a", "SCALAR")], nextCursor: null },
        warnings: [LIMITS_OFF_WARNING],
      };
    });
    expect(sent.every((s) => !("limits" in s))).toBe(true);
    expect(w.noLimits).toBe(NO_LIMITS_NOTE);
    expect(w.warnings).toBeUndefined();
    const lines = buildLines(w, FILE_PARENT, SHA);
    expect(lines[0].unverified).toEqual([NO_LIMITS_NOTE]);
    for (const l of lines) expect(validateLine(l, "L08")).toEqual([]);

    const on = await walkClass(c, async (args) => {
      sent.push(args);
      return ok({ rootClass: "Foo", total: 1, capped: false, rows: [row("a", "SCALAR", { limits: "0,1,0.1" })], nextCursor: null });
    }, undefined, true);
    expect(sent.at(-1)?.limits).toBe(true);
    expect(on.noLimits).toBeUndefined();
    expect(buildLines(on, FILE_PARENT, SHA)[1].unverified?.[0]).toContain("limits 0,1,0.1");
  });
});

describe("L08 --class (walk only the named classes)", () => {
  // Runbook item 7: the 16 RallyDLC classes E10 files under WorldEditor on 1.9.0.42.
  const RALLY = [
    "MagazineWellStarterPistol",
    "SCR_AIDangerReaction_VehicleHorn_Rally",
    "SCR_AIDangerReaction_Vehicle_Rally",
    "SCR_AIIdleReaction_Bystander",
    "SCR_ChimeraAIBystander",
    "SCR_CrowdGeneratorEntity",
    "SCR_CrowdManagerGroup",
    "SCR_CrowdSoundComponent",
    "SCR_RaceEndCheckpoint",
    "SCR_RaceEntity",
    "SCR_RaceRoadCheckpoint",
    "SCR_RaceStartCheckpoint",
    "SCR_RaceTrackGeneratorEntity",
    "SCR_RallyRaceMusic",
    "SCR_TapeDestructionComponent",
    "SCR_WeightedPrefab",
  ];
  const opts = { module: "WorldEditor", state: {}, allowOwned: false };
  const mk = (module: string, ...names: string[]): SchemaClass[] =>
    names.map((n) => ({ class: n, module, parent_key: FILE_PARENT }));

  it("splits --class in both spellings, once per name; the rest goes to runWalker untouched", () => {
    const s = splitPlainArgs(["--class", "Foo", "--class=Bar", "--class", "Foo", "--only", "x", "--really"]);
    expect(typeof s).toBe("object");
    if (typeof s === "string") return;
    expect([...s.select]).toEqual(["Foo", "Bar"]);
    expect(s.plain.classes.size).toBe(0);
    expect(s.rest).toEqual(["--only", "x", "--really"]);
    const none = splitPlainArgs(["--really"]);
    expect(typeof none !== "string" && none.select.size === 0).toBe(true);
  });

  it("a bad --class is a usage error; so is a --plain-class the --class set does not walk", () => {
    expect(splitPlainArgs(["--class"])).toBe("Option --class needs a value");
    expect(splitPlainArgs(["--class", "--really"])).toBe("Option --class needs a value");
    expect(splitPlainArgs(["--class", "a.b"])).toContain("not a class name");
    expect(splitPlainArgs(["--class", "Foo", "--plain-class", "Bar"])).toContain(
      "--plain-class names a class --class does not walk: Bar",
    );
    const inside = splitPlainArgs(["--class", "Foo", "--plain-class", "Foo", "--plain-all"]);
    expect(typeof inside !== "string" && inside.plain.classes.has("Foo") && inside.plain.all).toBe(true);
  });

  it("selectClasses keeps E10 order, refuses a name E10 does not hold, and an empty set is every class", () => {
    const e10 = [...mk("AudioEditor", "Beta"), ...mk("WorldEditor", "Alpha", "Zeta")];
    expect((selectClasses(e10, new Set(["Zeta", "Beta"])) as SchemaClass[]).map((c) => c.class)).toEqual(["Beta", "Zeta"]);
    expect(selectClasses(e10, new Set(["Zeta", "Nope"]))).toBe(
      "--class names no E10 schema class of the current build: Nope",
    );
    expect(selectClasses(e10, ALL_CLASSES)).toEqual(e10);
  });

  it("selected chunks take ids no full run uses", () => {
    const chunks = chunksOf([...mk("A", "C1", "C2", "C3"), ...mk("B", "C4")], 2, true);
    expect(chunks.map((c) => `${c.id}:${c.classes.length}:${c.selected}`)).toEqual([
      "l08-A-class-01:2:true",
      "l08-A-class-02:1:true",
      "l08-B-class-01:1:true",
    ]);
    expect(chunksOf(mk("A", "C1"))[0].selected).toBeUndefined();
  });

  it("the runbook's 16 classes plan one step of 16 read-only describes on exactly those targets", () => {
    const d = makeDef(NO_PLAIN, new Set(RALLY));
    const steps = d.steps(opts);
    expect(steps.map((s) => s.id)).toEqual(["l08-WorldEditor-class-01"]);
    expect(steps[0].title).toContain("16 E10 class(es) named by --class");
    const plan = steps.flatMap((s) => s.plan(opts)) as unknown as Array<{ params: Record<string, unknown> }>;
    expect(plan.map((a) => String(a.params.target)).sort()).toEqual(RALLY.map((n) => `class:${n}`).sort());
    expect(plan.every((a) => a.params.fields === "schema" && !("limits" in a.params))).toBe(true);
    expect(checkPlan(plan as never, loadPolicy(), { script: d.script }).ok).toBe(true);
    expect(validateQueue(buildWalkerQueue(d, steps), false)).toHaveLength(1);
  });

  it("the CLI refuses an unknown --class before any plan or call", async () => {
    const out: string[] = [];
    expect(await main(["--class", "SCR_RaceEntity", "--class", "NoSuchClassAtAll"], (l) => out.push(l))).toBe(EXIT.usage);
    expect(out).toEqual(["--class names no E10 schema class of the current build: NoSuchClassAtAll"]);
  });

  it("the CLI dry run outlines only the named classes; a full run's step id is refused under --really", async () => {
    const out: string[] = [];
    expect(await main(["--class", "SCR_RaceEntity", "--class", "SCR_WeightedPrefab"], (l) => out.push(l))).toBe(EXIT.done);
    const stepLines = out.filter((l) => /^ {2}l08-/.test(l));
    expect(stepLines).toHaveLength(1);
    expect(stepLines[0]).toContain("l08-WorldEditor-class-01:");
    expect(stepLines[0]).toContain("(SCR_RaceEntity .. SCR_WeightedPrefab)");
    // selectWalkerSteps refuses before the lane, the sandbox gate or any call.
    const refused: string[] = [];
    expect(
      await main(
        ["--class", "SCR_RaceEntity", "--really", "--module", "WorldEditor", "--only", "l08-WorldEditor-01"],
        (l) => refused.push(l),
      ),
    ).toBe(EXIT.usage);
    expect(refused).toEqual(["l08-WorldEditor-01 is not a step id"]);
  });
});

describe("L08 --class run folder through normalise.ts (partial-run merge)", () => {
  const BUILD = "9.9.9.9";
  const walkOf = (cls: string, names: string[]): ClassWalk => ({
    class: cls,
    module: "WorldEditor",
    ok: true,
    rootClass: cls,
    total: names.length,
    capped: false,
    pages: 1,
    rows: names.map((n) => row(n)),
  });
  const fakeDeps = (files: Map<string, string>, tool: (args: Record<string, unknown>) => WalkerToolResponse): WalkerDeps => ({
    windows: async () => [],
    sleep: async () => undefined,
    now: () => 1_760_000_000_000,
    recordedPid: () => 4242,
    processImage: () => "ArmaReforgerWorkbenchSteamDiag.exe",
    heartbeat: () => undefined,
    exists: (p) => files.has(p),
    writeFile: (p, t) => {
      files.set(p, t);
      mkdirSync(join(p, ".."), { recursive: true });
      writeFileSync(p, t, "utf-8");
    },
    appendFile: (p, t) => {
      files.set(p, (files.get(p) ?? "") + t);
      mkdirSync(join(p, ".."), { recursive: true });
      writeFileSync(p, files.get(p)!, "utf-8");
    },
    log: () => undefined,
    client: {
      tool: async (name, args) => {
        expect(name).toBe("wb_container");
        return tool(args);
      },
      net: async () => {
        throw new Error("no raw net call in L08");
      },
    },
  });

  it("re-files only the named class: other classes' committed lines stay byte-identical; the named class's stale key goes", async () => {
    const root = mkdtempSync(join(tmpdir(), "emcp-l08-class-"));
    try {
      // A data dir with the registered generator and a committed L08 file of three classes.
      const data = join(root, "data");
      mkdirSync(join(data, "observations", "L08"), { recursive: true });
      writeFileSync(
        join(data, "universes.json"),
        JSON.stringify({ enumerators: { L08: { generator: "scripts/census/live/L08-schema.ts" } } }),
      );
      writeFileSync(join(data, "current-build.json"), JSON.stringify({ tag: BUILD }));
      const committedLines = [
        ...buildLines(walkOf("Alpha", ["a", "b"]), FILE_PARENT, SHA),
        ...buildLines(walkOf("Beta", ["x"]), FILE_PARENT, SHA),
        ...buildLines(walkOf("Gamma", ["y", "z"]), FILE_PARENT, SHA),
      ];
      const committed = mergeObservations(
        [{ source: "fixture", text: committedLines.map((l) => JSON.stringify(l)).join("\n") }],
        { enumerator: "L08", build: BUILD, def: { generator: "scripts/census/live/L08-schema.ts" } },
      );
      expect(committed.rejected).toEqual([]);
      const target = join(data, "observations", "L08", `${BUILD}.jsonl`);
      writeFileSync(target, committed.text, "utf-8");
      const before = committed.text.split("\n").filter(Boolean);
      expect(before).toHaveLength(1 + 3 + 2 + 3);

      // A --class Alpha run: the walker sees Alpha with keys a and c (b is gone, c is new).
      const runDir = join(root, "run");
      const files = new Map<string, string>();
      const sent: string[] = [];
      const steps = buildSteps(chunksOf([{ class: "Alpha", module: "WorldEditor", parent_key: FILE_PARENT }], CHUNK, true), BUILD);
      const r = await runWalkerSteps(
        steps,
        fakeDeps(files, (args) => {
          sent.push(String(args.target));
          return ok({ rootClass: "Alpha", total: 2, capped: false, rows: [row("a"), row("c")], nextCursor: null });
        }),
        {
          enumerator: "L08",
          script: def.script,
          session: "F2-L08",
          runDir,
          module: "WorldEditor",
          state: {},
          allowOwned: false,
          evidenceDir: null,
          ph: { v2: "/nowhere" },
          build: BUILD,
        },
      );
      expect(r.exit).toBe(EXIT.done);
      expect(sent).toEqual(["class:Alpha"]);
      // The step marked the folder as a --class walk; normalise.ts refuses --fresh over it.
      expect(JSON.parse(readFileSync(join(runDir, CLASS_WALK_MARKER), "utf-8"))).toMatchObject({ class_walk: true, classes: ["Alpha"] });
      const freshErr: string[] = [];
      expect(normaliseRun(["--enumerator", "L08", "--data", data, "--fresh", runDir], { out: () => undefined, err: (l) => freshErr.push(l) })).toBe(2);
      expect(freshErr.join("\n")).toContain("--fresh refused");
      expect(readFileSync(target, "utf-8")).toBe(committed.text);

      // normalise.ts over the run folder, after the committed lines (no --fresh).
      const out: string[] = [];
      const err: string[] = [];
      expect(normaliseRun(["--enumerator", "L08", "--data", data, runDir], { out: (l) => out.push(l), err: (l) => err.push(l) })).toBe(0);
      expect(err).toEqual([]);
      expect(out[0]).toContain("L08: 8 rows (2 replaced by a later sitting, 1 dropped");
      const after = readFileSync(target, "utf-8").split("\n").filter(Boolean);
      const ids = (ls: string[]) => ls.slice(1).map((l) => deriveId(JSON.parse(l)));
      expect(ids(after)).toEqual([
        "schema:Alpha",
        "schema:Alpha.a",
        "schema:Alpha.c",
        "schema:Beta",
        "schema:Beta.x",
        "schema:Gamma",
        "schema:Gamma.y",
        "schema:Gamma.z",
      ]);
      // Beta and Gamma: the committed lines, unchanged.
      const notAlpha = (ls: string[]) => ls.slice(1).filter((l) => !deriveId(JSON.parse(l)).startsWith("schema:Alpha"));
      expect(notAlpha(after)).toEqual(notAlpha(before));
      expect(JSON.parse(after[0]).row_count).toBe(8);
      // A second normalise of the same folder changes nothing.
      expect(normaliseRun(["--enumerator", "L08", "--data", data, "--check", runDir], { out: () => undefined, err: () => undefined })).toBe(0);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("knows a --class run folder by its marker or a class step record, nested or not; a full run is none", () => {
    const root = mkdtempSync(join(tmpdir(), "emcp-l08-mark-"));
    try {
      const full = join(root, "full");
      mkdirSync(full, { recursive: true });
      writeFileSync(join(full, "l08-WorldEditor-01.json"), "{}");
      writeFileSync(join(full, "L08-WorldEditor-default.obs.jsonl"), "");
      expect(holdsClassWalk(full)).toBe(false);
      const old = join(root, "old", "nested");
      mkdirSync(old, { recursive: true });
      writeFileSync(join(old, "l08-WorldEditor-class-01.json"), "{}");
      expect(holdsClassWalk(join(root, "old"))).toBe(true);
      const marked = join(root, "marked");
      mkdirSync(marked, { recursive: true });
      writeFileSync(join(marked, CLASS_WALK_MARKER), "{}");
      expect(holdsClassWalk(marked)).toBe(true);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  it("a named class the handler refuses emits no line, so its committed lines are kept as they were", () => {
    const committed = buildLines(walkOf("Alpha", ["a"]), FILE_PARENT, SHA);
    const refused = buildLines({ class: "Alpha", module: "WorldEditor", ok: false, code: "INVALID_ARGUMENT" }, null, SHA);
    expect(refused).toEqual([]);
    const m = mergeObservations(
      [
        { source: "committed", text: committed.map((l) => JSON.stringify(l)).join("\n") },
        { source: "run", text: "" },
      ],
      { enumerator: "L08", build: BUILD, def: { generator: def.script } },
    );
    expect(m.rows).toBe(2);
    expect(m.superseded).toBe(0);
  });
});
