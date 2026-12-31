import { describe, it, expect } from "vitest";
import { resolve } from "node:path";
import {
  handlerTrace,
  parseTraceEntry,
  withoutHandlerTrace,
} from "../../src/workbench/protocol.js";
import { CodeModel, lineSha, type Stmt } from "../../scripts/census/pointers/gen-script.js";
import { loadRepoFiles } from "../../scripts/census/pointers/gen-repo.js";

const REPO = resolve(import.meta.dirname, "../..");

describe("handler trace helpers", () => {
  it("parses entries and rejects other strings", () => {
    expect(parseTraceEntry("EMCP_WB_A.GetResponse#0a1b2c3d|then")).toEqual({
      member: "EMCP_WB_A.GetResponse",
      hash: "0a1b2c3d",
      side: "then",
    });
    expect(parseTraceEntry("EMCP_WB_A.GetResponse#0a1b2c3d|both")).toBeNull();
    expect(parseTraceEntry("GetResponse#0a1b2c3d|else")).toBeNull();
    expect(parseTraceEntry("EMCP_WB_A.GetResponse#0A1B2C3D|else")).toBeNull();
  });

  it("reads a trace only from an array of strings", () => {
    expect(handlerTrace({ trace: ["EMCP_WB_A.B#00000000|else", "junk"] })).toHaveLength(1);
    expect(handlerTrace({ trace: [] })).toEqual([]);
    expect(handlerTrace({ status: "ok" })).toBeNull();
    expect(handlerTrace({ trace: [1] })).toBeNull();
    expect(handlerTrace(undefined)).toBeNull();
  });

  it("strips the trace from EMCP handler answers only", () => {
    const answer = { status: "ok", trace: ["EMCP_WB_A.B#00000000|else"] };
    expect(withoutHandlerTrace("EMCP_WB_Ping", answer)).toEqual({ status: "ok" });
    expect(answer.trace).toHaveLength(1);
    expect(withoutHandlerTrace("BringModuleWindowToFront", answer)).toBe(answer);
    const notTrace = { status: "ok", trace: "a field of its own" };
    expect(withoutHandlerTrace("EMCP_WB_View", notTrace)).toBe(notTrace);
  });
});

/** True when the statement always leaves the list it sits in (gen-script.ts alwaysExits). */
function alwaysExits(s: Stmt): boolean {
  if (s.kind === "jump") return true;
  if (s.kind === "block") return s.kids.some(alwaysExits);
  if (s.kind === "if") return !!s.else && alwaysExits(s.then) && alwaysExits(s.else);
  return false;
}

describe("handler sources: trace marks", () => {
  const files = loadRepoFiles(REPO);
  const model = new CodeModel(files);

  it("every handler request and response class answers the trace", () => {
    const bad: string[] = [];
    for (const f of files) {
      for (const m of f.text.matchAll(/^class (EMCP_WB_\w+?(Request|Response)) : (\w+)/gm)) {
        const want = m[2] === "Request" ? "EMCP_WB_TracedRequest" : "EMCP_WB_TracedResponse";
        if (m[1] !== want && m[3] !== want) bad.push(`${f.path}: ${m[1]} : ${m[3]}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it("every Mark sits at the guard side it names, with that guard's line hash", () => {
    const placed = new Set<string>();
    const wrong: string[] = [];
    let marks = 0;
    for (const m of model.methods) {
      if (m.file.origin !== "repo" || m.bodyOpen < 0) continue;
      const f = m.file;
      const markOf = (s: Stmt | undefined): { tok: number; entry: string } | null => {
        if (!s || s.kind !== "simple") return null;
        if (f.toks[s.a].t !== "EMCP_WB_Trace" || f.toks[s.a + 2]?.t !== "Mark") return null;
        return { tok: s.a, entry: JSON.parse(f.toks[s.a + 4].t) as string };
      };
      const check = (guard: Stmt, side: string, s: Stmt | undefined) => {
        const mk = markOf(s);
        if (!mk) return;
        const want = `${m.cls}.${m.name}#${lineSha(f.lines[f.toks[guard.a].line - 1]).slice(0, 8)}|${side}`;
        if (mk.entry !== want)
          wrong.push(`${f.path}:${f.toks[mk.tok].line} ${mk.entry} != ${want}`);
        placed.add(`${f.path}:${mk.tok}`);
      };
      const first = (s: Stmt) => (s.kind === "block" ? s.kids[0] : undefined);
      const visitList = (list: Stmt[]) =>
        list.forEach((s, i) => {
          if (s.kind === "if" && !s.else && alwaysExits(s.then)) check(s, "else", list[i + 1]);
          visit(s);
        });
      const visit = (s: Stmt): void => {
        if (s.kind === "block") visitList(s.kids);
        else if (s.kind === "if") {
          check(s, "then", first(s.then));
          if (s.else) check(s, "else", first(s.else));
          visit(s.then);
          if (s.else) visit(s.else);
        } else if (s.kind === "loop") {
          check(s, "then", first(s.body));
          visit(s.body);
        } else if (s.kind === "switch") for (const c of s.cases) visitList(c.kids);
      };
      visitList(model.tree(m));
      for (let i = m.bodyOpen; i < m.bodyClose; i++)
        if (f.toks[i].t === "EMCP_WB_Trace" && f.toks[i + 2]?.t === "Mark") {
          marks++;
          if (!placed.has(`${f.path}:${i}`))
            wrong.push(`${f.path}:${f.toks[i].line} a Mark at no guard side`);
        }
    }
    expect(wrong).toEqual([]);
    expect(marks).toBeGreaterThan(600);
  });
});
