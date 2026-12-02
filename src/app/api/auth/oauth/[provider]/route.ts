import { NextResponse } from "next/server";
import {
  buildSupabaseOAuthUrl,
  isOAuthProviderEnabled,
  type SupportedOAuthProvider,
} from "@/lib/auth/supabase-auth";
import { env } from "@/lib/env";
import { createRequestId, logger } from "@/lib/logger";

function parseProvider(raw: string): SupportedOAuthProvider | null {
  if (raw === "google" || raw === "facebook") return raw;
  return null;
}

export async function GET(
  request: Request,
  context: { params: { provider: string } },
) {
  const requestId = createRequestId();
  const provider = parseProvider(context.params.provider);

  if (!provider || !isOAuthProviderEnabled(provider)) {
    const fallback = new URL("/customer/login", request.url);
    fallback.searchParams.set(
      "error",
      "Phương thức đăng nhập OAuth này hiện chưa được kích hoạt.",
    );
    return NextResponse.redirect(fallback);
  }

  const callbackUrl = `${env.NEXT_PUBLIC_SITE_URL.replace(/\/+$/, "")}/api/auth/callback`;
  const result = await buildSupabaseOAuthUrl(provider, callbackUrl);

  if (!result.ok) {
    logger.warn("OAuth redirect unavailable", {
      module: "auth",
      action: "oauthStart",
      requestId,
      meta: { provider, reason: result.error },
    });
    const loginUrl = new URL("/customer/login", request.url);
    loginUrl.searchParams.set("error", result.error);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.redirect(result.url);
}
