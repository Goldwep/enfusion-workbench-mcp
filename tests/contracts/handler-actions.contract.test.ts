/**
 * Per-action contract cases for handler-action census rows (2026-12-18 offline round, key
 * t3-handler-contract). One case per row: the handler's contract (contracts/<Handler>.json)
 * lists the action, the handler's comment-stripped source dispatches it (`<req>.action == "x"`,
 * or the one action of a handler without a dispatch), and a server call site sends to that
 * handler from a file that names the action. Per handler: the request and response RegV keys
 * are the contract's, plus the keys its OnPack writes, and the per-action linter
 * (scripts/enforce-lint.ts actionFindings) finds nothing.
 *
 * The TypeScript side (the planning critic's condition on contracts authored from the handler
 * code): every `call`, `rawCall`,
 * `probe` or wrapper call under src/tools and src/workbench whose handler argument is one of
 * these handlers (a literal, or a module-level const of the same file) sends request keys inside
 * the contract's request. A request the scan cannot read (a parameter, a spread) is a failure for
 * the authored contract (EMCP_WB_Clipboard), whose every call site must be read; for the older
 * contracts it is listed and skipped. For EMCP_WB_Clipboard the wb_clipboard action enum is the
 * contract's action list, and wb_clipboard's edit-mode set is the contract's mutating set.
 *
 * Left out, with the reason: EMCP_WB_Info.run (no server call site sends to EMCP_WB_Info, so the
 * row has no MCP link); EMCP_WB_Terrain.navmesh_status and .road_export_graph (their linked tools,
 * terrain_navmesh_status and terrain_road_export_graph, no longer call EMCP_WB_Terrain: the links
 * are stale); EMCP_WB_EditorControl.save and .saveAs (their linked tool, wb_save, is an alias of
 * wb_module save, and no call site sends either action to EMCP_WB_EditorControl). Nothing here
 * talks to Workbench.
 */

import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { loadContract, regVKeys, type Contract } from "../../src/manifest/contract.js";
import { actionFindings } from "../../scripts/enforce-lint.js";

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const HANDLER_DIR = join("mod", "Scripts", "WorkbenchGame", "EnfusionMCP");

/** The census rows of this file; the id after `census:` is the ledger row. */
const ROWS = [
  "census:mcp:handler-action/EMCP_WB_Anim.aeRead",
  "census:mcp:handler-action/EMCP_WB_Clipboard.copy",
  "census:mcp:handler-action/EMCP_WB_Clipboard.cut",
  "census:mcp:handler-action/EMCP_WB_Clipboard.duplicate",
  "census:mcp:handler-action/EMCP_WB_Clipboard.hasCopied",
  "census:mcp:handler-action/EMCP_WB_Clipboard.paste",
  "census:mcp:handler-action/EMCP_WB_Clipboard.pasteAtCursor",
  "census:mcp:handler-action/EMCP_WB_EditorControl.openResource",
  "census:mcp:handler-action/EMCP_WB_EditorControl.play",
  "census:mcp:handler-action/EMCP_WB_EditorControl.redo",
  "census:mcp:handler-action/EMCP_WB_EditorControl.stop",
  "census:mcp:handler-action/EMCP_WB_EditorControl.undo",
  "census:mcp:handler-action/EMCP_WB_Localization.buildRuntime",
  "census:mcp:handler-action/EMCP_WB_Localization.close",
  "census:mcp:handler-action/EMCP_WB_Localization.delete",
  "census:mcp:handler-action/EMCP_WB_Localization.insert",
  "census:mcp:handler-action/EMCP_WB_Meta.assignMaterial",
  "census:mcp:handler-action/EMCP_WB_Module.action",
  "census:mcp:handler-action/EMCP_WB_Module.close",
  "census:mcp:handler-action/EMCP_WB_Module.front",
  "census:mcp:handler-action/EMCP_WB_Module.info",
  "census:mcp:handler-action/EMCP_WB_Module.list",
  "census:mcp:handler-action/EMCP_WB_Module.open",
  "census:mcp:handler-action/EMCP_WB_Module.save",
  "census:mcp:handler-action/EMCP_WB_Module.setResource",
  "census:mcp:handler-action/EMCP_WB_Ping.run",
  "census:mcp:handler-action/EMCP_WB_Resources.search",
  "census:mcp:handler-action/EMCP_WB_Resources.selection",
  "census:mcp:handler-action/EMCP_WB_ScriptEditor.close",
  "census:mcp:handler-action/EMCP_WB_ScriptEditor.insertLine",
  "census:mcp:handler-action/EMCP_WB_ScriptEditor.removeLine",
  "census:mcp:handler-action/EMCP_WB_ScriptEditor.save",
  "census:mcp:handler-action/EMCP_WB_ScriptEditor.setLine",
] as const;

/** Contracts written in this round from the handler code: their call sites must all be read. */
const AUTHORED = new Set(["EMCP_WB_Clipboard"]);

interface Row {
  id: string;
  handler: string;
  /** The action as the census names it (`run` for a handler without a dispatch). */
  action: string;
}

const rows: Row[] = ROWS.map((r) => {
  const id = r.slice("census:".length);
  const m = /^mcp:handler-action\/(EMCP_WB_\w+)\.(\w+)$/.exec(id);
  if (!m) throw new Error(`not a handler-action row: ${id}`);
  return { id, handler: m[1], action: m[2] };
});
const handlers = [...new Set(rows.map((r) => r.handler))].sort();

/** Source with comments removed, so a word in a comment never counts. */
function code(s: string): string {
  return s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
}

const sources = new Map<string, string>();
const contracts = new Map<string, Contract>();
for (const h of handlers) {
  sources.set(h, readFileSync(join(REPO_ROOT, HANDLER_DIR, `${h}.c`), "utf-8"));
  contracts.set(h, loadContract(join(REPO_ROOT, "contracts", `${h}.json`)));
}

/** The contract action a census action names: itself, or the one action of a run-only handler. */
function contractAction(c: Contract, action: string): string | undefined {
  if (c.actions.some((a) => a.name === action)) return action;
  if (action === "run" && c.actions.length === 1) return c.actions[0].name;
  return undefined;
}

/** Keys an OnPack of `className` writes by name (StoreString("k", ...), StartArray("k"), ...). */
function onPackKeys(src: string, className: string): string[] {
  const start = src.search(new RegExp(`^class ${className}\\b`, "m"));
  if (start < 0) return [];
  const next = src.indexOf("\nclass ", start + 1);
  const body = code(src.slice(start, next < 0 ? undefined : next));
  const at = body.indexOf("OnPack()");
  if (at < 0) return [];
  return [
    ...body.slice(at).matchAll(/\b(?:Store\w+|StartArray|StartObject)\(\s*"([A-Za-z_]\w*)"/g),
  ].map((m) => m[1]);
}

// ── TypeScript call sites ─────────────────────────────────────────────────────

interface Site {
  file: string;
  line: number;
  handler: string;
  /** Request keys, or null when the scan cannot read the request. */
  keys: string[] | null;
  why?: string;
}

function unwrap(e: ts.Expression): ts.Expression {
  let x = e;
  while (
    ts.isParenthesizedExpression(x) ||
    ts.isAsExpression(x) ||
    ts.isTypeAssertionExpression(x) ||
    ts.isNonNullExpression(x) ||
    ts.isSatisfiesExpression(x)
  )
    x = x.expression;
  return x;
}

function literalText(e: ts.Expression | undefined): string | undefined {
  if (!e) return undefined;
  const x = unwrap(e);
  return ts.isStringLiteral(x) || ts.isNoSubstitutionTemplateLiteral(x) ? x.text : undefined;
}

/** The string a module-level `const NAME = "..."` of `sf` binds, when `e` is that identifier. */
function moduleConst(sf: ts.SourceFile, e: ts.Expression): string | undefined {
  const id = unwrap(e);
  if (!ts.isIdentifier(id)) return undefined;
  for (const st of sf.statements) {
    if (!ts.isVariableStatement(st) || !(st.declarationList.flags & ts.NodeFlags.Const)) continue;
    for (const d of st.declarationList.declarations)
      if (ts.isIdentifier(d.name) && d.name.text === id.text && d.initializer)
        return literalText(d.initializer);
  }
  return undefined;
}

/** Keys of an object literal; null with a reason on a spread or a computed key. */
function literalKeys(o: ts.ObjectLiteralExpression): { keys: string[] | null; why?: string } {
  const keys: string[] = [];
  for (const p of o.properties) {
    if (ts.isSpreadAssignment(p)) return { keys: null, why: "request spreads another object" };
    const n = p.name;
    if (n && (ts.isIdentifier(n) || ts.isStringLiteral(n))) keys.push(n.text);
    else return { keys: null, why: "request has a computed key" };
  }
  return { keys };
}

type Fn = ts.FunctionDeclaration | ts.ArrowFunction | ts.FunctionExpression | ts.MethodDeclaration;

function enclosingFunction(n: ts.Node): Fn | undefined {
  for (let p = n.parent; p; p = p.parent)
    if (
      ts.isFunctionDeclaration(p) ||
      ts.isArrowFunction(p) ||
      ts.isFunctionExpression(p) ||
      ts.isMethodDeclaration(p)
    )
      return p;
  return undefined;
}

/**
 * Request keys of argument `e` of a call in function `fn`: an object literal, or a local
 * `const|let x = { ... }` of the same function with every `x.k = ...` / `x["k"] = ...` after it.
 */
function requestKeys(e: ts.Expression | undefined, fn: Fn | undefined): { keys: string[] | null; why?: string } {
  if (e === undefined) return { keys: [] };
  const x = unwrap(e);
  if (ts.isObjectLiteralExpression(x)) return literalKeys(x);
  if (!ts.isIdentifier(x) || !fn?.body) return { keys: null, why: "request is not an object literal" };
  let init: ts.ObjectLiteralExpression | undefined;
  let isParam = fn.parameters.some((p) => ts.isIdentifier(p.name) && p.name.text === x.text);
  const added: string[] = [];
  let escaped = false;
  const visit = (n: ts.Node): void => {
    if (ts.isVariableDeclaration(n) && ts.isIdentifier(n.name) && n.name.text === x.text) {
      const i = n.initializer ? unwrap(n.initializer) : undefined;
      if (i && ts.isObjectLiteralExpression(i)) init = i;
      else isParam = true;
    }
    if (ts.isBinaryExpression(n) && n.operatorToken.kind === ts.SyntaxKind.EqualsToken) {
      const l = n.left;
      if (ts.isPropertyAccessExpression(l) && ts.isIdentifier(l.expression) && l.expression.text === x.text)
        added.push(l.name.text);
      else if (ts.isElementAccessExpression(l) && ts.isIdentifier(l.expression) && l.expression.text === x.text) {
        const k = literalText(l.argumentExpression);
        if (k === undefined) escaped = true;
        else added.push(k);
      }
    }
    // Object.assign(x, ...) or a call that takes x and may add keys.
    if (
      ts.isCallExpression(n) &&
      ts.isPropertyAccessExpression(n.expression) &&
      n.expression.name.text === "assign" &&
      n.arguments.some((a) => ts.isIdentifier(unwrap(a)) && (unwrap(a) as ts.Identifier).text === x.text)
    )
      escaped = true;
    ts.forEachChild(n, visit);
  };
  visit(fn.body);
  if (!init) return { keys: null, why: isParam ? "request is a parameter" : "request is not a local object literal" };
  if (escaped) return { keys: null, why: "request keys are added by a computed key or Object.assign" };
  const base = literalKeys(init);
  if (base.keys === null) return base;
  return { keys: [...new Set([...base.keys, ...added])] };
}

function tsFiles(dir: string): string[] {
  const out: string[] = [];
  for (const n of readdirSync(dir).sort()) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) out.push(...tsFiles(p));
    else if (n.endsWith(".ts") && !n.endsWith(".d.ts")) out.push(p);
  }
  return out;
}

/** Every call under src/tools and src/workbench with one of `names` as an argument; the next argument is the request. */
function scanSites(names: ReadonlySet<string>): { sites: Site[]; texts: Map<string, string> } {
  const sites: Site[] = [];
  const texts = new Map<string, string>();
  for (const dir of ["src/tools", "src/workbench"])
    for (const abs of tsFiles(join(REPO_ROOT, dir))) {
      const file = relative(REPO_ROOT, abs).replace(/\\/g, "/");
      const text = readFileSync(abs, "utf-8");
      texts.set(file, text);
      const sf = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS);
      const visit = (n: ts.Node): void => {
        if (ts.isCallExpression(n)) {
          n.arguments.forEach((a, i) => {
            const name = literalText(a) ?? moduleConst(sf, a);
            if (name === undefined || !names.has(name)) return;
            // A message or a path that merely contains the name is not a call to it.
            if (!ts.isStringLiteral(unwrap(a)) && !ts.isIdentifier(unwrap(a))) return;
            const k = requestKeys(n.arguments[i + 1], enclosingFunction(n));
            sites.push({
              file,
              line: sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1,
              handler: name,
              ...k,
            });
          });
        }
        ts.forEachChild(n, visit);
      };
      visit(sf);
    }
  return { sites, texts };
}

const { sites, texts } = scanSites(new Set(handlers));
const sitesOf = (h: string) => sites.filter((s) => s.handler === h);

// ── Per handler ───────────────────────────────────────────────────────────────

describe("handler-action contracts: structs, dispatch and linter", () => {
  for (const h of handlers) {
    const src = sources.get(h)!;
    const c = contracts.get(h)!;
    const path = `${HANDLER_DIR}/${h}.c`.replace(/\\/g, "/");

    it(`${h}: request RegV keys are the contract's request`, () => {
      expect(regVKeys(src, `${h}Request`)).toEqual(c.request);
    });

    it(`${h}: response RegV keys and OnPack keys are the contract's response`, () => {
      const packed = onPackKeys(src, `${h}Response`).filter((k) => !regVKeys(src, `${h}Response`).includes(k));
      expect([...regVKeys(src, `${h}Response`), ...new Set(packed)]).toEqual(c.response);
    });

    it(`${h}: the per-action linter check finds nothing`, () => {
      expect(actionFindings({ path, text: src }, c)).toEqual([]);
    });

    it(`${h}: every server call site sends keys inside the contract request`, () => {
      const own = sitesOf(h);
      expect(own.length, `${h} call sites`).toBeGreaterThan(0);
      for (const s of own) {
        if (s.keys === null) {
          expect(AUTHORED.has(h), `${s.file}:${s.line} ${s.why}`).toBe(false);
          continue;
        }
        for (const k of s.keys) expect(c.request, `${s.file}:${s.line} sends ${k}`).toContain(k);
      }
    });
  }
});

// ── Per row ───────────────────────────────────────────────────────────────────

describe("handler-action contracts: one case per census row", () => {
  for (const r of rows) {
    it(r.id, () => {
      const c = contracts.get(r.handler)!;
      const name = contractAction(c, r.action);
      expect(name, `${r.handler} contract lists ${r.action}`).toBeDefined();
      const body = code(sources.get(r.handler)!);
      const reqVar = /\b([A-Za-z_]\w*)\s*=\s*\w+\s*\.\s*Cast\s*\(\s*request\s*\)/.exec(body)?.[1];
      if (r.action === "run" && c.actions.length === 1 && !(reqVar && body.includes(`${reqVar}.action ==`))) {
        // A one-action handler without a dispatch: its whole GetResponse is the action.
        expect(body).toMatch(/override JsonApiStruct GetResponse\(JsonApiStruct request\)/);
      } else {
        expect(reqVar, `${r.handler} casts its request`).toBeDefined();
        expect(body).toMatch(new RegExp(`\\b${reqVar}\\s*\\.\\s*action\\s*==\\s*"${name}"`));
      }
      // A server call site to the handler, in a file that names the action (run: any call site).
      const own = sitesOf(r.handler);
      expect(own.length, `${r.handler} has a call site`).toBeGreaterThan(0);
      if (r.action !== "run")
        expect(
          own.some((s) => code(texts.get(s.file)!).includes(`"${r.action}"`)),
          `a call site file of ${r.handler} names "${r.action}"`,
        ).toBe(true);
    });
  }
});

// ── The authored contract: the tool side ──────────────────────────────────────

describe("EMCP_WB_Clipboard: the contract against wb_clipboard", () => {
  const c = contracts.get("EMCP_WB_Clipboard")!;
  const tool = code(texts.get("src/tools/wb-clipboard.ts")!);

  it("the tool's action enum is the contract's action list", () => {
    const m = /action:\s*z\s*\.enum\(\[([^\]]*)\]\)/.exec(tool);
    expect(m).not.toBeNull();
    const enumActions = [...m![1].matchAll(/"([A-Za-z]+)"/g)].map((x) => x[1]).sort();
    expect(enumActions).toEqual(c.actions.map((a) => a.name).sort());
  });

  it("the tool's edit-mode set is the contract's mutating (and project-only) set", () => {
    const m = /MUTATING_CLIPBOARD_ACTIONS\s*=\s*new Set\(\[([^\]]*)\]\)/.exec(tool);
    expect(m).not.toBeNull();
    const mutating = [...m![1].matchAll(/"([A-Za-z]+)"/g)].map((x) => x[1]).sort();
    expect(c.actions.filter((a) => a.mutating).map((a) => a.name).sort()).toEqual(mutating);
    expect(c.actions.filter((a) => a.projectOnly).map((a) => a.name).sort()).toEqual(mutating);
  });

  it("the handler guards exactly the mutating actions with the project and play-mode checks", () => {
    const body = code(sources.get("EMCP_WB_Clipboard")!);
    const guard = /if \(((?:req\.action == "\w+"\s*\|\|\s*)*req\.action == "\w+")\)\s*\{[^}]*?EMCP_WB_Guard\.IsProjectFound\(\)/.exec(body);
    expect(guard).not.toBeNull();
    const guarded = [...guard![1].matchAll(/"(\w+)"/g)].map((x) => x[1]).sort();
    expect(guarded).toEqual(c.actions.filter((a) => a.mutating).map((a) => a.name).sort());
  });

  it("wb_clipboard is the one call site and sends only the action", () => {
    expect(sitesOf("EMCP_WB_Clipboard").map((s) => `${s.file} ${JSON.stringify(s.keys)}`)).toEqual([
      'src/tools/wb-clipboard.ts ["action"]',
    ]);
  });
});
