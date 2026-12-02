import "server-only";
import { env } from "@/lib/env";

export const CUSTOMER_SESSION_COOKIE = "nz_customer_session";
export const ADMIN_SESSION_COOKIE = "nz_admin_session";

export type SessionAudience = "customer" | "admin";

export interface SessionPayload {
  aud: SessionAudience;
  sub: string;
  email: string;
  role: string;
  iat: number;
  exp: number;
}

const DEFAULT_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

function resolveSigningSecret(aud: SessionAudience): string {
  const configured =
    aud === "admin" ? env.ADMIN_SESSION_SECRET : env.CUSTOMER_SESSION_SECRET;
  if (configured && configured.length >= 32) {
    return configured;
  }
  if (env.NODE_ENV === "production") {
    throw new Error(
      `[CIC NetZero Auth] Thiếu ${aud.toUpperCase()}_SESSION_SECRET (>= 32 ký tự) trên Production.`,
    );
  }
  return `dev-only-insecure-${aud}-secret-do-not-use-in-prod-32chars`;
}

function toBase64Url(input: Uint8Array): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function fromBase64Url(input: string): Uint8Array {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const padLen = (4 - (normalized.length % 4)) % 4;
  return new Uint8Array(
    Buffer.from(normalized + "=".repeat(padLen), "base64"),
  );
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"],
  );
}

export async function signSessionToken(
  aud: SessionAudience,
  claims: Omit<SessionPayload, "aud" | "iat" | "exp"> & {
    iat?: number;
    ttlSeconds?: number;
  },
): Promise<string> {
  const nowSec = claims.iat ?? Math.floor(Date.now() / 1000);
  const payload: SessionPayload = {
    aud,
    sub: claims.sub,
    email: claims.email,
    role: claims.role,
    iat: nowSec,
    exp: nowSec + (claims.ttlSeconds ?? DEFAULT_TTL_SECONDS),
  };

  const encodedPayload = toBase64Url(
    new TextEncoder().encode(JSON.stringify(payload)),
  );
  const key = await importHmacKey(resolveSigningSecret(aud));
  const sig = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(encodedPayload),
  );

  return `${encodedPayload}.${toBase64Url(new Uint8Array(sig))}`;
}

export async function verifySessionToken(
  aud: SessionAudience,
  token: string | undefined | null,
  nowSec = Math.floor(Date.now() / 1000),
): Promise<SessionPayload | null> {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encodedPayload, encodedSig] = parts;
  if (!encodedPayload || !encodedSig) return null;

  try {
    const key = await importHmacKey(resolveSigningSecret(aud));
    const sigBytes = fromBase64Url(encodedSig);
    const sigBuffer = sigBytes.buffer.slice(
      sigBytes.byteOffset,
      sigBytes.byteOffset + sigBytes.byteLength,
    ) as ArrayBuffer;
    const valid = await crypto.subtle.verify(
      "HMAC",
      key,
      sigBuffer,
      new TextEncoder().encode(encodedPayload),
    );
    if (!valid) return null;

    const decoded = JSON.parse(
      new TextDecoder().decode(fromBase64Url(encodedPayload)),
    ) as Partial<SessionPayload>;

    if (
      decoded.aud !== aud ||
      typeof decoded.sub !== "string" ||
      typeof decoded.email !== "string" ||
      typeof decoded.role !== "string" ||
      typeof decoded.iat !== "number" ||
      typeof decoded.exp !== "number"
    ) {
      return null;
    }

    if (decoded.exp <= nowSec) {
      return null;
    }

    return decoded as SessionPayload;
  } catch {
    return null;
  }
}

/**
 * Kiểm tra token có bị thu hồi sau sự kiện khóa tài khoản / đổi mật khẩu (`session_revoked_at`) hay không.
 */
export function isSessionRevoked(
  issuedAtSec: number,
  sessionRevokedAt: string | null | undefined,
): boolean {
  if (!sessionRevokedAt) return false;
  const revokedMs = Date.parse(sessionRevokedAt);
  if (!Number.isFinite(revokedMs)) return false;
  return issuedAtSec * 1000 < revokedMs;
}
