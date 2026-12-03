"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Lock, User } from "lucide-react";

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
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-emerald-50 via-white to-slate-100 p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-xl sm:p-8">
        <div className="mb-6 flex flex-col items-center text-center">
          <Image
            src="/images/logo-app-green.png"
            alt="CIC NetZero 2050"
            width={160}
            height={44}
            className="h-11 w-auto object-contain"
            priority
          />
          <h1 className="mt-4 text-xl font-bold text-slate-900">
            Đăng nhập Quản trị viên
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Phiên đăng nhập quản trị tách biệt hoàn toàn với tài khoản doanh nghiệp.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
          >
            {error}
          </div>
        )}

        {forgotSuccess && (
          <div
            role="status"
            className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800"
          >
            {forgotSuccess}
          </div>
        )}

        {forgotMode ? (
          <form onSubmit={(e) => void handleForgotSubmit(e)} className="space-y-4">
            <p className="text-xs text-slate-600">
              Nhập email tài khoản quản trị để hệ thống cấp lại mật khẩu mới qua hộp thư.
            </p>
            <div>
              <label
                htmlFor="admin-forgot-email"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Email quản trị <span className="text-rose-500">*</span>
              </label>
              <input
                id="admin-forgot-email"
                type="email"
                required
                value={forgotEmail}
                onChange={(e) => setForgotEmail(e.target.value)}
                placeholder="admin@cic.com.vn"
                className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setForgotMode(false);
                  setError(null);
                  setForgotSuccess(null);
                }}
                className="h-10 flex-1 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Quay lại
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="nz-btn-green h-10 flex-1 rounded-xl text-xs font-semibold shadow-sm disabled:opacity-60"
              >
                {submitting ? "Đang gửi..." : "Lấy mật khẩu"}
              </button>
            </div>
          </form>
        ) : (
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div>
            <label
              htmlFor="admin-identifier"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Tên đăng nhập hoặc Email <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="admin-identifier"
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="admin hoặc email quản trị"
                className="h-10 w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="mb-1.5 block text-xs font-semibold text-slate-700"
            >
              Mật khẩu <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="admin-password"
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu quản trị"
                className="h-10 w-full rounded-xl border border-slate-300 bg-white pl-9 pr-10 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20"
              />
              <button
                type="button"
                aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 text-xs">
            <label className="flex items-center gap-2 text-slate-600">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              Ghi nhớ đăng nhập
            </label>
            <button
              type="button"
              onClick={() => {
                setForgotMode(true);
                setError(null);
                setForgotSuccess(null);
              }}
              className="font-semibold text-emerald-700 hover:underline"
            >
              Quên mật khẩu?
            </button>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="nz-btn-green h-10 w-full rounded-xl text-sm font-semibold shadow-sm disabled:opacity-60"
          >
            {submitting ? "Đang xác thực..." : "Đăng nhập quản trị"}
          </button>
        </form>
        )}

        <div className="mt-6 border-t border-slate-100 pt-4 text-center text-xs text-slate-500">
          <Link
            href="/customer/login"
            className="font-semibold text-emerald-700 hover:underline"
          >
            ← Quay lại cổng đăng nhập Doanh nghiệp
          </Link>
        </div>
      </div>
    </div>
  );
}
