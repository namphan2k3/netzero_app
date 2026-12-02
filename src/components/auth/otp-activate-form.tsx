"use client";

import { useState, type FormEvent } from "react";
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
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);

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
            className="w-full rounded-full border border-white/40 bg-white/10 px-5 py-2.5 text-body-sub text-white placeholder:text-white/70 focus:border-emerald-300 focus:outline-none"
          />
        </div>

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
            maxLength={6}
            required
            value={code}
            onChange={(e) =>
              setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
            }
            placeholder="Nhập mã xác thực 6 chữ số"
            className="w-full rounded-full border border-white/40 bg-white/10 px-5 py-2.5 text-center font-mono text-title-card font-bold tracking-[0.35em] text-white placeholder:font-sans placeholder:text-body-sub placeholder:tracking-normal placeholder:text-white/70 focus:border-emerald-300 focus:outline-none"
          />
        </div>

        <p className="text-caption-pill text-white/90">
          Không nhận được mã?{" "}
          <button
            type="button"
            onClick={handleResend}
            disabled={resending}
            className="inline-flex items-center gap-1 font-bold text-emerald-300 hover:underline disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${resending ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            <span>Gửi lại</span>
          </button>
        </p>

        <button
          type="submit"
          disabled={submitting}
          className="nz-btn-green inline-flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-body-sub shadow-md"
        >
          {submitting && (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          )}
          <span>{submitting ? "Đang xác thực..." : "Xác thực"}</span>
        </button>

        <Link
          href="/customer/login"
          className="flex w-full items-center justify-center rounded-full bg-slate-950/75 py-2.5 text-body-sub font-semibold text-white transition hover:bg-slate-950"
        >
          Đăng nhập
        </Link>
      </form>
    </div>
  );
}
