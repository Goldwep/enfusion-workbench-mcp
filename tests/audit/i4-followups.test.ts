import { describe, expect, it } from "vitest";
import { WorkbenchError } from "../../src/workbench/client.js";
import type { WorkbenchClient } from "../../src/workbench/client.js";
import { runValidate } from "../../src/tools/wb-validate.js";
import { handlerNotes, runWorldTools } from "../../src/tools/wb-world-tools.js";
import { codeOfClientError } from "../../src/tools/wb-module.js";

function fakeClient(answer: () => Record<string, unknown> | Error): WorkbenchClient {
  return {
    call: async () => {
      const a = answer();
      if (a instanceof Error) throw a;
      return a;
    },
  } as unknown as WorkbenchClient;
}

const TEX = "Textures/Rock_co.png";

describe("i4: fixTexture with an unfixed fatal check (A034)", () => {
  it("does not say nothing needed fixing, and warns", async () => {
    const msg =
      "a check found an issue it cannot fix (UnfixedFatalIssue, see checks); nothing was fixed and the meta was not written";
    const client = fakeClient(() => ({
      status: "ok",
      code: "",
      dryRun: false,
      saved: false,
      fatal: true,
      checks: ["Resolution=UnfixedFatalIssue"],
      message: msg,
    }));
    const r = await runValidate(client, { action: "fixTexture", path: TEX, confirm: true });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.next).toBe(msg);
    expect(r.next).not.toContain("Nothing needed fixing");
    expect(r.warnings.join("\n")).toContain("UnfixedFatalIssue");
  });

  it("still says nothing needed fixing when no check was fatal", async () => {
    const client = fakeClient(() => ({ status: "ok", code: "", saved: false, fatal: false }));
    const r = await runValidate(client, { action: "fixTexture", path: TEX, confirm: true });
    expect(r.ok && r.next).toBe("Nothing needed fixing; the meta was not written.");
  });
});

describe("i4: floaters sphere cap (A030)", () => {
  const capped =
    "floaters: 3 of 20000 scanned in a 1000 m sphere (3 answered); the sphere query was capped at 20000 entities, so entities past the cap were not scanned: pass a smaller radius";

  it("handlerNotes reads the cap", () => {
    expect(handlerNotes("floaters", capped)).toEqual([
      "the camera-sphere scan stopped at 20000 entities, so entities past the cap were not scanned: pass a smaller radius",
    ]);
    expect(handlerNotes("floaters", "floaters: 0 of 40 scanned")).toEqual([]);
  });

  it("the floaters answer carries the cap warning", async () => {
    const client = fakeClient(() => ({
      status: "ok",
      code: "",
      scanned: 20000,
      total: 0,
      rows: [],
      message: capped,
    }));
    const r = await runWorldTools(client, { action: "floaters" });
    expect(r.ok).toBe(true);
    expect(r.warnings.join("\n")).toContain("stopped at 20000 entities");
  });
});

describe("i4: client failures carry codeOfClientError's next (A292)", () => {
  it("a read timeout is BUSY with the timeout next, not the generic BUSY text", async () => {
    const err = new WorkbenchError("timed out", "TIMEOUT");
    const expected = codeOfClientError(err);
    expect(expected.next).toBeTruthy();
    const r = await runValidate(
      fakeClient(() => err),
      { action: "texture", path: TEX },
    );
    expect(r).toMatchObject({ ok: false, code: "BUSY", next: expected.next });
  });
});
