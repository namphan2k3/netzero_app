"use client";

import { useState, type FormEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, Sparkles } from "lucide-react";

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
    <div className="space-y-4">
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-300/60 bg-rose-950/75 px-4 py-2.5 text-caption-pill font-medium text-rose-100"
        >
          {error}
        </div>
      )}

      {isMockMode && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-400/40 bg-emerald-950/60 px-3.5 py-2 text-caption-min text-emerald-100">
          <div className="flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
            <span>
              Mẫu: <strong>customer-368@mock.netzero.local</strong>
            </span>
          </div>
          <button
            type="button"
            onClick={fillDemoAccount}
            className="rounded-full bg-emerald-500 px-3 py-0.5 text-caption-min font-bold text-white transition hover:bg-emerald-400"
          >
            Điền nhanh
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label
            htmlFor="login-identifier"
            className="mb-1.5 block text-caption-pill font-semibold text-emerald-300"
          >
            Thông tin đăng nhập <span className="text-rose-400">*</span>
          </label>
          <input
            id="login-identifier"
            name="identifier"
            type="text"
            autoComplete="username"
            required
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            placeholder="Nhập email, họ tên hoặc số điện thoại"
            className="w-full rounded-full border border-white/40 bg-white/10 px-5 py-2.5 text-body-sub text-white placeholder:text-white/70 focus:border-emerald-300 focus:bg-white/15 focus:outline-none focus:ring-2 focus:ring-emerald-400/30"
          />
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="mb-1.5 block text-caption-pill font-semibold text-emerald-300"
          >
            Mật khẩu <span className="text-rose-400">*</span>
          </label>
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
              placeholder="Nhập mật khẩu"
              className="w-full rounded-full border border-white/40 bg-white/10 py-2.5 pl-5 pr-12 text-body-sub text-white placeholder:text-white/70 focus:border-emerald-300 focus:bg-white/15 focus:outline-none focus:ring-2 focus:ring-emerald-400/30"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
              className="absolute inset-y-0 right-1 flex items-center px-3 text-white/80 hover:text-white"
            >
              {showPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between pt-0.5 text-caption-pill">
          <label className="flex cursor-pointer items-center gap-2 text-white">
            <input
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="h-4 w-4 rounded border-white/50 text-emerald-500 focus:ring-emerald-400"
            />
            <span>Nhớ tài khoản</span>
          </label>
          <Link
            href="/customer/forget-password"
            className="font-medium text-emerald-300 hover:text-emerald-200 hover:underline"
          >
            Quên mật khẩu?
          </Link>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="nz-btn-green inline-flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-body-sub shadow-md"
        >
          {submitting && (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          )}
          <span>{submitting ? "Đang xác thực..." : "Đăng nhập"}</span>
        </button>
      </form>

      <div className="relative flex items-center py-0.5">
        <div className="flex-grow border-t border-white/30" />
        <span className="mx-4 shrink-0 text-caption-pill font-medium text-white/90">
          Hoặc
        </span>
        <div className="flex-grow border-t border-white/30" />
      </div>

      {/* Stacked full-width Google / Facebook / Đăng ký buttons matching app.netzero2050.vn */}
      <div className="space-y-2.5">
        <a
          href="/api/auth/oauth/google"
          className="flex w-full items-center justify-center gap-3 rounded-lg border border-white/40 bg-white/10 py-2.5 text-body-sub font-medium text-white transition hover:bg-white/20"
        >
          <Image
            src="/images/devicon_google.png"
            alt="Google"
            width={20}
            height={20}
            unoptimized
            className="h-5 w-5"
          />
          <span>Google</span>
        </a>

        <a
          href="/api/auth/oauth/facebook"
          className="flex w-full items-center justify-center gap-3 rounded-lg border border-white/40 bg-white/10 py-2.5 text-body-sub font-medium text-white transition hover:bg-white/20"
        >
          <Image
            src="/images/Facebook.png"
            alt="Facebook"
            width={20}
            height={20}
            unoptimized
            className="h-5 w-5"
          />
          <span>Facebook</span>
        </a>

        <Link
          href="/customer/register"
          className="flex w-full items-center justify-center rounded-full bg-slate-950/75 py-2.5 text-body-sub font-semibold text-white transition hover:bg-slate-950"
        >
          Đăng ký
        </Link>
      </div>
    </div>
  );
}
