/**
 * The --build gate shared by the live batteries (audit A277). A battery run that writes evidence
 * stamps its records with the Tools build, so the build must be given and must be the census build.
 */

/**
 * The build a --really run stamps on its evidence and results (A277): `--build`, the Tools build
 * pre-flight step 2 read. Refused when absent while evidence is written, and when it differs from
 * data/census/current-build.json (`censusTag`, from readCurrentBuild), the build wb_gui drives on
 * and locators-carry.ts writes by default. A run with no census tag accepts any --build.
 */
export function batteryBuild(
  given: string | undefined,
  censusTag: string | null,
  writesEvidence: boolean,
): { build: string } | { refusal: string } {
  if (!given) {
    return writesEvidence
      ? {
          refusal:
            "--really writes evidence and needs --build <the Tools build pre-flight step 2 read>",
        }
      : { build: censusTag ?? "unrecorded" };
  }
  if (censusTag && given !== censusTag) {
    return {
      refusal: `--build ${given} differs from data/census/current-build.json (${censusTag}), the build wb_gui drives on and the carry writes: record the census build first`,
    };
  }
  return { build: given };
}
