/**
 * PLAN section 11, criterion 9: "tools/list parity proven at the registration switch".
 *
 * The registration switch is the gate in registerTools (src/server.ts) that reads
 * ENFUSION_TOOLSET / ENFUSION_TOOLS and registers a tool or skips it (src/manifest/tiers.ts).
 * DEC-048 deferred the declarative-manifest golden snapshot, so no pre-switch tools/list was ever
 * recorded. This test records one: tests/manifest/tools-list.golden.json holds, per tool, the
 * sha256 of the canonical JSON of the whole listed tool, of its inputSchema and of its description,
 * taken from a real MCP client calling tools/list over an in-memory transport against the server
 * with ENFUSION_TOOLSET=all (the unfiltered registration). Every other toolset is then proven
 * against that reference: core and extended must be exactly the tier-filtered subsets of the full
 * list, entry for entry. The names are also cross-checked against the E11 census inventory, an
 * independent source, so a regenerated golden cannot silently drop a tool.
 *
 * Regenerate after an intended change to a tool name, description or schema:
 *   UPDATE_TOOLS_GOLDEN=1 npx vitest run tests/manifest/tools-list-parity.test.ts --pool=forks --poolOptions.forks.singleFork
 * then re-run gen-tool-docs.
 */
import { createHash } from "node:crypto";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { loadConfig, type Config } from "../../src/config.js";
import { registerTools } from "../../src/server.js";
import { ALIAS_TOOLS, CORE_TOOLS, tierOf } from "../../src/manifest/tiers.js";

const GOLDEN = "tests/manifest/tools-list.golden.json";

interface Listed {
  name: string;
  description?: string;
  inputSchema?: unknown;
  [k: string]: unknown;
}
interface GoldenEntry {
  tool: string;
  schema: string;
  description: string;
  full: string;
}
interface Golden {
  note: string;
  count: number;
  tools: GoldenEntry[];
}

/** JSON with object keys sorted, so key order never counts as a change. */
function canon(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canon).join(",")}]`;
  if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    return `{${Object.keys(o)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${canon(o[k])}`)
      .join(",")}}`;
  }
  return JSON.stringify(v);
}
const sha = (s: string) => createHash("sha256").update(s).digest("hex").slice(0, 16);
const entry = (t: Listed): GoldenEntry => ({
  tool: t.name,
  schema: sha(canon(t.inputSchema ?? null)),
  description: sha(t.description ?? ""),
  full: sha(canon(t)),
});

let tmp: string;
let config: Config;

/** Runs registerTools on a real McpServer under the env given and lists tools through a client. */
async function listTools(env: Record<string, string>): Promise<Listed[]> {
  vi.stubEnv("ENFUSION_TOOLSET", "");
  vi.stubEnv("ENFUSION_TOOLS", "");
  for (const [k, v] of Object.entries(env)) vi.stubEnv(k, v);
  const spy = vi.spyOn(console, "error").mockImplementation(() => {});
  const em = process as unknown as NodeJS.EventEmitter;
  const events = ["exit", "SIGINT", "SIGTERM"];
  const before = new Map(events.map((ev) => [ev, em.listeners(ev)]));
  const server = new McpServer({ name: "parity", version: "0.0.0" });
  const client = new Client({ name: "parity-client", version: "0.0.0" });
  try {
    registerTools(server, { ...config, projectIndexPath: join(tmp, `i${Date.now()}.db`) });
    const [a, b] = InMemoryTransport.createLinkedPair();
    await Promise.all([server.connect(a), client.connect(b)]);
    const out: Listed[] = [];
    let cursor: string | undefined;
    do {
      const r = await client.listTools(cursor ? { cursor } : undefined);
      out.push(...(r.tools as Listed[]));
      cursor = r.nextCursor;
    } while (cursor);
    return out.sort((x, y) => (x.name < y.name ? -1 : 1));
  } finally {
    await client.close().catch(() => {});
    await server.close().catch(() => {});
    spy.mockRestore();
    for (const ev of events) {
      for (const l of em.listeners(ev)) {
        if (!before.get(ev)!.includes(l)) em.off(ev, l as (...a: unknown[]) => void);
      }
    }
    vi.unstubAllEnvs();
  }
}

function e11Names(): string[] {
  const { tag } = JSON.parse(readFileSync("data/census/current-build.json", "utf8")) as {
    tag: string;
  };
  const text = readFileSync(`data/census/observations/E11/${tag}.jsonl`, "utf8");
  const names = text
    .split("\n")
    .filter(Boolean)
    .map((l) => JSON.parse(l) as { kind?: string; key?: { tool?: string } })
    .filter((r) => r.kind === "mcp-tool")
    .map((r) => r.key!.tool!);
  return [...new Set(names)].sort();
}

let full: Listed[];

beforeAll(async () => {
  tmp = mkdtempSync(join(tmpdir(), "emcp-parity-"));
  config = {
    ...loadConfig(),
    projectPath: join(tmp, "none-project"),
    corePath: join(tmp, "none-core"),
    workshopPath: undefined,
  };
  full = await listTools({ ENFUSION_TOOLSET: "all" });
  if (process.env.UPDATE_TOOLS_GOLDEN === "1") {
    const g: Golden = {
      note: "Recorded tools/list under ENFUSION_TOOLSET=all (sha256 prefixes of canonical JSON). Regenerate with UPDATE_TOOLS_GOLDEN=1; see tests/manifest/tools-list-parity.test.ts.",
      count: full.length,
      tools: full.map(entry),
    };
    writeFileSync(GOLDEN, JSON.stringify(g, null, 1) + "\n");
  }
}, 120_000);

afterAll(() => {
  try {
    rmSync(tmp, { recursive: true, force: true });
  } catch {
    /* an open sqlite handle can pin the file on Windows */
  }
});

describe("tools/list parity at the registration switch", () => {
  const golden = (): Golden => JSON.parse(readFileSync(GOLDEN, "utf8")) as Golden;

  it("serves exactly the recorded tool names under all", () => {
    expect(full.map((t) => t.name)).toEqual(golden().tools.map((t) => t.tool));
    expect(full.length).toBe(golden().count);
  });

  it("serves the recorded input schema and description of every tool under all", () => {
    const rec = new Map(golden().tools.map((g) => [g.tool, g]));
    const schemaChanged: string[] = [];
    const descChanged: string[] = [];
    const otherChanged: string[] = [];
    for (const t of full) {
      const g = rec.get(t.name);
      if (!g) continue; // reported by the names test
      const e = entry(t);
      if (e.schema !== g.schema) schemaChanged.push(t.name);
      else if (e.description !== g.description) descChanged.push(t.name);
      else if (e.full !== g.full) otherChanged.push(t.name);
    }
    expect({ schemaChanged, descChanged, otherChanged }).toEqual({
      schemaChanged: [],
      descChanged: [],
      otherChanged: [],
    });
  });

  it("agrees with the E11 census inventory on the set of tool names (independent source)", () => {
    expect(full.map((t) => t.name)).toEqual(e11Names());
  });

  it("core serves the tier-filtered subset of the recorded list, entry for entry", async () => {
    const core = await listTools({});
    const want = full.filter((t) => (CORE_TOOLS as readonly string[]).includes(t.name));
    expect(core.map((t) => t.name)).toEqual(want.map((t) => t.name));
    expect(core.map(entry)).toEqual(want.map(entry));
    expect(core.some((t) => tierOf(t.name) !== "core")).toBe(false);
  });

  it("extended serves everything except the aliases, entry for entry", async () => {
    const ext = await listTools({ ENFUSION_TOOLSET: "extended" });
    const want = full.filter((t) => !(ALIAS_TOOLS as readonly string[]).includes(t.name));
    expect(ext.map((t) => t.name)).toEqual(want.map((t) => t.name));
    expect(ext.map(entry)).toEqual(want.map(entry));
  });

  it("detects a dropped, renamed or reshaped tool (the comparison is not vacuous)", () => {
    const g = golden();
    const rec = new Map(g.tools.map((x) => [x.tool, x]));
    const victim = full.find((t) => t.inputSchema)!;
    const reshaped = {
      ...victim,
      inputSchema: { ...(victim.inputSchema as object), properties: { extra: { type: "string" } } },
    };
    expect(entry(reshaped).schema).not.toBe(rec.get(victim.name)!.schema);
    const renamed = full.map((t) => (t === victim ? { ...t, name: `${t.name}_x` } : t));
    expect(renamed.map((t) => t.name)).not.toEqual(g.tools.map((t) => t.tool));
    expect(full.slice(1).map((t) => t.name)).not.toEqual(g.tools.map((t) => t.tool));
  });
});
