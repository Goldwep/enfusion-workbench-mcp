import { afterAll, describe, expect, it } from "vitest";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkPlan } from "../../scripts/live/dry-run.js";
import { loadPolicy } from "../../scripts/live/policy.js";
import { validateQueue } from "../../scripts/live/preflight.js";
import type { RawCallResult } from "../../scripts/live/s-c-natives.js";
import {
  EXIT,
  LIVE_KINDS,
  StopBattery,
  buildWalkerQueue,
  obsFilePath,
  runWalkerSteps,
  validateLine,
  type LiveObservation,
  type WalkerDeps,
  type WalkerStep,
  type WalkerStepContext,
} from "../../scripts/census/live/common.js";
import { mergeObservations } from "../../scripts/census/live/normalise.js";
import {
  NEW_IN_1_9,
  SPECS,
  WE_PROBE,
  EMIT_REQ_ROWS,
  buildLines,
  buildSteps,
  channelsInfoFailure,
  exportResultFailure,
  reqFieldsFor,
  surfaceMasksFailure,
  declaredSurface,
  def,
  engineRun,
  firstProfileIn,
  fromPlaceholders,
  loadE04,
  netKeyProblem,
  plannedSpecs,
  readbackPath,
  stepId,
  summariseResponse,
  terrainTileReason,
  type NetObservation,
} from "../../scripts/census/live/L12-netapi.js";
import { observationSchema } from "../../src/census/schemas.js";
import { deriveId } from "../../src/census/ids.js";

const TMP = mkdtempSync(join(tmpdir(), "emcp-l12-"));
afterAll(() => rmSync(TMP, { recursive: true, force: true }));

const { tag, rows } = loadE04();
const declared = declaredSurface(rows);
const { planned, dropped } = plannedSpecs(SPECS, declared);
const K5_PREFIXES = [...NEW_IN_1_9, "ExportFBXResource", "ExportTXAResource"];

const idOf = (l: NetObservation): string =>
  deriveId({ dim: l.dim, kind: l.kind, module: l.module, key: l.key } as Parameters<typeof deriveId>[0]);

function okAnswer(response: unknown): RawCallResult {
  return {
    ok: true,
    response,
    timedOut: false,
    durationMs: 3,
    bytesSent: 10,
    bytesReceived: 20,
    wire: { status: "Ok", payload: response === undefined ? "absent" : "present" },
  };
}

/** An answer carrying every response field E04 declares for the handler. */
function declaredAnswer(handler: string): RawCallResult {
  const d = declared.get(handler)!;
  return okAnswer(Object.fromEntries(d.resp.map((k) => [k, k === "status" ? 0 : []])));
}

interface Fake {
  ctx: WalkerStepContext;
  sent: Array<{ api: string; params: Record<string, unknown> }>;
  emitted: LiveObservation[];
  /** The obs file each emitted batch was sent to. */
  files: string[];
}

function fakeCtx(runDir: string, answer: (api: string) => RawCallResult): Fake {
  const sent: Fake["sent"] = [];
  const emitted: LiveObservation[] = [];
  const files: string[] = [];
  const ctx = {
    opts: {
      enumerator: "L12",
      script: def.script,
      session: "F4-L1",
      runDir,
      module: "WorldEditor",
      state: {},
      allowOwned: false,
      evidenceDir: null,
      ph: { v2: "/nowhere", sandbox: "C:/sb/EMCP2_sandbox" },
      build: "test",
    },
    net: async (api: string, params: Record<string, unknown>) => {
      sent.push({ api, params });
      return answer(api);
    },
    emit: (lines: readonly LiveObservation[], file: string) => {
      emitted.push(...lines);
      files.push(file);
    },
  } as unknown as WalkerStepContext;
  return { ctx, sent, emitted, files };
}

const stepOf = (handler: string): WalkerStep =>
  buildSteps(
    planned.filter((p) => p.spec.handler === handler),
    tag,
  )[0];

const weRunning = (running: boolean) => (api: string, rest: (api: string) => RawCallResult) =>
  api === WE_PROBE ? okAnswer({ IsRunning: running, ScriptsCompiled: true }) : rest(api);

describe("L12 plan", () => {
  it("plans the 9 handlers new in 1.9 and the two changed ones, all declared by E04 with matching request keys", () => {
    expect(dropped).toEqual([]);
    expect(planned.map((p) => p.spec.handler).sort()).toEqual([...K5_PREFIXES].sort());
    const ids = def.steps({ module: "WorldEditor", state: {}, allowOwned: false }).map((s) => s.id);
    for (const h of NEW_IN_1_9) expect(ids).toContain(stepId(h));
  });
  it("the dry-run plan is clean, holds only net-calls to the planned handlers and the World Editor guard, and the queue order holds", () => {
    const steps = def.steps({ module: "WorldEditor", state: {}, allowOwned: false });
    const plan = steps.flatMap((s) => s.plan({ module: "WorldEditor", state: {}, allowOwned: false }));
    expect(checkPlan(plan, loadPolicy(), { script: def.script }).ok).toBe(true);
    const targets = new Set<string>();
    for (const a of plan as unknown as Array<Record<string, unknown>>) {
      expect(a.kind).toBe("net-call");
      targets.add(String(a.target));
    }
    expect([...targets].sort()).toEqual([...K5_PREFIXES, WE_PROBE].sort());
    expect(JSON.stringify(plan)).not.toMatch(/RunCommandline|Workbench\.Exit|RunCmd|RunProcess/);
    expect(validateQueue(buildWalkerQueue(def, steps), false)).toHaveLength(steps.length);
  });
  it("drops a handler E04 does not declare and a request whose keys drift from E04", () => {
    const spec = SPECS.find((s) => s.handler === "GetTerrainInfo")!;
    const r = plannedSpecs(
      [spec, { ...spec, handler: "NoSuchHandler" }, { ...spec, handler: "GetTileHeightmap" }],
      declared,
    );
    expect(r.planned.map((p) => p.spec.handler)).toEqual(["GetTerrainInfo"]);
    expect(r.dropped.map((d) => d.handler)).toEqual(["NoSuchHandler", "GetTileHeightmap"]);
    expect(r.dropped[1].why).toContain("tileX");
  });
});

describe("L12 lines", () => {
  it("net keys: exactly the id forms ids.ts derives", () => {
    expect(netKeyProblem("net-handler", { handler: "A" })).toBeNull();
    expect(netKeyProblem("net-field", { handler: "A", req: "x" })).toBeNull();
    expect(netKeyProblem("net-field", { handler: "A", resp: "x" })).toBeNull();
    expect(netKeyProblem("net-function", { native: "X" })).toBeNull();
    expect(netKeyProblem("net-field", { handler: "A" })).toMatch(/exactly/);
    expect(netKeyProblem("net-handler", { handler: "A", req: "x" })).toMatch(/exactly/);
    expect(netKeyProblem("window", { handler: "A" })).toMatch(/not a net kind/);
  });
  it("answers carrying E04's declared fields yield lines that parse, derive, and cover every K5 row id", () => {
    const all: NetObservation[] = [];
    for (const { spec, decl } of planned) {
      const sent = spec.request({ run: "C:/run", firstProfile: null });
      const lines = buildLines(spec.handler, decl, "a".repeat(64), sent, declaredAnswer(spec.handler), tag, { includeReq: true });
      expect(lines[0].children_count).toBe(lines.length - 1);
      for (const l of lines) {
        expect(observationSchema.safeParse(l).success).toBe(true);
        expect(netKeyProblem(l.kind, l.key)).toBeNull();
        expect(l.module).toBe(decl.module);
      }
      all.push(...lines);
    }
    const ids = new Set(all.map(idOf));
    // Every declared field of the 11 handlers (the K5 45 are a subset) is produced.
    for (const h of K5_PREFIXES) {
      const d = declared.get(h)!;
      expect(ids.has(`net:handler/${h}`)).toBe(true);
      for (const f of d.req) expect(ids.has(`net:handler/${h}#req:${f}`)).toBe(true);
      for (const f of d.resp) expect(ids.has(`net:handler/${h}#resp:${f}`)).toBe(true);
    }
    expect(ids.has("net:handler/GetTerrainInfo#req:terrainIndex")).toBe(true);
    expect(ids.has("net:handler/GetResourceValidity#resp:validity")).toBe(true);
  });
  it("records only the keys the answer holds; an undeclared key and a null value are noted; no payload gives the handler alone", () => {
    const decl = declared.get("GetTerrainInfo")!;
    const lines = buildLines("GetTerrainInfo", decl, "b".repeat(64), { terrainIndex: 0 }, okAnswer({ tilesX: 1, extra: null }), tag, { includeReq: true });
    const resp = lines.filter((l) => "resp" in l.key);
    expect(resp.map((l) => (l.key as { resp: string }).resp)).toEqual(["extra", "tilesX"]);
    expect(resp[0].unverified).toEqual([
      `not among E04's declared response fields at ${tag}`,
      "the answer holds this key with the value null",
    ]);
    const req = lines.filter((l) => "req" in l.key);
    expect(req).toHaveLength(1);
    expect(req[0].confidence).toBe("medium");
    expect(req[0].unverified?.[0]).toMatch(/^accepted:/);
    const none = buildLines("ExportSurfaceMasks", declared.get("ExportSurfaceMasks")!, "c".repeat(64), {}, okAnswer(undefined), tag);
    expect(none).toHaveLength(1);
    expect(none[0].children_count).toBe(0);
    expect(none[0].unverified?.[0]).toMatch(/no payload/);
  });
  it("summarises long arrays and keeps their head", () => {
    const s = summariseResponse({ heightMap: Array.from({ length: 40 }, (_, i) => i) }) as {
      heightMap: { length: number; head: number[] };
    };
    expect(s.heightMap.length).toBe(40);
    expect(s.heightMap.head).toHaveLength(16);
  });
});

describe("L12 run (fake context)", () => {
  it("a World Editor step calls nothing but the guard when the World Editor is not running", async () => {
    const f = fakeCtx(join(TMP, "we-off"), (api) => weRunning(false)(api, () => declaredAnswer(api)));
    const out = await stepOf("GetSelectedEntities").run(f.ctx);
    expect(out.status).toBe("observed");
    expect(f.sent.map((s) => s.api)).toEqual([WE_PROBE]);
    expect(f.emitted).toEqual([]);
  });
  it("GetTerrainInfo answers, writes a readback, emits conformant lines; GetTileHeightmap then reads the tile count", async () => {
    const run = join(TMP, "terrain");
    const f = fakeCtx(run, (api) =>
      weRunning(true)(api, () =>
        okAnswer({ resolutionX: 4097, resolutionY: 4097, tilesX: 2, tilesY: 2, unitScale: 2 }),
      ),
    );
    const out = await stepOf("GetTerrainInfo").run(f.ctx);
    expect(out.status).toBe("pass");
    expect(f.sent.map((s) => s.api)).toEqual([WE_PROBE, "GetTerrainInfo"]);
    expect(f.sent[1].params).toEqual({ terrainIndex: 0 });
    expect(existsSync(readbackPath(run, "GetTerrainInfo"))).toBe(true);
    expect(f.emitted).toHaveLength(6); // the handler and 5 #resp: rows; no #req: row (EMIT_REQ_ROWS off)
    expect(out.artifacts?.[0].sha256).toMatch(/^[0-9a-f]{64}$/);
    expect((f.emitted[0] as unknown as NetObservation).ref).toBe(`artifact:${out.artifacts![0].sha256}#net/GetTerrainInfo`);
    expect(terrainTileReason(run)).toBeNull();
    const g = fakeCtx(run, (api) => weRunning(true)(api, () => okAnswer({ heightMap: [1, 2] })));
    expect((await stepOf("GetTileHeightmap").run(g.ctx)).status).toBe("pass");
    expect(g.sent.map((s) => s.api)).toEqual([WE_PROBE, "GetTileHeightmap"]);
  });
  it("GetTileHeightmap is not called without a GetTerrainInfo readback, or when it shows no tile", async () => {
    const run = join(TMP, "no-terrain");
    const f = fakeCtx(run, (api) => weRunning(true)(api, () => okAnswer({ heightMap: [] })));
    const out = await stepOf("GetTileHeightmap").run(f.ctx);
    expect(out.status).toBe("observed");
    expect(out.summary).toMatch(/run that step first/);
    expect(f.sent.map((s) => s.api)).toEqual([WE_PROBE]);
    mkdirSync(run, { recursive: true });
    writeFileSync(readbackPath(run, "GetTerrainInfo"), JSON.stringify({ response: { tilesX: 0, tilesY: 0 } }));
    expect(terrainTileReason(run)).toMatch(/no tile/);
  });
  it("a refused call is an observation with no row; a timeout stops the battery", async () => {
    const run = join(TMP, "refused");
    const bad: RawCallResult = { ok: false, error: "Workbench error: Unknown", timedOut: false, durationMs: 1, bytesSent: 1, bytesReceived: 1, wire: { status: "Unknown", payload: "absent" } };
    const f = fakeCtx(run, () => bad);
    expect((await stepOf("GetResourceValidity").run(f.ctx)).status).toBe("observed");
    expect(f.emitted).toEqual([]);
    const t = fakeCtx(run, () => ({ ...bad, timedOut: true, error: "timed out" }));
    await expect(stepOf("GetMaterialsByClass").run(t.ctx)).rejects.toBeInstanceOf(StopBattery);
  });
  it("export requests name paths inside the run's scratch folder; the channels step uses the profile the earlier step read", async () => {
    const run = join(TMP, "export");
    mkdirSync(run, { recursive: true });
    writeFileSync(readbackPath(run, "GetTerrainInfo"), JSON.stringify({ response: { tilesX: 1, tilesY: 1 } }));
    const f = fakeCtx(run, (api) => weRunning(true)(api, () => declaredAnswer(api)));
    await stepOf("ExportFBXResource").run(f.ctx);
    await stepOf("ExportTXAResource").run(f.ctx);
    await stepOf("ExportSurfaceMasks").run(f.ctx);
    const r = engineRun(run);
    for (const s of f.sent.filter((x) => x.api !== WE_PROBE))
      for (const v of Object.values(s.params))
        if (typeof v === "string" && v.includes("/")) expect(v.startsWith(`${r}/L12-scratch/`)).toBe(true);
    expect(existsSync(join(run, "L12-scratch", "surface-masks"))).toBe(true);
    expect(existsSync(join(run, "L12-scratch", "absent"))).toBe(false);
    const fbx = f.emitted.filter((l) => (l.key as unknown as { handler: string }).handler === "ExportFBXResource");
    expect(fbx.every((l) => (l.unverified ?? []).some((u) => /success branch is not exercised/.test(u)))).toBe(true);
    // the channels step: no earlier readback -> an absent profile path
    const c0 = fakeCtx(run, () => declaredAnswer("GetAnimationExporProfileChannelsInfo"));
    await stepOf("GetAnimationExporProfileChannelsInfo").run(c0.ctx);
    expect(String(c0.sent[0].params.animationExportProfile)).toBe(`${r}/L12-scratch/absent/l12-probe.apr`);
    const p = fakeCtx(run, () => okAnswer({ animationExportProfiles: ["C:/sb/EMCP2_sandbox/Anim/x.apr"] }));
    await stepOf("GetAnimationExportProfileInfosInProject").run(p.ctx);
    expect(readFileSync(readbackPath(run, "GetAnimationExportProfileInfosInProject"), "utf-8")).toContain("<sandbox>/Anim/x.apr");
    expect(firstProfileIn(run, p.ctx.opts.ph)).toBe("C:/sb/EMCP2_sandbox/Anim/x.apr");
    const c1 = fakeCtx(run, () => declaredAnswer("GetAnimationExporProfileChannelsInfo"));
    await stepOf("GetAnimationExporProfileChannelsInfo").run(c1.ctx);
    expect(c1.sent[0].params.animationExportProfile).toBe("C:/sb/EMCP2_sandbox/Anim/x.apr");
    expect(fromPlaceholders("<sandbox>/a", { sandbox: "C:\\sb" })).toBe("C:/sb/a");
  });
});

describe("L12 review fixes (C6-review)", () => {
  it("finding 1: no #req: row by default; the accepted fields go to the readback", async () => {
    expect(EMIT_REQ_ROWS).toBe(false);
    const decl = declared.get("GetTerrainInfo")!;
    const lines = buildLines("GetTerrainInfo", decl, "d".repeat(64), { terrainIndex: 0 }, okAnswer({ tilesX: 1 }), tag);
    expect(lines.filter((l) => "req" in l.key)).toEqual([]);
    expect(lines[0].children_count).toBe(1);
    const run = join(TMP, "req-readback");
    const f = fakeCtx(run, (api) => weRunning(true)(api, () => okAnswer({ tilesX: 1, tilesY: 1 })));
    await stepOf("GetTerrainInfo").run(f.ctx);
    expect(f.emitted.some((l) => "req" in (l.key as object))).toBe(false);
    const rb = JSON.parse(readFileSync(readbackPath(run, "GetTerrainInfo"), "utf-8")) as { reqAccepted: string[] };
    expect(rb.reqAccepted).toEqual(["terrainIndex"]);
  });
  it("finding 2: an error-branch call keeps only the fields the source reads before the error return", () => {
    const fbx = SPECS.find((s) => s.handler === "ExportFBXResource")!;
    const txa = SPECS.find((s) => s.handler === "ExportTXAResource")!;
    const c = { run: "C:/run", firstProfile: null };
    expect(reqFieldsFor(fbx.request(c), { errorBranchOnly: fbx.errorBranchOnly, readBeforeError: fbx.readBeforeError })).toEqual(["resourcePath"]);
    expect(reqFieldsFor(txa.request(c), { errorBranchOnly: txa.errorBranchOnly, readBeforeError: txa.readBeforeError })).toEqual(["profile", "targetFile"]);
    const lines = buildLines("ExportTXAResource", declared.get("ExportTXAResource")!, "e".repeat(64), txa.request(c), okAnswer({ status: 1 }), tag, {
      errorBranchOnly: txa.errorBranchOnly,
      readBeforeError: txa.readBeforeError,
      includeReq: true,
    });
    expect(lines.filter((l) => "req" in l.key).map((l) => (l.key as { req: string }).req)).toEqual(["profile", "targetFile"]);
    expect(reqFieldsFor({ a: 1, b: 2 }, {})).toEqual(["a", "b"]);
  });
  it("finding 3: a failure inside an Ok answer is read, noted on every line, and not a pass", async () => {
    expect(exportResultFailure({ status: 1, message: "Missing export profile" })).toMatch(/Missing export profile/);
    expect(exportResultFailure({ status: "ERROR" })).toMatch(/not ExportStatus.OK/);
    expect(exportResultFailure({ status: 0 })).toBeNull();
    expect(exportResultFailure({})).toBeNull();
    expect(channelsInfoFailure({ status: "error", message: "Requested profile does not exist" })).toMatch(/does not exist/);
    expect(channelsInfoFailure({ status: "ok" })).toBeNull();
    expect(surfaceMasksFailure({ success: false })).toMatch(/false/);
    expect(surfaceMasksFailure({ success: true })).toBeNull();
    const run = join(TMP, "app-fail");
    const c = fakeCtx(run, () => okAnswer({ status: "error", message: "Requested profile does not exist", channelInfos: null }));
    const out = await stepOf("GetAnimationExporProfileChannelsInfo").run(c.ctx);
    expect(out.status).toBe("observed");
    expect(out.summary).toMatch(/handler failure/);
    expect(c.emitted.length).toBeGreaterThan(0);
    for (const l of c.emitted) expect((l.unverified ?? []).some((u) => /reported a failure/.test(u))).toBe(true);
    // An error-branch call: the expected ERROR passes; an answer without it is flagged.
    const e1 = fakeCtx(run, () => okAnswer({ status: 1, resourcePath: "x", message: "m" }));
    const o1 = await stepOf("ExportFBXResource").run(e1.ctx);
    expect(o1.status).toBe("pass");
    expect(o1.summary).toMatch(/expected error branch/);
    const e2 = fakeCtx(run, () => okAnswer({ status: 0 }));
    const o2 = await stepOf("ExportFBXResource").run(e2.ctx);
    expect(o2.status).toBe("observed");
    expect(o2.summary).toMatch(/does not show the expected ERROR/);
  });
  it("finding 4: GetSurfaceMaterials and ExportSurfaceMasks are not called without a tile", async () => {
    for (const h of ["GetSurfaceMaterials", "ExportSurfaceMasks"]) {
      const f = fakeCtx(join(TMP, `no-tile-${h}`), (api) => weRunning(true)(api, () => declaredAnswer(api)));
      const out = await stepOf(h).run(f.ctx);
      expect(out.status).toBe("observed");
      expect(f.sent.map((s) => s.api)).toEqual([WE_PROBE]);
    }
  });
  it("finding 5: each step's lines go to E04's module file of its handler", async () => {
    const run = join(TMP, "routing");
    const f = fakeCtx(run, () => declaredAnswer("GetResourceValidity"));
    await stepOf("GetResourceValidity").run(f.ctx);
    const mod = declared.get("GetResourceValidity")!.module;
    expect(f.files).toEqual([obsFilePath(run, "L12", mod, {})]);
    for (const l of f.emitted) expect(l.module).toBe(mod);
  });
});

describe("validateLine accepts L12 lines (C6.md s.1, RUNBOOK-LIVE P-a)", () => {
  const decl = declared.get("GetTerrainInfo")!;
  const lines = buildLines("GetTerrainInfo", decl, "d".repeat(64), { terrainIndex: 0 }, okAnswer({ tilesX: 1 }), tag, {
    includeReq: true,
  });
  const handler = lines.find((l) => l.kind === "net-handler")!;
  const req = lines.find((l) => "req" in l.key)!;
  const resp = lines.find((l) => "resp" in l.key)!;
  // L12 emits no net-function line; this one carries the E04 key form `{ native }` (net:native/<N>).
  const native = { ...handler, kind: "net-function", key: { native: "GetTerrainInfo" }, parent_key: null };
  it("a net-handler, a #req: and a #resp: net-field, and a net-function line each pass", () => {
    for (const l of [handler, req, resp, native]) expect(validateLine(l, "L12")).toEqual([]);
    expect(idOf(native as unknown as NetObservation)).toBe("net:native/GetTerrainInfo");
  });
  it("a net line with another kind's key form or a non-net dim is refused", () => {
    expect(validateLine({ ...handler, key: { handler: "A", req: "x" } }, "L12").join()).toMatch(/exactly \{handler\}/);
    expect(validateLine({ ...resp, key: { handler: "A" } }, "L12").join()).toMatch(
      /exactly \{handler,req\} or \{handler,resp\}/,
    );
    expect(validateLine({ ...native, key: { name: "X" } }, "L12").join()).toMatch(/exactly \{native\}/);
    expect(validateLine({ ...handler, dim: "ui" }, "L12").join()).toMatch(/dim must be "net"/);
    expect(validateLine({ ...handler, key: { object_name: "A" } }, "L12").length).toBeGreaterThan(0);
  });
  it("a net kind is refused for an enumerator that does not register it", () => {
    expect(validateLine(handler, "L01").join()).toMatch(/not registered for L01/);
  });
});

// Ran skipped until scripts/census/live/common.ts accepted net lines (proposed/C6.md, applied for
// RUNBOOK-LIVE P-a); the rest of this file drives step.run directly.
describe.skipIf(!(LIVE_KINDS as readonly string[]).includes("net-handler"))("L12 through the walker and the merge", () => {
  it("steps run, lines land in E04's module files and merge", async () => {
    const run = join(TMP, "walker");
    const files = new Map<string, string>();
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
        tool: async () => {
          throw new Error("no tool in L12");
        },
        net: async (api) =>
          api === WE_PROBE
            ? okAnswer({ IsRunning: true })
            : api === "GetTerrainInfo"
              ? okAnswer({ resolutionX: 4097, resolutionY: 4097, tilesX: 1, tilesY: 1, unitScale: 2 })
              : declaredAnswer(api),
      },
    };
    const steps = buildSteps(planned, tag);
    const r = await runWalkerSteps(steps, deps, {
      enumerator: "L12",
      script: def.script,
      session: "F4-L1",
      runDir: run,
      module: "WorldEditor",
      state: {},
      allowOwned: false,
      evidenceDir: null,
      ph: { v2: "/nowhere" },
      build: "test",
    });
    expect(r.exit).toBe(EXIT.done);
    const obs = [...files.keys()].filter((k) => k.endsWith(".obs.jsonl"));
    const m = mergeObservations(
      obs.map((k) => ({ source: k, text: files.get(k)! })),
      { enumerator: "L12", build: "t", def: { generator: def.script } },
    );
    expect(m.rejected).toEqual([]);
    // One handler row and one #resp: row per answered key; no #req: rows while EMIT_REQ_ROWS is off.
    const want = planned.reduce(
      (n, { spec, decl }) => n + 1 + (spec.handler === "GetTerrainInfo" ? 5 : decl.resp.length),
      0,
    );
    expect(m.rows).toBe(want);
  });
});
