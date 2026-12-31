/**
 * Handler source as the structure tests read it: the branch-trace instrumentation taken out
 * (FINISH-PLAN.md section 10). A guard side records itself with one `EMCP_WB_Trace.Mark("...");`
 * line, and an `else` that exists only to hold a Mark is empty once the line is gone. Braces added
 * around a single statement to hold a Mark stay: a test that reads such a branch allows them.
 */

const MARK_LINE = /^[\t ]*EMCP_WB_Trace\.Mark\("[^"\r\n]*"\);[\t ]*\r?\n/gm;
const EMPTY_ELSE = /\r?\n[\t ]*else[\t ]*\r?\n[\t ]*\{[\t ]*\r?\n[\t ]*\}[\t ]*(?=\r?\n)/g;

export function withoutTraceMarks(text: string): string {
  return text.replace(MARK_LINE, "").replace(EMPTY_ELSE, "");
}
