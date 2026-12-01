/**
 * Type-enforced redaction for Arma Reforger server config (L3-2).
 *
 * Server JSON carries secrets that must never leak into MCP tool output
 * (which goes into LLM conversation transcripts, gist sharing, debug dumps):
 *
 *   - `game.passwordAdmin` — admin console password (root `passwordAdmin` before 0.9.8.73)
 *   - `rcon.password`     — RCON password
 *   - `game.password`     — join password (still sensitive)
 *   - `persistence.databases[*].options.headers.*` — backend API keys
 *   - `persistence.databases[*].options.*` string/object values — may be credentials
 *   - the password in `persistence.location` / `databases[*].uri` userinfo
 *
 * Strategy: model the raw shape (`ServerConfig`) and a redacted shape
 * (`RedactedServerConfig`) where every secret field is literally typed as
 * `"<redacted>"`. The `redactServerConfig(raw)` function is the only
 * convertor — anything that wants to leak the password would have to do
 * it through a different path entirely (and we add an ESLint convention
 * to forbid that).
 *
 * The type-level guarantee is the heart of this defense — at the function
 * boundary, a redacted value cannot accidentally be re-cast to a raw one
 * because the literal-type `"<redacted>"` is not assignable to `string`
 * in the strict direction.
 */

// ── Constants ────────────────────────────────────────────────────────────────

/** The single token used in place of every secret value. */
export const REDACTED = "<redacted>" as const;

// ── Raw types (full secret-bearing) ──────────────────────────────────────────

/**
 * A2S query-server settings.
 */
export interface A2SBlock {
  address: string;
  port: number;
}

/**
 * RCON block — `password` and `permission` are sensitive (admin/monitor RCON
 * connections to the running server).
 */
export interface RconBlock {
  address: string;
  port: number;
  /** Sensitive. */
  password: string;
  permission?: "admin" | "monitor";
  blacklist?: string[];
  whitelist?: string[];
  maxClients?: number;
}

/**
 * Per-mod entry under `game.mods[]`. Public — these are workshop IDs.
 */
export interface ModEntry {
  modId: string;
  name: string;
  version?: string;
  required?: boolean;
}

/**
 * Persistence backend — `options.headers` typically carries `X-API-KEY`
 * for the database service. Every header value is treated as secret.
 */
export interface PersistenceDatabase {
  type: string;
  name: string;
  uri?: string;
  options?: {
    /** All header values are sensitive — usually contains an API key. */
    headers?: Record<string, string>;
    [key: string]: unknown;
  };
}

export interface PersistenceBlock {
  driver: string;
  location?: string;
  databases?: PersistenceDatabase[];
}

export interface GameProperties {
  serverMaxViewDistance?: number;
  serverMinGrassDistance?: number;
  fastValidation?: boolean;
  battlEye?: boolean;
  disableThirdPerson?: boolean;
  VONDisableUI?: boolean;
  VONDisableDirectSpeechUI?: boolean;
  VONCanTransmitCrossFaction?: boolean;
  missionHeader?: Record<string, unknown>;
}

export interface GameBlock {
  name: string;
  /** Join password — sensitive. */
  password: string;
  scenarioId: string;
  maxPlayers: number;
  visible: boolean;
  gameProperties: GameProperties;
  mods: ModEntry[];
  supportedGameClientTypes?: string[];
  /** Admin console password (v0.9.8.73+ location) — highly sensitive. */
  passwordAdmin?: string;
  /** Privileged SteamID list (v0.9.8.73+ location) — not secret but PII. */
  admins?: string[];
  /** Allow PC + console players (v0.9.8.73+ location). */
  crossPlatform?: boolean;
}

export interface OperatingBlock {
  lobbyPlayerSynchronise?: boolean;
  joinQueue?: {
    maxSize?: number;
  };
  disableNavmeshStreaming?: string[];
  disableServerShutdown?: boolean;
  disableCrashReporter?: boolean;
  disableAI?: boolean;
}

/**
 * Full server.json shape. Raw — carries plaintext passwords. Importable
 * only from within `src/tools/server-*.ts`; anything outside that
 * boundary should consume `RedactedServerConfig` instead.
 */
export interface ServerConfig {
  dedicatedServerId?: string;
  region?: string;
  /** v0.9.8.73+ renamed from `gameHostBindAddress`. */
  bindAddress: string;
  /** v0.9.8.73+ renamed from `gameHostBindPort`. */
  bindPort: number;
  /** v0.9.8.73+ renamed from `gameHostRegisterBindAddress`. */
  publicAddress?: string;
  /** v0.9.8.73+ renamed from `gameHostRegisterPort`. */
  publicPort?: number;
  a2s: A2SBlock;
  rcon?: RconBlock;
  /**
   * @deprecated pre-0.9.8.73 location; current servers read `game.passwordAdmin`.
   * Kept so a legacy file is still redacted. Highly sensitive.
   */
  passwordAdmin?: string;
  /** @deprecated pre-0.9.8.73 location; current servers read `game.admins`. PII. */
  admins?: string[];
  game: GameBlock;
  /** @deprecated pre-0.9.8.73 location; current servers read `game.crossPlatform`. */
  crossPlatform?: boolean;
  operating?: OperatingBlock;
  persistence?: PersistenceBlock;
}

// ── Redacted shape (literal-typed secrets) ───────────────────────────────────

type RedactedToken = typeof REDACTED;

export interface RedactedRconBlock extends Omit<RconBlock, "password"> {
  password: RedactedToken;
}

export interface RedactedGameBlock extends Omit<GameBlock, "password" | "passwordAdmin"> {
  /** "<redacted>" when present; "" stays "" — empty isn't a secret. */
  password: RedactedToken | "";
  /** "<redacted>" when present; "" stays "". */
  passwordAdmin?: RedactedToken | "";
}

export interface RedactedPersistenceDatabase extends Omit<PersistenceDatabase, "options"> {
  options?: {
    headers?: Record<string, RedactedToken>;
    [key: string]: unknown;
  };
}

export interface RedactedPersistenceBlock extends Omit<PersistenceBlock, "databases"> {
  databases?: RedactedPersistenceDatabase[];
}

export interface RedactedServerConfig
  extends Omit<ServerConfig, "rcon" | "passwordAdmin" | "game" | "persistence"> {
  rcon?: RedactedRconBlock;
  passwordAdmin?: RedactedToken;
  game: RedactedGameBlock;
  persistence?: RedactedPersistenceBlock;
}

// ── The redactor ─────────────────────────────────────────────────────────────

/**
 * Convert a raw `ServerConfig` to its redacted form. Pure function — does
 * not mutate the input. Every known secret field is replaced with the
 * `REDACTED` token; everything else is preserved verbatim.
 *
 * Empty-string secrets (`password: ""`) are preserved as `""` rather than
 * marked redacted — an empty password isn't a leak risk and the visual
 * distinction lets callers see "no password set" vs "password set,
 * hidden."
 */
export function redactServerConfig(raw: ServerConfig): RedactedServerConfig {
  // The input is unvalidated JSON.parse output cast to ServerConfig.
  if (raw === null || typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error("server.json is not a JSON object at its root");
  }
  // Built explicitly (no spread) because the redacted types use literal-string
  // unions (`"<redacted>" | ""`) which a `...raw` spread would widen to `string`
  // — defeating the type-level guarantee. Verbose but checkable.
  const redacted: RedactedServerConfig = {
    dedicatedServerId: raw.dedicatedServerId,
    region: raw.region,
    bindAddress: raw.bindAddress,
    bindPort: raw.bindPort,
    publicAddress: raw.publicAddress,
    publicPort: raw.publicPort,
    a2s: raw.a2s,
    admins: raw.admins,
    game: redactGame(raw.game),
    crossPlatform: raw.crossPlatform,
    operating: raw.operating,
  };

  if (raw.rcon) {
    redacted.rcon = redactRcon(raw.rcon);
  }
  // Deprecated root location (pre-0.9.8.73), still redacted for legacy files.
  if (raw.passwordAdmin !== undefined) {
    redacted.passwordAdmin = REDACTED;
  }
  if (raw.persistence) {
    redacted.persistence = redactPersistence(raw.persistence);
  }

  return redacted;
}

function redactGame(game: GameBlock): RedactedGameBlock {
  // A server.json without a game object yields an empty game block, so the
  // callers' own "no game.scenarioId" / "no game.mods[]" messages are reached.
  const present = game !== null && typeof game === "object" && !Array.isArray(game);
  const raw = (present ? game : {}) as Partial<GameBlock>;
  const out = {
    name: raw.name,
    password: !present ? undefined : raw.password === "" ? "" : REDACTED,
    scenarioId: raw.scenarioId,
    maxPlayers: raw.maxPlayers,
    visible: raw.visible,
    gameProperties: raw.gameProperties,
    mods: raw.mods,
    supportedGameClientTypes: raw.supportedGameClientTypes,
  } as RedactedGameBlock;
  // A101: v0.9.8.73+ admin fields live under `game`; added only when present.
  if (raw.passwordAdmin !== undefined) out.passwordAdmin = raw.passwordAdmin === "" ? "" : REDACTED;
  if (raw.admins !== undefined) out.admins = raw.admins;
  if (raw.crossPlatform !== undefined) out.crossPlatform = raw.crossPlatform;
  return out;
}

function redactRcon(raw: RconBlock): RedactedRconBlock {
  return {
    address: raw.address,
    port: raw.port,
    password: REDACTED,
    permission: raw.permission,
    blacklist: raw.blacklist,
    whitelist: raw.whitelist,
    maxClients: raw.maxClients,
  };
}

function redactPersistence(raw: PersistenceBlock): RedactedPersistenceBlock {
  const out: RedactedPersistenceBlock = {
    driver: raw.driver,
    location: redactUriPassword(raw.location),
  };
  if (raw.databases) {
    out.databases = raw.databases.map((d) => redactPersistenceDb(d));
  }
  return out;
}

function redactPersistenceDb(d: PersistenceDatabase): RedactedPersistenceDatabase {
  const out: RedactedPersistenceDatabase = {
    type: d.type,
    name: d.name,
    uri: redactUriPassword(d.uri),
  };
  if (d.options) {
    const opts: RedactedPersistenceDatabase["options"] = {};
    for (const [k, v] of Object.entries(d.options)) {
      if (k === "headers" && v && typeof v === "object") {
        const headers: Record<string, RedactedToken> = {};
        for (const headerKey of Object.keys(v as Record<string, string>)) {
          headers[headerKey] = REDACTED;
        }
        opts.headers = headers;
      } else if (v === null || typeof v === "number" || typeof v === "boolean") {
        // Numbers, booleans and null (timeouts, flags) cannot carry a secret.
        (opts as Record<string, unknown>)[k] = v;
      } else {
        // An unknown string or nested value may be a credential.
        (opts as Record<string, unknown>)[k] = REDACTED;
      }
    }
    out.options = opts;
  }
  return out;
}

/**
 * Replace the password in a URI's userinfo (`scheme://user:pass@host`) with
 * the redacted token. A user name alone is kept.
 */
function redactUriPassword(uri: string | undefined): string | undefined {
  if (typeof uri !== "string") return uri;
  return uri.replace(
    /^([a-z][a-z0-9+.-]*:\/\/[^:@/?#]*):[^@]*@/i,
    `$1:${REDACTED}@`,
  );
}

/**
 * Stringify a redacted config for inline display in tool output. Pretty-
 * printed JSON with 2-space indent. Type-safe: only accepts
 * `RedactedServerConfig` — a raw config can't sneak through.
 */
export function stringifyRedacted(config: RedactedServerConfig): string {
  return JSON.stringify(config, null, 2);
}
