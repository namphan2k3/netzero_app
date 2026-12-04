import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { env } from "@/lib/env";
import type { SupportedOAuthProvider } from "./supabase-auth";

export const OAUTH_STATE_COOKIE = "nz_oauth_state";
const FACEBOOK_GRAPH_VERSION = "v19.0";

export interface OAuthUserProfile {
  provider: SupportedOAuthProvider;
  providerId: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
}

export interface SignedOAuthStatePayload {
  state: string;
  provider: SupportedOAuthProvider;
  redirectUri: string;
  exp: number;
}

function getProviderCredentials(provider: SupportedOAuthProvider): {
  clientId?: string;
  clientSecret?: string;
  redirectUri?: string;
} {
  if (provider === "google") {
    return {
      clientId: process.env.GOOGLE_CLIENT_ID?.trim() || env.GOOGLE_CLIENT_ID,
      clientSecret:
        process.env.GOOGLE_CLIENT_SECRET?.trim() || env.GOOGLE_CLIENT_SECRET,
      redirectUri:
        process.env.GOOGLE_REDIRECT_URI?.trim() || env.GOOGLE_REDIRECT_URI,
    };
  }
  return {
    clientId: process.env.FACEBOOK_CLIENT_ID?.trim() || env.FACEBOOK_CLIENT_ID,
    clientSecret:
      process.env.FACEBOOK_CLIENT_SECRET?.trim() || env.FACEBOOK_CLIENT_SECRET,
    redirectUri:
      process.env.FACEBOOK_REDIRECT_URI?.trim() || env.FACEBOOK_REDIRECT_URI,
  };
}

export function isDirectOAuthConfigured(
  provider: SupportedOAuthProvider,
): boolean {
  const creds = getProviderCredentials(provider);
  return Boolean(creds.clientId && creds.clientSecret);
}

export function resolveOAuthRedirectUri(
  provider: SupportedOAuthProvider,
  requestUrl: string,
): string {
  const explicit = getProviderCredentials(provider).redirectUri;
  if (explicit) return explicit;
  const origin = new URL(requestUrl).origin.replace(/\/+$/, "");
  return `${origin}/customer/auth/${provider}/callback`;
}

function stateSigningSecret(): string {
  if (env.CUSTOMER_SESSION_SECRET && env.CUSTOMER_SESSION_SECRET.length >= 16) {
    return env.CUSTOMER_SESSION_SECRET;
  }
  return "dev-only-oauth-state-signing-key-32chars";
}

export function createSignedOAuthState(
  provider: SupportedOAuthProvider,
  redirectUri: string,
): { state: string; cookieValue: string } {
  const state = randomBytes(24).toString("hex");
  const payload: SignedOAuthStatePayload = {
    state,
    provider,
    redirectUri,
    exp: Math.floor(Date.now() / 1000) + 600,
  };
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url",
  );
  const sig = createHmac("sha256", stateSigningSecret())
    .update(encoded)
    .digest("base64url");
  return { state, cookieValue: `${encoded}.${sig}` };
}

export function verifySignedOAuthState(
  cookieValue: string | undefined,
  expectedState: string | null,
): SignedOAuthStatePayload | null {
  if (!cookieValue || !expectedState) return null;
  const parts = cookieValue.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = createHmac("sha256", stateSigningSecret())
    .update(encoded)
    .digest("base64url");

  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8"),
    ) as SignedOAuthStatePayload;
    if (
      parsed.exp < Math.floor(Date.now() / 1000) ||
      parsed.state !== expectedState
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function buildDirectOAuthAuthorizeUrl(
  provider: SupportedOAuthProvider,
  redirectUri: string,
  state: string,
): { ok: true; url: string } | { ok: false; error: string } {
  const { clientId } = getProviderCredentials(provider);
  if (!clientId) {
    return {
      ok: false,
      error: `Thiếu cấu hình Client ID cho đăng nhập ${provider}.`,
    };
  }

  if (provider === "google") {
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: "email profile",
      state,
      prompt: "select_account",
    });
    return {
      ok: true,
      url: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
    };
  }

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "email,public_profile",
    state,
  });
  return {
    ok: true,
    url: `https://www.facebook.com/${FACEBOOK_GRAPH_VERSION}/dialog/oauth?${params.toString()}`,
  };
}

export async function exchangeDirectOAuthCode(
  provider: SupportedOAuthProvider,
  code: string,
  redirectUri: string,
): Promise<{ ok: true; profile: OAuthUserProfile } | { ok: false; error: string }> {
  const { clientId, clientSecret } = getProviderCredentials(provider);
  if (!clientId || !clientSecret) {
    return {
      ok: false,
      error: `Thiếu cấu hình OAuth cho nhà cung cấp ${provider}.`,
    };
  }

  try {
    if (provider === "google") {
      const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          grant_type: "authorization_code",
          code,
        }),
      });
      const tokenJson = (await tokenRes.json()) as {
        access_token?: string;
        error_description?: string;
      };
      if (!tokenRes.ok || !tokenJson.access_token) {
        return {
          ok: false,
          error:
            tokenJson.error_description ??
            "Không thể đổi mã xác thực Google OAuth.",
        };
      }

      const userRes = await fetch(
        "https://www.googleapis.com/oauth2/v2/userinfo",
        { headers: { Authorization: `Bearer ${tokenJson.access_token}` } },
      );
      const userJson = (await userRes.json()) as {
        id?: string;
        email?: string;
        name?: string;
        picture?: string;
      };
      if (!userRes.ok || !userJson.id || !userJson.email) {
        return {
          ok: false,
          error: "Không lấy được thông tin tài khoản Google.",
        };
      }
      return {
        ok: true,
        profile: {
          provider: "google",
          providerId: userJson.id,
          email: userJson.email.trim().toLowerCase(),
          fullName: userJson.name?.trim() || userJson.email.split("@")[0] || "User",
          avatarUrl: userJson.picture ?? null,
        },
      };
    }

    const fbTokenParams = new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      code,
    });
    const tokenRes = await fetch(
      `https://graph.facebook.com/${FACEBOOK_GRAPH_VERSION}/oauth/access_token?${fbTokenParams.toString()}`,
    );
    const tokenJson = (await tokenRes.json()) as {
      access_token?: string;
      error?: { message?: string };
    };
    if (!tokenRes.ok || !tokenJson.access_token) {
      return {
        ok: false,
        error:
          tokenJson.error?.message ??
          "Không thể đổi mã xác thực Facebook OAuth.",
      };
    }

    const fbUserParams = new URLSearchParams({
      fields: "id,name,email,picture.type(large)",
      access_token: tokenJson.access_token,
    });
    const userRes = await fetch(
      `https://graph.facebook.com/${FACEBOOK_GRAPH_VERSION}/me?${fbUserParams.toString()}`,
    );
    const userJson = (await userRes.json()) as {
      id?: string;
      name?: string;
      email?: string;
      picture?: { data?: { url?: string } };
      error?: { message?: string };
    };
    if (!userRes.ok || !userJson.id) {
      return {
        ok: false,
        error:
          userJson.error?.message ??
          "Không lấy được thông tin tài khoản Facebook.",
      };
    }
    if (!userJson.email) {
      return {
        ok: false,
        error:
          "Tài khoản Facebook chưa chia sẻ địa chỉ email. Vui lòng cấp quyền email hoặc đăng nhập bằng mật khẩu.",
      };
    }

    return {
      ok: true,
      profile: {
        provider: "facebook",
        providerId: userJson.id,
        email: userJson.email.trim().toLowerCase(),
        fullName: userJson.name?.trim() || userJson.email.split("@")[0] || "User",
        avatarUrl: userJson.picture?.data?.url ?? null,
      },
    };
  } catch {
    return {
      ok: false,
      error: "Không thể kết nối tới máy chủ xác thực mạng xã hội.",
    };
  }
}
