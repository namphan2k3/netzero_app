import { describe, it, expect, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { parseEnv, validateProductionEnv } from "@/lib/env";
import { buildLogEntry, redactSensitiveValue } from "@/lib/logger";
import { resolveDataSource } from "@/lib/repo-factory";
import {
  ensureUuid,
  isForeignKeyViolationError,
  isUniqueViolationError,
  isValidUuid,
  translatePgError,
} from "@/lib/types";

describe("Environment, Structured Logger & Core Types", () => {
  it("parses default development env safely and isolates cic_netzero schema", () => {
    const parsed = parseEnv({});
    expect(parsed.DATA_SOURCE).toBe("mock");
    expect(parsed.SUPABASE_DB_SCHEMA).toBe("cic_netzero");
    expect(parsed.SUPABASE_STORAGE_BUCKET).toBe("cic-netzero-public");
    expect(parsed.SUPABASE_PRIVATE_DOCS_BUCKET).toBe("cic-netzero-private-docs");
    expect(parsed.MAIL_MODE).toBe("mock");
  });

  it("blocks DATA_SOURCE=mock or missing secrets in production", () => {
    expect(() =>
      validateProductionEnv({
        NODE_ENV: "production",
        DATA_SOURCE: "mock",
      }),
    ).toThrow(/DATA_SOURCE=db/);

    expect(() =>
      validateProductionEnv({
        NODE_ENV: "production",
        DATA_SOURCE: "db",
        SUPABASE_URL: "https://example.supabase.co",
        SUPABASE_SERVICE_ROLE_KEY: "test-key",
        ADMIN_SESSION_SECRET: "short",
        CUSTOMER_SESSION_SECRET: "short",
      }),
    ).toThrow(/32/);

    expect(() =>
      validateProductionEnv({
        NODE_ENV: "production",
        DATA_SOURCE: "db",
        SUPABASE_URL: "https://example.supabase.co",
        SUPABASE_SERVICE_ROLE_KEY: "valid-service-role-key",
        ADMIN_SESSION_SECRET: "a".repeat(32),
        CUSTOMER_SESSION_SECRET: "b".repeat(32),
      }),
    ).not.toThrow();
  });

  it("redacts sensitive keys and secret token patterns in structured logs", () => {
    const redacted = redactSensitiveValue({
      email: "user@cic.com.vn",
      password: "super-secret-password",
      nested: {
        authorization: "Bearer abc.def.ghi",
        note: "leaked GOCSPX-1234567890abcdefghij and sb_secret_abcdefghijklmnopqrst",
      },
    }) as Record<string, unknown>;

    expect(redacted.email).toBe("user@cic.com.vn");
    expect(redacted.password).toBe("[REDACTED]");
    const nested = redacted.nested as Record<string, unknown>;
    expect(nested.authorization).toBe("[REDACTED]");
    expect(String(nested.note)).not.toContain("GOCSPX-");
    expect(String(nested.note)).not.toContain("sb_secret_");
  });

  it("builds structured JSON log entries with correlation requestId", () => {
    const entry = buildLogEntry("error", "Failed auth", {
      module: "auth",
      action: "login",
      meta: { password: "secret", email: "a@b.com" },
      error: new Error("Invalid credentials"),
    });

    expect(entry.service).toBe("cic-netzero-web");
    expect(entry.level).toBe("error");
    expect(isValidUuid(entry.requestId)).toBe(true);
    expect(entry.meta?.password).toBe("[REDACTED]");
    expect(entry.meta?.email).toBe("a@b.com");
    expect(entry.error?.message).toBe("Invalid credentials");
  });

  it("supports per-entity DATA_SOURCE override via resolveDataSource", () => {
    expect(resolveDataSource("scopes", { DATA_SOURCE_SCOPES: "db" })).toBe("db");
    expect(resolveDataSource("scopes", { DATA_SOURCE_SCOPES: "mock" })).toBe("mock");
    expect(resolveDataSource("unknown", {})).toBe("mock");
  });

  it("ensures RFC 4122 UUIDs and translates PostgreSQL error codes", () => {
    const valid = "11111111-1111-4111-8111-000000000001";
    expect(ensureUuid(valid)).toBe(valid);
    expect(isValidUuid(ensureUuid("temp-123"))).toBe(true);
    expect(isForeignKeyViolationError({ code: "23503" })).toBe(true);
    expect(isUniqueViolationError({ code: "23505" })).toBe(true);
    expect(translatePgError({ code: "23505" })).toContain("trùng lặp");
  });
});
