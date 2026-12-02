import "server-only";
import crypto from "node:crypto";
import { env } from "@/lib/env";

export type LogLevel = "debug" | "info" | "warn" | "error";

const LEVEL_WEIGHT: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

const SENSITIVE_KEY_PATTERN =
  /(pass(word|phrase)?|secret|token|authorization|cookie|api[-_]?key|service[-_]?role|private[-_]?key|otp|credential)/i;

const SENSITIVE_VALUE_PATTERNS: RegExp[] = [
  /\b(?:sb_secret_[0-9A-Za-z_-]{16,}|sbp_[0-9a-f]{24,})\b/g,
  /\bGOCSPX-[0-9A-Za-z_-]{16,}\b/g,
  /\bAIzaSy[0-9A-Za-z_-]{20,}\b/g,
  /postgres(?:ql)?:\/\/[^/\s:@]+:[^@\s"'`]+@/gi,
  /\bBearer\s+[A-Za-z0-9\-._~+/]+=*/gi,
];

export interface LogContext {
  module: string;
  action: string;
  requestId?: string;
  actorId?: string | null;
  companyId?: string | null;
  durationMs?: number;
  meta?: Record<string, unknown>;
  error?: unknown;
}

export interface StructuredLogEntry {
  timestamp: string;
  level: LogLevel;
  service: "cic-netzero-web";
  module: string;
  action: string;
  message: string;
  requestId: string;
  actorId?: string | null;
  companyId?: string | null;
  durationMs?: number;
  meta?: Record<string, unknown>;
  error?: {
    name: string;
    message: string;
    code?: string;
    stack?: string;
  };
}

export type LogSink = (entry: StructuredLogEntry) => void | Promise<void>;

let externalErrorSink: LogSink | null = null;

/**
 * Cho phép tầng Persistence (Giai đoạn 1) gắn sink để đẩy log `warn`/`error` vào `cic_netzero.system_error_logs`.
 */
export function registerLogSink(sink: LogSink | null): void {
  externalErrorSink = sink;
}

export function createRequestId(): string {
  return crypto.randomUUID();
}

function redactString(raw: string): string {
  let result = raw;
  for (const pattern of SENSITIVE_VALUE_PATTERNS) {
    result = result.replace(pattern, "[REDACTED]");
  }
  return result;
}

export function redactSensitiveValue(value: unknown, depth = 0): unknown {
  if (depth > 6) return "[TRUNCATED]";
  if (value === null || value === undefined) return value;

  if (typeof value === "string") {
    return redactString(value);
  }
  if (typeof value === "number" || typeof value === "boolean") {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => redactSensitiveValue(item, depth + 1));
  }
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (SENSITIVE_KEY_PATTERN.test(key)) {
        out[key] = "[REDACTED]";
      } else {
        out[key] = redactSensitiveValue(val, depth + 1);
      }
    }
    return out;
  }
  return String(value);
}

function serializeError(err: unknown): StructuredLogEntry["error"] {
  if (!err) return undefined;
  if (err instanceof Error) {
    const maybeCode = (err as { code?: unknown }).code;
    return {
      name: err.name,
      message: redactString(err.message),
      ...(typeof maybeCode === "string" ? { code: maybeCode } : {}),
      ...(env.NODE_ENV !== "production" && err.stack
        ? { stack: redactString(err.stack) }
        : {}),
    };
  }
  return {
    name: "UnknownError",
    message: redactString(String(err)),
  };
}

export function buildLogEntry(
  level: LogLevel,
  message: string,
  ctx: LogContext,
): StructuredLogEntry {
  const entry: StructuredLogEntry = {
    timestamp: new Date().toISOString(),
    level,
    service: "cic-netzero-web",
    module: ctx.module,
    action: ctx.action,
    message: redactString(message),
    requestId: ctx.requestId ?? createRequestId(),
  };

  if (ctx.actorId !== undefined) entry.actorId = ctx.actorId;
  if (ctx.companyId !== undefined) entry.companyId = ctx.companyId;
  if (ctx.durationMs !== undefined) entry.durationMs = ctx.durationMs;
  if (ctx.meta) {
    entry.meta = redactSensitiveValue(ctx.meta) as Record<string, unknown>;
  }
  if (ctx.error !== undefined) {
    entry.error = serializeError(ctx.error);
  }
  return entry;
}

function emit(level: LogLevel, message: string, ctx: LogContext): StructuredLogEntry {
  const entry = buildLogEntry(level, message, ctx);
  const minWeight = LEVEL_WEIGHT[env.LOG_LEVEL];
  if (LEVEL_WEIGHT[level] < minWeight) {
    return entry;
  }

  const serialized = JSON.stringify(entry);
  if (level === "error") {
    process.stderr.write(`${serialized}\n`);
  } else {
    process.stdout.write(`${serialized}\n`);
  }

  if (externalErrorSink && (level === "warn" || level === "error")) {
    void Promise.resolve(externalErrorSink(entry)).catch(() => {
      // Không để lỗi sink làm sập luồng xử lý nghiệp vụ chính
    });
  }

  return entry;
}

export const logger = {
  debug: (message: string, ctx: LogContext) => emit("debug", message, ctx),
  info: (message: string, ctx: LogContext) => emit("info", message, ctx),
  warn: (message: string, ctx: LogContext) => emit("warn", message, ctx),
  error: (message: string, ctx: LogContext) => emit("error", message, ctx),

  async withTiming<T>(
    ctx: Omit<LogContext, "durationMs">,
    fn: () => Promise<T>,
  ): Promise<T> {
    const start = Date.now();
    const requestId = ctx.requestId ?? createRequestId();
    try {
      const result = await fn();
      emit("info", `${ctx.module}.${ctx.action} succeeded`, {
        ...ctx,
        requestId,
        durationMs: Date.now() - start,
      });
      return result;
    } catch (error) {
      emit("error", `${ctx.module}.${ctx.action} failed`, {
        ...ctx,
        requestId,
        durationMs: Date.now() - start,
        error,
      });
      throw error;
    }
  },
};
