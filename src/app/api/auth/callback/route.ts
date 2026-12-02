import { NextResponse } from "next/server";
import { customersService } from "@/features/customers/service";
import { issueCustomerSessionCookie } from "@/lib/auth/session-cookie";
import { exchangeSupabaseOAuthCode } from "@/lib/auth/supabase-auth";
import { createRequestId, logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const requestId = createRequestId();
  const url = new URL(request.url);
  const code = url.searchParams.get("code");

  if (!code) {
    const loginUrl = new URL("/customer/login", request.url);
    loginUrl.searchParams.set("error", "Thiếu mã xác thực OAuth từ nhà cung cấp.");
    return NextResponse.redirect(loginUrl);
  }

  const exchanged = await exchangeSupabaseOAuthCode(code);
  if (!exchanged.ok) {
    logger.warn("OAuth code exchange failed", {
      module: "auth",
      action: "oauthCallback",
      requestId,
      meta: { error: exchanged.error },
    });
    const loginUrl = new URL("/customer/login", request.url);
    loginUrl.searchParams.set("error", exchanged.error);
    return NextResponse.redirect(loginUrl);
  }

  const customer = await customersService.getByEmail(exchanged.email);
  if (!customer || customer.status !== 1) {
    const loginUrl = new URL("/customer/login", request.url);
    loginUrl.searchParams.set(
      "error",
      "Email OAuth chưa được đăng ký hoặc đang chờ kích hoạt trên CIC NetZero.",
    );
    return NextResponse.redirect(loginUrl);
  }

  const response = NextResponse.redirect(new URL("/", request.url));
  await issueCustomerSessionCookie(response, customer, true);
  return response;
}
