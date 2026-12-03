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

function isGoTrueUnavailableError(error: { status?: number; message?: string }): boolean {
  const status = typeof error.status === "number" ? error.status : null;
  const msg = (error.message ?? "").toLowerCase();
  return (
    status === 404 ||
    msg.includes("no route matched") ||
    msg.includes("fetch failed")
  );
}

export async function syncSupabaseAuthUser(params: {
  userId?: string;
  email: string;
  password: string;
  fullName?: string;
  role?: string;
}): Promise<{ ok: boolean; authUserId?: string; error?: string }> {
  if (!isSupabaseConfigured()) {
    return { ok: false, error: "Supabase chưa được cấu hình." };
  }
  const supabase = getSupabaseClient();
  const normalizedEmail = params.email.trim().toLowerCase();

  if (params.userId) {
    const { data: updated, error: updErr } =
      await supabase.auth.admin.updateUserById(params.userId, {
        password: params.password,
        email_confirm: true,
      });
    if (!updErr && updated.user) {
      return { ok: true, authUserId: updated.user.id };
    }
    if (updErr && process.env.NODE_ENV !== "production" && isGoTrueUnavailableError(updErr)) {
      return { ok: true, authUserId: params.userId };
    }
  }

  const { data: created, error: createErr } =
    await supabase.auth.admin.createUser({
      id: params.userId,
      email: normalizedEmail,
      password: params.password,
      email_confirm: true,
      user_metadata: {
        full_name: params.fullName ?? normalizedEmail,
        ...(params.role ? { role: params.role } : {}),
      },
    });
  if (!createErr && created.user) {
    return { ok: true, authUserId: created.user.id };
  }
  if (createErr && process.env.NODE_ENV !== "production" && isGoTrueUnavailableError(createErr)) {
    return { ok: true, authUserId: params.userId };
  }
  return {
    ok: false,
    error: createErr?.message ?? "Không thể đồng bộ tài khoản xác thực.",
  };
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
    if (process.env.NODE_ENV !== "production" && isGoTrueUnavailableError(error)) {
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
