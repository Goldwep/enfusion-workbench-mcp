/**
 * Repo pointer generator (PROOF-RULES.md 1.3 `repo`). Static, offline, read-only.
 *
 * Writes `data/census/pointers/repo/<build>.jsonl`, the whole file on every run. Pointers:
 *
 *   calls       an open `api` row called from this project's Enforce handlers
 *               (`mod/Scripts/WorkbenchGame/EnfusionMCP/*.c`): the call line, the receiver's static
 *               type resolved by the code model of `gen-script.ts` (2.2), the chain from the
 *               handler's `GetResponse` / `GetRequest` with every guard named, the handler action
 *               the chain's branch guard selects, and an MCP action the ledger links to that handler
 *               action (the `mcp` links of its `mcp:handler-action` row, G11 checks the same).
 *   dispatches  an open `mcp:handler-action/<Class>.<action>` row: the handler's branch line
 *               (`req.action == "x"` or `case "x"`), which names the action, with its chain.
 *   declares    an open `net:handler/<Class>` row of one of this project's handlers: the class line.
 *
 * Every pointer needs an MCP action that reaches its line (1.3): a line that runs for every action
 * of a handler, or for two actions at once, gets none. The tool side (which MCP action sends which
 * handler action) is the ledger's links on the `mcp:handler-action` row (`ledgerActionLinks`), not
 * E11's proposals: those link every action of a tool to every handler action it shares a handler
 * with (wb_entity_modify.addArrayItem to listArrayItems, wb_menu.describe to ExecuteAction.run).
 *
 * Not generated here, with the reason counted in the summary: `mcp:action` rows (their chain must
 * start at the MCP action's own TypeScript call site, and the guards on that side are not named by
 * this generator), and `src/tools` lines that call a built-in NET handler (the same reason).
 *
 * Mechanism pointers (`row: mech:<id>`) for the proposed rules of `pointers/mechanisms.json`: each
 * handler's GetResponse (M-net-api-handler-1, the dispatcher of its actions) and the plugin Run call
 * of EMCP_WB_Plugin (M-plugin-run-1). A handler's pointer takes the id of the rule
 * `data/census/mechanisms.json` declares for that handler (its `what` names `<Class>.GetResponse`)
 * and is written with the row pointers; one whose rule is not declared there is never written to the
 * repo pointer file (the resolver refuses it): `--mech-out` writes those, under the proposed id.
 *
 * `--head` reads the handler and tool sources as committed at HEAD (`git cat-file`), not from the
 * working tree, so lines another change has left uncommitted do not drop the pointers.
 *
 *   npx tsx scripts/census/pointers/gen-repo.ts [--game <dir>] [--data <dir>] [--out <file>]
 *       [--mech-out <file>] [--head] [--json]
 *
 * Exit: 0 written; 2 usage or no game install.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { parseArgs } from "node:util";
import type { Row } from "../../../src/census/schemas.js";
import {
  allShardFiles,
  DEFAULT_CENSUS_ROOT,
  censusPaths,
  writeFileAtomic,
} from "../../../src/census/ledger-io.js";
import { buildModel, readRepoSources, type InventoryModel } from "../enumerators/e11-mcp-inventory.js";
import { isMainModule } from "../cli-common.js";
import {
  CodeModel,
  GENERATOR_VERSION,
  DEFAULT_GAME,
  Tally,
  anchorOf,
  chainOf,
  codeFile,
  dropShared,
  enclosingOf,
  findChain,
  gitHead,
  lineSha,
  loadOpen,
  loadPakFiles,
  pointerId,
  pointersText,
  type CodeFile,
  type GeneratorInfo,
  type Hop,
  type MethodInfo,
} from "./gen-script.js";

export const HANDLER_DIR = "mod/Scripts/WorkbenchGame/EnfusionMCP";

/** This project's handler sources as code files. */
export function loadRepoFiles(repo: string): CodeFile[] {
  const dir = join(repo, HANDLER_DIR);
  return readdirSync(dir)
    .filter((n) => n.endsWith(".c"))
    .sort()
    .map((n) => codeFile("repo", "", `${HANDLER_DIR}/${n}`, readFileSync(join(dir, n), "utf8")));
}

/** Repo-relative paths that differ from HEAD (a pointer must cite a line as committed). */
export function dirtyFiles(repo: string): Set<string> {
  const out = execFileSync("git", ["status", "--porcelain", "--", "mod", "src/tools", "src/server.ts"], {
    cwd: repo,
    encoding: "utf8",
  });
  return new Set(
    out
      .split("\n")
      .filter((l) => l.trim())
      .map((l) => l.slice(3).trim().replace(/^"|"$/g, "")),
  );
}

export function isRepoEntry(model: CodeModel, m: MethodInfo): boolean {
  return (
    m.file.origin === "repo" &&
    m.cls !== null &&
    m.bodyOpen >= 0 &&
    ((m.name === "GetResponse" && m.rec.arity === 1) || (m.name === "GetRequest" && m.rec.arity === 0)) &&
    model.isA(m.cls, "NetApiHandler")
  );
}

export interface ActionIndex {
  /** Handler class -> its actions with the branch line; `synthetic` for a handler with no action string. */
  handlers: Map<string, { file: string; actions: { action: string; line: number; synthetic: boolean }[] }>;
  /** `Handler.action` -> MCP action row ids that send it, sorted. */
  mcp: Map<string, string[]>;
}

export function actionIndex(inv: Pick<InventoryModel, "handlers" | "toolActions">): ActionIndex {
  const handlers: ActionIndex["handlers"] = new Map();
  for (const h of inv.handlers)
    handlers.set(h.cls, {
      file: h.file,
      actions: h.actions.map((a) => ({ action: a.action, line: a.line, synthetic: a.synthetic })),
    });
  const mcp = new Map<string, string[]>();
  for (const ta of inv.toolActions)
    for (const l of ta.links) {
      const k = `${l.handler}.${l.action}`;
      const id = `mcp:action/${ta.tool}.${ta.value}`;
      const list = mcp.get(k) ?? [];
      if (!list.includes(id)) list.push(id);
      mcp.set(k, list);
    }
  for (const l of mcp.values()) l.sort();
  return { handlers, mcp };
}

/**
 * `Handler.action` -> the MCP actions the ledger links to `mcp:handler-action/<Handler>.<action>`
 * (its `mcp` links), the drive links first, then by id. Replaces `ActionIndex.mcp` in `main`.
 */
export function ledgerActionLinks(rows: Iterable<Pick<Row, "id" | "mcp">>): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const r of rows) {
    const k = /^mcp:handler-action\/(.+)$/.exec(r.id)?.[1];
    if (k === undefined) continue;
    const drive = new Set(r.mcp.filter((l) => l.role === "drive").map((l) => l.action));
    const ids = [...new Set(r.mcp.map((l) => l.action))].sort((a, b) =>
      drive.has(a) !== drive.has(b) ? (drive.has(a) ? -1 : 1) : a < b ? -1 : a > b ? 1 : 0,
    );
    if (ids.length) out.set(k, ids);
  }
  return out;
}

/**
 * The handler action a chain runs under: the one action whose branch line is a `then` guard on a
 * hop inside the handler class, or the handler's only (synthetic) action. A string is the reason
 * there is none.
 */
export function actionOfChain(idx: ActionIndex, hops: Hop[]): { handler: string; action: string } | string {
  const handler = hops[0].from.cls as string;
  const h = idx.handlers.get(handler);
  if (!h) return "entry class is not an E11 handler";
  const real = h.actions.filter((a) => !a.synthetic);
  if (!real.length) return h.actions.length === 1 ? { handler, action: h.actions[0].action } : "handler has no action";
  // One branch line may name several actions (`req.action == "a" || req.action == "b"`): it runs for each.
  const lines = new Map<number, string[]>();
  for (const a of real) lines.set(a.line, [...(lines.get(a.line) ?? []), a.action]);
  const found = new Set<string>();
  for (const hop of hops) {
    if (hop.from.file.path !== h.file) continue;
    for (const g of hop.guards) if (g.side === "then") for (const a of lines.get(g.line) ?? []) found.add(a);
  }
  if (found.size === 1) return { handler, action: [...found][0] };
  return found.size === 0 ? "line runs before the action dispatch (every action reaches it)" : "two action branches on one line";
}

export interface RepoResult {
  pointers: Record<string, unknown>[];
  /**
   * Mechanism pointers (`row: mech:<id>`, PROOF-RULES.md 1.2, 3.2): the shared dispatch lines of
   * the proposed rules. Kept apart from `pointers`: the resolver refuses a `mech:` pointer whose rule
   * `data/census/mechanisms.json` does not declare, so they go to their own file until main declares.
   */
  mech: Record<string, unknown>[];
  covered: Record<string, number>;
  skipped: Record<string, number>;
}

/** The proposed rules whose shared line is in this project's handlers (sweep.ts, `pointers/mechanisms.json`). */
export const MECH_NET_API_HANDLER = "M-net-api-handler-1";
export const MECH_PLUGIN_RUN = "M-plugin-run-1";
export const MECH_BUILTIN_NET_HANDLER = "M-builtin-net-handler-1";

export function generateRepo(
  model: CodeModel,
  idx: ActionIndex,
  open: Map<string, Row>,
  allIds: ReadonlySet<string>,
  build: string,
  commit: string,
  dirty: ReadonlySet<string>,
  gen: GeneratorInfo,
  generated: string,
  declared: ReadonlyMap<string, string> = new Map(),
): RepoResult {
  const pointers: Record<string, unknown>[] = [];
  const mech: Record<string, unknown>[] = [];
  const covered = new Map<string, Set<string>>();
  const skipped = new Tally();
  const seen = new Set<string>();
  const isEntry = (m: MethodInfo): boolean => isRepoEntry(model, m);
  /**
   * The declared rule a row pointer's chain belongs to: the rule `mechanisms.json` declares for
   * `handler`'s dispatcher, when the chain starts at that handler's own GetResponse (the
   * dispatcher the rule rests on; pointers.ts counts a member only with `mechanism === rule.id`
   * and a chain leaving that dispatcher). Null for any other start or an undeclared handler.
   */
  const dispatcherRule = (hops: Hop[], handler: string): string | null => {
    const start = hops[0]?.from;
    if (!start || start.name !== "GetResponse" || start.cls !== handler) return null;
    return declared.get(handler) ?? null;
  };
  const mcpFor = (handler: string, action: string): string[] =>
    (idx.mcp.get(`${handler}.${action}`) ?? []).filter((id) => allIds.has(id));

  const emit = (
    row: string,
    claim: string,
    f: CodeFile,
    line: number,
    symbol: string,
    mcp: string[],
    handler: { class: string; method: string } | null,
    enc: { class: string; member: string; visibility: string },
    extra: Record<string, unknown>,
    hops: Hop[],
    notes?: string,
    mechanism: string | null = null,
  ): void => {
    const text = f.lines[line - 1] ?? "";
    if (!text.includes(symbol)) {
      skipped.add(`${claim}: anchor line lacks the symbol`);
      return;
    }
    if ([f.path, ...hops.map((h) => h.from.file.path)].some((p) => dirty.has(p))) {
      skipped.add(`${claim}: a file on the chain differs from HEAD`);
      return;
    }
    const anchor = anchorOf(f, line, enc.class, enc.member);
    const id = pointerId(row, claim, anchor);
    if (seen.has(id)) return;
    seen.add(id);
    const more = mcp.length > 1 ? `${mcp.length - 1} more MCP action(s) send the same handler action` : "";
    const p: Record<string, unknown> = {
      id,
      row,
      kind: "repo",
      claim,
      build,
      file: f.path,
      line,
      commit,
      text_sha256: lineSha(text),
      symbol,
      mcp_action: mcp[0],
      ...(handler ? { handler } : {}),
      enclosing: enc,
      ...extra,
      chain: chainOf(hops, anchor),
      mechanism,
      confidence: "V",
      generator: gen,
      generated,
    };
    // One sentence (1.2): the parts are joined with semicolons.
    const n = [notes, more].filter((x) => x).join("; ");
    if (n) p.notes = `${n}.`;
    // A row pointer keeps its own file even when it names the rule its dispatcher belongs to; only
    // a `mech:` pointer is staged apart (see RepoResult.mech).
    const isMech = row.startsWith("mech:");
    (isMech ? mech : pointers).push(p);
    const key = isMech ? `mech ${claim}` : claim;
    const s = covered.get(key) ?? new Set<string>();
    s.add(row);
    covered.set(key, s);
  };

  // calls: open api rows called from the handlers.
  const callRows = new Set<string>();
  for (const m of model.methods) {
    if (m.file.origin !== "repo") continue;
    for (const c of m.calls) {
      if (c.status !== "ok" || !c.declClass || c.arity === undefined) continue;
      const row = `api:${c.declClass}.${c.name}/${c.arity}`;
      if (!open.has(row)) continue;
      callRows.add(row);
      const ch = findChain(model, m, c.tok, isEntry);
      if ("reason" in ch) {
        skipped.add(`calls (call sites): ${ch.reason}`);
        continue;
      }
      const act = actionOfChain(idx, ch.hops);
      if (typeof act === "string") {
        skipped.add(`calls (call sites): ${act}`);
        continue;
      }
      const mcp = mcpFor(act.handler, act.action);
      if (!mcp.length) {
        skipped.add("calls (call sites): no MCP action sends the handler action");
        continue;
      }
      const t = c.targets?.[0];
      const rule = dispatcherRule(ch.hops, act.handler);
      emit(
        row,
        "calls",
        m.file,
        m.file.toks[c.tok].line,
        c.name,
        mcp,
        { class: act.handler, method: ch.hops[0].to?.name ?? ch.hops[0].from.name },
        enclosingOf(m),
        { receiver_type: c.recvType?.name, callee: row },
        ch.hops,
        `Handler action ${act.handler}.${act.action}; callee ${t?.isNative ? "native (proto)" : "script"}, ${t?.visibility}`,
        rule,
      );
    }
  }

  // dispatches: handler-action rows.
  for (const [cls, h] of idx.handlers) {
    for (const a of h.actions) {
      const row = `mcp:handler-action/${cls}.${a.action}`;
      if (!open.has(row)) continue;
      if (a.synthetic) {
        skipped.add("dispatches: handler has no action string (no line names the action)");
        continue;
      }
      const f = model.files.find((x) => x.origin === "repo" && x.path === h.file);
      const tok = f?.byLine.get(a.line)?.find((i) => f.toks[i].k === "str" && f.toks[i].t === `"${a.action}"`);
      const m =
        f && tok !== undefined
          ? model.methods.find((x) => x.file === f && x.bodyOpen < tok && tok < x.bodyClose)
          : undefined;
      if (!f || tok === undefined || !m) {
        skipped.add("dispatches: branch line not found in a method body");
        continue;
      }
      const ch = findChain(model, m, tok, isEntry);
      if ("reason" in ch) {
        skipped.add(`dispatches: ${ch.reason}`);
        continue;
      }
      const mcp = mcpFor(cls, a.action);
      if (!mcp.length) {
        skipped.add("dispatches: no MCP action sends the handler action");
        continue;
      }
      emit(
        row,
        "dispatches",
        f,
        a.line,
        a.action,
        mcp,
        { class: cls, method: m.name },
        enclosingOf(m),
        {},
        ch.hops,
        undefined,
        dispatcherRule(ch.hops, cls),
      );
    }
  }

  // declares: this project's net handler rows.
  for (const [id] of open) {
    const cls = /^net:handler\/(\w+)$/.exec(id)?.[1];
    if (!cls) continue;
    const d = model.classes.get(cls)?.decls.find((x) => x.file.origin === "repo" && !x.modded);
    if (!d) continue;
    const h = idx.handlers.get(cls);
    const mcp = (h?.actions ?? []).flatMap((a) => mcpFor(cls, a.action)).sort();
    if (!mcp.length) {
      skipped.add("declares: no MCP action reaches the handler");
      continue;
    }
    emit(id, "declares", d.file, d.line, cls, [...new Set(mcp)], null, { class: cls, member: cls, visibility: "public" }, {}, []);
  }

  // Mechanism pointers. M-net-api-handler-1: each handler's GetResponse, the method the engine calls
  // with the request and that branches on req.action (one dispatcher per handler class; no line is
  // shared across them). The chain is the entry itself; the MCP action is the handler's first.
  for (const [cls, h] of idx.handlers) {
    const ms = model.classes.get(cls)?.methods.get("GetResponse") ?? [];
    const m = ms.find((x) => x.file.origin === "repo" && x.file.path === h.file && isEntry(x));
    if (!m) {
      skipped.add(`mech ${MECH_NET_API_HANDLER}: handler has no GetResponse body of its own`);
      continue;
    }
    const mcp = [...new Set(h.actions.flatMap((a) => mcpFor(cls, a.action)))].sort();
    if (!mcp.length) {
      skipped.add(`mech ${MECH_NET_API_HANDLER}: no MCP action reaches the handler`);
      continue;
    }
    const ch = findChain(model, m, m.bodyOpen, isEntry);
    if ("reason" in ch) {
      skipped.add(`mech ${MECH_NET_API_HANDLER}: ${ch.reason}`);
      continue;
    }
    const rule = declared.get(cls) ?? MECH_NET_API_HANDLER;
    emit(
      `mech:${rule}`,
      "dispatches",
      m.file,
      m.rec.line,
      "GetResponse",
      mcp,
      { class: cls, method: "GetResponse" },
      enclosingOf(m),
      {},
      ch.hops,
      `Dispatcher of ${h.actions.length} handler action(s) of ${cls}`,
      rule,
    );
  }
  // M-plugin-run-1: the one handler line that calls a plugin's Run (EMCP_WB_Plugin), with its chain.
  for (const m of model.methods) {
    if (m.file.origin !== "repo") continue;
    for (const c of m.calls) {
      if (c.status !== "ok" || c.name !== "Run" || c.arity !== 0 || !c.declClass || !model.isA(c.declClass, "WorkbenchPlugin"))
        continue;
      const ch = findChain(model, m, c.tok, isEntry);
      if ("reason" in ch) {
        skipped.add(`mech ${MECH_PLUGIN_RUN}: ${ch.reason}`);
        continue;
      }
      const act = actionOfChain(idx, ch.hops);
      if (typeof act === "string") {
        skipped.add(`mech ${MECH_PLUGIN_RUN}: ${act}`);
        continue;
      }
      const mcp = mcpFor(act.handler, act.action);
      if (!mcp.length) {
        skipped.add(`mech ${MECH_PLUGIN_RUN}: no MCP action sends the handler action`);
        continue;
      }
      const callee = `api:${c.declClass}.Run/0`;
      emit(
        `mech:${MECH_PLUGIN_RUN}`,
        "calls",
        m.file,
        m.file.toks[c.tok].line,
        "Run",
        mcp,
        { class: act.handler, method: ch.hops[0].to?.name ?? ch.hops[0].from.name },
        enclosingOf(m),
        { receiver_type: c.recvType?.name, callee },
        ch.hops,
        `Handler action ${act.handler}.${act.action}; the plugin class is the request's, resolved at run time`,
        MECH_PLUGIN_RUN,
      );
    }
  }
  // M-builtin-net-handler-1 has no line here: the NET key to class lookup is engine code, and the
  // TypeScript call site's guards are not named by this generator (see the header).
  skipped.add(`mech ${MECH_BUILTIN_NET_HANDLER}: dispatch is native (exe), no repo line`);

  // Counted, not generated (see the header).
  for (const [id, row] of open) {
    if (row.kind === "mcp-action") skipped.add("mcp-action rows: chain must start at the TypeScript call site (not built)");
    else if (row.dim === "net" && !/^net:handler\/EMCP_/.test(id) && row.kind !== "net-field")
      skipped.add("net rows: built-in handler dispatch from src/tools (not built)");
  }

  const kept = dropShared(pointers, skipped);
  pointers.length = 0;
  pointers.push(...kept);
  covered.clear();
  for (const p of [...pointers, ...mech]) {
    const key = String(p.row).startsWith("mech:") ? `mech ${String(p.claim)}` : String(p.claim);
    const set = covered.get(key) ?? new Set<string>();
    set.add(String(p.row));
    covered.set(key, set);
  }
  for (const row of callRows)
    if (!covered.get("calls")?.has(row)) skipped.add("calls (rows): called, but no call site has a pointer");
  const order = (a: Record<string, unknown>, b: Record<string, unknown>): number =>
    String(a.row) + a.claim + a.id < String(b.row) + b.claim + b.id ? -1 : 1;
  pointers.sort(order);
  mech.sort(order);
  return {
    pointers,
    mech,
    covered: Object.fromEntries([...covered].map(([k, v]) => [k, v.size])),
    skipped: skipped.toObject(),
  };
}

/**
 * Handler class -> the rule `mechanisms.json` declares for its dispatcher: a rule whose `what`
 * begins `<Class>.GetResponse dispatches`. Empty when the file is absent.
 */
export function declaredDispatchRules(file: string): Map<string, string> {
  const out = new Map<string, string>();
  if (!existsSync(file)) return out;
  const rules = JSON.parse(readFileSync(file, "utf8")) as unknown;
  if (!Array.isArray(rules)) return out;
  for (const r of rules as { id?: unknown; what?: unknown }[]) {
    const cls = typeof r?.what === "string" ? /^(\w+)\.GetResponse dispatches\b/.exec(r.what)?.[1] : undefined;
    if (cls && typeof r.id === "string") out.set(cls, r.id);
  }
  return out;
}

/** Writes the HEAD versions of `mod/`, `src/` and `contracts/` under a new temporary folder. */
export function exportHead(repo: string): string {
  const dir = mkdtempSync(join(tmpdir(), "gen-repo-head-"));
  const list = execFileSync("git", ["ls-tree", "-r", "-z", "HEAD", "--", "mod", "src", "contracts"], {
    cwd: repo,
    encoding: "utf8",
    maxBuffer: 1 << 28,
  })
    .split("\0")
    .filter((l) => l)
    .map((l) => {
      const [meta, path] = l.split("\t");
      const [, type, sha] = meta.split(" ");
      return { type, sha, path };
    })
    .filter((e) => e.type === "blob");
  const raw = execFileSync("git", ["cat-file", "--batch"], {
    cwd: repo,
    input: list.map((e) => e.sha).join("\n") + "\n",
    maxBuffer: 1 << 30,
  });
  let at = 0;
  for (const e of list) {
    const nl = raw.indexOf(10, at);
    const size = Number(raw.subarray(at, nl).toString("latin1").split(" ")[2]);
    const body = raw.subarray(nl + 1, nl + 1 + size);
    at = nl + 1 + size + 1;
    const target = join(dir, e.path);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, body);
  }
  return dir;
}

export async function main(argv: string[]): Promise<number> {
  const t0 = Date.now();
  const { values } = parseArgs({
    args: argv,
    options: {
      game: { type: "string" },
      data: { type: "string" },
      out: { type: "string" },
      "mech-out": { type: "string" },
      head: { type: "boolean" },
      json: { type: "boolean" },
    },
  });
  const paths = censusPaths(values.data ? resolve(values.data) : DEFAULT_CENSUS_ROOT);
  const repo = paths.repo;
  const { build, open } = loadOpen(paths);
  const allIds = new Set<string>();
  const allRows: Row[] = [];
  for (const f of allShardFiles(paths))
    for (const l of readFileSync(f, "utf8").split("\n"))
      if (l.trim()) {
        const r = JSON.parse(l) as Row;
        allIds.add(r.id);
        allRows.push(r);
      }
  const pak = await loadPakFiles(values.game ?? DEFAULT_GAME);
  // Sources: the working tree (a file that differs from HEAD gets no pointer), or HEAD itself.
  const src = values.head ? exportHead(repo) : repo;
  let res: RepoResult;
  let own: CodeFile[];
  const commit = gitHead(repo);
  try {
    own = loadRepoFiles(src);
    const model = new CodeModel([...pak, ...own]);
    // Handler actions and their branch lines from E11; which MCP action sends each from the ledger's links.
    const idx = { ...actionIndex(buildModel(readRepoSources(src))), mcp: ledgerActionLinks(allRows) };
    const gen: GeneratorInfo = { name: "repo", version: GENERATOR_VERSION, commit };
    const declared = declaredDispatchRules(join(paths.root, "mechanisms.json"));
    const dirty = values.head ? new Set<string>() : dirtyFiles(repo);
    res = generateRepo(model, idx, open, allIds, build, commit, dirty, gen, new Date().toISOString(), declared);
  } finally {
    if (src !== repo) rmSync(src, { recursive: true, force: true });
  }
  // Mechanism pointers of a declared rule go with the row pointers; the others only to --mech-out.
  const declaredIds = new Set(declaredDispatchRules(join(paths.root, "mechanisms.json")).values());
  const written = [...res.pointers, ...res.mech.filter((p) => declaredIds.has(String(p.mechanism)))].sort((a, b) =>
    String(a.row) + a.claim + a.id < String(b.row) + b.claim + b.id ? -1 : 1,
  );
  const staged = res.mech.filter((p) => !declaredIds.has(String(p.mechanism)));
  const out = values.out ? resolve(values.out) : join(paths.root, "pointers", "repo", `${build}.jsonl`);
  mkdirSync(dirname(out), { recursive: true });
  writeFileAtomic(out, pointersText(written));
  // Mechanism pointers only on request: the resolver refuses them until main declares their rules.
  const mechOut = values["mech-out"] ? resolve(values["mech-out"]) : null;
  if (mechOut) {
    mkdirSync(dirname(mechOut), { recursive: true });
    writeFileAtomic(mechOut, pointersText(staged));
  }
  const summary = {
    build,
    handler_files: own.length,
    open_rows: open.size,
    pointers: written.length,
    mech_pointers: { written: written.length - res.pointers.length, staged: staged.length },
    rows_covered: res.covered,
    skipped: res.skipped,
    ms: Date.now() - t0,
    out: relative(repo, out).replace(/\\/g, "/"),
    ...(mechOut ? { mech_out: relative(repo, mechOut).replace(/\\/g, "/") } : {}),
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
