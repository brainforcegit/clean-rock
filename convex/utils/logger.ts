import type { Id } from "../_generated/dataModel";

type LogLevel = "audit" | "info" | "warn" | "error";

type UserRef = {
  convexUserId?: Id<"users"> | string;
  djangoUserId?: string;
  email?: string;
};

type LogMeta = Record<string, any> | undefined;

const SENSITIVE_KEYS = new Set([
  "authorization",
  "authorizationtoken",
  "authtoken",
  "token",
  "accesstoken",
  "refreshtoken",
  "password",
  "apikey",
  "api_key",
  "apiKey",
  "secret",
]);

function isSensitiveKey(key: string): boolean {
  const k = key.trim();
  const lower = k.toLowerCase();
  if (SENSITIVE_KEYS.has(lower)) return true;
  // Exact generic key names
  if (lower === "key" || lower === "auth") return true;
  // Common secret suffixes (do not match substrings like "keyword")
  if (/(token|secret)$/i.test(k)) return true;
  // Authorization header variations
  if (lower === "authorization" || lower === "authorizationtoken") return true;
  return false;
}

function redact(value: any): any {
  if (value == null) return value;
  if (typeof value === "string") {
    // Redact long strings that look like secrets
    if (value.length > 80) return "[redacted]";
    return value;
  }
  if (Array.isArray(value)) return value.map((v) => redact(v));
  if (typeof value === "object") {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(value)) {
      if (isSensitiveKey(k)) {
        out[k] = "[redacted]";
      } else {
        out[k] = redact(v);
      }
    }
    return out;
  }
  return value;
}

function baseLog(level: LogLevel, event: string, user?: UserRef, meta?: LogMeta) {
  const payload = {
    ts: Date.now(),
    level,
    event,
    user: user ? { ...user } : undefined,
    meta: redact(meta),
  };
  if (level === "error") console.error("[AUDIT]", JSON.stringify(payload));
  else if (level === "warn") console.warn("[AUDIT]", JSON.stringify(payload));
  else console.log("[AUDIT]", JSON.stringify(payload));
}

export const logAudit = (event: string, user?: UserRef, meta?: LogMeta) =>
  baseLog("audit", event, user, meta);
export const logInfo = (event: string, user?: UserRef, meta?: LogMeta) =>
  baseLog("info", event, user, meta);
export const logWarn = (event: string, user?: UserRef, meta?: LogMeta) =>
  baseLog("warn", event, user, meta);
export const logError = (event: string, user?: UserRef, meta?: LogMeta) =>
  baseLog("error", event, user, meta);

export type { UserRef };
