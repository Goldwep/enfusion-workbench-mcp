/**
 * Applies the code pointers of a build to the ledger (PROOF-RULES.md) and says what they lift.
 * The ledger build folds pointers in by itself; this script shows the effect before the
 * ledger is written, and writes it on request.
 *
 *   npx tsx scripts/census/pointers/apply.ts [--build <tag>] [--data <dir>] [--write] [--json]
 *
 * default  a dry run: builds the ledger in memory with `pointers/<source>/<build>.jsonl` and
 *          `mechanisms.json` folded in, and prints per file the records read, the valid
 *          ones, every issue (G11 fails on each), the rows lifted per rung by their own
 *          pointer and to T5 by a rule, and each rule's state
 * --write  then writes the ledger files, as build.ts does
 *
 * Exit: 0 when no issue; 1 when an issue exists; 2 usage; 3 malformed configuration.
 */
import { parseArgs } from "node:util";
import { buildLedger } from "../../../src/census/build-ledger.js";
import { run as runBuild } from "../build.js";
import {
  EXIT_FAIL,
  EXIT_OK,
  PROCESS_IO,
  guard,
  isMainModule,
  pathsFrom,
  type Io,
} from "../cli-common.js";

const USAGE = "usage: apply.ts [--build <tag>] [--data <dir>] [--write] [--json]";

/** Issues printed in text mode. */
const TEXT_ISSUE_CAP = 20;

interface PointerMeta {
  files: { file: string; records: number }[];
  other_builds: string[];
  records: number;
  valid: number;
  leads: number;
  on_closed_rows: number;
  mechanisms: { id: string; ok: boolean; state?: "passes" | "declared, check owed" | "fails"; owed?: string[]; served: number }[];
  lifted_by_own_pointer: Record<string, string[]>;
  lifted_to_t5_by_rule: Record<string, string[]>;
  pooled: { n: number; failures: number };
}

/** A rule's state as printed: an owed rule is "declared, check owed", never "FAILS" (DEC-124 item 24). */
export function ruleState(m: PointerMeta["mechanisms"][number]): string {
  const state = m.state ?? (m.ok ? "passes" : "fails");
  return state === "fails" ? "FAILS" : state;
}

export function run(argv: string[], io: Io = PROCESS_IO): number {
  return guard(io, "apply", () => {
    const { values } = parseArgs({
      args: argv,
      options: {
        build: { type: "string" },
        data: { type: "string" },
        write: { type: "boolean" },
        json: { type: "boolean" },
        help: { type: "boolean" },
      },
      strict: true,
    });
    if (values.help) {
      io.out(USAGE);
      return EXIT_OK;
    }
    const paths = pathsFrom(values.data);
    const built = buildLedger(paths, { build: values.build });
    const ev = built.pointers;
    const meta = (built.meta.pointers as PointerMeta | undefined) ?? null;
    const issues = ev?.issues ?? [];
    if (values.write) {
      const args = [...(values.build ? ["--build", values.build] : []), ...(values.data ? ["--data", values.data] : [])];
      const sink: Io = { out: () => undefined, err: (s) => io.err(s) };
      runBuild(args, sink);
    }
    if (values.json) {
      io.out(
        JSON.stringify({
          ok: issues.length === 0,
          command: "pointers apply",
          build: built.build.tag,
          written: values.write === true,
          pointers: meta,
          issues,
        }),
      );
      return issues.length === 0 ? EXIT_OK : EXIT_FAIL;
    }
    if (!ev || !meta) {
      io.out(`no pointer file and no mechanisms.json at build ${built.build.tag}; nothing to apply`);
      return EXIT_OK;
    }
    io.out(`pointers at build ${built.build.tag}${values.write ? " (ledger written)" : " (dry run)"}`);
    for (const f of meta.files) io.out(`  ${f.file}: ${f.records} record(s)`);
    if (meta.other_builds.length > 0)
      io.out(`  not read (another build): ${meta.other_builds.join(", ")}`);
    io.out(
      `  ${meta.valid} valid of ${meta.records}; ${meta.leads} lead(s) of confidence I; ${meta.on_closed_rows} on closed rows (lift nothing)`,
    );
    const own = meta.lifted_by_own_pointer;
    io.out(
      `  lifted by own pointer: T1 ${own.T1?.length ?? 0}, T2 ${own.T2?.length ?? 0}, T4 path ${own.T4?.length ?? 0}`,
    );
    const rule = meta.lifted_to_t5_by_rule;
    io.out(
      `  T5 by rule: pointer ${rule.pointer?.length ?? 0}, mechanism (accepts input) ${rule.mechanism?.length ?? 0}; pooled draws ${meta.pooled.n}, failures ${meta.pooled.failures}`,
    );
    for (const m of meta.mechanisms)
      io.out(`  rule ${m.id}: ${ruleState(m)}, ${m.served} member(s)`);
    io.out(`  ${issues.length} issue${issues.length !== 1 ? "s" : ""}${issues.length > 0 ? " (G11 fails):" : ""}`);
    for (const i of issues.slice(0, TEXT_ISSUE_CAP)) io.out(`    ${i.message}`);
    if (issues.length > TEXT_ISSUE_CAP)
      io.out(`    ... and ${issues.length - TEXT_ISSUE_CAP} more (--json lists all)`);
    return issues.length === 0 ? EXIT_OK : EXIT_FAIL;
  });
}

if (isMainModule(import.meta.url)) process.exitCode = run(process.argv.slice(2));
