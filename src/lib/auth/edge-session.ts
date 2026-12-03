export const CUSTOMER_SESSION_COOKIE = "nz_customer_session";
export const ADMIN_SESSION_COOKIE = "nz_admin_session";

function fromBase64UrlEdge(input: string): Uint8Array {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const padLen = (4 - (normalized.length % 4)) % 4;
  const bin = atob(normalized + "=".repeat(padLen));
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

function resolveEdgeSecret(aud: "customer" | "admin"): string | null {
  const configured =
    aud === "admin"
      ? process.env.ADMIN_SESSION_SECRET
      : process.env.CUSTOMER_SESSION_SECRET;
  if (configured && configured.length >= 32) {
    return configured;
  }
  if (process.env.NODE_ENV === "production") {
    return null;
  }
  return `dev-only-insecure-${aud}-secret-do-not-use-in-prod-32chars`;
}

async function verifyAudienceCookieEdge(
  aud: "customer" | "admin",
  token: string | undefined | null,
): Promise<boolean> {
  if (!token) return false;
  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [encodedPayload, encodedSig] = parts;
  if (!encodedPayload || !encodedSig) return false;

  try {
    const secret = resolveEdgeSecret(aud);
    if (!secret) return false;
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(secret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["verify"],
    );
    const sigBytes = fromBase64UrlEdge(encodedSig);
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
    if (!valid) return false;

    const decoded = JSON.parse(
      new TextDecoder().decode(fromBase64UrlEdge(encodedPayload)),
    ) as { aud?: string; exp?: number; sub?: string };

    const nowSec = Math.floor(Date.now() / 1000);
    return (
      decoded.aud === aud &&
      typeof decoded.sub === "string" &&
      typeof decoded.exp === "number" &&
      decoded.exp > nowSec
    );
  } catch {
    return false;
  }
}

/**
 * Edge-safe HMAC-SHA256 verification for Next.js Middleware (uses only Web Crypto + atob).
 */
export async function verifyCustomerCookieEdge(
  token: string | undefined | null,
): Promise<boolean> {
  return verifyAudienceCookieEdge("customer", token);
}

export async function verifyAdminCookieEdge(
  token: string | undefined | null,
): Promise<boolean> {
  return verifyAudienceCookieEdge("admin", token);
}
