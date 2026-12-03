import { NextResponse } from "next/server";
import { clearAdminSessionCookie } from "@/lib/auth/session-cookie";
import { createRequestId } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function POST() {
  const requestId = createRequestId();
  const res = NextResponse.json(
    { ok: true },
    { status: 200, headers: { "X-Request-Id": requestId } },
  );
  clearAdminSessionCookie(res);
  return res;
}
