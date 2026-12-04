"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";

export function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/admin/dashboards";

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [forgotMode, setForgotMode] = useState(false);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotSuccess, setForgotSuccess] = useState<string | null>(null);

  async function handleForgotSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setForgotSuccess(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: forgotEmail }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        setError(json.error ?? "Không thể xử lý yêu cầu cấp lại mật khẩu.");
        return;
      }
      setForgotSuccess(
        json.message ?? "Yêu cầu cấp lại mật khẩu đã được gửi tới email quản trị.",
      );
    } catch {
      setError("Không thể kết nối máy chủ. Vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password, rememberMe }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setError(json.error ?? "Đăng nhập quản trị thất bại.");
        return;
      }
      const safeTarget =
        nextPath.startsWith("/admin") && !nextPath.startsWith("/admin/login")
          ? nextPath
          : "/admin/dashboards";
      router.push(safeTarget);
      router.refresh();
    } catch {
      setError("Không thể kết nối máy chủ. Vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-admin-login-bg px-4 py-10">
      {/* Logo above box matching legacy login.blade.php */}
      <div className="mb-5 text-center">
        <Link href="/admin/login" className="inline-block">
          <Image
            src="/images/logo-app-white.png"
            alt="CIC NetZero 2050"
            width={150}
            height={52}
            unoptimized
            priority
            className="mx-auto h-12 w-auto object-contain"
          />
        </Link>
      </div>

      {/* Crisp 400px White Metronic Card matching login.css 1:1 */}
      <div className="w-full max-w-[400px] overflow-hidden rounded-md bg-white shadow-2xl">
        <div className="px-7 pb-6 pt-6">
          <h1 className="mb-5 text-center text-2xl font-normal text-admin-login-title">
            {forgotMode ? "Quên mật khẩu" : "Đăng nhập"}
          </h1>

          {error && (
            <div
              role="alert"
              className="mb-4 rounded border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-sm font-medium text-rose-700"
            >
              {error}
            </div>
          )}

          {forgotSuccess && (
            <div
              role="status"
              className="mb-4 rounded border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm font-medium text-emerald-800"
            >
              {forgotSuccess}
            </div>
          )}

          {forgotMode ? (
            <form onSubmit={(e) => void handleForgotSubmit(e)} className="space-y-4">
              <p className="text-sm text-slate-600">
                Nhập email quản trị để cấp lại mật khẩu
              </p>
              <input
                id="admin-forgot-email"
                type="email"
                required
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                placeholder="Email"
                className="h-11 w-full rounded-sm border border-admin-login-input bg-admin-login-input px-3.5 text-sm text-slate-800 placeholder:text-slate-500 outline-none focus:border-slate-400"
              />
              <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setForgotMode(false);
                    setError(null);
                    setForgotSuccess(null);
                  }}
                  className="rounded-sm border border-admin-green-dark bg-white px-4 py-2 text-sm font-semibold text-admin-green-dark hover:bg-emerald-50"
                >
                  Quay lại
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-sm bg-admin-green-dark px-5 py-2 text-sm font-semibold uppercase text-white hover:bg-admin-green disabled:opacity-60"
                >
                  {submitting ? "Đang gửi..." : "Lấy mật khẩu"}
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              <div>
                <label htmlFor="admin-identifier" className="sr-only">
                  Tên tài khoản
                </label>
                <input
                  id="admin-identifier"
                  type="text"
                  required
                  autoComplete="off"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Tên tài khoản"
                  className="h-11 w-full rounded-sm border border-admin-login-input bg-admin-login-input px-3.5 text-sm text-slate-800 placeholder:text-slate-500 outline-none focus:border-slate-400"
                />
              </div>

              <div className="relative">
                <label htmlFor="admin-password" className="sr-only">
                  Mật khẩu
                </label>
                <input
                  id="admin-password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  autoComplete="off"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mật khẩu"
                  className="h-11 w-full rounded-sm border border-admin-login-input bg-admin-login-input pl-3.5 pr-10 text-sm text-slate-800 placeholder:text-slate-500 outline-none focus:border-slate-400"
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-sm bg-admin-green-dark px-5 py-2.5 text-sm font-semibold uppercase text-white transition hover:bg-admin-green disabled:opacity-60"
                >
                  {submitting ? "Đang xác thực..." : "Đăng nhập"}
                </button>
                <label className="flex items-center gap-1.5 text-sm text-slate-600">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded-sm border-slate-300 text-admin-green-dark focus:ring-admin-green"
                  />
                  Ghi nhớ
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setForgotMode(true);
                    setError(null);
                    setForgotSuccess(null);
                  }}
                  className="text-sm text-slate-600 hover:text-admin-green-dark hover:underline"
                >
                  Quên mật khẩu?
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Dark footer bar matching legacy login.blade.php */}
        <div className="bg-admin-login-footer py-4 text-center">
          <span className="text-sm font-semibold uppercase tracking-wide text-slate-200">
            WELCOME TO LOGIN ADMIN
          </span>
        </div>
      </div>

      <div className="mt-5 text-center text-caption-pill text-slate-400">
        <p>{new Date().getFullYear()} © Công ty Cổ phần Công nghệ và Tư vấn CIC</p>
        <Link
          href="/customer/login"
          className="mt-2 inline-block text-admin-login-title hover:underline"
        >
          ← Quay lại cổng đăng nhập Doanh nghiệp
        </Link>
      </div>
    </div>
  );
}
