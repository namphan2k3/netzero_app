import "server-only";
import type { NextResponse } from "next/server";
import type { CustomerProfileEntity } from "@/features/customers/schema";
import { env } from "@/lib/env";
import { CUSTOMER_SESSION_COOKIE, signSessionToken } from "./session-token";

const SHORT_TTL_SECONDS = 60 * 60 * 24; // 1 day
const REMEMBER_TTL_SECONDS = 60 * 60 * 24 * 14; // 14 days

function isSecureCookie(): boolean {
  return env.NEXT_PUBLIC_SITE_URL.startsWith("https://");
}

export async function issueCustomerSessionCookie(
  response: NextResponse,
  customer: CustomerProfileEntity,
  rememberMe = true,
  minIssuedAtMs?: number,
): Promise<string> {
  const ttlSeconds = rememberMe ? REMEMBER_TTL_SECONDS : SHORT_TTL_SECONDS;
  const nowSec = Math.floor(Date.now() / 1000);
  const iat = minIssuedAtMs
    ? Math.max(nowSec, Math.ceil(minIssuedAtMs / 1000))
    : nowSec;

  const token = await signSessionToken("customer", {
    sub: customer.id,
    email: customer.email,
    role: customer.parent_customer_id === null ? "owner" : "sub_user",
    iat,
    ttlSeconds,
  });

  response.cookies.set(CUSTOMER_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureCookie(),
    path: "/",
    maxAge: ttlSeconds,
  });

  return token;
}

export function clearCustomerSessionCookie(response: NextResponse): void {
  response.cookies.set(CUSTOMER_SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: isSecureCookie(),
    path: "/",
    maxAge: 0,
  });
}
