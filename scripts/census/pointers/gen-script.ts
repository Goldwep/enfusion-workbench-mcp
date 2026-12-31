/**
 * Script pointer generator (PROOF-RULES.md 1.3 `script`), and the Enforce code model that the repo
 * generator (`gen-repo.ts`) shares. Static, offline, read-only: no Workbench, no game run.
 *
 * Writes `data/census/pointers/script/<build>.jsonl`, the whole file on every run. Pointers:
 *
 *   declares     an open `api` or `net` row whose item is declared in a game pak `.c` file: the
 *                declaration line, its `#ifdef` guards and the member's visibility. A declaration
 *                under a DOXYGEN guard is documentation, not code, and gets none (2.10).
 *   native-body  an open `api` row whose declaration is `proto native`: the body is engine code (2.8).
 *   calls        an open `api` row called from game script: the call line, the receiver's static type
 *                resolved by the code model below (never a name match, 2.2), and a chain from a
 *                framework entry point (a plugin `Run`, a plugin `RunCommandline`, a NetApiHandler
 *                `GetRequest` / `GetResponse`) with every branch guard named on each hop (1.5).
 *
 * The code model. `src/census/enforce-source.ts` gives the declarations (classes, methods with arity,
 * modifiers and visibility, fields with types, typedefs) and the token stream with `#ifdef` guards.
 * Method bodies are walked here: local declarations, parameters, fields, static class access,
 * `new T`, `T.Cast(x)`, method return types and generic arguments type each receiver. A call whose
 * receiver type is not resolved, or whose overloads leave more than one arity, gets no pointer.
 *
 * What ends a chain (no pointer): a guard that cannot be named (a `return`, `break` or `continue`
 * inside a statement that is not a plain `if` whose branch always exits; a fall-through `case`; a
 * call on the right of `&&` or `||`), a hop through a method that a subclass overrides or a modded
 * class re-declares (virtual dispatch proves "registered", 1.5), a callback, and a caller that no
 * entry point reaches.
 *
 *   npx tsx scripts/census/pointers/gen-script.ts [--game <dir>] [--data <dir>] [--out <file>] [--json]
 *
 * Exit: 0 written; 2 usage or no game install.
 */
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { parseArgs } from "node:util";
import { sha256 } from "../../../src/census/canon.js";
import {
  lex,
  parseEnforceSource,
  type MethodRecord,
  type ParsedFile,
} from "../../../src/census/enforce-source.js";
import {
  DEFAULT_CENSUS_ROOT,
  censusPaths,
  loadLedger,
  writeFileAtomic,
  type CensusPaths,
} from "../../../src/census/ledger-io.js";
import type { Row } from "../../../src/census/schemas.js";
import { isMainModule } from "../cli-common.js";

export const GENERATOR_VERSION = "1.1.0";
export const DEFAULT_GAME = "D:/SteamLibrary/steamapps/common/Arma Reforger";
const REPO_ROOT = resolve(DEFAULT_CENSUS_ROOT, "..", "..");

type Tok = ReturnType<typeof lex>["toks"][number];

// ── Files ─────────────────────────────────────────────────────────────────────

export interface PpFrame {
  /** `#ifdef X`, `#ifndef X` or `#if expr`, as the directive reads. */
  cond: string;
  /** 1-based line of the opening directive. */
  line: number;
  side: "then" | "else";
}

export interface CodeFile {
  origin: "pak" | "repo";
  /** Pak name relative to the addons folder (`core/data.pak`); "" for a repo file. */
  pak: string;
  /** Pak-relative or repo-relative path, forward slashes. */
  path: string;
  text: string;
  lines: string[];
  toks: Tok[];
  /** Index of the matching bracket for every `( ) [ ] { }` token, else -1. */
  match: Int32Array;
  /** Token indexes by 1-based line. */
  byLine: Map<number, number[]>;
  parsed: ParsedFile;
  /** Open preprocessor frames per 1-based line (index 0 unused). */
  pp: PpFrame[][];
}

/** One source text as a code file (BOM removed; lines split on LF with a trailing CR dropped). */
export function codeFile(origin: "pak" | "repo", pak: string, path: string, raw: string): CodeFile {
  const text = raw.charCodeAt(0) === 0xfeff ? raw.slice(1) : raw;
  const lines = text.split("\n").map((l) => l.replace(/\r$/, ""));
  const toks = lex(text).toks;
  const match = new Int32Array(toks.length).fill(-1);
  const stack: number[] = [];
  const pairs: Record<string, string> = { ")": "(", "]": "[", "}": "{" };
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i].t;
    if (t === "(" || t === "[" || t === "{") stack.push(i);
    else if (t === ")" || t === "]" || t === "}") {
      // Pop to the matching opener; a stray closer is left unmatched.
      for (let k = stack.length - 1; k >= 0; k--) {
        if (toks[stack[k]].t === pairs[t]) {
          match[i] = stack[k];
          match[stack[k]] = i;
          stack.length = k;
          break;
        }
      }
    }
  }
  const byLine = new Map<number, number[]>();
  toks.forEach((t, i) => {
    const l = byLine.get(t.line);
    if (l) l.push(i);
    else byLine.set(t.line, [i]);
  });
  // Preprocessor frames, read the way the lexer reads them (a directive starts its line).
  const pp: PpFrame[][] = [[]];
  let stack2: PpFrame[] = [];
  for (let n = 0; n < lines.length; n++) {
    const m = /^\s*#\s*(\w+)\s*(.*)$/.exec(lines[n]);
    if (m) {
      const word = m[1];
      const arg = m[2].replace(/\/\/.*$/, "").trim();
      if (word === "ifdef" || word === "ifndef" || word === "if")
        stack2 = [...stack2, { cond: `#${word} ${arg}`, line: n + 1, side: "then" }];
      else if (word === "else" && stack2.length)
        stack2 = [...stack2.slice(0, -1), { ...stack2[stack2.length - 1], side: "else" }];
      else if (word === "endif" && stack2.length) stack2 = stack2.slice(0, -1);
    }
    pp.push(stack2);
  }
  return {
    origin,
    pak,
    path,
    text,
    lines,
    toks,
    match,
    byLine,
    parsed: parseEnforceSource(path, text),
    pp,
  };
}

/** SHA-256 of a line: trailing CR removed, leading and trailing whitespace trimmed (1.3). */
export function lineSha(line: string): string {
  return sha256(line.replace(/\r$/, "").trim());
}

// ── Types ─────────────────────────────────────────────────────────────────────

export interface TypeRef {
  name: string;
  args: TypeRef[];
}

const TYPE_MODS = new Set([
  "ref",
  "autoptr",
  "owned",
  "const",
  "notnull",
  "out",
  "inout",
  "static",
  "protected",
  "private",
  "volatile",
  "reference",
  "external",
]);
const BUILTIN_TYPES = new Set(["int", "float", "bool", "string", "vector", "void", "typename", "func"]);
const CONTROL = new Set([
  "if",
  "else",
  "for",
  "foreach",
  "while",
  "do",
  "switch",
  "case",
  "default",
  "return",
  "break",
  "continue",
  "delete",
  "thread",
  "true",
  "false",
  "null",
  "NULL",
]);

/** `ref array<ref Foo>` -> { array, [Foo] }; null for an empty or static-array type. */
export function parseTypeText(text: string): TypeRef | null {
  const parts = text.match(/[A-Za-z_]\w*|[<>,[\]]/g) ?? [];
  let i = 0;
  const one = (): TypeRef | null => {
    while (i < parts.length && TYPE_MODS.has(parts[i])) i++;
    const name = parts[i];
    if (!name || !/^[A-Za-z_]/.test(name)) return null;
    i++;
    const args: TypeRef[] = [];
    if (parts[i] === "<") {
      i++;
      for (;;) {
        const a = one();
        if (!a) return null;
        args.push(a);
        if (parts[i] === ",") {
          i++;
          continue;
        }
        if (parts[i] === ">") {
          i++;
          break;
        }
        return null;
      }
    }
    return { name, args };
  };
  const t = one();
  if (!t || parts[i] === "[") return null;
  return t;
}

// ── Model ─────────────────────────────────────────────────────────────────────

export type Visibility = "public" | "protected" | "private";

export interface CallSite {
  /** Token index of the method name. */
  tok: number;
  name: string;
  argc: number;
  recvType: TypeRef | null;
  recvKind: "static" | "this" | "super" | "var" | "implicit" | "expr";
  /** Declaring class of the resolved overload set, when resolved. */
  declClass?: string;
  /** Arity of the resolved overload set. */
  arity?: number;
  /** The resolved declarations (same class, same arity). */
  targets?: MethodInfo[];
  status: "ok" | "unresolved-receiver" | "no-method" | "ambiguous" | "global";
}

export interface MethodInfo {
  cls: string | null;
  name: string;
  rec: MethodRecord;
  file: CodeFile;
  visibility: Visibility;
  isStatic: boolean;
  isProto: boolean;
  isNative: boolean;
  /** Token indexes of the body braces, -1 when there is no body. */
  bodyOpen: number;
  bodyClose: number;
  calls: CallSite[];
  /** Statement tree of the body, built on first use. */
  tree?: Stmt[];
}

export interface ClassInfo {
  name: string;
  parent: string | null;
  generics: string[];
  fields: Map<string, string>;
  methods: Map<string, MethodInfo[]>;
  attributes: string[];
  decls: { file: CodeFile; line: number; modded: boolean; guards: string[] }[];
}

export class CodeModel {
  readonly files: CodeFile[];
  readonly classes = new Map<string, ClassInfo>();
  readonly typedefs = new Map<string, string>();
  readonly enums = new Set<string>();
  readonly globals = new Map<string, string>();
  readonly functions = new Map<string, MethodInfo[]>();
  readonly methods: MethodInfo[] = [];
  /** Child classes by parent name. */
  readonly children = new Map<string, string[]>();
  /** Direct, single-body call edges: callee -> callers. */
  readonly callers = new Map<MethodInfo, { caller: MethodInfo; call: CallSite }[]>();
  /** Names of methods that raise a dialog (Workbench API methods named `*Dialog*`). */
  readonly dialogMethods = new Set<string>();

  constructor(files: CodeFile[]) {
    this.files = files;
    for (const f of files) this.addFile(f);
    for (const c of this.classes.values())
      if (c.parent) {
        const l = this.children.get(c.parent);
        if (l) l.push(c.name);
        else this.children.set(c.parent, [c.name]);
      }
    for (const m of this.methods) {
      if (m.cls && /Dialog/.test(m.name) && m.isProto && /\/generated\/WorkbenchAPI\//.test(m.file.path))
        this.dialogMethods.add(`${m.cls}.${m.name}`);
    }
    for (const m of this.methods) if (m.bodyOpen >= 0) new BodyScanner(this, m).run();
    for (const m of this.methods)
      for (const c of m.calls) {
        const body = this.edgeBody(c);
        if (!body || this.viaOf(m, c) !== "direct") continue;
        const l = this.callers.get(body);
        if (l) l.push({ caller: m, call: c });
        else this.callers.set(body, [{ caller: m, call: c }]);
      }
  }

  private cls(name: string): ClassInfo {
    let c = this.classes.get(name);
    if (!c) {
      c = {
        name,
        parent: null,
        generics: [],
        fields: new Map(),
        methods: new Map(),
        attributes: [],
        decls: [],
      };
      this.classes.set(name, c);
    }
    return c;
  }

  private addFile(f: CodeFile): void {
    for (const r of f.parsed.records) {
      if (r.kind === "class") {
        if (r.forward) continue;
        const c = this.cls(r.name);
        c.decls.push({ file: f, line: r.line, modded: r.modded, guards: r.guards });
        if (!r.modded && r.parent_name && !c.parent) c.parent = r.parent_name;
        if (!r.modded && r.generics.length && !c.generics.length)
          c.generics = r.generics.map((g) => g.trim().split(/\s+/).pop() ?? g);
        for (const a of r.attributes) c.attributes.push(a.name);
      } else if (r.kind === "enum") this.enums.add(r.name);
      else if (r.kind === "typedef") this.typedefs.set(r.name, r.type);
      else if (r.kind === "field" && r.owner) {
        const c = this.cls(r.owner);
        if (!c.fields.has(r.name)) c.fields.set(r.name, r.array ? "" : r.type);
      } else if (r.kind === "variable") {
        if (!this.globals.has(r.name)) this.globals.set(r.name, r.array ? "" : r.type);
      } else if (r.kind === "method" || r.kind === "function") {
        const m = this.methodInfo(f, r);
        this.methods.push(m);
        if (r.owner) {
          const c = this.cls(r.owner);
          const l = c.methods.get(r.name);
          if (l) l.push(m);
          else c.methods.set(r.name, [m]);
        } else {
          const l = this.functions.get(r.name);
          if (l) l.push(m);
          else this.functions.set(r.name, [m]);
        }
      }
    }
  }

  private methodInfo(f: CodeFile, r: MethodRecord): MethodInfo {
    const mods = r.modifiers;
    const m: MethodInfo = {
      cls: r.owner ?? null,
      name: r.name,
      rec: r,
      file: f,
      visibility: mods.includes("private") ? "private" : mods.includes("protected") ? "protected" : "public",
      isStatic: mods.includes("static"),
      isProto: mods.includes("proto"),
      // A `proto` member has no script body: native, external or not, the engine runs it.
      isNative: mods.includes("proto") && !r.has_body,
      bodyOpen: -1,
      bodyClose: -1,
      calls: [],
    };
    if (!r.has_body) return m;
    const bare = r.name.replace(/^~/, "");
    for (const i of f.byLine.get(r.line) ?? []) {
      if (f.toks[i].t !== bare || f.toks[i + 1]?.t !== "(") continue;
      const close = f.match[i + 1];
      if (close < 0) break;
      let j = close + 1;
      while (j < f.toks.length && f.toks[j].t !== "{" && f.toks[j].t !== ";") j++;
      if (f.toks[j]?.t === "{" && f.match[j] > j) {
        m.bodyOpen = j;
        m.bodyClose = f.match[j];
      }
      break;
    }
    return m;
  }

  /** A type with typedefs followed (at most 8 steps). */
  resolveType(t: TypeRef | null): TypeRef | null {
    let cur = t;
    for (let n = 0; cur && n < 8 && this.typedefs.has(cur.name) && !this.classes.has(cur.name); n++)
      cur = parseTypeText(this.typedefs.get(cur.name) as string);
    return cur;
  }

  isType(name: string): boolean {
    return (
      BUILTIN_TYPES.has(name) ||
      name === "auto" ||
      this.classes.has(name) ||
      this.typedefs.has(name) ||
      this.enums.has(name)
    );
  }

  /** The class and its ancestors, nearest first. */
  chainOf(name: string): ClassInfo[] {
    const out: ClassInfo[] = [];
    const seen = new Set<string>();
    let cur: string | null = name;
    while (cur && !seen.has(cur)) {
      seen.add(cur);
      const c = this.classes.get(cur);
      if (!c) break;
      out.push(c);
      cur = c.parent;
    }
    return out;
  }

  isA(name: string, base: string): boolean {
    return this.chainOf(name).some((c) => c.name === base);
  }

  fieldType(owner: string, name: string): TypeRef | null {
    for (const c of this.chainOf(owner)) {
      const t = c.fields.get(name);
      if (t !== undefined) return t ? this.resolveType(parseTypeText(t)) : null;
    }
    return null;
  }

  /** Overload resolution by argument count on a receiver type. */
  findMethod(
    owner: string,
    name: string,
    argc: number,
  ): { status: "ok"; declClass: string; arity: number; targets: MethodInfo[] } | { status: "no-method" | "ambiguous" } {
    const chain = this.chainOf(owner);
    // Every Enforce class derives from `Class` (Core/proto/Types.c), declared or not.
    const root = this.classes.get("Class");
    if (chain.length && root && !chain.includes(root)) chain.push(root);
    for (const c of chain) {
      const cand = c.methods.get(name);
      if (!cand) continue;
      const fit = cand.filter(
        (m) => argc >= m.rec.required && (argc <= m.rec.arity || m.rec.variadic === true),
      );
      if (!fit.length) continue;
      const arities = new Set(fit.map((m) => m.rec.arity));
      // Two overloads that fit, or a class declared twice (two modules): no single target.
      if (arities.size !== 1 || c.decls.filter((d) => !d.modded).length > 1) return { status: "ambiguous" };
      return { status: "ok", declClass: c.name, arity: fit[0].rec.arity, targets: fit };
    }
    return { status: "no-method" };
  }

  /** The one body a resolved call runs, or undefined (none, or more than one: overloads, modded). */
  edgeBody(c: CallSite): MethodInfo | undefined {
    if (c.status !== "ok" || !c.targets) return undefined;
    const bodies = c.targets.filter((m) => m.bodyOpen >= 0);
    if (bodies.length !== 1 || c.targets.length !== 1) return undefined;
    return bodies[0];
  }

  /** Every class that derives from `name`, at any depth. */
  descendants(name: string): string[] {
    const out: string[] = [];
    const stack = [...(this.children.get(name) ?? [])];
    const seen = new Set<string>();
    while (stack.length) {
      const n = stack.pop() as string;
      if (seen.has(n)) continue;
      seen.add(n);
      out.push(n);
      stack.push(...(this.children.get(n) ?? []));
    }
    return out;
  }

  /** `direct` when the call cannot dispatch to another body; `virtual` otherwise. */
  viaOf(_caller: MethodInfo, c: CallSite): "direct" | "virtual" {
    if (c.status !== "ok" || !c.targets) return "virtual";
    const t = c.targets[0];
    if (c.recvKind === "static" || c.recvKind === "super" || t.isStatic) return "direct";
    const recv = c.recvType?.name;
    if (!recv) return "virtual";
    for (const d of this.descendants(recv)) {
      const ms = this.classes.get(d)?.methods.get(c.name);
      if (ms?.some((m) => m.rec.arity === c.arity)) return "virtual";
    }
    return "direct";
  }

  /** Builds (once) and returns the statement tree of a method body. */
  tree(m: MethodInfo): Stmt[] {
    if (!m.tree) m.tree = new StmtParser(m.file).list(m.bodyOpen + 1, m.bodyClose);
    return m.tree;
  }
}

// ── Body scanner: locals, receivers, calls ───────────────────────────────────

class BodyScanner {
  private readonly f: CodeFile;
  private readonly toks: Tok[];
  private readonly scopes: Map<string, TypeRef | null>[];

  constructor(
    private readonly model: CodeModel,
    private readonly m: MethodInfo,
  ) {
    this.f = m.file;
    this.toks = m.file.toks;
    const base = new Map<string, TypeRef | null>();
    for (const p of m.rec.params)
      if (p.name) base.set(p.name, p.array ? null : model.resolveType(parseTypeText(p.type)));
    this.scopes = [base];
  }

  run(): void {
    this.range(this.m.bodyOpen + 1, this.m.bodyClose);
  }

  private lookupVar(name: string): { found: boolean; type: TypeRef | null } {
    for (let k = this.scopes.length - 1; k >= 0; k--)
      if (this.scopes[k].has(name)) return { found: true, type: this.scopes[k].get(name) ?? null };
    if (this.m.cls) {
      for (const c of this.model.chainOf(this.m.cls)) {
        const t = c.fields.get(name);
        if (t !== undefined) return { found: true, type: t ? this.model.resolveType(parseTypeText(t)) : null };
      }
    }
    const g = this.model.globals.get(name);
    if (g !== undefined) return { found: true, type: g ? this.model.resolveType(parseTypeText(g)) : null };
    return { found: false, type: null };
  }

  private range(a: number, b: number): void {
    let i = a;
    while (i < b) {
      const t = this.toks[i];
      if (t.t === "{") {
        this.scopes.push(new Map());
        i++;
        continue;
      }
      if (t.t === "}") {
        if (this.scopes.length > 1) this.scopes.pop();
        i++;
        continue;
      }
      if (t.k === "id" || t.t === "new") {
        if (CONTROL.has(t.t) || this.toks[i - 1]?.t === ".") {
          i++;
          continue;
        }
        const d = this.decl(i, b);
        if (d > i) {
          i = d;
          continue;
        }
        i = this.chain(i, b).end;
        continue;
      }
      i++;
    }
  }

  /** Index past the generic argument list that opens at `i` (`<`), or -1. */
  private genericEnd(i: number, b: number): number {
    let depth = 0;
    for (let j = i; j < b; j++) {
      const t = this.toks[j].t;
      if (t === "<") depth++;
      else if (t === ">") {
        depth--;
        if (depth === 0) return j + 1;
      } else if (t === ";" || t === "{" || t === "}" || t === "(" || t === ")" || t === "=") return -1;
    }
    return -1;
  }

  /** Parses a local declaration at `i`; returns the index after it, or `i` when none. */
  private decl(i: number, b: number): number {
    const prev = this.toks[i - 1]?.t;
    if (i !== this.m.bodyOpen + 1 && !(prev && [";", "{", "}", "(", ",", ":", ")"].includes(prev))) return i;
    if (prev === ")") {
      // Only after the header of a control statement (`if (x) int y;` is not Enforce; a cast is not either).
      const open = this.f.match[i - 1];
      const kw = open >= 0 ? this.toks[open - 1]?.t : undefined;
      if (!kw || !["if", "for", "foreach", "while"].includes(kw)) return i;
    }
    let j = i;
    while (j < b && TYPE_MODS.has(this.toks[j].t)) j++;
    const tn = this.toks[j];
    if (!tn || tn.k !== "id" || !this.model.isType(tn.t)) return i;
    const typeStart = j;
    j++;
    if (this.toks[j]?.t === "<") {
      j = this.genericEnd(j, b);
      if (j < 0) return i;
    }
    const typeText = this.f.text.slice(this.toks[typeStart].s, this.toks[j - 1].e);
    const declared = tn.t === "auto" ? null : this.model.resolveType(parseTypeText(typeText));
    return this.declarators(j, b, declared, tn.t === "auto", i);
  }

  private declarators(j: number, b: number, type: TypeRef | null, auto: boolean, start: number): number {
    const nameTok = this.toks[j];
    if (!nameTok || nameTok.k !== "id" || CONTROL.has(nameTok.t) || this.model.isType(nameTok.t)) return start;
    let k = j + 1;
    let staticArray = false;
    if (this.toks[k]?.t === "[") {
      const c = this.f.match[k];
      if (c < 0) return start;
      staticArray = true;
      k = c + 1;
    }
    const term = this.toks[k]?.t;
    if (!term || !["=", ";", ",", ")", ":"].includes(term)) return start;
    let t: TypeRef | null = staticArray ? null : type;
    if (term === "=") {
      // Initialiser: up to a depth-0 `,` `;` or `)`.
      let e = k + 1;
      while (e < b) {
        const x = this.toks[e].t;
        if (x === "(" || x === "[" || x === "{") {
          const c = this.f.match[e];
          if (c < 0) break;
          e = c + 1;
          continue;
        }
        if (x === "," || x === ";" || x === ")") break;
        e++;
      }
      const c = this.chain(k + 1, e);
      if (auto) t = c.end === e ? c.type : null;
      if (c.end < e) this.range(c.end, e);
      k = e;
    } else if (auto) t = null;
    this.scopes[this.scopes.length - 1].set(nameTok.t, t);
    if (this.toks[k]?.t === ",") {
      const next = this.toks[k + 1];
      // `int a, b` (same type) or `foreach (int i, Foo f : list)` (a new type).
      if (next && next.k === "id" && this.model.isType(next.t) && this.toks[k + 2]?.k === "id") {
        const d = this.decl(k + 1, b);
        return d > k + 1 ? d : k + 1;
      }
      return this.declarators(k + 1, b, type, auto, k + 1);
    }
    return k;
  }

  /** Counts the arguments between `open` (`(`) and its match. */
  private argc(open: number): number {
    const close = this.f.match[open];
    if (close === open + 1) return 0;
    let n = 1;
    let gen = 0;
    for (let j = open + 1; j < close; j++) {
      const x = this.toks[j].t;
      if (x === "(" || x === "[" || x === "{") {
        j = Math.max(j, this.f.match[j]);
        continue;
      }
      if (x === "<" && this.toks[j - 1]?.k === "id" && this.model.classes.get(this.toks[j - 1].t)?.generics.length)
        gen++;
      else if (x === ">" && gen > 0) gen--;
      else if (x === "," && gen === 0) n++;
    }
    return n;
  }

  private call(
    tok: number,
    name: string,
    open: number,
    recvType: TypeRef | null,
    recvKind: CallSite["recvKind"],
  ): CallSite {
    const c: CallSite = { tok, name, argc: this.argc(open), recvType, recvKind, status: "unresolved-receiver" };
    const r = recvType ? this.model.resolveType(recvType) : null;
    if (r) {
      c.recvType = r;
      const f = this.model.findMethod(r.name, name, c.argc);
      c.status = f.status;
      if (f.status === "ok") {
        c.declClass = f.declClass;
        c.arity = f.arity;
        c.targets = f.targets;
      }
    }
    this.m.calls.push(c);
    const close = this.f.match[open];
    this.range(open + 1, close);
    return c;
  }

  private returnType(c: CallSite): TypeRef | null {
    if (c.status !== "ok" || !c.targets) return null;
    if (c.name === "Cast" && c.recvKind === "static" && c.recvType) return c.recvType;
    const t = parseTypeText(c.targets[0].rec.return_type);
    if (!t) return null;
    const decl = this.model.classes.get(c.declClass as string);
    const gi = decl?.generics.indexOf(t.name) ?? -1;
    if (gi >= 0) {
      if (c.recvType?.name !== c.declClass) return null;
      return c.recvType?.args[gi] ? this.model.resolveType(c.recvType.args[gi]) : null;
    }
    if (decl?.generics.length && t.args.some((a) => decl.generics.includes(a.name))) return null;
    return this.model.resolveType(t);
  }

  /** Element type of an indexed receiver (`array<T>`, `set<T>`, `map<K, V>`). */
  private elementType(t: TypeRef | null): TypeRef | null {
    if (!t) return null;
    if ((t.name === "array" || t.name === "set") && t.args.length === 1) return this.model.resolveType(t.args[0]);
    if (t.name === "map" && t.args.length === 2) return this.model.resolveType(t.args[1]);
    return null;
  }

  /** Parses a primary and its postfix chain at `i`, recording every call. */
  private chain(i: number, b: number): { end: number; type: TypeRef | null } {
    const toks = this.toks;
    const t = toks[i];
    let type: TypeRef | null = null;
    let isStatic = false;
    let kind: CallSite["recvKind"] = "var";
    let j = i + 1;
    if (!t || i >= b) return { end: i + 1, type: null };
    if (t.t === "new") {
      let k = i + 1;
      while (k < b && TYPE_MODS.has(toks[k].t)) k++;
      const tn = toks[k];
      if (!tn || tn.k !== "id") return { end: i + 1, type: null };
      let e = k + 1;
      if (toks[e]?.t === "<") {
        e = this.genericEnd(e, b);
        if (e < 0) return { end: k + 1, type: null };
      }
      type = this.model.resolveType(parseTypeText(this.f.text.slice(tn.s, toks[e - 1].e)));
      j = e;
      if (toks[j]?.t === "(") {
        const close = this.f.match[j];
        if (close < 0) return { end: j + 1, type: null };
        this.range(j + 1, close);
        j = close + 1;
      }
      kind = "expr";
    } else if (t.t === "this") {
      type = this.m.cls ? { name: this.m.cls, args: [] } : null;
      kind = "this";
    } else if (t.t === "super") {
      const p = this.m.cls ? this.model.classes.get(this.m.cls)?.parent : null;
      type = p ? { name: p, args: [] } : null;
      kind = "super";
    } else if (t.k === "id") {
      if (toks[i + 1]?.t === "(" && this.f.match[i + 1] > i + 1) {
        // Implicit `this` call, or a global function.
        const open = i + 1;
        const inClass = this.m.cls ? this.model.findMethod(this.m.cls, t.t, this.argc(open)) : null;
        let c: CallSite;
        if (inClass && inClass.status !== "no-method") {
          c = this.call(i, t.t, open, { name: this.m.cls as string, args: [] }, "implicit");
        } else {
          c = { tok: i, name: t.t, argc: this.argc(open), recvType: null, recvKind: "implicit", status: "global" };
          const fn = this.model.functions.get(t.t);
          if (fn && fn.length === 1) {
            c.targets = fn;
            c.arity = fn[0].rec.arity;
          }
          this.m.calls.push(c);
          this.range(open + 1, this.f.match[open]);
        }
        type = this.returnType(c);
        j = this.f.match[open] + 1;
        kind = "expr";
      } else {
        const v = this.lookupVar(t.t);
        if (v.found) type = v.type;
        else if (this.model.classes.has(t.t) || this.model.enums.has(t.t)) {
          type = { name: t.t, args: [] };
          isStatic = true;
          kind = "static";
        } else if (this.model.typedefs.has(t.t)) {
          type = this.model.resolveType({ name: t.t, args: [] });
          isStatic = true;
          kind = "static";
        }
      }
    } else return { end: i + 1, type: null };
    // Postfix chain.
    while (j < b) {
      const x = toks[j];
      if (x.t === "." && toks[j + 1]?.k === "id") {
        const name = toks[j + 1].t;
        if (toks[j + 2]?.t === "(" && this.f.match[j + 2] > j + 2) {
          const c = this.call(j + 1, name, j + 2, type, isStatic ? "static" : kind);
          type = this.returnType(c);
          isStatic = false;
          kind = "expr";
          j = this.f.match[j + 2] + 1;
          continue;
        }
        if (type && this.model.enums.has(type.name) && isStatic) {
          isStatic = false; // An enum value keeps the enum's type.
        } else type = type ? this.model.fieldType(type.name, name) : null;
        isStatic = false;
        kind = "expr";
        j += 2;
        continue;
      }
      if (x.t === "[" && this.f.match[j] > j) {
        this.range(j + 1, this.f.match[j]);
        type = this.elementType(type);
        isStatic = false;
        kind = "expr";
        j = this.f.match[j] + 1;
        continue;
      }
      break;
    }
    return { end: j, type };
  }
}

// ── Statements and guards ─────────────────────────────────────────────────────

export type Stmt =
  | { kind: "block"; a: number; b: number; kids: Stmt[] }
  | { kind: "if"; a: number; b: number; condA: number; condB: number; then: Stmt; else?: Stmt }
  | { kind: "loop"; a: number; b: number; hdrA: number; hdrB: number; loop: string; body: Stmt }
  | {
      kind: "switch";
      a: number;
      b: number;
      hdrA: number;
      hdrB: number;
      cases: { label: number; labelEnd: number; a: number; b: number; kids: Stmt[] }[];
    }
  | { kind: "jump"; a: number; b: number; jump: string }
  | { kind: "simple"; a: number; b: number };

class StmtParser {
  private readonly toks: Tok[];
  constructor(private readonly f: CodeFile) {
    this.toks = f.toks;
  }

  list(a: number, b: number): Stmt[] {
    const out: Stmt[] = [];
    let i = a;
    while (i < b) {
      const s = this.stmt(i, b);
      out.push(s);
      i = Math.max(s.b, i + 1);
    }
    return out;
  }

  private untilSemi(i: number, b: number): number {
    let j = i;
    while (j < b) {
      const x = this.toks[j].t;
      if (x === "(" || x === "[" || x === "{") {
        const c = this.f.match[j];
        if (c < 0) return b;
        j = c + 1;
        continue;
      }
      if (x === ";") return j + 1;
      j++;
    }
    return b;
  }

  stmt(i: number, b: number): Stmt {
    const t = this.toks[i].t;
    const m = this.f.match;
    if (t === "{" && m[i] > i) {
      return { kind: "block", a: i, b: m[i] + 1, kids: this.list(i + 1, m[i]) };
    }
    if (t === "if" && this.toks[i + 1]?.t === "(" && m[i + 1] > i) {
      const close = m[i + 1];
      const then = this.stmt(close + 1, b);
      let end = then.b;
      let els: Stmt | undefined;
      if (this.toks[end]?.t === "else" && end < b) {
        els = this.stmt(end + 1, b);
        end = els.b;
      }
      return { kind: "if", a: i, b: end, condA: i + 2, condB: close, then, else: els };
    }
    if ((t === "for" || t === "foreach" || t === "while") && this.toks[i + 1]?.t === "(" && m[i + 1] > i) {
      const close = m[i + 1];
      const body = this.stmt(close + 1, b);
      return { kind: "loop", a: i, b: body.b, hdrA: i + 2, hdrB: close, loop: t, body };
    }
    if (t === "do") {
      const body = this.stmt(i + 1, b);
      let end = body.b;
      if (this.toks[end]?.t === "while" && m[end + 1] > end) end = this.untilSemi(m[end + 1], b);
      return { kind: "loop", a: i, b: end, hdrA: body.b, hdrB: end, loop: "do", body };
    }
    if (t === "switch" && this.toks[i + 1]?.t === "(" && m[i + 1] > i && this.toks[m[i + 1] + 1]?.t === "{") {
      const hdrB = m[i + 1];
      const open = hdrB + 1;
      const close = m[open];
      const cases: { label: number; labelEnd: number; a: number; b: number; kids: Stmt[] }[] = [];
      let j = open + 1;
      while (j < close) {
        const x = this.toks[j].t;
        if (x === "case" || x === "default") {
          let k = j + 1;
          while (k < close && this.toks[k].t !== ":") k++;
          // Body up to the next label at this depth.
          let e = k + 1;
          while (e < close && this.toks[e].t !== "case" && this.toks[e].t !== "default") {
            const y = this.toks[e].t;
            if ((y === "{" || y === "(" || y === "[") && m[e] > e) e = m[e] + 1;
            else e++;
          }
          cases.push({ label: j, labelEnd: k, a: k + 1, b: e, kids: this.list(k + 1, e) });
          j = e;
        } else j++;
      }
      return { kind: "switch", a: i, b: close + 1, hdrA: i + 2, hdrB, cases };
    }
    if (t === "return" || t === "break" || t === "continue") {
      return { kind: "jump", a: i, b: this.untilSemi(i, b), jump: t };
    }
    return { kind: "simple", a: i, b: this.untilSemi(i, b) };
  }
}

/** True when the statement always leaves the statement list it sits in. */
function alwaysExits(s: Stmt): boolean {
  if (s.kind === "jump") return true;
  if (s.kind === "block") return s.kids.some(alwaysExits);
  if (s.kind === "if") return !!s.else && alwaysExits(s.then) && alwaysExits(s.else);
  return false;
}

/** True when the statement holds a jump that can leave its own statement list (a return anywhere, or
 * a break / continue not owned by a loop or switch inside it). */
function hasExit(s: Stmt, inLoop = false, inSwitch = false): boolean {
  switch (s.kind) {
    case "jump":
      if (s.jump === "return") return true;
      if (s.jump === "continue") return !inLoop;
      return !inLoop && !inSwitch;
    case "block":
      return s.kids.some((k) => hasExit(k, inLoop, inSwitch));
    case "if":
      return hasExit(s.then, inLoop, inSwitch) || (!!s.else && hasExit(s.else, inLoop, inSwitch));
    case "loop":
      return hasExit(s.body, true, inSwitch);
    case "switch":
      return s.cases.some((c) => c.kids.some((k) => hasExit(k, inLoop, true)));
    default:
      return false;
  }
}

export interface Guard {
  cond: string;
  /** 1-based line of the guard (the `if`, `case`, loop or directive). */
  line: number;
  side: "then" | "else";
}

/** `C` without one leading `!` (and its parentheses), or null when `C` is not negated. */
function negated(cond: string): string | null {
  if (!cond.startsWith("!") || cond.startsWith("!=")) return null;
  const rest = cond.slice(1).trim();
  return rest.startsWith("(") && rest.endsWith(")") ? rest.slice(1, -1).trim() : rest;
}

/** True when two guards ask for the same condition both ways (as written, or through one `!`). */
export function contradicts(guards: readonly Guard[]): boolean {
  const want = new Map<string, "then" | "else">();
  for (const g of guards) {
    if (g.cond.startsWith("dialog: ") || /^(for|foreach|while|do) \(/.test(g.cond)) continue;
    const inner = negated(g.cond);
    const [key, side] = inner !== null ? [inner, g.side === "then" ? "else" : "then"] as const : [g.cond, g.side] as const;
    const prior = want.get(key);
    if (prior !== undefined && prior !== side) return true;
    want.set(key, side);
  }
  return false;
}

function textOf(f: CodeFile, a: number, b: number): string {
  if (b <= a) return "";
  return f.text.slice(f.toks[a].s, f.toks[b - 1].e).replace(/\s+/g, " ").trim();
}

/** True when `t` sits on the right of a `&&` or `||` within [a, t) at its depth or outside it. */
function shortCircuited(f: CodeFile, a: number, t: number): boolean {
  const open: number[] = [];
  let depth = 0;
  for (let j = a; j < t; j++) {
    const x = f.toks[j].t;
    if (x === "(" || x === "[") depth++;
    else if (x === ")" || x === "]") {
      depth--;
      while (open.length && open[open.length - 1] > depth) open.pop();
    } else if ((x === "&" && f.toks[j + 1]?.t === "&") || (x === "|" && f.toks[j + 1]?.t === "|") || x === "?") {
      open.push(depth);
      if (x !== "?") j++;
    }
  }
  return open.length > 0;
}

/**
 * The guards between the start of a method body and token `t`, outermost first, or null when one
 * of them cannot be named. Dialog calls in a statement that runs before `t` are guards too
 * (`dialog: <text>`): the path needs the dialog answered.
 */
export function guardsAt(model: CodeModel, m: MethodInfo, t: number): Guard[] | null {
  const f = m.file;
  const out: Guard[] = [];
  let partial = false;
  const dialogBefore = (s: Stmt): boolean =>
    m.calls.some(
      (c) =>
        c.tok >= s.a &&
        c.tok < s.b &&
        c.status === "ok" &&
        model.dialogMethods.has(`${c.declClass}.${c.name}`),
    );
  const walk = (list: Stmt[]): boolean => {
    const idx = list.findIndex((s) => t >= s.a && t < s.b);
    if (idx < 0) return true;
    for (let k = 0; k < idx; k++) {
      const p = list[k];
      if (dialogBefore(p))
        out.push({ cond: `dialog: ${textOf(f, p.a, p.b)}`.slice(0, 200), line: f.toks[p.a].line, side: "then" });
      if (!hasExit(p)) continue;
      if (p.kind === "if" && !p.else && alwaysExits(p.then)) {
        out.push({ cond: textOf(f, p.condA, p.condB), line: f.toks[p.a].line, side: "else" });
        continue;
      }
      if (p.kind === "if" && p.else) {
        if (alwaysExits(p.then) && !hasExit(p.else)) {
          out.push({ cond: textOf(f, p.condA, p.condB), line: f.toks[p.a].line, side: "else" });
          continue;
        }
        if (alwaysExits(p.else) && !hasExit(p.then)) {
          out.push({ cond: textOf(f, p.condA, p.condB), line: f.toks[p.a].line, side: "then" });
          continue;
        }
      }
      // An `if` whose exit sits in one branch only, and not on every run of it: the path taken is
      // the one through the other branch, so that branch's side is the guard (1.5). It names a
      // path that reaches `t`, not every path that does.
      if (p.kind === "if") {
        const thenExits = hasExit(p.then);
        const elseExits = !!p.else && hasExit(p.else);
        if (thenExits !== elseExits) {
          out.push({ cond: textOf(f, p.condA, p.condB), line: f.toks[p.a].line, side: thenExits ? "else" : "then" });
          partial = true;
          continue;
        }
      }
      return false;
    }
    const s = list[idx];
    switch (s.kind) {
      case "block":
        return walk(s.kids);
      case "if":
        if (t < s.condB) return !shortCircuited(f, s.condA, t);
        if (t >= s.then.a && t < s.then.b) {
          out.push({ cond: textOf(f, s.condA, s.condB), line: f.toks[s.a].line, side: "then" });
          return walk([s.then]);
        }
        if (s.else && t >= s.else.a) {
          out.push({ cond: textOf(f, s.condA, s.condB), line: f.toks[s.a].line, side: "else" });
          return walk([s.else]);
        }
        return false;
      case "loop": {
        const hdr = `${s.loop} (${textOf(f, s.hdrA, s.hdrB)})`;
        if (s.loop === "foreach" && t >= s.hdrA && t < s.hdrB) {
          // The collection expression runs once; the loop variables are not calls.
          return !shortCircuited(f, s.hdrA, t);
        }
        if (s.loop === "for" && t >= s.hdrA && t < s.hdrB) {
          let semi = s.hdrA;
          while (semi < s.hdrB && f.toks[semi].t !== ";") semi++;
          if (t < semi) return !shortCircuited(f, s.hdrA, t);
        }
        out.push({ cond: hdr, line: f.toks[s.a].line, side: "then" });
        if (t >= s.body.a && t < s.body.b) return walk([s.body]);
        return !shortCircuited(f, s.hdrA, t);
      }
      case "switch": {
        if (t < s.hdrB) return !shortCircuited(f, s.hdrA, t);
        const ci = s.cases.findIndex((c) => t >= c.label && t < c.b);
        if (ci < 0) return false;
        const c = s.cases[ci];
        if (t < c.a) return false;
        // A case reached by falling through from the one above has two entries: not one guard.
        if (ci > 0) {
          const prev = s.cases[ci - 1];
          if (!prev.kids.length || !prev.kids.some(alwaysExits)) return false;
        }
        out.push({
          cond: `switch (${textOf(f, s.hdrA, s.hdrB)}) ${textOf(f, c.label, c.labelEnd)}`,
          line: f.toks[c.label].line,
          side: "then",
        });
        return walk(c.kids);
      }
      case "jump":
      case "simple":
        return !shortCircuited(f, s.a, t);
    }
  };
  if (!walk(model.tree(m))) return null;
  // A chosen side must not contradict another guard of the same method (`C` both ways, or `C` and `!C`
  // the same way): such a path never runs.
  if (partial && contradicts(out)) return null;
  // Preprocessor frames at the token's line, outermost first.
  const pp = f.pp[f.toks[t].line] ?? [];
  const ppGuards: Guard[] = pp.map((p) => ({ cond: p.cond, line: p.line, side: p.side }));
  return [...ppGuards, ...out];
}

// ── Chains ────────────────────────────────────────────────────────────────────

export interface Hop {
  from: MethodInfo;
  to: MethodInfo | null;
  /** Token of the call (or of the anchor, for the last hop). */
  tok: number;
  guards: Guard[];
}

/**
 * Shortest chain from an entry method to token `anchorTok` in `target`. Every hop is a direct,
 * single-body call; every guard is named. Returns the hops (entry first) or a reason.
 */
export function findChain(
  model: CodeModel,
  target: MethodInfo,
  anchorTok: number,
  isEntry: (m: MethodInfo) => boolean,
  maxDepth = 16,
): { hops: Hop[] } | { reason: string } {
  const last = guardsAt(model, target, anchorTok);
  if (!last) return { reason: "unnamed guard at the anchor" };
  const finalHop: Hop = { from: target, to: null, tok: anchorTok, guards: last };
  if (isEntry(target)) return { hops: [finalHop] };
  const prev = new Map<MethodInfo, { next: MethodInfo; call: CallSite; guards: Guard[] }>();
  const depth = new Map<MethodInfo, number>([[target, 0]]);
  const queue: MethodInfo[] = [target];
  let sawCaller = false;
  let sawUnnamed = false;
  while (queue.length) {
    const cur = queue.shift() as MethodInfo;
    const d = depth.get(cur) as number;
    if (d >= maxDepth) continue;
    const edges = [...(model.callers.get(cur) ?? [])].sort((x, y) =>
      x.caller.file.path === y.caller.file.path
        ? x.call.tok - y.call.tok
        : x.caller.file.path < y.caller.file.path
          ? -1
          : 1,
    );
    for (const e of edges) {
      if (e.caller.file.origin !== target.file.origin) continue;
      sawCaller = true;
      if (depth.has(e.caller)) continue;
      const g = guardsAt(model, e.caller, e.call.tok);
      if (!g) {
        sawUnnamed = true;
        continue;
      }
      depth.set(e.caller, d + 1);
      prev.set(e.caller, { next: cur, call: e.call, guards: g });
      if (isEntry(e.caller)) {
        const hops: Hop[] = [];
        let at: MethodInfo = e.caller;
        for (;;) {
          const p = prev.get(at);
          if (!p) break;
          hops.push({ from: at, to: p.next, tok: p.call.tok, guards: p.guards });
          at = p.next;
        }
        hops.push(finalHop);
        return { hops };
      }
      queue.push(e.caller);
    }
  }
  if (!sawCaller) return { reason: "no direct caller (callback, virtual or unreached)" };
  return { reason: sawUnnamed ? "no entry path with named guards" : "no entry point reaches the caller" };
}

// ── Pointer records ───────────────────────────────────────────────────────────

export interface GeneratorInfo {
  name: string;
  version: string;
  commit: string;
}

/** `pak:path#sha@Class.member` (script) or `path#sha@Class.member` (repo). */
export function anchorOf(f: CodeFile, line: number, cls: string | null, member: string): string {
  const loc = f.origin === "pak" ? `${f.pak}:${f.path}` : f.path;
  return `${loc}#${lineSha(f.lines[line - 1] ?? "")}@${cls ?? ""}.${member}`;
}

export function methodAnchor(m: MethodInfo): string {
  return anchorOf(m.file, m.rec.line, m.cls, m.name);
}

export function pointerId(row: string, claim: string, anchor: string): string {
  return sha256(`${row}|${claim}|${anchor}`).slice(0, 16);
}

export interface ChainHop {
  at: string;
  to: string;
  via: "direct" | "table";
  guards: { cond: string; at: string; side: "then" | "else" }[];
  confidence: "V";
}

export function chainOf(hops: Hop[], pointerAnchor: string): ChainHop[] {
  return hops.map((h) => ({
    at: methodAnchor(h.from),
    to: h.to ? methodAnchor(h.to) : pointerAnchor,
    via: "direct" as const,
    guards: h.guards.map((g) => ({ cond: g.cond, at: anchorOf(h.from.file, g.line, h.from.cls, h.from.name), side: g.side })),
    confidence: "V" as const,
  }));
}

/** Rows with no terminal disposition that sit below target, or at target T5 with no verified path (PROOF-RULES "Open row"). */
export function openRows(rows: readonly Row[], terminal: readonly string[]): Map<string, Row> {
  const term = new Set(terminal);
  const out = new Map<string, Row>();
  const n = (t: string): number => Number(t.slice(1));
  for (const r of rows) {
    const d = (r as unknown as { disposition?: { kind?: string } }).disposition;
    if (d && d.kind && term.has(d.kind)) continue;
    if (r.aggregate) continue;
    const below = n(r.tier) < n(r.target_tier);
    const noVerified = !r.paths.some((p) => p.status === "verified");
    if (below || (r.target_tier === "T5" && noVerified)) out.set(r.id, r);
  }
  return out;
}

/** The current build tag and the open rows of the ledger. */
export function loadOpen(paths: CensusPaths): { build: string; open: Map<string, Row> } {
  const build = (JSON.parse(readFileSync(paths.currentBuild, "utf8")) as { tag: string }).tag;
  const policy = JSON.parse(readFileSync(paths.policy, "utf8")) as { dispositions: { terminal: string[] } };
  return { build, open: openRows(loadLedger(paths).rows, policy.dispositions.terminal) };
}

export function gitHead(repo: string): string {
  return execFileSync("git", ["rev-parse", "HEAD"], { cwd: repo, encoding: "utf8" }).trim();
}

export function enclosingOf(m: MethodInfo): { class: string; member: string; visibility: Visibility } {
  return { class: m.cls ?? "", member: m.name, visibility: m.visibility };
}

/** `api:Class.Method/arity` for a method declaration. */
export function methodRowId(m: MethodInfo): string {
  return `api:${m.cls}.${m.name}/${m.rec.arity}`;
}

export class Tally {
  readonly counts = new Map<string, number>();
  add(key: string, n = 1): void {
    this.counts.set(key, (this.counts.get(key) ?? 0) + n);
  }
  toObject(): Record<string, number> {
    return Object.fromEntries([...this.counts].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)));
  }
}

// ── Game script input ─────────────────────────────────────────────────────────

/** Every `scripts/**.c` file of the game paks, with its pak. The `rally` addon is left out: it is a
 * separate addon a vanilla project does not load. */
export async function loadPakFiles(game: string): Promise<CodeFile[]> {
  const { PakVirtualFS } = await import("../../../src/pak/vfs.js");
  const vfs = PakVirtualFS.get(game);
  if (!vfs) throw new Error(`NO DATA: no .pak files under ${game}/addons`);
  const index = (vfs as unknown as { fileIndex: Map<string, { pakPath: string }> }).fileIndex;
  const addons = resolve(game, "addons");
  const out: CodeFile[] = [];
  for (const p of vfs.allFilePaths().filter((x) => /^scripts\/.+\.c$/i.test(x)).sort()) {
    const ref = index.get(p) ?? index.get(p.toLowerCase());
    if (!ref) continue;
    const pak = relative(addons, ref.pakPath).replace(/\\/g, "/");
    if (pak.startsWith("rally/")) continue;
    out.push(codeFile("pak", pak, p, vfs.readTextFile(p)));
  }
  return out;
}

// ── Script entry points ───────────────────────────────────────────────────────

/** True when `cls` (or a class that derives from it and keeps `member`) is a registered plugin. */
function pluginRegistered(model: CodeModel, cls: string, member: string, arity: number): boolean {
  const reg = (c: string): boolean => model.classes.get(c)?.attributes.includes("WorkbenchPluginAttribute") ?? false;
  if (reg(cls)) return true;
  for (const d of model.descendants(cls)) {
    if (!reg(d)) continue;
    // The registered class must inherit the member, not override it on the way down.
    let cur: string | null = d;
    let overridden = false;
    while (cur && cur !== cls) {
      if (model.classes.get(cur)?.methods.get(member)?.some((m) => m.rec.arity === arity)) overridden = true;
      cur = model.classes.get(cur)?.parent ?? null;
    }
    if (!overridden) return true;
  }
  return false;
}

/** The framework entry kind of a method, or null. */
export function scriptEntry(model: CodeModel, m: MethodInfo): string | null {
  if (!m.cls || m.bodyOpen < 0) return null;
  if ((m.name === "Run" || m.name === "RunCommandline") && m.rec.arity === 0 && model.isA(m.cls, "WorkbenchPlugin"))
    return pluginRegistered(model, m.cls, m.name, 0) ? (m.name === "Run" ? "plugin-run" : "plugin-cli") : null;
  if (
    ((m.name === "GetResponse" && m.rec.arity === 1) || (m.name === "GetRequest" && m.rec.arity === 0)) &&
    model.isA(m.cls, "NetApiHandler") &&
    m.cls !== "NetApiHandler"
  )
    return "net-handler";
  return null;
}

// ── Script generator ──────────────────────────────────────────────────────────

export interface ScriptResult {
  pointers: Record<string, unknown>[];
  /** Rows with at least one pointer, per claim. */
  covered: Record<string, number>;
  skipped: Record<string, number>;
}

/** Rows' declarations: `api:Class.Method/N`, `api:Class`, `net:handler/Class`. */
function declarationOf(
  model: CodeModel,
  id: string,
): { file: CodeFile; line: number; cls: string; member: string; visibility: Visibility; method?: MethodInfo } | string {
  const m = /^api:([A-Za-z_]\w*)\.(~?[A-Za-z_]\w*)\/(\d+)$/.exec(id);
  if (m) {
    const c = model.classes.get(m[1]);
    if (!c) return "class not in script";
    const ms = (c.methods.get(m[2]) ?? []).filter((x) => x.rec.arity === Number(m?.[3]));
    if (!ms.length) return "member not in script";
    const orig = ms.filter((x) => !x.rec.modifiers.includes("override"));
    const pick = (orig.length ? orig : ms).filter((x) => x.file.origin === "pak");
    if (!pick.length) return "member not in script";
    const d = pick[0];
    return { file: d.file, line: d.rec.line, cls: m[1], member: m[2], visibility: d.visibility, method: d };
  }
  const name = /^api:([A-Za-z_]\w*)$/.exec(id)?.[1] ?? /^net:handler\/([A-Za-z_]\w*)$/.exec(id)?.[1];
  if (name) {
    const c = model.classes.get(name);
    const d = c?.decls.find((x) => !x.modded && x.file.origin === "pak");
    if (!d) return "class not in script";
    return { file: d.file, line: d.line, cls: name, member: name, visibility: "public" };
  }
  return "row id is not a script identifier";
}

export function generateScript(
  model: CodeModel,
  open: Map<string, Row>,
  build: string,
  gen: GeneratorInfo,
  generated: string,
): ScriptResult {
  const pointers: Record<string, unknown>[] = [];
  const covered = new Map<string, Set<string>>();
  const skipped = new Tally();
  const cover = (claim: string, row: string): void => {
    const s = covered.get(claim) ?? new Set<string>();
    s.add(row);
    covered.set(claim, s);
  };
  const record = (
    row: string,
    claim: string,
    f: CodeFile,
    line: number,
    symbol: string,
    enc: { class: string; member: string; visibility: Visibility },
    extra: Record<string, unknown>,
    chain: ChainHop[],
    notes?: string,
  ): void => {
    const anchor = anchorOf(f, line, enc.class, enc.member);
    const text = f.lines[line - 1] ?? "";
    if (!text.includes(symbol)) {
      skipped.add(`${claim}: anchor line lacks the symbol`);
      return;
    }
    const p: Record<string, unknown> = {
      id: pointerId(row, claim, anchor),
      row,
      kind: "script",
      claim,
      build,
      file: { pak: f.pak, path: f.path },
      line,
      text_sha256: lineSha(text),
      symbol,
      enclosing: enc,
      ifdef: (f.pp[line] ?? []).map((x) => (x.side === "else" ? `${x.cond} (else)` : x.cond)),
      ...extra,
      chain,
      mechanism: null,
      confidence: "V",
      generator: gen,
      generated,
    };
    if (notes) p.notes = notes;
    pointers.push(p);
    cover(claim, row);
  };

  // declares and native-body
  for (const [id, row] of open) {
    if (row.dim !== "api" && row.dim !== "net") continue;
    if (!/^(api:|net:handler\/)/.test(id)) {
      skipped.add(`declares: ${row.dim}/${row.kind} rows have no script declaration`);
      continue;
    }
    const d = declarationOf(model, id);
    if (typeof d === "string") {
      skipped.add(`declares: ${d}`);
      continue;
    }
    const guards = d.file.pp[d.line] ?? [];
    if (guards.some((g) => /\bDOXYGEN\b/.test(g.cond) && (g.side === "then") === !g.cond.startsWith("#ifndef"))) {
      skipped.add("declares: declaration is DOXYGEN documentation");
      continue;
    }
    const symbol = d.member.replace(/^~/, "");
    record(id, "declares", d.file, d.line, symbol, { class: d.cls, member: d.member, visibility: d.visibility }, {}, []);
    if (d.method?.isNative)
      record(
        id,
        "native-body",
        d.file,
        d.line,
        symbol,
        { class: d.cls, member: d.member, visibility: d.visibility },
        {},
        [],
      );
  }

  // calls
  const isEntry = (m: MethodInfo): boolean => m.file.origin === "pak" && scriptEntry(model, m) !== null;
  const seen = new Set<string>();
  const callRows = new Set<string>();
  for (const m of model.methods) {
    if (m.file.origin !== "pak") continue;
    for (const c of m.calls) {
      if (c.status !== "ok" || !c.declClass || c.arity === undefined) continue;
      const row = `api:${c.declClass}.${c.name}/${c.arity}`;
      if (!open.has(row)) continue;
      callRows.add(row);
      const line = m.file.toks[c.tok].line;
      const ch = findChain(model, m, c.tok, isEntry);
      if ("reason" in ch) {
        skipped.add(`calls (call sites): ${ch.reason}`);
        continue;
      }
      const enc = enclosingOf(m);
      const anchor = anchorOf(m.file, line, enc.class, enc.member);
      const key = `${row}|${anchor}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const entry = scriptEntry(model, ch.hops[0].from);
      record(
        row,
        "calls",
        m.file,
        line,
        c.name,
        enc,
        { receiver_type: c.recvType?.name, callee: row },
        chainOf(ch.hops, anchor),
        `Entry ${entry} ${ch.hops[0].from.cls}.${ch.hops[0].from.name}; callee ${c.targets?.[0].isProto ? "proto" : "script"}${c.targets?.[0].isNative ? " native" : ""}, ${c.targets?.[0].visibility}.`,
      );
    }
  }
  const kept = dropShared(pointers, skipped);
  pointers.length = 0;
  pointers.push(...kept);
  covered.clear();
  for (const p of pointers) cover(String(p.claim), String(p.row));
  for (const row of callRows) if (!covered.get("calls")?.has(row)) skipped.add("calls (rows): called, but no call site has a chain");
  pointers.sort((a, b) => (String(a.row) + a.claim + a.id < String(b.row) + b.claim + b.id ? -1 : 1));
  return {
    pointers,
    covered: Object.fromEntries([...covered].map(([k, v]) => [k, v.size])),
    skipped: skipped.toObject(),
  };
}

/** Row pointer claims (`src/census/pointers.ts` ROW_POINTER_CLAIMS). */
const ROW_CLAIMS = new Set(["calls", "dispatches", "reads-switch"]);

/** The anchor a record's `id` derives from: `<file>#<text_sha256>@<class>.<member>` (PROOF-RULES.md 1.3). */
function recordAnchor(p: Record<string, unknown>): string {
  const f = p.file as string | { pak: string; path: string };
  const loc = typeof f === "string" ? f : `${f.pak}:${f.path}`;
  const e = p.enclosing as { class: string; member: string };
  return `${loc}#${String(p.text_sha256)}@${e.class}.${e.member}`;
}

/**
 * Drops the row pointers whose anchor serves two or more rows unless each record names its own
 * symbol (2.3; the resolver's shared-line check). The anchor has no line number, so two lines of the
 * same text in one member share it. Mechanism pointers are not row pointers and stay.
 */
export function dropShared(pointers: readonly Record<string, unknown>[], skipped: Tally): Record<string, unknown>[] {
  const groups = new Map<string, Record<string, unknown>[]>();
  for (const p of pointers) {
    if (String(p.row).startsWith("mech:") || !ROW_CLAIMS.has(String(p.claim))) continue;
    const a = recordAnchor(p);
    const g = groups.get(a);
    if (g) g.push(p);
    else groups.set(a, [p]);
  }
  const drop = new Set<Record<string, unknown>>();
  for (const g of groups.values()) {
    const rows = new Set(g.map((p) => p.row));
    if (rows.size < 2 || new Set(g.map((p) => p.symbol)).size === g.length) continue;
    for (const p of g) drop.add(p);
    skipped.add(`${String(g[0].claim)}: line text shared by ${rows.size} rows in one member with a repeated symbol (2.3)`, g.length);
  }
  return pointers.filter((p) => !drop.has(p));
}

export function pointersText(pointers: readonly Record<string, unknown>[]): string {
  return pointers.map((p) => JSON.stringify(p)).join("\n") + (pointers.length ? "\n" : "");
}

// ── CLI ───────────────────────────────────────────────────────────────────────

export async function main(argv: string[]): Promise<number> {
  const t0 = Date.now();
  const { values } = parseArgs({
    args: argv,
    options: {
      game: { type: "string" },
      data: { type: "string" },
      out: { type: "string" },
      json: { type: "boolean" },
    },
  });
  const paths = censusPaths(values.data ? resolve(values.data) : DEFAULT_CENSUS_ROOT);
  const { build, open } = loadOpen(paths);
  const files = await loadPakFiles(values.game ?? DEFAULT_GAME);
  const tLoad = Date.now();
  const model = new CodeModel(files);
  const tModel = Date.now();
  const gen: GeneratorInfo = { name: "script", version: GENERATOR_VERSION, commit: gitHead(REPO_ROOT) };
  const res = generateScript(model, open, build, gen, new Date().toISOString());
  const out = values.out
    ? resolve(values.out)
    : join(paths.root, "pointers", "script", `${build}.jsonl`);
  mkdirSync(dirname(out), { recursive: true });
  writeFileAtomic(out, pointersText(res.pointers));
  const summary = {
    build,
    files: files.length,
    open_rows: open.size,
    pointers: res.pointers.length,
    rows_covered: res.covered,
    skipped: res.skipped,
    ms: { load: tLoad - t0, model: tModel - tLoad, total: Date.now() - t0 },
    out: relative(REPO_ROOT, out).replace(/\\/g, "/"),
  };
  process.stdout.write(values.json ? JSON.stringify(summary, null, 2) + "\n" : `${JSON.stringify(summary)}\n`);
  return 0;
}

if (isMainModule(import.meta.url)) {
  main(process.argv.slice(2)).then(
    (code) => (process.exitCode = code),
    (e: unknown) => {
      process.stderr.write(`${e instanceof Error ? e.message : String(e)}\n`);
      process.exitCode = 2;
    },
  );
}
