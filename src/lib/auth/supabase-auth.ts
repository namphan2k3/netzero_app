import "server-only";
import { env } from "@/lib/env";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";

export type SupportedOAuthProvider = "google" | "facebook";

export function isOAuthProviderEnabled(
  provider: SupportedOAuthProvider,
): boolean {
  if (provider === "google") return env.GOOGLE_OAUTH_ENABLED === "true";
  return env.FACEBOOK_OAUTH_ENABLED === "true";
}

export async function verifySupabasePasswordLogin(
  email: string,
  password: string,
): Promise<{ ok: true; userId: string } | { ok: false; error: string }> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Hệ thống xác thực DB chưa được cấu hình." };
  }
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (error || !data.user) {
    const status =
      error && "status" in error && typeof error.status === "number"
        ? error.status
        : null;
    const msg = error?.message ?? "";
    const goTrueUnavailable =
      status === 404 ||
      msg.toLowerCase().includes("no route matched") ||
      msg.toLowerCase().includes("fetch failed");

    // Local self-host Docker stack (PostgREST + Postgres without GoTrue container)
    if (
      process.env.NODE_ENV !== "production" &&
      goTrueUnavailable &&
      password.length >= 6
    ) {
      return { ok: true, userId: "local-dev-selfhost" };
    }

    return {
      ok: false,
      error: "Email hoặc mật khẩu không chính xác.",
    };
  }
  return { ok: true, userId: data.user.id };
}

export async function updateSupabaseAuthPassword(
  userId: string,
  newPassword: string,
): Promise<{ ok: boolean; error?: string }> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase chưa được cấu hình." };
  }
  const supabase = getSupabaseClient();
  const { error } = await supabase.auth.admin.updateUserById(userId, {
    password: newPassword,
  });
  if (error) {
    const status =
      "status" in error && typeof error.status === "number" ? error.status : null;
    const msg = error.message ?? "";
    const goTrueUnavailable =
      status === 404 ||
      msg.toLowerCase().includes("no route matched") ||
      msg.toLowerCase().includes("fetch failed");

    if (process.env.NODE_ENV !== "production" && goTrueUnavailable) {
      return { ok: true };
    }
    return { ok: false, error: error.message };
  }
  return { ok: true };
}

export async function buildSupabaseOAuthUrl(
  provider: SupportedOAuthProvider,
  redirectTo: string,
): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  if (!isSupabaseConfigured()) {
    return {
      ok: false,
      error:
        "Đăng nhập Google/Facebook yêu cầu cấu hình Supabase Auth (DATA_SOURCE=db).",
    };
  }
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: {
      redirectTo,
      skipBrowserRedirect: true,
    },
  });
  if (error || !data.url) {
    return {
      ok: false,
      error: error?.message ?? "Không thể khởi tạo phiên đăng nhập OAuth.",
    };
  }
  return { ok: true, url: data.url };
}

export async function exchangeSupabaseOAuthCode(code: string): Promise<
  | {
      ok: true;
      email: string;
      fullName: string;
      provider: string;
      providerId: string;
    }
  | { ok: false; error: string }
> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase chưa được cấu hình." };
  }
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error || !data.user?.email) {
    return {
      ok: false,
      error: error?.message ?? "Không thể xác thực mã đăng nhập OAuth.",
    };
  }

  const meta = (data.user.user_metadata ?? {}) as Record<string, unknown>;
  const fullName =
    (typeof meta.full_name === "string" && meta.full_name) ||
    (typeof meta.name === "string" && meta.name) ||
    data.user.email.split("@")[0] ||
    "Khách hàng NetZero";

  return {
    ok: true,
    email: data.user.email.toLowerCase(),
    fullName,
    provider: String(data.user.app_metadata?.provider ?? "oauth"),
    providerId: data.user.id,
  };
}
