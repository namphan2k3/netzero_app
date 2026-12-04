import "server-only";
import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import {
  buildDirectOAuthAuthorizeUrl,
  createSignedOAuthState,
  exchangeDirectOAuthCode,
  isDirectOAuthConfigured,
  OAUTH_STATE_COOKIE,
  resolveOAuthRedirectUri,
  verifySignedOAuthState,
  type OAuthUserProfile,
} from "@/lib/auth/direct-oauth";
import { issueCustomerSessionCookie } from "@/lib/auth/session-cookie";
import {
  buildSupabaseOAuthUrl,
  exchangeSupabaseOAuthCode,
  isOAuthProviderEnabled,
  syncSupabaseAuthUser,
  type SupportedOAuthProvider,
} from "@/lib/auth/supabase-auth";
import { env } from "@/lib/env";
import { createRequestId, logger } from "@/lib/logger";
import { sendTransactionalMail } from "@/lib/mail";
import { getCmsRepo, getCustomerRepo } from "@/lib/repo-factory";
import type { CustomerProfileEntity } from "./schema";

export function parseOAuthProvider(raw: string): SupportedOAuthProvider | null {
  if (raw === "google" || raw === "facebook") return raw;
  return null;
}

function redirectLoginWithError(
  requestUrl: string,
  message: string,
): NextResponse {
  const loginUrl = new URL("/customer/login", requestUrl);
  loginUrl.searchParams.set("error", message);
  const res = NextResponse.redirect(loginUrl);
  res.cookies.delete(OAUTH_STATE_COOKIE);
  return res;
}

/**
 * Nghiệp vụ đăng nhập OAuth 1:1 với bản Laravel gốc:
 * - Google (`GoogleAuthController.php`): tìm theo provider/email -> liên kết nếu đã có, hoặc tự tạo mới (`status = 0` chờ duyệt) + gửi mail mật khẩu & báo admin.
 * - Facebook (`SocialController.php`): chỉ đăng nhập/liên kết tài khoản đã đăng ký trước trên hệ thống.
 */
export async function authenticateCustomerWithOAuth(
  profile: OAuthUserProfile,
  requestId?: string,
): Promise<
  | { ok: true; customer: CustomerProfileEntity }
  | { ok: false; error: string }
> {
  const repo = getCustomerRepo();
  let customer = await repo.findByOAuthProvider(
    profile.provider,
    profile.providerId,
  );

  if (!customer) {
    customer = await repo.findByEmail(profile.email);
    if (customer) {
      customer =
        (await repo.linkOAuthAccount(customer.id, {
          provider: profile.provider,
          providerId: profile.providerId,
          avatarUrl: profile.avatarUrl,
          markEmailVerified: true,
        })) ?? customer;
    } else if (profile.provider === "google") {
      const randomPassword = randomBytes(6).toString("base64url");
      const created = await repo.createOAuthCustomer({
        provider: "google",
        providerId: profile.providerId,
        email: profile.email,
        fullName: profile.fullName,
        avatarUrl: profile.avatarUrl,
        status: 0,
      });

      if (env.DATA_SOURCE === "db") {
        await syncSupabaseAuthUser({
          userId: created.id,
          email: created.email,
          password: randomPassword,
          fullName: created.full_name ?? created.email,
        });
      }

      await sendTransactionalMail({
        to: created.email,
        subject: "Chào mừng bạn đến với hệ thống CIC NetZero 2050",
        text: `Tài khoản Google (${created.email}) đã được tạo và đang chờ quản trị viên phê duyệt. Mật khẩu dự phòng: ${randomPassword}`,
        purpose: "notification",
        requestId,
      });

      const settings = await getCmsRepo().getSiteSettings();
      if (settings?.mail_setup) {
        await sendTransactionalMail({
          to: settings.mail_setup,
          subject: `[CIC NetZero] Khách hàng mới đăng ký qua Google: ${created.email}`,
          text: `Khách hàng ${created.full_name ?? created.email} (${created.email}) vừa tạo tài khoản qua Google và đang chờ duyệt.`,
          purpose: "notification",
          requestId,
        });
      }

      return {
        ok: false,
        error: "Tài khoản chưa được admin phê duyệt. Vui lòng đợi!",
      };
    } else {
      return {
        ok: false,
        error: "Tài khoản chưa được đăng ký trên hệ thống.",
      };
    }
  }

  if (customer.status === 2) {
    return {
      ok: false,
      error: "Tài khoản đã bị khóa, vui lòng liên hệ admin để được hỗ trợ!",
    };
  }
  if (customer.status === 0) {
    return {
      ok: false,
      error: "Tài khoản chưa được admin phê duyệt. Vui lòng đợi!",
    };
  }

  const linked =
    (await repo.linkOAuthAccount(customer.id, {
      provider: profile.provider,
      providerId: profile.providerId,
      avatarUrl: profile.avatarUrl,
      markEmailVerified: profile.provider === "google",
    })) ?? customer;

  await repo.touchLastLogin(linked.id);
  return { ok: true, customer: linked };
}

export async function handleOAuthStart(
  request: Request,
  rawProvider: string,
): Promise<NextResponse> {
  const requestId = createRequestId();
  const provider = parseOAuthProvider(rawProvider);

  if (!provider || !isOAuthProviderEnabled(provider)) {
    return redirectLoginWithError(
      request.url,
      "Phương thức đăng nhập OAuth này hiện chưa được kích hoạt.",
    );
  }

  if (isDirectOAuthConfigured(provider)) {
    const redirectUri = resolveOAuthRedirectUri(provider, request.url);
    const { state, cookieValue } = createSignedOAuthState(
      provider,
      redirectUri,
    );
    const authResult = buildDirectOAuthAuthorizeUrl(
      provider,
      redirectUri,
      state,
    );
    if (!authResult.ok) {
      return redirectLoginWithError(request.url, authResult.error);
    }
    const response = NextResponse.redirect(authResult.url);
    const isHttps =
      request.headers.get("x-forwarded-proto") === "https" ||
      new URL(request.url).protocol === "https:";
    response.cookies.set(OAUTH_STATE_COOKIE, cookieValue, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: 600,
    });
    return response;
  }

  const callbackUrl = `${new URL(request.url).origin}/api/auth/callback`;
  const result = await buildSupabaseOAuthUrl(provider, callbackUrl);
  if (!result.ok) {
    logger.warn("OAuth redirect unavailable", {
      module: "auth",
      action: "oauthStart",
      requestId,
      meta: { provider, reason: result.error },
    });
    return redirectLoginWithError(request.url, result.error);
  }
  return NextResponse.redirect(result.url);
}

export async function handleOAuthCallback(
  request: NextRequest,
  forcedProvider?: string,
): Promise<NextResponse> {
  const requestId = createRequestId();
  const url = new URL(request.url);
  const errorParam = url.searchParams.get("error");
  if (errorParam) {
    return redirectLoginWithError(
      request.url,
      "Bạn đã hủy đăng nhập mạng xã hội hoặc nhà cung cấp từ chối xác thực.",
    );
  }

  const code = url.searchParams.get("code");
  if (!code) {
    return redirectLoginWithError(
      request.url,
      "Thiếu mã xác thực OAuth từ nhà cung cấp.",
    );
  }

  const stateParam = url.searchParams.get("state");
  const stateCookie = request.cookies.get(OAUTH_STATE_COOKIE)?.value;
  const verifiedState = verifySignedOAuthState(stateCookie, stateParam);

  if (verifiedState) {
    const expectedProvider = forcedProvider
      ? parseOAuthProvider(forcedProvider)
      : verifiedState.provider;
    if (!expectedProvider || expectedProvider !== verifiedState.provider) {
      return redirectLoginWithError(
        request.url,
        "Phiên xác thực OAuth không hợp lệ. Vui lòng thử lại.",
      );
    }

    const exchanged = await exchangeDirectOAuthCode(
      verifiedState.provider,
      code,
      verifiedState.redirectUri,
    );
    if (!exchanged.ok) {
      logger.warn("Direct OAuth exchange failed", {
        module: "auth",
        action: "oauthCallback",
        requestId,
        meta: { provider: verifiedState.provider, error: exchanged.error },
      });
      return redirectLoginWithError(request.url, exchanged.error);
    }

    const authResult = await authenticateCustomerWithOAuth(
      exchanged.profile,
      requestId,
    );
    if (!authResult.ok) {
      return redirectLoginWithError(request.url, authResult.error);
    }

    const response = NextResponse.redirect(new URL("/", request.url));
    response.cookies.delete(OAUTH_STATE_COOKIE);
    await issueCustomerSessionCookie(response, authResult.customer, true);
    return response;
  }

  // Fallback for Supabase GoTrue OAuth flow when using /api/auth/callback without direct state cookie
  if (!forcedProvider) {
    const exchanged = await exchangeSupabaseOAuthCode(code);
    if (!exchanged.ok) {
      return redirectLoginWithError(request.url, exchanged.error);
    }
    const customer = await getCustomerRepo().findByEmail(exchanged.email);
    if (!customer || customer.status !== 1) {
      return redirectLoginWithError(
        request.url,
        "Email OAuth chưa được đăng ký hoặc đang chờ kích hoạt trên CIC NetZero.",
      );
    }
    const response = NextResponse.redirect(new URL("/", request.url));
    await issueCustomerSessionCookie(response, customer, true);
    return response;
  }

  return redirectLoginWithError(
    request.url,
    "Phiên xác thực OAuth đã hết hạn hoặc không hợp lệ. Vui lòng đăng nhập lại.",
  );
}
