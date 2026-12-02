"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, LogIn, Sparkles } from "lucide-react";

interface LoginFormProps {
  nextPath?: string;
  initialError?: string;
  isMockMode: boolean;
}

export function LoginForm({
  nextPath = "/",
  initialError,
  isMockMode,
}: LoginFormProps) {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(initialError ?? null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password, rememberMe }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        code?: string;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        if (data.code === "EMAIL_UNVERIFIED") {
          router.push(
            `/customer/active?email=${encodeURIComponent(identifier.trim())}`,
          );
          return;
        }
        setError(data.error ?? "Đăng nhập thất bại. Vui lòng kiểm tra lại.");
        return;
      }

      const safeNext =
        nextPath.startsWith("/") && !nextPath.startsWith("//") ? nextPath : "/";
      router.push(safeNext);
      router.refresh();
    } catch {
      setError("Không thể kết nối tới máy chủ. Vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemoAccount() {
    setIdentifier("customer-368@mock.netzero.local");
    setPassword("123456");
    setError(null);
  }

  return (
    <div className="space-y-5">
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-caption-pill font-medium text-rose-800"
        >
          {error}
        </div>
      )}

      {isMockMode && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-brand-primary-light px-3.5 py-2.5 text-caption-min text-emerald-900">
          <div className="flex items-center gap-2">
            <Sparkles
              className="h-4 w-4 shrink-0 text-brand-primary"
              aria-hidden="true"
            />
            <span>
              Chế độ dữ liệu mẫu:{" "}
              <strong className="font-bold">customer-368@mock.netzero.local</strong>
            </span>
          </div>
          <button
            type="button"
            onClick={fillDemoAccount}
            className="rounded-lg bg-brand-primary px-2.5 py-1 text-caption-min font-bold text-white transition hover:bg-brand-primary-hover"
          >
            Điền nhanh
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="login-identifier"
            className="mb-1.5 block text-caption-pill font-semibold text-slate-700"
          >
            Email, tên đăng nhập hoặc số điện thoại
          </label>
          <input
            id="login-identifier"
            name="identifier"
            type="text"
            autoComplete="username"
            required
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="Nhập email, tên đăng nhập hoặc số điện thoại"
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-body-sub text-slate-900 placeholder:text-slate-400 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor="login-password"
              className="block text-caption-pill font-semibold text-slate-700"
            >
              Mật khẩu
            </label>
            <Link
              href="/customer/forget-password"
              className="text-caption-min font-semibold text-brand-primary hover:text-brand-primary-hover hover:underline"
            >
              Quên mật khẩu?
            </Link>
          </div>
          <div className="relative">
            <input
              id="login-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Nhập mật khẩu của bạn"
              className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-3.5 pr-11 text-body-sub text-slate-900 placeholder:text-slate-400 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-500 hover:text-slate-700"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-caption-pill text-slate-600">
          <input
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-brand-primary focus:ring-brand-primary"
          />
          <span>Nhớ tài khoản đăng nhập</span>
        </label>

        <button
          type="submit"
          disabled={submitting}
          className="btn-lg inline-flex w-full items-center justify-center gap-2 bg-brand-primary text-white shadow-sm transition hover:bg-brand-primary-hover disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <LogIn className="h-4 w-4" aria-hidden="true" />
          )}
          <span>{submitting ? "Đang xác thực..." : "Đăng nhập"}</span>
        </button>
      </form>

      <div className="relative flex items-center py-1">
        <div className="flex-grow border-t border-slate-200" />
        <span className="mx-3 shrink-0 text-caption-min font-medium text-slate-500">
          Hoặc đăng nhập bằng
        </span>
        <div className="flex-grow border-t border-slate-200" />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <a
          href="/api/auth/oauth/google"
          className="btn-sm inline-flex items-center justify-center gap-2 border border-slate-300 bg-white text-slate-700 transition hover:bg-slate-50"
        >
          <span className="font-black text-rose-600">G</span>
          <span>Google</span>
        </a>
        <a
          href="/api/auth/oauth/facebook"
          className="btn-sm inline-flex items-center justify-center gap-2 border border-slate-300 bg-white text-slate-700 transition hover:bg-slate-50"
        >
          <span className="font-black text-sky-600">f</span>
          <span>Facebook</span>
        </a>
      </div>

      <p className="text-center text-caption-pill text-slate-600">
        Chưa có tài khoản doanh nghiệp?{" "}
        <Link
          href="/customer/register"
          className="font-bold text-brand-primary hover:text-brand-primary-hover hover:underline"
        >
          Đăng ký ngay
        </Link>
      </p>
    </div>
  );
}
