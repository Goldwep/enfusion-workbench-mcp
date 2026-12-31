/**
 * Declares the mechanism rules of `data/census/mechanisms.json` from the proposals in
 * `data/census/pointers/mechanisms.json` (PROOF-RULES.md 3.2, DEC-124 item 24): one rule per
 * dispatcher function. A proposal's basis pointers are grouped by the function their chain starts
 * in; a proposal whose basis leaves one function keeps its id and `what`, one whose basis leaves
 * several handlers' GetResponse is split into `M-net-api-<handler>-1` per handler. Each rule rests
 * on its basis pointers (`anchors` empty), its cap is the open member rows the selector matches
 * through that dispatcher, and with `skip_mutating` the members not of risk `safe` go into
 * `per_row_excluded`. The proposal-only fields (`status`, `path`, `skip_mutating`, `owed`) are
 * dropped. Static, offline; writes the whole file on every run.
 *
 *   npx tsx scripts/census/pointers/declare-rules.ts [--data <dir>] [--build <tag>] [--dry-run]
 *
 * Exit: 0 written (or planned with --dry-run); 2 usage.
 */
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { parseArgs } from "node:util";
import { DEFAULT_CENSUS_ROOT, censusPaths, loadLedger, writeFileAtomic } from "../../../src/census/ledger-io.js";
import { hopFunction, readPointerFiles, selectorMatches } from "../../../src/census/pointers.js";
import type { MechanismSelector, PointerRecord, Row } from "../../../src/census/schemas.js";
import { isMainModule } from "../cli-common.js";

export const DECLARED_BASIS = "DEC-124 item 24 (declared on a pointer basis, check owed; open to the owner's veto)";

interface Proposal {
  id: string;
  what: string;
  selector: MechanismSelector;
  row_claims: string[];
  basis_pointers: string[];
  skip_mutating?: boolean;
  [k: string]: unknown;
}

const kebab = (s: string): string => s.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();
const start = (p: PointerRecord): string | null => (p.chain.length ? hopFunction(p.chain[0].at) : null);

/** The declared rules and one report line per proposal group. Pure. */
export function declareRules(
  proposals: readonly Proposal[],
  rows: readonly Row[],
  pointers: readonly PointerRecord[],
  terminal: ReadonlySet<string>,
): { rules: Record<string, unknown>[]; report: string[] } {
  const byId = new Map(rows.map((r) => [r.id, r]));
  const pts = new Map(pointers.map((p) => [p.id, p]));
  const rules: Record<string, unknown>[] = [];
  const report: string[] = [];
  for (const rule of proposals) {
    const { status: _s, path: _p, skip_mutating: _m, basis_pointers: _b, owed: _o, ...rest } = rule;
    const groups = new Map<string, string[]>();
    for (const id of rule.basis_pointers) {
      const p = pts.get(id);
      const f = p ? start(p) : null;
      if (!p || f === null) continue;
      const row = byId.get(p.row);
      if (!row || !selectorMatches(rule.selector, row, p.claim) || !rule.row_claims.includes(p.claim)) continue;
      groups.set(f, [...(groups.get(f) ?? []), id]);
    }
    if (groups.size === 0) {
      report.push(`${rule.id}: not declared (no basis pointer is a member row pointer with a chain)`);
      continue;
    }
    for (const [f, ids] of [...groups].sort((a, b) => (a[0] < b[0] ? -1 : 1))) {
      const cand = new Map<string, string>();
      for (const p of pointers) {
        if (p.row.startsWith("mech:") || p.confidence !== "V" || !rule.row_claims.includes(p.claim) || start(p) !== f) continue;
        const r = byId.get(p.row);
        if (!r || (r.disposition && terminal.has(r.disposition.kind)) || !selectorMatches(rule.selector, r, p.claim)) continue;
        cand.set(r.id, r.risk ?? "unknown");
      }
      const excluded = rule.skip_mutating ? [...cand].filter(([, risk]) => risk !== "safe").map(([id]) => id).sort() : [];
      const cap = cand.size - excluded.length;
      if (cap < 1) {
        report.push(`${rule.id} @ ${f}: not declared (every candidate is excluded: ${excluded.join(", ")})`);
        continue;
      }
      const cls = /@([A-Za-z_]\w*)\.GetResponse$/.exec(f)?.[1];
      if (groups.size > 1 && cls === undefined) {
        report.push(`${rule.id} @ ${f}: not declared (a split group must start at a handler's GetResponse)`);
        continue;
      }
      const id = groups.size === 1 ? rule.id : `M-net-api-${kebab((cls as string).replace(/^EMCP_WB_/, ""))}-1`;
      const what =
        groups.size === 1
          ? rule.what
          : `${cls}.GetResponse dispatches on req.action to the action method that serves the row (script body in mod/Scripts/WorkbenchGame/EnfusionMCP).`;
      rules.push({ ...rest, id, what, anchors: [], basis_pointers: [...ids].sort(), cap, per_row_excluded: excluded, basis: DECLARED_BASIS });
      report.push(`${id}: dispatcher ${f.length > 80 ? "..." + f.slice(-60) : f}, basis ${ids.length}, candidates ${cand.size}, excluded ${excluded.length}, cap ${cap}`);
    }
  }
  return { rules, report };
}

export function main(argv: string[]): number {
  const { values } = parseArgs({
    args: argv,
    options: { data: { type: "string" }, build: { type: "string" }, "dry-run": { type: "boolean" } },
  });
  const paths = censusPaths(values.data ? resolve(values.data) : DEFAULT_CENSUS_ROOT);
  const prop = JSON.parse(readFileSync(join(paths.root, "pointers", "mechanisms.json"), "utf-8")) as {
    build: string;
    rules: Proposal[];
  };
  const build = values.build ?? prop.build;
  const { rows } = loadLedger(paths);
  const pointers = readPointerFiles(paths, build).pointers.map((x) => x.p);
  const policy = JSON.parse(readFileSync(join(paths.root, "policy.json"), "utf-8")) as { dispositions: { terminal: string[] } };
  const { rules, report } = declareRules(prop.rules, rows, pointers, new Set(policy.dispositions.terminal));
  if (!values["dry-run"]) writeFileAtomic(join(paths.root, "mechanisms.json"), JSON.stringify(rules, null, 2) + "\n");
  process.stdout.write(`${report.join("\n")}\nrules ${values["dry-run"] ? "planned" : "written"}: ${rules.length}\n`);
  return 0;
}

if (isMainModule(import.meta.url)) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (e) {
    process.stderr.write(`${e instanceof Error ? e.message : String(e)}\n`);
    process.exitCode = 2;
  }
}
