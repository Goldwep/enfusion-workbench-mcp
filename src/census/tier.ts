/**
 * Tier computation (plan 1.4): the highest rung whose mechanical test a row
 * passes, every lower rung included. Pure: every file-system fact arrives
 * through `TierContext`, so `build.ts` and `validate.ts` share one rule.
 *
 *  T0  at least one source.
 *  T1  what, module and parent (null for a declared root) filled in; one
 *      source whose ref resolves; a risk class; at least one path, and every
 *      `none-known` path carries a reason.
 *  T2  a source from an enumerator that observes the installed build, on the
 *      current build (or carried to it, `TierContext.carried`), and children
 *      enumerated (`true` or `n/a`).
 *  T3  an MCP link that resolves to an `mcp-action` row, and a `contract`
 *      test whose file names `census:<id>`.
 *  T4  T3 plus a `drive` link, a confirmed risk, a `chosen_path` whose path
 *      status is `verified`, a `negative-safety` test when risk is not
 *      `safe`, and a locator captured on the current build when the chosen
 *      path is `gui-automation`.
 *  T5  T4 plus a passing live result on the current build that names the
 *      row, from a `live` test listed on the row, whose oracle is not the
 *      weak one. A row whose only passes are weak stays T4 with `weak_only`.
 *
 * Code pointers (PROOF-RULES.md, `TierContext.pointers`) stand in for parts of
 * rungs only: a `declares` pointer for the T1 source, a pointer the claim allows
 * for the T2 observation (never for `children_enumerated`), a repo `calls` or
 * `dispatches` chain from a registered tool action for the MCP link of T3 and the
 * drive link of T4 (DEC-124 item 23; never the contract test), a chosen path of
 * status `pointer` for the verified path of T4, and a mechanism rule for the live
 * pass of T5. Such a rung carries `proof` in its evidence. A live pass wins over a
 * pointer at T5.
 *
 * A provisional source (the recon import) is cited for T0 and T1 only on a
 * row that has no measured source (DEC-026, R5): on a merged row the first
 * measured source is the T0 rung and the first measured source whose ref
 * resolves is the T1 rung, whatever the order of `sources`.
 */
import type { RowPointerFacts } from "./pointers.js";
import type { LiveResult, Row } from "./schemas.js";
import { TIERS, type Tier, type TierProof } from "./vocab.js";

export interface TierContext {
  /** Current build tag (`current-build.json` or `--build`). */
  build: string;
  /** Enumerators declared `observes_build: true` in universes.json. */
  buildObservers: ReadonlySet<string>;
  /**
   * `<enumerator>@<build>` pairs whose observations count as observed on the
   * current build by a carry-over in `current-build.json` (T2 only; the
   * source keeps its own build and the T2 evidence says it was carried).
   */
  carried?: ReadonlySet<string>;
  /** Index into `row.sources` -> whether that source's ref resolves. */
  sourceResolves: (index: number) => boolean;
  /** Index into `row.sources` -> whether that source is provisional (the recon import, E01). */
  sourceProvisional: (index: number) => boolean;
  /** Whether `file` (repo-relative) exists and contains `census:<id>`. */
  testNamesRow: (file: string, id: string) => boolean;
  /** Whether an `mcp:action/...` id is a row of kind `mcp-action`. */
  mcpActionExists: (actionId: string) => boolean;
  /** Live results of the current build. */
  liveResults: readonly LiveResult[];
  /** `policy.json` `weak_oracle`. */
  weakOracle: string;
  /** What valid code pointers prove for the row (PROOF-RULES.md); none when absent. */
  pointers?: RowPointerFacts;
}

export type TierInput = Pick<
  Row,
  | "id"
  | "module"
  | "parent"
  | "what"
  | "risk"
  | "risk_confirmed"
  | "sources"
  | "paths"
  | "children_enumerated"
  | "mcp"
  | "tests"
  | "chosen_path"
  | "locator"
>;

export interface TierResult {
  tier: Tier;
  tier_evidence: { tier: Tier; proof?: TierProof; ref: string }[];
  weak_only: boolean;
}

/** Computes a row's tier, the evidence for each rung reached, and the weak-only flag. */
export function computeTier(row: TierInput, ctx: TierContext): TierResult {
  const evidence: { tier: Tier; proof?: TierProof; ref: string }[] = [];
  const pt = ctx.pointers;
  const done = (i: number, weak = false): TierResult => ({
    tier: TIERS[i],
    tier_evidence: evidence,
    weak_only: weak,
  });

  // T0
  if (row.sources.length === 0) return { tier: "T0", tier_evidence: [], weak_only: false };
  // The sources a rung may cite: the measured ones when the row has any.
  const all = row.sources.map((_s, i) => i);
  const measured = all.filter((i) => !ctx.sourceProvisional(i));
  const citable = measured.length ? measured : all;
  const t0 = row.sources[citable[0]];
  evidence.push({ tier: "T0", ref: `${t0.enumerator}@${t0.build}` });

  // T1
  const resolving = citable.find((i) => ctx.sourceResolves(i)) ?? -1;
  const t1Pointer = resolving === -1 ? pt?.t1 : undefined;
  const pathsOk =
    row.paths.length > 0 &&
    row.paths.every((p) => p.path !== "none-known" || p.reason !== undefined);
  if (
    row.what === undefined ||
    row.parent === undefined ||
    (resolving === -1 && t1Pointer === undefined) ||
    row.risk === undefined ||
    !pathsOk
  ) {
    return done(0);
  }
  evidence.push(
    t1Pointer !== undefined
      ? { tier: "T1", proof: "pointer", ref: t1Pointer }
      : { tier: "T1", ref: row.sources[resolving].ref },
  );

  // T2
  // A source measured on the current build first; a carried one only without it.
  const observed =
    row.sources.find((s) => ctx.buildObservers.has(s.enumerator) && s.build === ctx.build) ??
    row.sources.find(
      (s) => ctx.buildObservers.has(s.enumerator) && ctx.carried?.has(`${s.enumerator}@${s.build}`),
    );
  if ((!observed && pt?.t2 === undefined) || row.children_enumerated === false) return done(1);
  if (observed)
    evidence.push({
      tier: "T2",
      ref:
        observed.build === ctx.build
          ? `${observed.enumerator}@${observed.build}`
          : `${observed.enumerator}@${observed.build} carried to ${ctx.build}`,
    });
  else evidence.push({ tier: "T2", proof: "pointer", ref: pt?.t2 as string });

  // T3
  const links = row.mcp.filter((m) => ctx.mcpActionExists(m.action));
  // The row's own repo pointer from a registered tool action is a drive link (DEC-124 item 23);
  // an own link of the row is cited first. The contract test stays per row.
  const ptDrive =
    pt?.drive !== undefined && ctx.mcpActionExists(pt.drive.action) ? pt.drive : undefined;
  const contract = row.tests.find((t) => t.kind === "contract" && ctx.testNamesRow(t.file, row.id));
  if ((links.length === 0 && !ptDrive) || !contract) return done(2);
  evidence.push(
    links.length > 0
      ? { tier: "T3", ref: `${links[0].action} ${contract.id}` }
      : { tier: "T3", proof: "pointer", ref: `${ptDrive?.action} pointer:${ptDrive?.ref} ${contract.id}` },
  );

  // T4
  const ownDrive = links.find((m) => m.role === "drive");
  const drive = ownDrive ?? (ptDrive ? { action: ptDrive.action, role: "drive" as const } : undefined);
  const driveRef = ownDrive ? ownDrive.action : `${ptDrive?.action} drive-pointer:${ptDrive?.ref}`;
  // A path of status `pointer` counts only with the pointer that set it.
  const chosen = row.paths.find(
    (p) =>
      p.path === row.chosen_path &&
      (p.status === "verified" || (p.status === "pointer" && pt?.path !== undefined)),
  );
  const negativeOk =
    row.risk === "safe" ||
    row.tests.some((t) => t.kind === "negative-safety" && ctx.testNamesRow(t.file, row.id));
  const locatorOk =
    row.chosen_path !== "gui-automation" ||
    (row.locator !== undefined && row.locator.build === ctx.build);
  if (!drive || !row.risk_confirmed || !chosen || !negativeOk || !locatorOk) return done(3);
  evidence.push(
    chosen.status === "pointer"
      ? { tier: "T4", proof: "pointer", ref: `${driveRef} ${chosen.path} pointer:${pt?.path}` }
      : {
          tier: "T4",
          ...(ownDrive ? {} : { proof: "pointer" as const }),
          ref: `${driveRef} ${chosen.path}${chosen.evidence ? " " + chosen.evidence : ""}`,
        },
  );

  // T5
  const liveTests = new Set(
    row.tests.filter((t) => t.kind === "live" && ctx.testNamesRow(t.file, row.id)).map((t) => t.id),
  );
  const passes = ctx.liveResults.filter(
    (r) => r.verdict === "pass" && r.rows.includes(row.id) && liveTests.has(r.test),
  );
  const strong = passes.find((r) => r.oracle !== ctx.weakOracle);
  if (!strong) {
    if (pt?.t5 === undefined) return done(4, passes.length > 0);
    evidence.push({ tier: "T5", proof: pt.t5.proof, ref: pt.t5.ref });
    return done(5);
  }
  evidence.push({ tier: "T5", ref: `${strong.test} ${strong.oracle}@${ctx.build}` });
  return done(5);
}
