"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, RefreshCw } from "lucide-react";

interface OtpActivateFormProps {
  initialEmail?: string;
  initialDevCode?: string;
}

export function OtpActivateForm({
  initialEmail = "",
  initialDevCode,
}: OtpActivateFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState(initialEmail);
  const [code, setCode] = useState("");
  const [devCode, setDevCode] = useState<string | undefined>(initialDevCode);
  const [countdown, setCountdown] = useState(initialEmail ? 120 : 0);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (countdown <= 0) return;
    const t = window.setInterval(() => {
      setCountdown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [countdown]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code, purpose: "activate" }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Xác thực OTP thất bại.");
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("Không thể kết nối tới máy chủ.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleResend() {
    if (countdown > 0) return;
    if (!email.trim()) {
      setError("Vui lòng nhập email để gửi lại mã OTP.");
      return;
    }
    setError(null);
    setNotice(null);
    setResending(true);
    try {
      const res = await fetch("/api/auth/resend-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, purpose: "activate" }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        devCode?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Không thể gửi lại mã OTP.");
        return;
      }
      if (data.devCode) setDevCode(data.devCode);
      setCountdown(120);
      setNotice(data.message ?? "Đã gửi lại mã OTP mới.");
    } catch {
      setError("Không thể kết nối tới máy chủ.");
    } finally {
      setResending(false);
    }
  }

  return (
    <div className="space-y-4">
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-300/60 bg-rose-950/75 px-4 py-2.5 text-caption-pill text-rose-100"
        >
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-xl border border-emerald-300/60 bg-emerald-950/75 px-4 py-2.5 text-caption-pill text-emerald-100">
          {notice}
        </div>
      )}
      {devCode && (
        <div className="rounded-xl border border-amber-300/50 bg-amber-950/70 px-4 py-2.5 text-caption-min text-amber-100">
          Mã OTP (chế độ dev/mock):{" "}
          <strong className="font-mono text-body-sub tracking-widest">
            {devCode}
          </strong>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {!initialEmail ? (
          <div>
            <label
              htmlFor="otp-email"
              className="mb-1.5 block text-caption-pill font-semibold text-emerald-300"
            >
              Địa chỉ Email <span className="text-rose-400">*</span>
            </label>
            <input
              id="otp-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Nhập email đã đăng ký"
              className="w-full rounded-xl border border-white/25 bg-white/95 px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none focus:border-brand-primary"
            />
          </div>
        ) : null}

        <div>
          <label
            htmlFor="otp-code"
            className="mb-1.5 block text-caption-pill font-semibold text-emerald-300"
          >
            Nhập mã xác thực <span className="text-rose-400">*</span>
          </label>
          <input
            id="otp-code"
            type="text"
            inputMode="numeric"
            required
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            placeholder="Nhập mã xác thực"
            className="w-full rounded-xl border border-white/25 bg-white/95 px-4 py-2.5 text-center font-mono text-lg tracking-[0.35em] text-slate-900 placeholder:tracking-normal placeholder:text-slate-400 outline-none focus:border-brand-primary"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="nz-btn-green flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-bold shadow-md disabled:opacity-60"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {submitting ? "Đang xác thực..." : "Xác nhận kích hoạt"}
        </button>

        <div className="flex items-center justify-between pt-1 text-caption-pill">
          <button
            type="button"
            disabled={resending || countdown > 0}
            onClick={() => void handleResend()}
            className="inline-flex items-center gap-1.5 font-semibold text-emerald-300 hover:underline disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${resending ? "animate-spin" : ""}`} />
            {countdown > 0 ? `Gửi lại (${countdown}s)` : "Gửi lại"}
          </button>

          <Link
            href="/customer/login"
            className="font-semibold text-white/90 hover:text-emerald-300 hover:underline"
          >
            Quay lại đăng nhập
          </Link>
        </div>
      </form>
    </div>
  );
}
