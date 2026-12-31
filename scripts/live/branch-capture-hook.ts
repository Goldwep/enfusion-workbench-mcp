/**
 * Preload that turns branch capture on for one battery process (scripts/live/branch-capture.ts):
 *
 *   npx --no tsx --import ./scripts/live/branch-capture-hook.ts tests/live/w12.live.ts --really ...
 *
 * Env:
 *   EMCP_CAPTURE_PORT   the Workbench NET port to tap (default: netcall.ts DEFAULT_PORT, or the
 *                       battery's own `--port <n>` when it is on the command line)
 *   EMCP_CAPTURE_BUILD  the build whose repo pointers are read (default: the battery's `--build`,
 *                       else 1.9.0.42)
 *   EMCP_CAPTURE_LOG    optional JSONL file: one line per exchange {apiFunc, params, response, stamp},
 *                       the answer as Workbench sent it (trace included), every string through
 *                       toPlaceholders (paths.ts). For naming the field a read-only answer read back
 *                       (a sweep proof's oracle), not evidence by itself.
 * The trusted stamp is the bundle digest of this tree's handlers (src/workbench/client.ts
 * `bundleDigest`); traces under any other Ping stamp are not read. At exit one line on stderr says
 * how many records got keys, so a run whose capture saw nothing is visible.
 */

import { bundleDigest } from "../../src/workbench/client.js";
import { BranchCapture, captureForRecords, loadRepoPointers, setActiveCapture, tapSockets } from "./branch-capture.js";
import { appendFileSync } from "node:fs";
import { rewriteStrings } from "./evidence.js";
import { DEFAULT_PORT } from "./netcall.js";
import { defaultPlaceholderContext } from "./paths.js";

function argOf(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

const port = Number(process.env.EMCP_CAPTURE_PORT ?? argOf("port") ?? DEFAULT_PORT);
const build = process.env.EMCP_CAPTURE_BUILD ?? argOf("build") ?? "1.9.0.42";
const log = process.env.EMCP_CAPTURE_LOG;
const ph = defaultPlaceholderContext();
const capture = new BranchCapture(
  log ? (a) => appendFileSync(log, JSON.stringify(rewriteStrings(a, ph)) + "\n", "utf-8") : undefined,
);
tapSockets(capture, { host: "127.0.0.1", port });

let pointers: ReturnType<typeof loadRepoPointers> | null = null;
let digest: string | null | undefined;
let records = 0;
let withKeys = 0;
let withTrace = 0;
const inner = captureForRecords(
  capture,
  build,
  () => (digest === undefined ? (digest = bundleDigest()) : digest),
  () => (pointers ??= loadRepoPointers(build)),
);
setActiveCapture({
  forRecord(recordBuild, callerStamp) {
    records++;
    const r = inner.forRecord(recordBuild, callerStamp);
    if (r) {
      withKeys++;
      if (r.handler_stamp) withTrace++;
    }
    return r;
  },
});
process.on("exit", () => {
  process.stderr.write(
    `[branch-capture] port ${port} build ${build} stamp ${digest ?? "unread"}: ${withKeys} of ${records} evidence record(s) got branch keys (${withTrace} under the trusted stamp)\n`,
  );
});
