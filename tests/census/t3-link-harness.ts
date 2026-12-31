/**
 * Shared plumbing of the T3 link contract tests (filetype-link, bi-link, selfrun-cli-link,
 * api-pointer-link). Not a test file. It registers every tool under ENFUSION_TOOLSET=all the way
 * tool-link.contract.test.ts does, and reads source files with comments dropped.
 */
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { vi } from "vitest";
import { loadConfig } from "../../src/config.js";
import { registerTools } from "../../src/server.js";

export type Schema = { safeParse: (v: unknown) => { success: boolean } };
export type ToolDef = { inputSchema?: unknown };

export const ROOT = join(__dirname, "..", "..");

const code = new Map<string, string>();
/** The file's text with block and line comments dropped (.c and .ts), whitespace collapsed. */
export function codeOf(file: string): string {
  let t = code.get(file);
  if (t === undefined) {
    t = readFileSync(join(ROOT, file), "utf8");
    if (/\.(c|ts)$/.test(file))
      t = t.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`])\/\/.*$/gm, "$1");
    t = t.replace(/\s+/g, " ");
    code.set(file, t);
  }
  return t;
}

/** A snippet of code as it reads in codeOf (whitespace collapsed). */
export const norm = (s: string): string => s.replace(/\s+/g, " ").trim();

const esc = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
/** The token as the tool-link test reads it: a quoted extension, a quoted switch, a bare word. */
export function tokenRe(census: string, token: string): RegExp {
  if (token.endsWith("(")) return new RegExp(`\\b${esc(token.slice(0, -1))}\\s*\\(`);
  if (token.startsWith("-")) return new RegExp(`["'\`]${esc(token)}["'\`=\\s]`, "i");
  if (/^(net|plugin):/.test(census.replace(/^census:/, "")))
    return new RegExp(`\\b${esc(token)}\\b`);
  return new RegExp(`["'\`]${esc(token)}(\\.\\.\\.)?["'\`]`);
}

/** Registers every tool and returns the definitions by name. Call from beforeAll. */
export function registerAll(): { defs: Map<string, ToolDef>; cleanup: () => void } {
  const defs = new Map<string, ToolDef>();
  const tmp = mkdtempSync(join(tmpdir(), "emcp-t3link-"));
  vi.stubEnv("ENFUSION_TOOLSET", "all");
  vi.stubEnv("ENFUSION_TOOLS", "");
  const fake = {
    registerTool: (n: string, d: ToolDef) => void defs.set(n, d),
    registerPrompt: () => undefined,
    registerResource: () => undefined,
  };
  const spy = vi.spyOn(console, "error").mockImplementation(() => undefined);
  const em = process as unknown as NodeJS.EventEmitter;
  const events = ["exit", "SIGINT", "SIGTERM"];
  const before = new Map(events.map((ev) => [ev, em.listeners(ev)]));
  try {
    registerTools(fake as never, {
      ...loadConfig(),
      projectPath: join(tmp, "none-project"),
      corePath: join(tmp, "none-core"),
      workshopPath: undefined,
      projectIndexPath: join(tmp, "index.db"),
    });
  } finally {
    spy.mockRestore();
    for (const ev of events)
      for (const l of em.listeners(ev))
        if (!before.get(ev)!.includes(l)) em.off(ev, l as (...a: unknown[]) => void);
    vi.unstubAllEnvs();
  }
  return {
    defs,
    cleanup: () => {
      try {
        rmSync(tmp, { recursive: true, force: true });
      } catch {
        /* an open sqlite handle can pin the file on Windows */
      }
    },
  };
}

/** The tool's request parameters by name. */
export function shapeOf(def: ToolDef): Record<string, Schema> {
  const raw = def.inputSchema as { shape?: unknown } & Record<string, Schema>;
  // A z.object carries its parameters in .shape; a raw shape with a parameter named shape
  // (wb_generator) holds a schema there, and a schema has safeParse.
  const inner = raw?.shape as Record<string, Schema> | undefined;
  const isSchema = typeof (inner as unknown as Schema | undefined)?.safeParse === "function";
  return (inner && !isSchema ? inner : (raw ?? {})) as Record<string, Schema>;
}

/** The parameter that selects the action, when the tool has one. */
export function selectorOf(shape: Record<string, Schema>): string | undefined {
  return ["action", "verb", "scope"].find((p) => shape[p] !== undefined);
}
