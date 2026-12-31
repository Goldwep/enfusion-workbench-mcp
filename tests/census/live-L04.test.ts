import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
  appendFileSync,
  readdirSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { checkPlan, type PlanAction } from "../../scripts/live/dry-run.js";
import { loadPolicy, type CensusPolicy } from "../../scripts/live/policy.js";
import { SANDBOX_NAME } from "../../scripts/live/paths.js";
import type { WindowInfo } from "../../scripts/live/s-c-natives.js";
import {
  EXIT,
  StopBattery,
  deriveId,
  isOptionHost,
  isPropertyGrid,
  rawKindOf,
  validateLine,
  type LiveObservation,
  type WalkerDeps,
} from "../../scripts/census/live/common.js";
import { mergeObservations, run as runNormalise } from "../../scripts/census/live/normalise.js";
import {
  D14_STEP,
  LIST1,
  MAIN_HAND_NOTE,
  RB_DROPDOWNS,
  OPTIONS_PAGES,
  SCRIPT,
  WE_TOOLS,
  dialogLines,
  dialogWalkLines,
  dropdownLines,
  expectedPageHostClass,
  findToolPanel,
  isList1Title,
  optionHostClasses,
  l04Steps,
  list1Labels,
  main,
  OPTIONS_PAGE_ANCHORS,
  OWNER_WAIT_MS,
  PASSIVE_CHUNK_MS,
  optionFieldLabels,
  optionsPageMismatch,
  readPassiveInChunks,
  realKernel,
  toolPanelLines,
  type L04Kernel,
  type WalkDoc,
  type WalkNode,
} from "../../scripts/census/live/L04-dialogs.js";
import { rederiveRunDir } from "../../scripts/census/live/L04-rederive.js";
import { categoryModule } from "../../scripts/census/enumerators/e06-settings-store.js";
import { validateContextOptions } from "../../tools/uia/context.js";

// The L05 passive read, swapped per test (null: the real one) so realKernel().readPopup can be
// driven without a live context.py.
const l05 = vi.hoisted(() => ({
  readPassive: null as null | ((...a: never[]) => Promise<unknown>),
}));
vi.mock("../../scripts/census/live/L05-context.js", async (importOriginal) => {
  const orig = await importOriginal<typeof import("../../scripts/census/live/L05-context.js")>();
  return {
    ...orig,
    makeRealKernel: (...a: Parameters<typeof orig.makeRealKernel>) => {
      const k = orig.makeRealKernel(...a);
      return l05.readPassive ? { ...k, readPassive: l05.readPassive } : k;
    },
  };
});
afterEach(() => {
  l05.readPassive = null;
});

const TMP = mkdtempSync(join(tmpdir(), "emcp-p4-l04-"));
afterAll(() => rmSync(TMP, { recursive: true, force: true }));

const FIX = join(__dirname, "fixtures", "live");
const OPTIONS_TEXT = readFileSync(join(FIX, "L04-options-walk.json"), "utf-8");
const LOGIN_TEXT = readFileSync(join(FIX, "L04-login-synthetic.json"), "utf-8");
const sha = (t: string) => createHash("sha256").update(t).digest("hex");

const PID = 4242;
const MAIN_WIN: WindowInfo = {
  hwnd: 100,
  pid: PID,
  className: "Qt683QWindowIcon",
  title: "World Editor - tiny",
  owner: 0,
  enabled: true,
  rect: [0, 0, 10, 10],
  monitor: [],
  primary: true,
};
const dialogWin = (title: string, hwnd = 200): WindowInfo => ({
  ...MAIN_WIN,
  hwnd,
  title,
  owner: 100,
});

function policyWith(paths: string[][]): CensusPolicy {
  const p = JSON.parse(JSON.stringify(loadPolicy())) as CensusPolicy;
  (p.live_lane as Record<string, unknown>).dialog_openers = { paths };
  // The handler-side allow list must list each opener too (main adds them via gen-action-allowlist.ts).
  p.execute_action = {
    ...p.execute_action,
    allow_list: [...(p.execute_action?.allow_list ?? []), ...paths],
  };
  return p;
}
const LISTED = policyWith([
  ["File", "Options..."],
  ["Tools", "Validate Entities..."],
  ["File", "New World..."],
]);

function planOf(policy: CensusPolicy, flags: { ownerCloses?: boolean } = {}): PlanAction[] {
  return l04Steps(
    {
      policy,
      ownerCloses: flags.ownerCloses === true,
      ownerDone: false,
      kernel: () => {
        throw new Error("no kernel in a plan");
      },
    },
    { module: "WorldEditor" },
  ).flatMap((s) => s.plan({ module: "WorldEditor", state: {}, allowOwned: true }));
}

function assertNoForbidden(plan: PlanAction[], policy: CensusPolicy): void {
  const l1 = list1Labels(policy).map((l) => l.toLowerCase());
  for (const a of plan) {
    expect(["key", "invoke", "menu-open", "net-call"]).not.toContain(a.kind);
    expect(JSON.stringify(a)).not.toMatch(/"(Enter|Return|\{ENTER\})"/);
    if (a.kind === "execute-action") {
      const p = (a.target as { path: string[] }).path.map((x) =>
        x.replace(/\.\.\.$/, "").toLowerCase(),
      );
      for (const seg of p) expect(l1).not.toContain(seg);
      expect(a.opensDialog).toBe(true);
    }
    if (a.kind === "uia-dialog-cancel") expect(a.button).toBe("Cancel");
    if (a.kind === "uia-read")
      expect((a.target as { window: { allowOwned: boolean } }).window.allowOwned).toBe(true);
  }
}

describe("L04 plan", () => {
  it("passes checkPlan on the committed policy, D14 first and blocked until main lists the opener", () => {
    const policy = loadPolicy();
    const steps = l04Steps(
      { policy, ownerCloses: false, ownerDone: false, kernel: () => ({}) as L04Kernel },
      { module: "WorldEditor" },
    );
    expect(steps[0].id).toBe(D14_STEP);
    const plan = planOf(policy);
    expect(checkPlan(plan, policy, { script: SCRIPT }).ok).toBe(true);
    assertNoForbidden(plan, policy);
  });

  it("with the openers listed: D14 opens, reads and cancels; New World never plans; others hand off", () => {
    const steps = l04Steps(
      { policy: LISTED, ownerCloses: false, ownerDone: false, kernel: () => ({}) as L04Kernel },
      { module: "WorldEditor" },
    );
    expect(steps.map((s) => s.id)).toEqual([
      D14_STEP,
      "p4-l04-open-tools-validate-entities",
      ...LIST1.map((d) => `p4-l04-l1-${d.slug}`),
      ...OPTIONS_PAGES.map((p) => `p4-l04-hand-options-${p.toLowerCase().replace(/ /g, "-")}`),
      ...WE_TOOLS.map((t) => `p4-l04-hand-tool-${t.slug}`),
    ]);
    const d14 = steps[0]
      .plan({ module: "WorldEditor", state: {}, allowOwned: true })
      .map((a) => a.kind);
    expect(d14).toEqual(["execute-action", "uia-read", "uia-dialog-cancel"]);
    // Validate Entities has no cancel exception: no scripted Cancel, the owner closes it.
    expect(
      steps[1].plan({ module: "WorldEditor", state: {}, allowOwned: true }).map((a) => a.kind),
    ).toEqual(["execute-action", "uia-read"]);
    for (const s of steps.slice(2, 2 + LIST1.length))
      expect(
        s.plan({ module: "WorldEditor", state: {}, allowOwned: true }).map((a) => a.kind),
      ).toEqual(["uia-read"]);
    const plan = planOf(LISTED);
    expect(checkPlan(plan, LISTED, { script: SCRIPT }).ok).toBe(true);
    assertNoForbidden(plan, LISTED);
  });

  it("every list 1 opener is on the policy's Appendix B list 1", () => {
    const l1 = list1Labels(loadPolicy());
    for (const d of LIST1) expect(l1).toContain(d.opener);
  });
});

describe("L04 node-to-row mapping", () => {
  const doc = JSON.parse(OPTIONS_TEXT) as WalkDoc;
  const lines = dialogLines({ doc, sha256: sha(OPTIONS_TEXT), module: "Shared", title: "Options" });
  it("Options gives the dialog, 7 tabs, its controls; every line conformant", () => {
    for (const l of lines) expect(validateLine(l, "L04")).toEqual([]);
    const ids = lines.map((l) => deriveId(l));
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain("ui:Shared/dialog/Options");
    expect(lines.filter((l) => l.kind === "tab").map((l) => l.label_raw)).toEqual([
      "General",
      "World Editor",
      "Animation Editor",
      "Script Editor",
      "Audio Editor",
      "Behavior Editor",
      "Shortcuts",
    ]);
    // Tabs get no children (page controls hang off the dialog): no count, so they stay on the frontier.
    expect(lines.filter((l) => l.kind === "tab").every((l) => l.children_count === undefined)).toBe(
      true,
    );
    const sc = lines.find((l) => l.label_raw === "Shortcuts")!;
    expect(deriveId(sc)).toBe("ui:Shared/tab/Options/Shortcuts");
    expect(sc.ref).toBe(`artifact:${sha(OPTIONS_TEXT)}#n/0/1/6`);
    expect(sc.parent_key).toEqual({
      dim: "ui",
      kind: "dialog",
      module: "Shared",
      key: { path: ["Options"] },
    });
    const ok = lines.find((l) => l.label_raw === "OK")!;
    expect(ok.risk_commit_hint).toBe("mutating");
    expect(lines.find((l) => l.label_raw === "Cancel")!.risk_hint).toBe("safe");
    // The Shortcuts grid (392 rows) is sampled: a row, no children_count, no item rows.
    const grid = lines.find((l) => l.kind === "property-group")!;
    expect(grid.children_count).toBeUndefined();
    expect(lines.some((l) => l.label_raw === "Move Forward")).toBe(false);
    // Chrome gives no row.
    expect(lines.some((l) => l.label_raw === "System" || l.label_raw === "Close")).toBe(false);
    const dialog = lines.find((l) => l.kind === "dialog")!;
    expect(dialog.children_count).toBe(lines.filter((l) => l.parent_key?.kind === "dialog").length);
  });

  it("Login: credential fields recorded passively, labels folded from the Text beside them", () => {
    const ld = JSON.parse(LOGIN_TEXT) as WalkDoc;
    const ll = dialogLines({
      doc: ld,
      sha256: sha(LOGIN_TEXT),
      module: "WorldEditor",
      title: "Login",
      credential: true,
    });
    for (const l of ll) expect(validateLine(l, "L04")).toEqual([]);
    const edits = ll.filter((l) => l.locator?.controlType === "Edit");
    expect(edits.map((l) => l.label_raw)).toEqual(["User name", "Password"]);
    for (const e of edits) expect(e.risk_hint).toBe("credential");
  });

  it("the merged lines pass normalise (mergeObservations and --check)", () => {
    const text = lines.map((l) => JSON.stringify(l)).join("\n") + "\n";
    const r = mergeObservations([{ source: "fake", text }], {
      enumerator: "L04",
      build: "1.8.0.13",
      def: { generator: SCRIPT },
    });
    expect(r.rejected).toEqual([]);
    const data = join(TMP, "data");
    mkdirSync(data, { recursive: true });
    writeFileSync(
      join(data, "universes.json"),
      readFileSync(join(__dirname, "..", "..", "data", "census", "universes.json")),
    );
    const raw = join(TMP, "L04-WorldEditor-x.obs.jsonl");
    writeFileSync(raw, text);
    const quiet = { out: () => undefined, err: () => undefined };
    expect(
      runNormalise(
        ["--enumerator", "L04", "--build", "1.8.0.13", "--data", data, "--fresh", raw],
        quiet,
      ),
    ).toBe(0);
    expect(
      runNormalise(
        ["--enumerator", "L04", "--build", "1.8.0.13", "--data", data, "--fresh", "--check", raw],
        quiet,
      ),
    ).toBe(0);
  });
});

// ── Driving the script against fakes ─────────────────────────────────────────

interface World {
  ws: WindowInfo[];
  calls: string[];
  onOpen?: () => void;
  extraOnWalk?: WindowInfo;
  /** F4 C1: the popup a hand drop-down step reads (absent: the kernel has no popup read). */
  popup?: WalkNode;
  /** F4 C1: the walk text the kernel returns (default Options or Login by title). */
  walkText?: string;
  /** Set once the step's kernel listed the dialog (hwnd 200): the step is past its start checks. */
  polledDialog?: boolean;
}

function fakes(world: World): { deps: WalkerDeps; kernel: L04Kernel } {
  const deps: WalkerDeps = {
    windows: async () => world.ws.slice(),
    sleep: () => new Promise((r) => setImmediate(r)),
    now: () => Date.now(),
    recordedPid: () => PID,
    processImage: () => "ArmaReforgerWorkbenchSteamDiag.exe",
    heartbeat: () => undefined,
    exists: existsSync,
    writeFile: (p, t, ex) => {
      mkdirSync(dirname(p), { recursive: true });
      writeFileSync(p, t, { flag: ex ? "wx" : "w" });
    },
    appendFile: (p, t) => {
      mkdirSync(dirname(p), { recursive: true });
      appendFileSync(p, t);
    },
    log: () => undefined,
  };
  const kernel: L04Kernel = {
    windows: async () => {
      if (world.ws.some((w) => w.hwnd === 200)) world.polledDialog = true;
      return world.ws.slice();
    },
    open: async (_m, path) => {
      world.calls.push(`open ${path.join(" > ")}`);
      (world.onOpen ?? (() => world.ws.push(dialogWin("Options"))))();
      return { ok: true };
    },
    walk: async (t, out) => {
      world.calls.push(`walk ${t.titlePattern}`);
      if (world.extraOnWalk) world.ws.push(world.extraOnWalk);
      const text = world.walkText ?? (/Login/.test(t.titlePattern) ? LOGIN_TEXT : OPTIONS_TEXT);
      return { doc: JSON.parse(text) as WalkDoc, path: out, sha256: sha(text) };
    },
    cancel: async (t) => {
      world.calls.push(`cancel ${t.hwnd}`);
      world.ws = world.ws.filter((w) => w.hwnd !== t.hwnd);
      return { invoked: true, detail: "fake" };
    },
    readText: (p) => (existsSync(p) ? readFileSync(p, "utf-8") : null),
    ...(world.popup
      ? {
          readPopup: async (_pid: number, _m: string, path: string[]) => {
            world.calls.push(`popup ${path.join(" > ")}`);
            return {
              tree: world.popup!,
              artifact: { path: "popup.json", sha256: sha("popup") },
              detail: "read",
            };
          },
        }
      : {}),
  };
  return { deps, kernel };
}

let runN = 0;
async function drive(
  world: World,
  args: string[],
  policy: CensusPolicy = LISTED,
  module = "WorldEditor",
) {
  const runDir = join(TMP, "artifacts", `run-${++runN}`);
  const { deps, kernel } = fakes(world);
  const out: string[] = [];
  const code = await main(
    [
      "--really",
      "--id",
      "lane",
      "--sandbox",
      join(TMP, SANDBOX_NAME),
      "--run-dir",
      runDir,
      "--module",
      module,
      ...args,
    ],
    {
      deps,
      kernel,
      policy,
      platform: "win32",
      leaseHeld: true,
      artifactsRoot: join(TMP, "artifacts"),
      evidenceDir: null,
      out: (l) => out.push(l),
    },
  );
  return {
    code,
    runDir,
    out,
    again: () =>
      main(
        [
          "--really",
          "--id",
          "lane",
          "--sandbox",
          join(TMP, SANDBOX_NAME),
          "--run-dir",
          runDir,
          "--module",
          module,
          ...args,
        ],
        {
          deps,
          kernel,
          policy,
          platform: "win32",
          leaseHeld: true,
          artifactsRoot: join(TMP, "artifacts"),
          evidenceDir: null,
          out: (l) => out.push(l),
        },
      ),
  };
}

function obsLines(runDir: string): LiveObservation[] {
  const f = readdirSync(runDir).filter((n) => n.endsWith(".obs.jsonl"));
  return f.flatMap((n) =>
    readFileSync(join(runDir, n), "utf-8")
      .trim()
      .split("\n")
      .filter(Boolean)
      .map((l) => JSON.parse(l) as LiveObservation),
  );
}

describe("L04 run against fakes", () => {
  it("--really needs --allow-owned", async () => {
    const r = await drive({ ws: [MAIN_WIN], calls: [] }, ["--only", D14_STEP]);
    expect(r.code).toBe(EXIT.usage);
  });

  it("D14 is refused before any marker while it is blocked", async () => {
    const world = { ws: [MAIN_WIN], calls: [] };
    // Blocked = File > Options... not on dialog_openers.paths (main listed it; empty it here).
    const p = structuredClone(loadPolicy());
    (p.live_lane!.dialog_openers as { paths: string[][] }).paths = [];
    const r = await drive(world, ["--allow-owned", "--only", D14_STEP], p);
    expect(r.code).toBe(EXIT.refused);
    expect(world.calls).toEqual([]);
    expect(existsSync(r.runDir)).toBe(false);
  });

  it("D14 is blocked and refused while File > Options... is not on execute_action.allow_list", async () => {
    const world = { ws: [MAIN_WIN], calls: [] };
    const p = policyWith([["File", "Options..."]]);
    p.execute_action = {
      ...p.execute_action,
      allow_list: (p.execute_action?.allow_list ?? []).filter(
        (e) => !(Array.isArray(e) && e[0] === "File"),
      ),
    };
    const d14 = l04Steps(
      { policy: p, ownerCloses: false, ownerDone: false, kernel: () => ({}) as never },
      { module: "WorldEditor" },
    ).find((s) => s.id === D14_STEP)!;
    expect(d14.title).toContain("NOT_ALLOWLISTED");
    expect(d14.plan({ module: "WorldEditor", state: {}, allowOwned: true })).toEqual([]);
    const r = await drive(world, ["--allow-owned", "--only", D14_STEP], p);
    expect(r.code).toBe(EXIT.refused);
    expect(world.calls).toEqual([]);
  });

  it("D14: open, walk, Cancel, gone: pass; conformant obs; never run twice", async () => {
    const world: World = { ws: [MAIN_WIN], calls: [] };
    const r = await drive(world, ["--allow-owned", "--only", D14_STEP]);
    expect(r.code).toBe(EXIT.done);
    expect(world.calls).toEqual(["open File > Options...", "walk ^Options$", "cancel 200"]);
    const rec = JSON.parse(readFileSync(join(r.runDir, `${D14_STEP}.json`), "utf-8")) as {
      status: string;
    };
    expect(rec.status).toBe("pass");
    expect(existsSync(join(r.runDir, `${D14_STEP}.started`))).toBe(true);
    const lines = obsLines(r.runDir);
    expect(lines.length).toBeGreaterThan(10);
    for (const l of lines) expect(validateLine(l, "L04")).toEqual([]);
    expect(await r.again()).toBe(EXIT.refused);
    expect(world.calls.length).toBe(3);
  });

  it("an unexpected new window during D14 is a STOP: no Cancel sent", async () => {
    const world: World = {
      ws: [MAIN_WIN],
      calls: [],
      extraOnWalk: { ...MAIN_WIN, hwnd: 300, className: "Odd", title: "x" },
    };
    const r = await drive(world, ["--allow-owned", "--only", D14_STEP]);
    expect(r.code).toBe(EXIT.stopped);
    expect(world.calls.some((c) => c.startsWith("cancel"))).toBe(false);
  });

  it("another dialog during D14 is a HANDOFF", async () => {
    const world: World = {
      ws: [MAIN_WIN],
      calls: [],
      onOpen: () =>
        world.ws.push(dialogWin("Options"), dialogWin("Script Authorization Required", 301)),
    };
    const r = await drive(world, ["--allow-owned", "--only", D14_STEP]);
    expect(r.code).toBe(EXIT.handoff);
    expect(world.calls.some((c) => c.startsWith("cancel"))).toBe(false);
  });

  it("a dialog already up refuses the step (baseline)", async () => {
    const world: World = { ws: [MAIN_WIN, dialogWin("Options")], calls: [] };
    const r = await drive(world, ["--allow-owned", "--only", D14_STEP]);
    expect(r.code).toBe(EXIT.handoff);
    expect(world.calls).toEqual([]);
  });

  it("an opener step hands off for the owner's Cancel after its walk", async () => {
    const world: World = {
      ws: [MAIN_WIN],
      calls: [],
      onOpen: () => world.ws.push(dialogWin("Validate Entities")),
    };
    const r = await drive(world, [
      "--allow-owned",
      "--only",
      "p4-l04-open-tools-validate-entities",
    ]);
    expect(r.code).toBe(EXIT.handoff);
    expect(world.calls.some((c) => c.startsWith("cancel"))).toBe(false);
    expect(r.out.join("\n")).toMatch(/OWNER: press Cancel/);
  });

  it("list 1 needs --owner-done; with it the step waits, walks, hands off; nothing opened or cancelled", async () => {
    const w1: World = { ws: [MAIN_WIN], calls: [] };
    const r1 = await drive(w1, ["--allow-owned", "--only", "p4-l04-l1-login"]);
    expect(r1.code).toBe(EXIT.refused);
    expect(existsSync(r1.runDir)).toBe(false);

    const w2: World = { ws: [MAIN_WIN], calls: [] };
    let polls = 0;
    const r2p = drive(w2, ["--allow-owned", "--owner-done", "--only", "p4-l04-l1-login"]);
    // The owner clicks Login a moment later.
    const t = setInterval(() => {
      if (++polls === 3) w2.ws.push(dialogWin("Login"));
    }, 5);
    const r2 = await r2p;
    clearInterval(t);
    expect(r2.code).toBe(EXIT.handoff);
    expect(w2.calls).toEqual(["walk ^Login$"]);
    const lines = obsLines(r2.runDir);
    expect(lines.filter((l) => l.risk_hint === "credential").length).toBe(2);
    for (const l of lines) expect(validateLine(l, "L04")).toEqual([]);
  });
});

// ── F4 C1: the option kind and the main-hand steps ───────────────────────────

const WE_TEXT = readFileSync(join(FIX, "L03-we-walk.json"), "utf-8");

/** The Options fixture with its Shortcuts grid fully read (no sampling): its items are walked. */
function unsampledOptions(): { text: string; doc: WalkDoc } {
  const doc = JSON.parse(OPTIONS_TEXT) as WalkDoc;
  const fix = (n: WalkNode): void => {
    if (n.className === "PropertyGrid") {
      n.gridRowCount = 0;
      n.childCount = n.children?.length ?? 0;
    }
    (n.children ?? []).forEach(fix);
  };
  fix(doc.tree);
  return { text: JSON.stringify(doc), doc };
}

/** The first node (depth first) passing `test`, with its ancestors. */
function findWithAncestors(
  n: WalkNode,
  test: (x: WalkNode) => boolean,
  up: WalkNode[] = [],
): { node: WalkNode; up: WalkNode[] } | null {
  if (test(n)) return { node: n, up };
  for (const c of n.children ?? []) {
    const r = findWithAncestors(c, test, [...up, n]);
    if (r) return r;
  }
  return null;
}

describe("F4 C1 rawKindOf option", () => {
  it("an Options-page field (sf-26 fixture, ShortcutsOptionsPanel grid item) is an option", () => {
    const doc = JSON.parse(OPTIONS_TEXT) as WalkDoc;
    const hit = findWithAncestors(doc.tree, (x) => x.name === "Move Forward")!;
    const grid = hit.up[hit.up.length - 1];
    const inHost = hit.up.some((a) => isOptionHost(a));
    expect(inHost).toBe(true);
    const node = {
      controlType: hit.node.controlType,
      className: hit.node.className,
      name: hit.node.name,
      underDockOrDialog: true,
      inPropertyGrid: isPropertyGrid(grid),
      expandable: false,
    };
    expect(rawKindOf({ ...node, optionField: inHost })).toEqual({ kind: "option" });
    // Without the option scope the same node stays a property (L06), as before C1.
    expect(rawKindOf(node)).toEqual({ kind: "property" });
    // An expandable grid item is a category, not an option.
    expect(rawKindOf({ ...node, optionField: true, expandable: true })).toEqual({
      kind: "property-group",
    });
  });

  it("a tool-panel field (P3-3 World Editor walk, currentToolPanel) is an option; a toolbar button is not", () => {
    const doc = JSON.parse(WE_TEXT) as WalkDoc;
    const hit = findWithAncestors(doc.tree, (x) => x.name === "Transform children")!;
    expect(hit.up.some((a) => isOptionHost(a))).toBe(true);
    expect(
      rawKindOf({
        controlType: hit.node.controlType,
        className: hit.node.className,
        optionField: true,
      }),
    ).toEqual({ kind: "option" });
    expect(
      rawKindOf({
        controlType: "CheckBox",
        className: "QToolButton",
        underToolBar: true,
        optionField: true,
      }),
    ).toEqual({ kind: "toolbar-button" });
  });
});

describe("F4-R4 L04 fix (R4-options-shortcuts CI-1..CI-3, probe P-F4-R4-L04-fix)", () => {
  const leaf = (controlType: string, className: string, name: string, obj: string): WalkNode => ({
    controlType,
    className,
    name,
    automationId: `App.worldEditorMain.currentToolDock.currentToolDockContents.currentToolPanel.P.${obj}`,
    children: [],
  });
  /** The Ground Manipulation Tool panel as the 1.9.0.42 F4-L1 A2b walk lists it (trimmed). */
  const gmtPanel = (): WalkNode => ({
    controlType: "Group",
    className: "QWidget",
    name: "",
    automationId: "App.worldEditorMain.currentToolDock.currentToolDockContents.currentToolPanel",
    children: [
      {
        controlType: "Group",
        className: "EntityGroundManipToolPanel",
        name: "",
        children: [
          {
            ...leaf("CheckBox", "QGroupBox", "Snap horizontally", "snapToGridHorzGroupBox"),
            children: [
              leaf("Text", "QLabel", "X", "snapToGridXLabel"),
              leaf("Edit", "QLineEdit", "Snap horizontally", "snapToGridXEdit"),
              leaf("Button", "QPushButton", "..", "snapToGridXButton"),
              leaf("Text", "QLabel", "Z", "snapToGridZLabel"),
              leaf("Edit", "QLineEdit", "Snap horizontally", "snapToGridZEdit"),
            ],
          },
          {
            ...leaf("CheckBox", "QGroupBox", "Snap rotation", "snapRotationBox"),
            children: [leaf("Edit", "QLineEdit", "Snap rotation", "snapRotationEdit")],
          },
          {
            ...leaf(
              "Group",
              "PointToPointSnappingPanel",
              "Point to Point snapping",
              "pointToPointSnapping",
            ),
            children: [
              leaf(
                "Text",
                "QLabel",
                "Press and hold B key. Use LMB to drag point",
                "PointSnappingText",
              ),
              leaf("Text", "QLabel", "Additional rotation", "DropElementLabel_2"),
              leaf("Text", "QLabel", "What to drag", "DragElementLabel"),
              leaf("ComboBox", "QComboBox", "Point to Point snapping", "DragElementCombo"),
              leaf("Text", "QLabel", "Rotation snapping", "RotSnapModelabel"),
              leaf("ComboBox", "QComboBox", "Point to Point snapping", "RotSnapModeCombo"),
              // Qt lists these labels after their fields.
              leaf("Edit", "QLineEdit", "Point to Point snapping", "ExtraRotXEdit"),
              leaf("Text", "QLabel", "X", "ExtraRotXLabel"),
              leaf("Edit", "QLineEdit", "Point to Point snapping", "ExtraRotYEdit"),
              leaf("Text", "QLabel", "Y", "ExtraRotYLabel"),
            ],
          },
          {
            controlType: "Group",
            className: "QWidget",
            name: "",
            children: [
              leaf("Text", "QLabel", "Block", "QLabel"),
              leaf("Edit", "QTextEdit", "", "QTextEdit"),
            ],
          },
        ],
      },
    ],
  });
  const toolLines = (tree: WalkNode): LiveObservation[] =>
    dialogLines({
      doc: { tree } as WalkDoc,
      sha256: "0".repeat(64),
      module: "WorldEditor",
      title: "Ground Manipulation Tool",
      rootPath: "n/5/0/0",
      anchor: {
        parentKey: {
          dim: "ui",
          kind: "region",
          module: "WorldEditor",
          key: { object_name: "currentToolPanel" },
        },
        segs: ["Ground Manipulation Tool"],
      },
    });

  it("CI-1/CI-2: the Options filter box and an Info & Diags pane in an option host are controls", () => {
    const at = (className: string) =>
      rawKindOf({ controlType: "Edit", className, underDockOrDialog: true, optionField: true });
    expect(at("WBEditBox")).toEqual({ kind: "control" });
    expect(at("QTextEdit")).toEqual({ kind: "control" });
    // Value fields keep the option kind, QPlainTextEdit included (R3-options D5).
    expect(at("QLineEdit")).toEqual({ kind: "option" });
    expect(at("QPlainTextEdit")).toEqual({ kind: "option" });
    const block = toolLines(gmtPanel()).find((l) => l.label_raw === "Block")!;
    expect(deriveId(block)).toBe("ui:WorldEditor/control/Ground Manipulation Tool/Block");
  });

  it("CI-3: a field named after its group box takes its buddy label; stem first, label after field", () => {
    const lines = toolLines(gmtPanel());
    for (const l of lines) expect(validateLine(l, "L04")).toEqual([]);
    const ids = lines.filter((l) => l.kind === "option").map((l) => deriveId(l));
    const p = "ui:WorldEditor/option/Ground Manipulation Tool";
    expect(ids).toEqual([
      `${p}/Snap horizontally`,
      `${p}/Snap horizontally/X`,
      `${p}/Snap horizontally/Z`,
      `${p}/Snap rotation`,
      // A group box's only field, with no label beside it, keeps the box's name.
      `${p}/Snap rotation/Snap rotation`,
      `${p}/What to drag`,
      `${p}/Rotation snapping`,
      `${p}/X`,
      `${p}/Y`,
    ]);
    const x = lines.find((l) => deriveId(l) === `${p}/X`)!;
    expect(x.locator?.automationId).toMatch(/ExtraRotXEdit$/);
    expect(x.confidence).toBe("high");
  });

  it("CI-3: optionFieldLabels pairs by object-name stem, then by adjacency over the rest", () => {
    const box: WalkNode = {
      controlType: "Group",
      className: "QGroupBox",
      name: "Box",
      children: [
        leaf("Edit", "QLineEdit", "Box", "ExtraRotXEdit"),
        leaf("Text", "QLabel", "X", "ExtraRotXLabel"),
        leaf("Text", "QLabel", "Free", "QLabel"),
        leaf("Edit", "QLineEdit", "", "QLineEdit"),
        leaf("Edit", "QLineEdit", "Own name", "QLineEdit"),
      ],
    };
    expect([...optionFieldLabels(box)]).toEqual([
      [0, "X"],
      [3, "Free"],
    ]);
  });

  it("CI-3: adjacency keeps the old fold's winner; a trailing Text never overrides", () => {
    const box = (names: [string, string][]): WalkNode => ({
      controlType: "Group",
      className: "QGroupBox",
      name: "Box",
      children: names.map(([t, n]) =>
        t === "Text"
          ? leaf("Text", "QLabel", n, "QLabel")
          : leaf("Edit", "QLineEdit", n, "QLineEdit"),
      ),
    });
    const size = box([
      ["Text", "Size"],
      ["Edit", ""],
      ["Text", "metres"],
    ]);
    expect([...optionFieldLabels(size)]).toEqual([[1, "Size"]]);
    const block = box([
      ["Text", "User maps"],
      ["Text", "Block"],
      ["Edit", ""],
    ]);
    expect([...optionFieldLabels(block)]).toEqual([[2, "Block"]]);
    const tail = box([
      ["Edit", ""],
      ["Text", "Tail"],
    ]);
    expect([...optionFieldLabels(tail)]).toEqual([[0, "Tail"]]);
  });
});

describe("F4 C1 lines", () => {
  it("Options with a named page: the page's fields are options under that tab, keyed as E07's", () => {
    const { text, doc } = unsampledOptions();
    const lines = dialogLines({
      doc,
      sha256: sha(text),
      module: "ResourceManager",
      title: "Options",
      page: "Shortcuts",
      note: MAIN_HAND_NOTE,
    });
    for (const l of lines) expect(validateLine(l, "L04")).toEqual([]);
    const ids = lines.map((l) => deriveId(l));
    expect(new Set(ids).size).toBe(ids.length);
    const mf = lines.find((l) => l.label_raw === "Move Forward")!;
    // F4-R5: a Shortcuts-page field is a shortcut. This 1.8.0.13 walk records no patterns, so no
    // category row is known and the field keeps its label path (with a note), not E06's form.
    expect(mf.kind).toBe("shortcut");
    expect(deriveId(mf)).toBe("ui:ResourceManager/shortcut/Options/Shortcuts/Move Forward");
    expect(mf.unverified?.some((u) => u.startsWith("Shortcuts-page field with no category row"))).toBe(
      true,
    );
    expect(mf.parent_key).toEqual({
      dim: "ui",
      kind: "tab",
      module: "ResourceManager",
      key: { path: ["Options", "Shortcuts"] },
    });
    expect(mf.unverified).toContain(MAIN_HAND_NOTE);
    // The fully read grid is a frame inside the page: no property-group row.
    expect(lines.some((l) => l.kind === "property-group")).toBe(false);
    const tab = lines.find((l) => deriveId(l) === "ui:ResourceManager/tab/Options/Shortcuts")!;
    expect(tab.children_count).toBe(
      lines.filter(
        (l) =>
          l.parent_key?.kind === "tab" &&
          JSON.stringify(l.parent_key.key) === JSON.stringify(tab.key),
      ).length,
    );
    // The other tabs keep no count (their pages were not shown).
    expect(
      lines
        .filter((l) => l.kind === "tab" && l !== tab)
        .every((l) => l.children_count === undefined),
    ).toBe(true);
  });

  it("a tool panel: option lines under the L01 currentToolPanel region, paths from the dock title", () => {
    const doc = JSON.parse(WE_TEXT) as WalkDoc;
    const found = findToolPanel(doc.tree)!;
    expect(found.dock.name).toBe("Move");
    const lines = dialogLines({
      doc: { ...doc, tree: found.panel },
      sha256: sha(WE_TEXT),
      module: "WorldEditor",
      title: "Move",
      rootPath: found.panelPath,
      anchor: {
        parentKey: {
          dim: "ui",
          kind: "region",
          module: "WorldEditor",
          key: { object_name: "currentToolPanel" },
        },
        segs: ["Move"],
      },
    });
    for (const l of lines) expect(validateLine(l, "L04")).toEqual([]);
    expect(lines.some((l) => l.kind === "dialog")).toBe(false);
    const tc = lines.find((l) => l.label_raw === "Transform children")!;
    expect(tc.kind).toBe("option");
    expect(tc.parent_key?.kind).toBe("region");
    expect(lines.filter((l) => l.kind === "option").length).toBeGreaterThan(5);
    expect(tc.ref.startsWith(`artifact:${sha(WE_TEXT)}#n/${found.panelPath}/`)).toBe(true);
    // C1 fix: keyed `<Tool>/<label>` as E07's rows, the object name kept in the locator only.
    expect(deriveId(tc)).toBe("ui:WorldEditor/option/Move/Transform children");
    expect(tc.locator?.automationId).toMatch(/transformChildrenCheck$/);
    for (const l of lines.filter((x) => x.kind === "option"))
      expect("path" in l.key && l.key.path[0]).toBe("Move");
  });

  it("C1 fix: without a page or anchor (D14, list 1) the option scope stays shut", () => {
    const { text, doc } = unsampledOptions();
    const lines = dialogLines({ doc, sha256: sha(text), module: "Shared", title: "Options" });
    expect(lines.some((l) => l.kind === "option")).toBe(false);
    // A synthetic page host with a CheckBox: a control, as before C1.
    const tree: WalkNode = {
      controlType: "Window",
      name: "Options",
      children: [
        {
          controlType: "Pane",
          className: "MainOptionsPanel",
          children: [{ controlType: "CheckBox", name: "Autosave", automationId: "a.autosave" }],
        },
      ],
    };
    const l2 = dialogLines({ doc: { tree }, sha256: sha("x"), module: "Shared", title: "Options" });
    expect(l2.find((l) => l.label_raw === "Autosave")?.kind).toBe("control");
    const l3 = dialogLines({
      doc: { tree },
      sha256: sha("x"),
      module: "Shared",
      title: "Options",
      anchor: {
        parentKey: { dim: "ui", kind: "region", module: "Shared", key: { object_name: "p" } },
        segs: ["T"],
      },
    });
    expect(l3.find((l) => l.label_raw === "Autosave")?.kind).toBe("option");
  });

  it("C1 fix: the page host class rule and the list 1 hand-title match", () => {
    const doc = JSON.parse(OPTIONS_TEXT) as WalkDoc;
    expect(optionHostClasses(doc.tree)).toEqual(["ShortcutsOptionsPanel"]);
    expect(expectedPageHostClass("Shortcuts")).toBe("ShortcutsOptionsPanel");
    // F4-L1 (1.9.0.42): every other page walks as MainOptionsPanel.
    for (const p of OPTIONS_PAGES.filter((x) => x !== "Shortcuts"))
      expect(expectedPageHostClass(p)).toBe("MainOptionsPanel");
    expect(optionHostClasses(doc.tree)).not.toContain(expectedPageHostClass("General"));
    const policy = loadPolicy();
    for (const t of ["Login", "publish", "Publish Project", "Save World As...", "Create World"])
      expect(isList1Title(policy, t)).toBe(true);
    expect(isList1Title(policy, "Options")).toBe(false);
    const steps = l04Steps(
      {
        policy,
        ownerCloses: false,
        ownerDone: false,
        mainHand: true,
        handTitle: "Login",
        kernel: () => ({}) as L04Kernel,
      },
      { module: "WorldEditor" },
    );
    expect(steps.some((s) => s.id.startsWith("p4-l04-hand-dialog-"))).toBe(false);
  });

  it("a drop-down: leaf items are options under the drop-down's L01 row; sub-menus and separators skipped", () => {
    const tree: WalkNode = {
      controlType: "Window",
      className: "QMenu",
      children: [
        { controlType: "MenuItem", name: "Show Runtime files only" },
        { controlType: "Separator" },
        {
          controlType: "MenuItem",
          name: "Filter by Category",
          children: [{ controlType: "MenuItem", name: "x" }],
        },
        { controlType: "MenuItem", name: "Show unregistered sources only" },
      ],
    };
    const r = dropdownLines(tree, RB_DROPDOWNS[0], "ResourceManager", sha("p"));
    for (const l of r.lines) expect(validateLine(l, "L04")).toEqual([]);
    expect(r.lines.map((l) => deriveId(l))).toEqual([
      "ui:ResourceManager/option/Resource Browser/Filters/Show Runtime files only",
      "ui:ResourceManager/option/Resource Browser/Filters/Show unregistered sources only",
    ]);
    expect(r.skipped).toBe(2);
    expect(r.lines[0].parent_key).toEqual({
      dim: "ui",
      kind: "control",
      module: "ResourceManager",
      key: { object_name: "filterButton" },
    });
  });
});

describe("F4 C1 main-hand steps against fakes", () => {
  it("plan: hand steps pass checkPlan; tool steps only in WE, RB steps only in RM", () => {
    const policy = loadPolicy();
    for (const module of ["WorldEditor", "ResourceManager", "ResourceManager.Config"]) {
      const steps = l04Steps(
        { policy, ownerCloses: false, ownerDone: false, kernel: () => ({}) as L04Kernel },
        { module },
      );
      const hand = steps.filter((s) => s.id.startsWith("p4-l04-hand-"));
      expect(hand.some((s) => s.id.startsWith("p4-l04-hand-rb-"))).toBe(
        module === "ResourceManager",
      );
      expect(hand.some((s) => s.id.startsWith("p4-l04-hand-tool-"))).toBe(module === "WorldEditor");
      const plan = hand.flatMap((s) => s.plan({ module, state: {}, allowOwned: true }));
      expect(checkPlan(plan, policy, { script: SCRIPT }).ok).toBe(true);
      expect(plan.every((a) => a.kind === "uia-read")).toBe(true);
    }
  });

  it("a hand step is refused before any marker without --main-hand", async () => {
    const world: World = { ws: [MAIN_WIN], calls: [] };
    const r = await drive(world, ["--allow-owned", "--only", "p4-l04-hand-options-shortcuts"]);
    expect(r.code).toBe(EXIT.refused);
    expect(existsSync(r.runDir)).toBe(false);
  });

  it("Options page: waits for the dialog and the ready marker, walks, waits for main's Cancel: pass", async () => {
    const { text } = unsampledOptions();
    const world: World = { ws: [MAIN_WIN], calls: [], walkText: text };
    const step = "p4-l04-hand-options-shortcuts";
    const rp = drive(
      world,
      ["--allow-owned", "--main-hand", "--only", step],
      loadPolicy(),
      "ResourceManager",
    );
    let n = 0;
    const tick = setInterval(() => {
      n++;
      const runDir = readdirSync(join(TMP, "artifacts"))
        .map((d) => join(TMP, "artifacts", d))
        .find((d) => existsSync(join(d, `${step}.started`)));
      if (n === 3) world.ws.push(dialogWin("Options"));
      if (world.polledDialog && runDir && !existsSync(join(runDir, `${step}.ready`)))
        writeFileSync(join(runDir, `${step}.ready`), "ready\n");
      if (world.calls.includes("walk ^Options$")) world.ws = world.ws.filter((w) => w.hwnd !== 200);
    }, 5);
    const r = await rp;
    clearInterval(tick);
    expect(r.out.join("\n")).not.toMatch(/HANDOFF|STOPPED|REFUSED/);
    expect(r.code).toBe(EXIT.done);
    expect(world.calls).toEqual(["walk ^Options$"]);
    const lines = obsLines(r.runDir);
    for (const l of lines) expect(validateLine(l, "L04")).toEqual([]);
    // F4-R5: the Shortcuts page's fields are shortcut lines.
    expect(lines.filter((l) => l.kind === "shortcut").length).toBeGreaterThan(10);
  });

  it("C1 fix: --hand-title naming a list 1 dialog is refused before any marker", async () => {
    for (const t of ["Login", "Publish", "Save World As"]) {
      const world: World = { ws: [MAIN_WIN], calls: [] };
      const r = await drive(world, ["--allow-owned", "--main-hand", "--hand-title", t]);
      expect(r.code).toBe(EXIT.refused);
      expect(existsSync(r.runDir)).toBe(false);
      expect(world.calls).toEqual([]);
    }
  });

  it("C1 fix: a walk showing another page's host is a HANDOFF with no line kept", async () => {
    const { text } = unsampledOptions(); // Shortcuts in front
    const world: World = { ws: [MAIN_WIN], calls: [], walkText: text };
    const step = "p4-l04-hand-options-general";
    const rp = drive(
      world,
      ["--allow-owned", "--main-hand", "--only", step],
      loadPolicy(),
      "ResourceManager",
    );
    let n = 0;
    const tick = setInterval(() => {
      n++;
      const runDir = readdirSync(join(TMP, "artifacts"))
        .map((d) => join(TMP, "artifacts", d))
        .find((d) => existsSync(join(d, `${step}.started`)));
      if (n === 3) world.ws.push(dialogWin("Options"));
      if (world.polledDialog && runDir && !existsSync(join(runDir, `${step}.ready`)))
        writeFileSync(join(runDir, `${step}.ready`), "ready\n");
    }, 5);
    const r = await rp;
    clearInterval(tick);
    expect(r.code).toBe(EXIT.handoff);
    expect(world.calls).toEqual(["walk ^Options$"]);
    expect(r.out.join("\n")).toMatch(/option host \[ShortcutsOptionsPanel\], not MainOptionsPanel/);
    expect(obsLines(r.runDir)).toEqual([]);
  });

  it("C1 fix: a ready marker there before the step asked for it stops the step, nothing read", async () => {
    const world: World = { ws: [MAIN_WIN], calls: [] };
    const step = "p4-l04-hand-options-shortcuts";
    const runDir = join(TMP, "artifacts", `run-${runN + 1}`);
    mkdirSync(runDir, { recursive: true });
    writeFileSync(join(runDir, `${step}.ready`), "old\n");
    const r = await drive(
      world,
      ["--allow-owned", "--main-hand", "--only", step],
      loadPolicy(),
      "ResourceManager",
    );
    expect(r.runDir).toBe(runDir);
    expect(r.code).toBe(EXIT.stopped);
    expect(r.out.join("\n")).toMatch(/already there before the step asked for it/);
    expect(world.calls).toEqual([]);
  });

  it("RB filter drop-down: main's click, a passive read, main's Esc: pass, option lines", async () => {
    const world: World = {
      ws: [MAIN_WIN],
      calls: [],
      popup: {
        controlType: "Window",
        className: "QMenu",
        children: [{ controlType: "MenuItem", name: "Show Runtime files only" }],
      },
    };
    const r = await drive(
      world,
      ["--allow-owned", "--main-hand", "--only", "p4-l04-hand-rb-filters"],
      loadPolicy(),
      "ResourceManager",
    );
    expect(r.code).toBe(EXIT.done);
    expect(world.calls).toEqual(["popup Resource Browser > Filters"]);
    expect(obsLines(r.runDir).map((l) => deriveId(l))).toEqual([
      "ui:ResourceManager/option/Resource Browser/Filters/Show Runtime files only",
    ]);
  });
});

// ── F4-L1 fixes (1.9.0.42 sitting, 2026-12-01) ───────────────────────────────

/** Real Options page walks of the F4-L1 sitting, one per page, each confirmed by screenshot. */
const PAGES_FIX = JSON.parse(
  readFileSync(join(FIX, "L04-options-pages-1.9.0.42.json"), "utf-8"),
) as { build: string; pages: Record<string, { source: string; doc: WalkDoc }> };

describe("F4-L1: Options page identity from the walk (host class plus anchor row)", () => {
  it("the fixture holds one real walk per Options page, and every page has an anchor", () => {
    expect(Object.keys(PAGES_FIX.pages).sort()).toEqual([...OPTIONS_PAGES].sort());
    expect(Object.keys(OPTIONS_PAGE_ANCHORS).sort()).toEqual([...OPTIONS_PAGES].sort());
  });

  it("the host class cannot tell the non-Shortcuts pages apart (the live finding)", () => {
    for (const [page, { doc }] of Object.entries(PAGES_FIX.pages))
      expect(optionHostClasses(doc.tree)).toEqual([
        page === "Shortcuts" ? "ShortcutsOptionsPanel" : "MainOptionsPanel",
      ]);
  });

  it("each real walk passes for its own page and fails for every other page", () => {
    for (const [page, { doc }] of Object.entries(PAGES_FIX.pages))
      for (const want of OPTIONS_PAGES) {
        const why = optionsPageMismatch(doc.tree, want);
        if (want === page) expect(why, `${page} as ${want}`).toBeNull();
        else expect(why, `${page} as ${want}`).toMatch(/^option host/);
      }
  });

  it("the sf-26 Shortcuts walk (1.8.0.13) passes for Shortcuts only", () => {
    const doc = JSON.parse(OPTIONS_TEXT) as WalkDoc;
    expect(optionsPageMismatch(doc.tree, "Shortcuts")).toBeNull();
    expect(optionsPageMismatch(doc.tree, "General")).toMatch(/not MainOptionsPanel/);
  });

  it("a page with its anchor row renamed, or with two anchors, is a mismatch", () => {
    const doc = JSON.parse(JSON.stringify(PAGES_FIX.pages["General"].doc)) as WalkDoc;
    const rename = (n: WalkNode, from: string, to: string): void => {
      if (n.name === from) n.name = to;
      (n.children ?? []).forEach((c) => rename(c, from, to));
    };
    rename(doc.tree, "Use SVN Integration", "Use Git Integration");
    expect(optionsPageMismatch(doc.tree, "General")).toMatch(/page \[none\], not "General"/);
    rename(doc.tree, "Use Git Integration", "Use SVN Integration");
    rename(doc.tree, "FPS Limit", "Undo Steps");
    expect(optionsPageMismatch(doc.tree, "General")).toMatch(/page \[General, World Editor\]/);
  });

  const runPage = async (step: string, page: string) => {
    const text = JSON.stringify(PAGES_FIX.pages[page].doc);
    const world: World = { ws: [MAIN_WIN], calls: [], walkText: text };
    const rp = drive(
      world,
      ["--allow-owned", "--main-hand", "--only", step],
      loadPolicy(),
      "ResourceManager",
    );
    // This run's folder only: an earlier test left the same step's markers in its own run folder.
    const runDir = join(TMP, "artifacts", `run-${runN}`);
    let n = 0;
    const tick = setInterval(() => {
      n++;
      if (n === 3) world.ws.push(dialogWin("Options"));
      if (
        world.polledDialog &&
        existsSync(join(runDir, `${step}.started`)) &&
        !existsSync(join(runDir, `${step}.ready`))
      )
        writeFileSync(join(runDir, `${step}.ready`), "ready\n");
      if (world.calls.includes("walk ^Options$")) world.ws = world.ws.filter((w) => w.hwnd !== 200);
    }, 5);
    const r = await rp;
    clearInterval(tick);
    return { r, world };
  };

  it("the World Editor page walked under the General step is a HANDOFF, no line kept", async () => {
    const { r, world } = await runPage("p4-l04-hand-options-general", "World Editor");
    expect(r.code).toBe(EXIT.handoff);
    expect(world.calls).toEqual(["walk ^Options$"]);
    expect(r.out.join("\n")).toMatch(/rows of page \[World Editor\], not "General"/);
    expect(obsLines(r.runDir)).toEqual([]);
  });

  it("the real General walk under the General step passes with option lines", async () => {
    const { r } = await runPage("p4-l04-hand-options-general", "General");
    expect(r.out.join("\n")).not.toMatch(/HANDOFF|STOPPED|REFUSED/);
    expect(r.code).toBe(EXIT.done);
    const lines = obsLines(r.runDir);
    for (const l of lines) expect(validateLine(l, "L04")).toEqual([]);
    expect(lines.some((l) => l.kind === "tab" && l.label_raw === "General")).toBe(true);
    expect(lines.some((l) => l.kind === "option")).toBe(true);
  });
});

describe("F4-L1: the hand drop-down wait stays inside the context kernel's --timeout-ms cap", () => {
  const POPUP: WalkNode = {
    controlType: "Window",
    className: "QMenu",
    children: [{ controlType: "MenuItem", name: "Show Runtime files only" }],
  };
  /** A passive read that refuses as context.ts/context.py do, and answers on read `popupOn`. */
  const kernelRead = (popupOn: number, seen: number[]) => async (timeoutMs: number) => {
    const bad = validateContextOptions({
      pid: PID,
      className: "Qt683QWindowIcon",
      title: "^x$",
      path: ["Resource Browser", "Filters"],
      timeoutMs,
    });
    if (bad) throw new Error(`context kernel (passive): ${bad}`);
    seen.push(timeoutMs);
    return seen.length === popupOn
      ? { tree: POPUP, artifact: { path: "p.json", sha256: sha("p") }, detail: "read" }
      : { tree: null, artifact: null, detail: "no popup" };
  };

  it("realKernel().readPopup over the 600 s hand wait: every kernel read within the cap", async () => {
    const seen: number[] = [];
    const read = kernelRead(3, seen);
    l05.readPassive = (async (_pid: number, _w: unknown, _p: string[], t: number) =>
      read(t)) as never;
    const r = await realKernel(1).readPopup!(
      PID,
      "ResourceManager",
      ["Resource Browser", "Filters"],
      OWNER_WAIT_MS,
    );
    expect(r.tree).toEqual(POPUP);
    expect(seen).toHaveLength(3);
    expect(seen.every((t) => t >= 1 && t <= PASSIVE_CHUNK_MS)).toBe(true);
  });

  it("no popup: consecutive reads cover the whole wait, then tree null", async () => {
    let t = 0;
    const seen: number[] = [];
    const read = kernelRead(Infinity, seen);
    const r = await readPassiveInChunks(
      async (ms) => {
        const x = await read(ms);
        t += ms + 700; // each kernel process also costs its start-up
        return x;
      },
      OWNER_WAIT_MS,
      PASSIVE_CHUNK_MS,
      () => t,
    );
    expect(r.tree).toBeNull();
    expect(seen.every((ms) => ms >= 1 && ms <= PASSIVE_CHUNK_MS)).toBe(true);
    expect(seen.reduce((a, b) => a + b, 0) + seen.length * 700).toBeGreaterThanOrEqual(
      OWNER_WAIT_MS,
    );
    expect(seen.length).toBe(10);
    expect(r.detail).toMatch(/10 passive read\(s\) over 600 s/);
  });

  it("a read that stops (a stray window) ends the wait with its error", async () => {
    let n = 0;
    await expect(
      readPassiveInChunks(async () => {
        if (++n === 2) throw new Error("context kernel (passive) stopped: a new window");
        return { tree: null, artifact: null, detail: "no popup" };
      }, OWNER_WAIT_MS),
    ).rejects.toThrow(/stopped: a new window/);
    expect(n).toBe(2);
  });
});

// ── F4-L1 fix: flat PropertyGridBC rows become options under their category ─────

describe("F4-L1 fix: Options page and tool-panel grid rows are options under their category", () => {
  const FIXT = PAGES_FIX as typeof PAGES_FIX & {
    tools: Record<string, { source: string; dockIndex: number; doc: WalkDoc }>;
  };
  const isHeader = (n: WalkNode): boolean => (n.patterns ?? []).includes("ExpandCollapse");
  /** The page's property grid and its path in the walk. */
  const gridOf = (tree: WalkNode): { grid: WalkNode; path: string } => {
    const go = (n: WalkNode, p: string): { grid: WalkNode; path: string } | null => {
      if (isPropertyGrid(n)) return { grid: n, path: p };
      for (const [j, c] of (n.children ?? []).entries()) {
        const r = go(c, `${p}/${j}`);
        if (r) return r;
      }
      return null;
    };
    return go(tree, "0")!;
  };
  /** [category, label] of each row of a grid, from its rows and their ExpandCollapse pattern. */
  const expectedRows = (grid: WalkNode): Array<{ group: string; label: string }> => {
    let group = "";
    const out: Array<{ group: string; label: string }> = [];
    for (const r of grid.children ?? []) {
      if (isHeader(r)) group = r.name ?? "";
      else out.push({ group, label: r.name ?? "" });
    }
    return out;
  };
  const pageLines = (page: string, doc = FIXT.pages[page].doc): LiveObservation[] =>
    dialogWalkLines(doc, sha(JSON.stringify(doc)), {
      module: "ResourceManager",
      title: "Options",
      credential: false,
      windowClass: "Qt683QWindowIcon",
      page,
      note: MAIN_HAND_NOTE,
    });
  const ids = (lines: LiveObservation[]) => lines.map((l) => deriveId(l));

  it("the fixture's grids carry the real category rows (ExpandCollapse)", () => {
    for (const [page, { doc }] of Object.entries(FIXT.pages)) {
      const rows = gridOf(doc.tree).grid.children ?? [];
      expect(isHeader(rows[0]), page).toBe(true);
      expect(
        rows.some((r) => !isHeader(r)),
        page,
      ).toBe(true);
    }
  });

  it("every grid row of every page but Shortcuts is a line: categories property-groups, fields options with the category in the key", () => {
    for (const page of OPTIONS_PAGES.filter((p) => p !== "Shortcuts")) {
      const lines = pageLines(page);
      for (const l of lines) expect(validateLine(l, "L04")).toEqual([]);
      const all = ids(lines);
      expect(new Set(all).size, page).toBe(all.length);
      const { grid } = gridOf(FIXT.pages[page].doc.tree);
      const tab = {
        dim: "ui",
        kind: "tab",
        module: "ResourceManager",
        key: { path: ["Options", page] },
      };
      for (const h of (grid.children ?? []).filter(isHeader)) {
        const g = lines.find(
          (l) => deriveId(l) === `ui:ResourceManager/property-group/Options/${page}/${h.name}`,
        );
        expect(g, `${page}/${h.name}`).toBeDefined();
        expect(g!.parent_key).toEqual(tab);
      }
      const want = expectedRows(grid);
      const got = lines.filter(
        (l) => l.kind === "option" && "path" in l.key && l.key.path.length === 4,
      );
      expect(got.length, page).toBe(want.length);
      for (const w of want) {
        const o = lines.find(
          (l) => deriveId(l) === `ui:ResourceManager/option/Options/${page}/${w.group}/${w.label}`,
        );
        expect(o, `${page}/${w.group}/${w.label}`).toBeDefined();
        expect(o!.kind).toBe("option");
        expect(o!.parent_key).toEqual({
          dim: "ui",
          kind: "property-group",
          module: "ResourceManager",
          key: { path: ["Options", page, w.group] },
        });
        expect(o!.unverified).toContain(MAIN_HAND_NOTE);
      }
      // No grid row is keyed by the grid's object name, and no grid-level row is left.
      expect(lines.some((l) => "object_name" in l.key)).toBe(false);
      expect(all.some((id) => /@PropertyGrid(BC)?\.1$/.test(id))).toBe(false);
    }
  });

  // ── F4-R5 (R4-options-shortcuts R-8): Shortcuts-page fields are shortcuts in E06's key form ──

  it("F4-R5: every Shortcuts field is a shortcut keyed [category, action] under the category's module", () => {
    const lines = pageLines("Shortcuts");
    for (const l of lines) expect(validateLine(l, "L04")).toEqual([]);
    const all = ids(lines);
    expect(new Set(all).size).toBe(all.length);
    const { grid } = gridOf(FIXT.pages["Shortcuts"].doc.tree);
    const want = expectedRows(grid);
    expect(want.length).toBeGreaterThan(0);
    // No grid field stays an option; the categories stay property-groups under the page's tab.
    expect(lines.some((l) => l.kind === "option" && l.locator?.controlType === "TreeItem")).toBe(
      false,
    );
    // The walk holds 19 of 406 grid rows: Camera is whole (a count), Common, the last, is cut (none).
    expect(grid.gridRowCount).toBeGreaterThan((grid.children ?? []).length);
    const heads = (grid.children ?? []).filter(isHeader);
    for (const [n, h] of heads.entries()) {
      const g = lines.find(
        (l) => deriveId(l) === `ui:ResourceManager/property-group/Options/Shortcuts/${h.name}`,
      )!;
      expect(g, h.name).toBeDefined();
      expect(g.children_count, h.name).toBe(
        n < heads.length - 1 ? want.filter((w) => w.group === h.name).length : undefined,
      );
    }
    for (const w of want) {
      const id = `ui:${categoryModule(w.group)}/shortcut/${w.group}/${w.label}`;
      const s = lines.find((l) => deriveId(l) === id);
      expect(s, id).toBeDefined();
      expect(s!.key).toEqual({ path: [w.group, w.label] });
      expect(s!.parent_key).toEqual({
        dim: "ui",
        kind: "property-group",
        module: "ResourceManager",
        key: { path: ["Options", "Shortcuts", w.group] },
      });
      expect(s!.unverified).toContain(MAIN_HAND_NOTE);
    }
    // The live walk's Camera and Common fields take E05/E06's Shared ids.
    expect(all).toContain("ui:Shared/shortcut/Camera/Move Forward");
    expect(all).toContain("ui:Shared/shortcut/Common/Reset Default Layouts");
    // The page's filter box and buttons are unchanged (CI-1: control).
    expect(all).toContain("ui:ResourceManager/control/Options/Shortcuts/@WBEditBox.1");
  });

  it("F4-R5: a plugin category takes its module (E06 categoryModule), other pages keep options", () => {
    const doc = JSON.parse(JSON.stringify(FIXT.pages["Shortcuts"].doc)) as WalkDoc;
    const { grid } = gridOf(doc.tree);
    // The second category (Common): the first, Camera, is the page guard's anchor.
    const second = (grid.children ?? []).filter(isHeader)[1];
    const fields = expectedRows(gridOf(FIXT.pages["Shortcuts"].doc.tree).grid).filter(
      (w) => w.group === second.name,
    );
    expect(fields.length).toBeGreaterThan(0);
    second.name = "World Editor Plugins";
    const lines = pageLines("Shortcuts", doc);
    for (const l of lines) expect(validateLine(l, "L04")).toEqual([]);
    for (const w of fields)
      expect(ids(lines)).toContain(`ui:WorldEditor/shortcut/World Editor Plugins/${w.label}`);
    expect(lines.some((l) => l.kind === "shortcut" && l.module === "ResourceManager")).toBe(false);
    // The same grid shape on another page host stays options (shortcutField is the host's).
    for (const page of OPTIONS_PAGES.filter((p) => p !== "Shortcuts"))
      expect(pageLines(page).some((l) => l.kind === "shortcut"), page).toBe(false);
  });

  it("F4-R5 rawKindOf: a Shortcuts grid field is a shortcut; categories, the filter box and other hosts are not", () => {
    const field = {
      controlType: "TreeItem",
      inPropertyGrid: true,
      underDockOrDialog: true,
      optionField: true,
    };
    expect(rawKindOf({ ...field, shortcutField: true })).toEqual({ kind: "shortcut" });
    expect(rawKindOf(field)).toEqual({ kind: "option" });
    expect(rawKindOf({ ...field, shortcutField: true, expandable: true })).toEqual({
      kind: "property-group",
    });
    // shortcutField means nothing outside an option scope.
    expect(rawKindOf({ ...field, optionField: false, shortcutField: true })).toEqual({
      kind: "property",
    });
    expect(
      rawKindOf({
        controlType: "Edit",
        className: "WBEditBox",
        optionField: true,
        shortcutField: true,
      }),
    ).toEqual({ kind: "control" });
  });

  it("General: the rows seen on screen, and the three Enabled / two Port rows keep distinct ids", () => {
    const all = ids(pageLines("General"));
    const P = "ui:ResourceManager/option/Options/General";
    for (const r of [
      "General/Use SVN Integration",
      "General/Auto Rebuild Scripts",
      "General/FPS Limit Enabled",
      "General/FPS Limit",
      "Net API/Enabled",
      "Net API/Port",
      "Language Server Protocol/Enabled",
      "Language Server Protocol/Port",
      "Autosave/Enabled",
      "Autosave/Delay",
    ])
      expect(all).toContain(`${P}/${r}`);
    expect(all.filter((id) => id.endsWith("/Enabled"))).toHaveLength(3);
    expect(all.filter((id) => id.endsWith("/Port"))).toHaveLength(2);
    expect(all.some((id) => /@\d+$/.test(id))).toBe(false);
  });

  it("World Editor: the rows seen on screen, E07's key form, two Enabled rows distinct", () => {
    const all = ids(pageLines("World Editor"));
    const P = "ui:ResourceManager/option/Options/World Editor";
    for (const r of [
      "General/Undo Steps",
      "Compass/Enabled",
      "Compass/Show Axis",
      "Selection Outlines/Enabled",
      "Selection Outlines/Occluded Outline Opacity",
      "Selection Outlines/Fill Occluded Parts",
      "Selection Outlines/Fill Opacity",
      "Selection Outlines/Fill Texture",
      "Selection Outlines/Thickness",
      "Terrain Cursor Colors/Sculpting Addition",
    ])
      expect(all).toContain(`${P}/${r}`);
    // The E07 row of the same setting (ledger): `Options/World Editor/General/Undo Steps`.
    expect(all).toContain("ui:ResourceManager/option/Options/World Editor/General/Undo Steps");
    expect(all.filter((id) => id.endsWith("/Enabled"))).toHaveLength(2);
  });

  it("a grid UIA lists only in part (gridRowCount above the rows held): its rows are lines, its parent and last category claim no count", () => {
    const lines = pageLines("General");
    const { grid } = gridOf(FIXT.pages["General"].doc.tree);
    expect(grid.gridRowCount).toBe(26);
    expect(grid.children).toHaveLength(19);
    const tab = lines.find((l) => deriveId(l) === "ui:ResourceManager/tab/Options/General")!;
    expect(tab.children_count).toBeUndefined();
    expect(tab.unverified?.join(" ")).toMatch(/reports 26 rows and the walk holds 19/);
    const grp = (g: string) =>
      lines.find((l) => deriveId(l) === `ui:ResourceManager/property-group/Options/General/${g}`)!;
    expect(grp("General").children_count).toBe(8);
    expect(grp("Net API").children_count).toBe(2);
    expect(grp("Node Graphs").children_count).toBeUndefined();
    // A grid read whole: the tab and every category with rows claim their counts.
    const audio = pageLines("Audio Editor");
    const at = audio.find((l) => deriveId(l) === "ui:ResourceManager/tab/Options/Audio Editor")!;
    expect(at.children_count).toBe(
      audio.filter(
        (l) =>
          JSON.stringify(l.parent_key) ===
          JSON.stringify({ dim: "ui", kind: "tab", module: "ResourceManager", key: at.key }),
      ).length,
    );
    expect(
      audio.find(
        (l) => deriveId(l) === "ui:ResourceManager/property-group/Options/Audio Editor/General",
      )!.children_count,
    ).toBe(2);
  });

  it("a grid the walker sampled stays one property-group row with no items", () => {
    const doc = JSON.parse(JSON.stringify(FIXT.pages["General"].doc)) as WalkDoc;
    doc.sampling = { applied: [{ path: gridOf(doc.tree).path }] };
    const lines = pageLines("General", doc);
    expect(ids(lines)).toContain(
      "ui:ResourceManager/property-group/Options/General/@PropertyGridBC.1",
    );
    expect(lines.some((l) => l.label_raw === "Use SVN Integration")).toBe(false);
  });

  it("the page guard still holds: another page's walk is a HANDOFF before any line", () => {
    for (const [page, want] of [
      ["General", "World Editor"],
      ["World Editor", "General"],
      ["Shortcuts", "General"],
    ] as const) {
      let err: unknown;
      try {
        pageLines(want, FIXT.pages[page].doc);
      } catch (e) {
        err = e;
      }
      expect(err, `${page} as ${want}`).toBeInstanceOf(StopBattery);
      expect((err as StopBattery).kind).toBe("handoff");
    }
  });

  it("tool panels: Object Brush (16 of 22 rows exposed) and Coords give options under their categories", () => {
    const run = (tool: string) => {
      const { doc } = FIXT.tools[tool];
      const got = toolPanelLines(doc, sha(JSON.stringify(doc)), {
        module: "WorldEditor",
        tool,
        windowClass: "Qt683QWindowIcon",
      })!;
      for (const l of got.lines) expect(validateLine(l, "L04")).toEqual([]);
      const all = ids(got.lines);
      expect(new Set(all).size).toBe(all.length);
      return got;
    };
    const ob = run("Object Brush Tool");
    expect(ob.dockTitle).toBe("Object Brush");
    const all = ids(ob.lines);
    expect(ob.lines.filter((l) => l.kind === "option")).toHaveLength(14);
    expect(all).toContain("ui:WorldEditor/option/Object Brush/Object Brush/Radius");
    expect(all).toContain("ui:WorldEditor/option/Object Brush/Obstacles/Avoid Roads");
    const cat = (id: string) => ob.lines.find((l) => deriveId(l) === id)!;
    expect(cat("ui:WorldEditor/property-group/Object Brush/Object Brush").children_count).toBe(8);
    expect(cat("ui:WorldEditor/property-group/Object Brush/Object Brush").parent_key).toEqual({
      dim: "ui",
      kind: "region",
      module: "WorldEditor",
      key: { object_name: "currentToolPanel" },
    });
    expect(
      cat("ui:WorldEditor/property-group/Object Brush/Obstacles").children_count,
    ).toBeUndefined();
    expect(all).not.toContain("ui:WorldEditor/property-group/#toolPropGrid");
    const co = run("Coords Tool");
    expect(ids(co.lines)).toEqual(
      expect.arrayContaining([
        "ui:WorldEditor/option/Coords Tool/Coordinates/Position",
        "ui:WorldEditor/option/Coords Tool/Data/Entries",
      ]),
    );
    const coords = co.lines.find(
      (l) => deriveId(l) === "ui:WorldEditor/property-group/Coords Tool/Coordinates",
    )!;
    expect(coords.children_count).toBe(3);
  });

  it("L04-rederive: a run folder's obs file is rebuilt from its walk documents, as the step writes it", () => {
    const dir = join(TMP, "rederive");
    mkdirSync(dir, { recursive: true });
    const step = "p4-l04-hand-options-world-editor";
    const text = JSON.stringify(FIXT.pages["World Editor"].doc);
    writeFileSync(join(dir, `${step}-walk.json`), text);
    const rec = {
      step,
      module: "ResourceManager",
      state: { mode: "edit", selection: "none" },
      status: "pass",
      startedAt: "2026-12-01T18:33:59.652Z",
      artifacts: [{ path: `%LOCALAPPDATA%\\x\\${step}-walk.json`, sha256: sha(text) }],
    };
    writeFileSync(join(dir, `${step}.json`), JSON.stringify(rec));
    // A step that handed off kept no line, and gives none.
    writeFileSync(
      join(dir, "p4-l04-hand-options-general.json"),
      JSON.stringify({ ...rec, step: "p4-l04-hand-options-general", status: "handoff" }),
    );
    const r = rederiveRunDir(dir);
    expect(r.problems).toEqual([]);
    const [[path, out]] = [...r.files];
    expect(path).toBe(join(dir, "L04-ResourceManager-edit-none.obs.jsonl"));
    const lines = out
      .trim()
      .split("\n")
      .map((l) => JSON.parse(l) as LiveObservation);
    expect(lines.map((l) => deriveId(l))).toEqual(ids(pageLines("World Editor")));
    expect(lines.every((l) => l.ref.startsWith(`artifact:${sha(text)}#n/`))).toBe(true);
    expect(r.steps.map((s) => `${s.step}:${s.status}`)).toEqual([
      "p4-l04-hand-options-general:handoff",
      `${step}:pass`,
    ]);
    // A walk file that is not the recorded one is refused.
    writeFileSync(join(dir, `${step}-walk.json`), text + " ");
    expect(rederiveRunDir(dir).problems.join("\n")).toMatch(/is not the recorded/);
  });
});
