import { afterEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { createServer, type Server, type Socket } from "node:net";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { pathToFileURL } from "node:url";
import { REPO_ROOT } from "../../scripts/live/paths.js";
import {
  FORBIDDEN_METHODS,
  FrameReader,
  IN_MEMORY_ONLY_METHODS,
  NAV_POSITIONS,
  NAV_TEXT,
  NAV_TEXT_CHANGED,
  changeEffect,
  closeEffect,
  frame,
  inMemoryRefusal,
  lspOptionsRefusal,
  messagePlan,
  navUri,
  positionOf,
  pullDiagnosticCount,
  runLspPlan,
  shapeOf,
  type LspOptions,
} from "../../scripts/live/lsp-probe.js";

type Msg = Record<string, unknown>;

/** A mock LSP server: records every message per connection and answers by a handler. */
function mockServer(answer: (m: Msg, sock: Socket) => Msg | null): Promise<{
  server: Server;
  port: number;
  seen: Msg[][];
}> {
  const seen: Msg[][] = [];
  const server = createServer((sock) => {
    const mine: Msg[] = [];
    seen.push(mine);
    const r = new FrameReader();
    sock.on("data", (d: Buffer) => {
      for (const m of r.push(d) as Msg[]) {
        mine.push(m);
        const a = answer(m, sock);
        if (a) sock.write(frame(a));
      }
    });
    sock.on("error", () => {});
  });
  return new Promise((res) =>
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      res({ server, port: typeof addr === "object" && addr ? addr.port : 0, seen });
    }),
  );
}

let open: Server | null = null;
afterEach(() => {
  open?.close();
  open = null;
});

const SANDBOX = join(tmpdir(), "emcp-lsp-none", "EMCP2_sandbox");
const base = (port: number, o: Partial<LspOptions> = {}): LspOptions => ({
  port,
  netPort: 5775,
  plan: "session",
  sandboxDir: SANDBOX,
  timeoutMs: 2_000,
  waitScale: 0.01,
  ...o,
});

describe("framing", () => {
  it("frames and decodes split and joined chunks", () => {
    const a = frame({ id: 1, x: "é" });
    const b = frame({ id: 2 });
    const r = new FrameReader();
    const all = Buffer.concat([a, b]);
    expect(r.push(all.subarray(0, 5))).toEqual([]);
    expect(r.push(all.subarray(5))).toEqual([{ id: 1, x: "é" }, { id: 2 }]);
  });

  it("shapes keep keys and lengths, never strings", () => {
    expect(shapeOf({ contents: { value: "secret text" }, items: [1, 2] })).toEqual({
      contents: { keys: ["value"] },
      items: { array: 2 },
    });
    expect(JSON.stringify(shapeOf({ a: "secret text" }))).not.toContain("secret");
  });
});

describe("refusals", () => {
  it("refuses another host, port = net port, and a bad plan", () => {
    expect(lspOptionsRefusal(base(5776, { host: "10.0.0.1" }))).toMatch(/127\.0\.0\.1 only/);
    expect(lspOptionsRefusal(base(5775))).toMatch(/one NET call/);
    expect(lspOptionsRefusal(base(5776, { plan: "x" as "session" }))).toMatch(/--plan/);
    expect(lspOptionsRefusal(base(5776))).toBeNull();
  });

  it("F-H1: --hover-uri only inside the 2.0 sandbox", () => {
    const inside = pathToFileURL(join(SANDBOX, "Scripts", "Game", "x.c")).href;
    const outside = pathToFileURL(join(tmpdir(), "elsewhere.c")).href;
    const escape = pathToFileURL(join(SANDBOX, "..", "other", "x.c")).href;
    expect(lspOptionsRefusal(base(5776, { hoverUri: inside }))).toBeNull();
    expect(lspOptionsRefusal(base(5776, { hoverUri: outside }))).toMatch(
      /not inside the 2.0 sandbox/,
    );
    expect(lspOptionsRefusal(base(5776, { hoverUri: escape }))).toMatch(
      /not inside the 2.0 sandbox/,
    );
    expect(lspOptionsRefusal(base(5776, { hoverUri: "http://x/y.c" }))).toMatch(/file:\/\/\//);
  });

  it("the dry-run plan lists the session in order", () => {
    expect(messagePlan("session").map((s) => s.split(" ")[1])).toEqual([
      "initialize",
      "initialized",
      "textDocument/didOpen",
      "textDocument/diagnostic",
      "textDocument/hover",
      "textDocument/completion",
      "socket",
    ]);
  });
});

describe("extended plan: builder and parsing", () => {
  it("lists the extended plan in order and accepts it; --hover-uri is session only", () => {
    expect(messagePlan("extended").map((s) => s.split(" ")[1])).toEqual([
      "initialize",
      "initialized",
      "textDocument/didOpen",
      "textDocument/diagnostic",
      "textDocument/signatureHelp",
      "textDocument/definition",
      "textDocument/typeDefinition",
      "textDocument/implementation",
      "textDocument/didChange",
      "textDocument/diagnostic",
      "textDocument/hover",
      "textDocument/didClose",
      "textDocument/hover",
      "socket",
    ]);
    expect(lspOptionsRefusal(base(5776, { plan: "extended" }))).toBeNull();
    const inside = pathToFileURL(join(SANDBOX, "Scripts", "x.c")).href;
    expect(lspOptionsRefusal(base(5776, { plan: "extended", hoverUri: inside }))).toMatch(
      /session plan only/,
    );
  });

  it("positions point at the intended tokens of NAV_TEXT", () => {
    const at = (p: { line: number; character: number }, len: number) =>
      NAV_TEXT.split("\n")[p.line].slice(p.character, p.character + len);
    expect(at(NAV_POSITIONS.signatureHelp, 3)).toBe("2.0");
    expect(at(NAV_POSITIONS.definition, 5)).toBe("allee");
    expect(at(NAV_POSITIONS.typeDefinition, 4)).toBe("ther");
    expect(NAV_POSITIONS.implementation.line).toBe(2);
    // The close control is computed on the version 2 text, not NAV_TEXT.
    const p = NAV_POSITIONS.closeControl;
    expect(NAV_TEXT_CHANGED.split("\n")[p.line].slice(p.character, p.character + 5)).toBe("allee");
    expect(() => positionOf(NAV_TEXT, 0, "absent")).toThrow(/not on line 0/);
    expect(NAV_TEXT_CHANGED).not.toContain("EMCP2_UndeclaredType");
    expect(NAV_TEXT_CHANGED.split("\n").length).toBe(NAV_TEXT.split("\n").length);
  });

  it("parses pull counts and judges change and close", () => {
    expect(pullDiagnosticCount({ result: { kind: "full", items: [1, 2] } })).toBe(2);
    expect(pullDiagnosticCount({ result: [1] })).toBe(1);
    expect(pullDiagnosticCount({ error: { code: -32601 } })).toBeNull();
    expect(pullDiagnosticCount(null)).toBeNull();
    expect(pullDiagnosticCount({ result: { kind: "unchanged" } })).toBeNull();
    expect(changeEffect(1, 0)).toBe("changed");
    expect(changeEffect(1, 1)).toBe("unchanged");
    expect(changeEffect(null, 0)).toBe("unknown");
    const ok = { result: { contents: "x" } };
    expect(closeEffect(ok, null)).toEqual({
      control: "non-null",
      answered: false,
      effect: "unknown",
    });
    expect(closeEffect(ok, { error: { code: -32602, message: "x" } })).toEqual({
      control: "non-null",
      answered: true,
      errorCode: -32602,
      effect: "closed",
    });
    expect(closeEffect(ok, { result: null })).toEqual({
      control: "non-null",
      answered: true,
      resultNull: true,
      effect: "closed",
    });
    expect(closeEffect(ok, ok).effect).toBe("still-open");
    // A control that never answered non-null proves nothing about the close.
    expect(closeEffect({ result: null }, { result: null })).toEqual({
      control: "null",
      answered: true,
      resultNull: true,
      effect: "unknown",
    });
    expect(closeEffect(null, { error: { code: -32602 } }).effect).toBe("unknown");
    expect(closeEffect({ error: { code: 1 } }, { result: null }).control).toBe("error");
  });

  it("inMemoryRefusal: didChange/didClose only for an opened URI; Q8 methods always refused", () => {
    const open = new Set(["file:///a.c"]);
    const td = (uri: string) => ({ textDocument: { uri } });
    expect(inMemoryRefusal("textDocument/didChange", td("file:///a.c"), open)).toBeNull();
    expect(inMemoryRefusal("textDocument/didClose", td("file:///a.c"), open)).toBeNull();
    expect(inMemoryRefusal("textDocument/didChange", td("file:///b.c"), open)).toMatch(
      /opened in memory/,
    );
    expect(inMemoryRefusal("textDocument/didClose", {}, open)).toMatch(/opened in memory/);
    expect(inMemoryRefusal("textDocument/didSave", td("file:///a.c"), open)).toMatch(/never sent/);
    expect(inMemoryRefusal("exit", null, open)).toMatch(/never sent/);
    expect(inMemoryRefusal("textDocument/hover", td("file:///b.c"), open)).toBeNull();
  });
});

describe("runLspPlan against a mock server", () => {
  /**
   * A fake server that tracks the open document: diagnostics count the planted type in the
   * current text; a hover on a closed URI errors.
   */
  function statefulAnswer(mode: "pull" | "push") {
    const docs = new Map<string, string>();
    const count = (uri: string) => ((docs.get(uri) ?? "").includes("EMCP2_Undeclared") ? 1 : 0);
    const publish = (sock: Socket, uri: string) =>
      sock.write(
        frame({
          jsonrpc: "2.0",
          method: "textDocument/publishDiagnostics",
          params: {
            uri,
            diagnostics: Array.from({ length: count(uri) }, () => ({ message: "secret" })),
          },
        }),
      );
    return (msg: Msg, sock: Socket): Msg | null => {
      const p = (msg.params ?? {}) as {
        textDocument?: { uri: string; text?: string };
        contentChanges?: Array<{ text: string }>;
      };
      const uri = p.textDocument?.uri ?? "";
      switch (msg.method) {
        case "textDocument/didOpen":
          docs.set(uri, p.textDocument!.text!);
          if (mode === "push") publish(sock, uri);
          return null;
        case "textDocument/didChange":
          docs.set(uri, p.contentChanges![0].text);
          if (mode === "push") publish(sock, uri);
          return null;
        case "textDocument/didClose":
          docs.delete(uri);
          return null;
        case "textDocument/diagnostic":
          return mode === "pull"
            ? {
                jsonrpc: "2.0",
                id: msg.id,
                result: { kind: "full", items: Array.from({ length: count(uri) }, () => ({})) },
              }
            : { jsonrpc: "2.0", id: msg.id, error: { code: -32601, message: "no" } };
        case "textDocument/hover":
          return docs.has(uri)
            ? { jsonrpc: "2.0", id: msg.id, result: { contents: "server says secret" } }
            : { jsonrpc: "2.0", id: msg.id, error: { code: -32602, message: "not open" } };
        default:
          return msg.id !== undefined
            ? { jsonrpc: "2.0", id: msg.id, result: { capabilities: {}, label: "secret" } }
            : null;
      }
    };
  }

  it("extended (pull): sends the plan in order and proves change and close", async () => {
    const m = await mockServer(statefulAnswer("pull"));
    open = m.server;
    const rep = await runLspPlan(base(m.port, { plan: "extended" }));
    expect(rep.result).toBe("ok");
    expect(rep.diagnostics).toBe("pull");
    expect(m.seen[0].map((x) => x.method)).toEqual([
      "initialize",
      "initialized",
      "textDocument/didOpen",
      "textDocument/diagnostic",
      "textDocument/signatureHelp",
      "textDocument/definition",
      "textDocument/typeDefinition",
      "textDocument/implementation",
      "textDocument/didChange",
      "textDocument/diagnostic",
      "textDocument/hover",
      "textDocument/didClose",
      "textDocument/hover",
    ]);
    const uri = navUri(SANDBOX);
    for (const x of m.seen[0].slice(2)) {
      expect((x.params as { textDocument: { uri: string } }).textDocument.uri).toBe(uri);
    }
    const sig = m.seen[0].find((x) => x.method === "textDocument/signatureHelp")!;
    expect((sig.params as { position: unknown }).position).toEqual(NAV_POSITIONS.signatureHelp);
    const change = m.seen[0].find((x) => x.method === "textDocument/didChange")!;
    expect(change.params).toEqual({
      textDocument: { uri, version: 2 },
      contentChanges: [{ text: NAV_TEXT_CHANGED }],
    });
    const hovers = m.seen[0].filter((x) => x.method === "textDocument/hover");
    for (const h of hovers) {
      expect((h.params as { position: unknown }).position).toEqual(NAV_POSITIONS.closeControl);
    }
    expect(rep.followUps).toEqual({
      change: { via: "pull", before: 1, after: 0, effect: "changed" },
      close: { control: "non-null", answered: true, errorCode: -32602, effect: "closed" },
    });
    expect(JSON.stringify(rep)).not.toContain("secret");
    expect(JSON.stringify(rep)).not.toContain("EMCP2_UndeclaredType");
    for (const x of m.seen[0]) expect(FORBIDDEN_METHODS.has(String(x.method))).toBe(false);
  });

  it("extended (push): falls back to publishDiagnostics for both counts", async () => {
    const m = await mockServer(statefulAnswer("push"));
    open = m.server;
    const rep = await runLspPlan(base(m.port, { plan: "extended" }));
    expect(rep.diagnostics).toBe("push");
    expect(rep.followUps?.change).toEqual({ via: "push", before: 1, after: 0, effect: "changed" });
    expect(rep.followUps?.close.effect).toBe("closed");
    // Pull is not retried after the server refused it once.
    expect(m.seen[0].filter((x) => x.method === "textDocument/diagnostic").length).toBe(1);
  });

  it("extended: a server that ignores didChange and didClose is unchanged and still-open", async () => {
    const m = await mockServer((msg) => {
      if (msg.id === undefined) return null;
      if (msg.method === "textDocument/diagnostic")
        return { jsonrpc: "2.0", id: msg.id, result: { kind: "full", items: [{}] } };
      return { jsonrpc: "2.0", id: msg.id, result: { contents: "x" } };
    });
    open = m.server;
    const rep = await runLspPlan(base(m.port, { plan: "extended" }));
    expect(rep.followUps?.change.effect).toBe("unchanged");
    expect(rep.followUps?.close).toEqual({
      control: "non-null",
      answered: true,
      resultNull: false,
      effect: "still-open",
    });
  });

  it("extended: a server that stays open and answers hover null is never reported closed", async () => {
    const opened = new Set<string>();
    const m = await mockServer((msg) => {
      const uri = (msg.params as { textDocument?: { uri: string } } | undefined)?.textDocument?.uri;
      // Ignores didClose: the document stays open throughout.
      if (msg.method === "textDocument/didOpen" && uri) opened.add(uri);
      if (msg.id === undefined) return null;
      if (msg.method === "textDocument/diagnostic")
        return { jsonrpc: "2.0", id: msg.id, result: { kind: "full", items: [{}] } };
      if (msg.method === "textDocument/hover") return { jsonrpc: "2.0", id: msg.id, result: null };
      return { jsonrpc: "2.0", id: msg.id, result: { contents: "x" } };
    });
    open = m.server;
    const rep = await runLspPlan(base(m.port, { plan: "extended" }));
    expect(opened.size).toBe(1);
    expect(rep.followUps?.close).toEqual({
      control: "null",
      answered: true,
      resultNull: true,
      effect: "unknown",
    });
    expect(rep.followUps?.close.effect).not.toBe("closed");
  });

  it("session: sends the plan in order, never a forbidden method, echoes no text", async () => {
    const m = await mockServer((msg) =>
      msg.id !== undefined
        ? {
            jsonrpc: "2.0",
            id: msg.id,
            result:
              msg.method === "initialize"
                ? { capabilities: { hoverProvider: true } }
                : { items: [{ label: "server says secret" }] },
          }
        : null,
    );
    open = m.server;
    const rep = await runLspPlan(base(m.port));
    expect(rep.result).toBe("ok");
    expect(rep.diagnostics).toBe("pull");
    const methods = m.seen[0].map((x) => x.method);
    expect(methods).toEqual([
      "initialize",
      "initialized",
      "textDocument/didOpen",
      "textDocument/diagnostic",
      "textDocument/hover",
      "textDocument/completion",
    ]);
    for (const x of m.seen[0]) expect(FORBIDDEN_METHODS.has(String(x.method))).toBe(false);
    expect(JSON.stringify(rep)).not.toContain("secret");
    expect(JSON.stringify(rep)).not.toContain("EMCP2_UndeclaredType");
    expect(rep.messages.find((x) => x.method === "initialize")!.shape).toEqual({
      capabilities: { keys: ["hoverProvider"] },
    });
  });

  it("falls back to publishDiagnostics when the pull request errors", async () => {
    const m = await mockServer((msg, sock) => {
      if (msg.method === "textDocument/diagnostic") {
        sock.write(
          frame({ jsonrpc: "2.0", method: "textDocument/publishDiagnostics", params: {} }),
        );
        return { jsonrpc: "2.0", id: msg.id, error: { code: -32601, message: "no" } };
      }
      return msg.id !== undefined ? { jsonrpc: "2.0", id: msg.id, result: {} } : null;
    });
    open = m.server;
    const rep = await runLspPlan(base(m.port));
    expect(rep.diagnostics).toBe("push");
    expect(rep.messages.find((x) => x.method === "textDocument/diagnostic")!.error).toEqual({
      code: -32601,
    });
  });

  it("no answer to initialize is result no-answer, not a throw", async () => {
    const m = await mockServer(() => null);
    open = m.server;
    const rep = await runLspPlan(base(m.port, { timeoutMs: 200 }));
    expect(rep.result).toBe("no-answer");
    expect(m.seen[0].map((x) => x.method)).toEqual(["initialize"]);
  });

  it("second-client: two sockets, one initialize each, nothing else", async () => {
    const m = await mockServer((msg) =>
      msg.id !== undefined ? { jsonrpc: "2.0", id: msg.id, result: { capabilities: {} } } : null,
    );
    open = m.server;
    const rep = await runLspPlan(base(m.port, { plan: "second-client" }));
    expect(rep.result).toBe("ok");
    expect(m.seen.length).toBe(2);
    expect(m.seen.map((s) => s.map((x) => x.method))).toEqual([["initialize"], ["initialize"]]);
  });

  it("a closed port is connect-failed", async () => {
    const m = await mockServer(() => null);
    const port = m.port;
    await new Promise((r) => m.server.close(r));
    const rep = await runLspPlan(base(port));
    expect(rep.result).toBe("connect-failed");
  });
});

describe("lsp-probe.ts source scan", () => {
  const src = readFileSync(join(REPO_ROOT, "scripts", "live", "lsp-probe.ts"), "utf-8");
  const code = src
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/.*$/gm, "")
    .replace(/FORBIDDEN_METHODS[^;]*;/, "");
  it("never names didSave, shutdown or exit as a sent method", () => {
    for (const m of ["didSave", '"shutdown"', '"exit"']) expect(code).not.toContain(m);
  });
  it("didChange and didClose stay gated to in-memory URIs and never sit in FORBIDDEN_METHODS", () => {
    expect(FORBIDDEN_METHODS.has("textDocument/didChange")).toBe(false);
    expect([...IN_MEMORY_ONLY_METHODS].sort()).toEqual([
      "textDocument/didChange",
      "textDocument/didClose",
    ]);
    // The client's write path goes through the guard.
    expect(code).toMatch(/inMemoryRefusal\(method, msg\.params, this\.openUris\)/);
  });
  it("its only file write is the --out JSON", () => {
    const writes =
      code.match(
        /\b(writeFileSync|appendFileSync|createWriteStream|writeFile|mkdirSync|unlinkSync|rmSync|renameSync)\s*\(/g,
      ) ?? [];
    expect(writes).toEqual(["writeFileSync("]);
    expect(code).toMatch(/writeFileSync\(out,/);
  });
});
