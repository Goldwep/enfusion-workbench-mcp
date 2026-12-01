import { describe, expect, it } from "vitest";
import { WorkbenchError, type WorkbenchClient } from "../../src/workbench/client.js";
import { UNDO_ROUTE, VocabularyError, checkRelativePath } from "../../src/manifest/vocabulary.js";
import { TIMEOUT_NEXT, API_ERROR_NEXT, LEASE_HELD_NEXT } from "../../src/tools/wb-module.js";
import {
  codeOfClientError as scriptsCode,
  runScripts,
  type ScriptsClient,
} from "../../src/tools/wb-scripts.js";
import { runView } from "../../src/tools/wb-view.js";
import { runContainer } from "../../src/tools/wb-container.js";
import { runWorld, type WorldClient } from "../../src/tools/wb-world.js";

const ok = (extra: Record<string, unknown> = {}) => ({ status: "ok", code: "", ...extra });

function throwing(err: Error | null, answer: Record<string, unknown> = ok()) {
  return {
    call: async () => {
      if (err) throw err;
      return answer;
    },
    probe: async () => {
      if (err) throw err;
      return {};
    },
  } as unknown as WorkbenchClient;
}

describe("A292: the client-error copies use the shared wb_module mapping", () => {
  it("wb_scripts: TIMEOUT is BUSY, API_ERROR HANDLER_ERROR, LEASE_HELD keeps its own next", () => {
    expect(scriptsCode(new WorkbenchError("t", "TIMEOUT"))).toMatchObject({
      code: "BUSY",
      next: TIMEOUT_NEXT,
    });
    expect(scriptsCode(new WorkbenchError("a", "API_ERROR"))).toMatchObject({
      code: "HANDLER_ERROR",
      next: API_ERROR_NEXT,
    });
    expect(scriptsCode(new WorkbenchError("l", "LEASE_HELD"))).toMatchObject({
      code: "UNREACHABLE",
      next: LEASE_HELD_NEXT,
    });
    expect(scriptsCode(new WorkbenchError("r", "CONNECTION_REFUSED")).code).toBe("UNREACHABLE");
  });

  it("wb_scripts status: a timed-out probe answers BUSY with the timeout next", async () => {
    const client = throwing(new WorkbenchError("no answer", "TIMEOUT")) as unknown as ScriptsClient;
    const r = await runScripts(client, { action: "status" });
    expect(r).toMatchObject({ ok: false, code: "BUSY", next: TIMEOUT_NEXT });
  });

  it("wb_view: a timed-out read is BUSY, not UNREACHABLE", async () => {
    const r = await runView(throwing(new WorkbenchError("no answer", "TIMEOUT")), {
      action: "camera",
    });
    expect(r).toMatchObject({ ok: false, code: "BUSY", next: TIMEOUT_NEXT });
  });

  it("wb_container: TIMEOUT is BUSY and a refused connection UNREACHABLE", async () => {
    const t = await runContainer(throwing(new WorkbenchError("no answer", "TIMEOUT")), {
      action: "describe",
      target: "path:a.conf",
    });
    expect(t).toMatchObject({ ok: false, code: "BUSY", next: TIMEOUT_NEXT });
    const c = await runContainer(throwing(new WorkbenchError("no", "CONNECTION_REFUSED")), {
      action: "describe",
      target: "path:a.conf",
    });
    expect(c).toMatchObject({ ok: false, code: "UNREACHABLE" });
  });

  it("wb_world: API_ERROR is HANDLER_ERROR; LOST on a write keeps its own next", async () => {
    const a = await runWorld(
      throwing(new WorkbenchError("Undefined API func", "API_ERROR")) as unknown as WorldClient,
      { action: "state" },
    );
    expect(a).toMatchObject({ ok: false, code: "HANDLER_ERROR", next: API_ERROR_NEXT });
    const l = await runWorld(
      throwing(new WorkbenchError("reset", "LOST")) as unknown as WorldClient,
      { action: "addComment", text: "t", coords: "0 0 0" },
    );
    expect(l).toMatchObject({ ok: false, code: "LOST" });
    expect(!l.ok && l.next).toMatch(/never retried/);
  });
});

describe("A299: core tools' undo hints give the core route first", () => {
  it("the route is wb_module action Edit > Undo", () => {
    expect(UNDO_ROUTE).toMatch(/^wb_module action module WorldEditor menuPath \["Edit","Undo"\]/);
    expect(UNDO_ROUTE).toMatch(/extended toolset/);
  });

  it("wb_view setVisible and wb_world addComment name it", async () => {
    const v = await runView(
      throwing(null, ok({ changed: ["id:0x1|false"], undoName: "EMCP setVisible" })),
      { action: "setVisible", entities: ["id:0x1"], visible: false },
    );
    expect(v.ok && v.next).toContain(UNDO_ROUTE);
    const w = await runWorld(
      throwing(null, ok({ id: "id:0x9", undoName: "EMCP addComment" })) as unknown as WorldClient,
      { action: "addComment", text: "t", coords: "0 0 0" },
    );
    expect(w.ok && w.next).toContain(UNDO_ROUTE);
  });
});

describe("A037: wb_view focus says when a distance 0 was replaced", () => {
  it("warns on the handler's replacement note", async () => {
    const r = await runView(
      throwing(
        null,
        ok({
          id: "id:0x1",
          before: "0 0 0",
          after: "1 1 1",
          message:
            "camera at 1 1 1 looking at id:0x1 (0 0 0, radius 1 m) from distance 3.5 m; the requested distance 0 was replaced by the framing distance",
        }),
      ),
      { action: "focus", entity: "id:0x1", distance: 0 },
    );
    expect(r.ok).toBe(true);
    expect(r.warnings.join(" ")).toMatch(/requested distance 0 was replaced/);
    expect(r.ok && (r.readback as { distance: number }).distance).toBe(3.5);
  });
});

describe("A143: a `$<addon id>:` prefix with any id character is an absolute path", () => {
  it.each(["$My-Mod:worlds/X.ent", "$WCS_AH-64D:a.conf", "$a.b:x", "$:x", "$Mod/x.conf"])(
    "%s throws ABSOLUTE_PATH",
    (p) => {
      try {
        checkRelativePath(p);
        expect.unreachable();
      } catch (e) {
        expect(e).toBeInstanceOf(VocabularyError);
        expect((e as VocabularyError).code).toBe("ABSOLUTE_PATH");
      }
    },
  );

  it("an ordinary relative path still passes", () => {
    expect(checkRelativePath("worlds\\X.ent")).toBe("worlds/X.ent");
  });
});
