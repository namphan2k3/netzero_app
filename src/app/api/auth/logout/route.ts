import { NextResponse } from "next/server";
import { clearCustomerSessionCookie } from "@/lib/auth/session-cookie";
import { createRequestId, logger } from "@/lib/logger";

export async function POST() {
  const requestId = createRequestId();
  const response = NextResponse.json(
    { ok: true, message: "Đã đăng xuất khỏi hệ thống." },
    { status: 200, headers: { "X-Request-Id": requestId } },
  );
  clearCustomerSessionCookie(response);
  logger.info("Customer logged out", {
    module: "auth",
    action: "logout",
    requestId,
  });
  return response;
}
