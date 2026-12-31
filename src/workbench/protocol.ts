/**
 * Workbench NET API wire protocol encoder/decoder.
 *
 * Protocol format (per request):
 *   [int32LE protocolVersion=1]
 *   [pascalString clientId]
 *   [pascalString contentType="JsonRPC"]
 *   [pascalString payload (JSON)]
 *
 * Pascal string = 4-byte LE length prefix + UTF-8 content.
 * Each call uses a fresh TCP connection.
 */

const PROTOCOL_VERSION = 1;
const CONTENT_TYPE = "JsonRPC";
/** Maximum allowed Pascal string length (16 MB) to prevent memory exhaustion from malformed responses. */
const MAX_STRING_LENGTH = 16 * 1024 * 1024;

/** Encode a 32-bit signed integer as 4-byte little-endian Buffer. */
export function encodeInt32LE(value: number): Buffer {
  const buf = Buffer.alloc(4);
  buf.writeInt32LE(value, 0);
  return buf;
}

/** Decode a 32-bit signed integer from a Buffer at the given offset. */
export function decodeInt32LE(buf: Buffer, offset: number): { value: number; bytesRead: number } {
  if (buf.length < offset + 4) {
    throw new Error(`Buffer too short to read int32 at offset ${offset} (length ${buf.length})`);
  }
  return { value: buf.readInt32LE(offset), bytesRead: 4 };
}

/** Encode a string as a Pascal-style string: [int32LE length][UTF-8 bytes]. */
export function encodePascalString(s: string): Buffer {
  const strBuf = Buffer.from(s, "utf-8");
  const lenBuf = encodeInt32LE(strBuf.length);
  return Buffer.concat([lenBuf, strBuf]);
}

/** Decode a Pascal-style string from a Buffer at the given offset. */
export function decodePascalString(
  buf: Buffer,
  offset: number,
): { value: string; bytesRead: number } {
  const { value: length } = decodeInt32LE(buf, offset);
  if (length < 0) {
    throw new Error(`Invalid string length: ${length}`);
  }
  if (length > MAX_STRING_LENGTH) {
    throw new Error(`String length ${length} exceeds maximum allowed (${MAX_STRING_LENGTH})`);
  }
  const strStart = offset + 4;
  if (buf.length < strStart + length) {
    throw new Error(
      `Buffer too short to read string of length ${length} at offset ${strStart} (buffer length ${buf.length})`,
    );
  }
  const value = buf.toString("utf-8", strStart, strStart + length);
  return { value, bytesRead: 4 + length };
}

/**
 * Encode a full Workbench NET API request.
 *
 * @param clientId  Identifier for this client (e.g. "ClaudeMCP")
 * @param apiFunc   The NetApiHandler class name or built-in function
 * @param params    Additional JSON parameters merged into the payload
 * @returns Complete request buffer ready to send over TCP
 */
export function encodeRequest(
  clientId: string,
  apiFunc: string,
  params: Record<string, unknown> = {},
): Buffer {
  const payload = JSON.stringify({ ...params, APIFunc: apiFunc });
  return Buffer.concat([
    encodeInt32LE(PROTOCOL_VERSION),
    encodePascalString(clientId),
    encodePascalString(CONTENT_TYPE),
    encodePascalString(payload),
  ]);
}

/**
 * Decode a Workbench NET API response.
 *
 * Response wire format:
 *   [pascalString status]   — "Ok" on success, error message otherwise
 *   [pascalString payload]  — JSON data (only present when status is "Ok")
 *
 * An "Ok" status followed by an empty payload string (a complete frame whose
 * second length prefix is 0) decodes as `{}`: native NET functions that answer
 * with no fields, ReloadScripts among them, send exactly that (E04 contract
 * table; KD-006, fixed here).
 *
 * @param buf  Raw response bytes from the TCP socket
 * @param opts `allowEmptyPayload`: an "Ok" status with no payload string at
 *   all also decodes as `{}` instead of throwing. Native functions answer this
 *   way (DEC-040 sc-08: `BringModuleWindowToFront` answers `{}` for every
 *   module name); for handlers a missing payload string may be a truncated
 *   frame, so the strict default stays for them.
 * @returns Parsed JSON object from the payload
 * @throws Error if status is not "Ok" or payload JSON is invalid
 */
export function decodeResponse<T = Record<string, unknown>>(
  buf: Buffer,
  opts: { allowEmptyPayload?: boolean } = {},
): T {
  const { value: status, bytesRead } = decodePascalString(buf, 0);

  // Status != "Ok" means an error — throw regardless of trailing data
  if (status !== "Ok") {
    throw new Error(`Workbench error: ${status}`);
  }

  // Parse the JSON payload from the second Pascal string (if present)
  if (buf.length > bytesRead) {
    const { value: payload } = decodePascalString(buf, bytesRead);
    if (payload.length > 0) {
      try {
        return JSON.parse(payload) as T;
      } catch {
        throw new Error(`Failed to parse response JSON: ${payload.slice(0, 200)}`);
      }
    }
    // A complete, empty payload string: an answer with no fields, not a fault.
    return {} as T;
  }

  if (opts.allowEmptyPayload) return {} as T;
  throw new Error("Workbench error: Ok status with no payload — possible truncated response");
}

// ── Handler branch trace (FINISH-PLAN.md section 10) ──────────────────────────

/**
 * Key of the branch trace an EMCP handler answer carries: an array of strings, the guard sides the
 * call ran (EMCP_WB_TracedResponse in EMCP_WB_Common.c). Handler sets built before the trace
 * answer without it.
 */
export const HANDLER_TRACE_KEY = "trace";

/** One trace entry: `<Class>.<Method>#<8 hex>|then` or `|else`. */
export interface HandlerTraceEntry {
  /** `<Class>.<Method>` of the method holding the guard. */
  member: string;
  /** First 8 hex digits of the SHA-256 of the guard's trimmed line. */
  hash: string;
  side: "then" | "else";
}

const TRACE_ENTRY = /^([A-Za-z_]\w*\.[A-Za-z_]\w*)#([0-9a-f]{8})\|(then|else)$/;

/** One trace entry parsed, or null when it is not of the entry form. */
export function parseTraceEntry(entry: string): HandlerTraceEntry | null {
  const m = TRACE_ENTRY.exec(entry);
  return m ? { member: m[1], hash: m[2], side: m[3] as "then" | "else" } : null;
}

/**
 * The trace of a handler answer: its entries that parse, or null when the answer carries no trace
 * array of strings (no answer, an older handler set, a native function).
 */
export function handlerTrace(response: unknown): HandlerTraceEntry[] | null {
  if (response === null || typeof response !== "object" || Array.isArray(response)) return null;
  const raw = (response as Record<string, unknown>)[HANDLER_TRACE_KEY];
  if (!Array.isArray(raw) || !raw.every((e) => typeof e === "string")) return null;
  return raw.map((e) => parseTraceEntry(e)).filter((e): e is HandlerTraceEntry => e !== null);
}

/**
 * The answer of an EMCP handler (`apiFunc` EMCP_WB_*) without its trace array, so callers see the
 * fields they saw before the trace existed. Any other answer, or one whose `trace` is not an array
 * of strings, comes back unchanged.
 */
export function withoutHandlerTrace<T>(apiFunc: string, response: T): T {
  if (!apiFunc.startsWith("EMCP_WB_") || handlerTrace(response) === null) return response;
  const copy = { ...(response as Record<string, unknown>) };
  delete copy[HANDLER_TRACE_KEY];
  return copy as T;
}
