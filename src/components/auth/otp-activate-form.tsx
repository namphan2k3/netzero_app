"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, RefreshCw } from "lucide-react";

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
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
      };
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
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-caption-pill font-medium text-rose-800"
        >
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-caption-pill font-medium text-emerald-800">
          {notice}
        </div>
      )}
      {devCode && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-caption-min text-amber-900">
          Mã OTP kiểm thử (chế độ dev/mock):{" "}
          <strong className="font-mono text-body-sub font-black tracking-widest">
            {devCode}
          </strong>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            htmlFor="otp-email"
            className="mb-1.5 block text-caption-pill font-semibold text-slate-700"
          >
            Email đăng ký
          </label>
          <input
            id="otp-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="ten@doanhnghiep.vn"
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-body-sub text-slate-900 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
          />
        </div>

        <div>
          <label
            htmlFor="otp-code"
            className="mb-1.5 block text-caption-pill font-semibold text-slate-700"
          >
            Mã xác thực OTP (6 chữ số)
          </label>
          <input
            id="otp-code"
            type="text"
            inputMode="numeric"
            maxLength={6}
            required
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="000000"
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-center font-mono text-heading-card font-bold tracking-[0.4em] text-slate-900 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="btn-lg inline-flex w-full items-center justify-center gap-2 bg-brand-primary text-white shadow-sm transition hover:bg-brand-primary-hover disabled:opacity-60"
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          )}
          <span>{submitting ? "Đang xác thực..." : "Kích hoạt tài khoản"}</span>
        </button>
      </form>

      <div className="flex items-center justify-between pt-2 text-caption-pill">
        <button
          type="button"
          onClick={handleResend}
          disabled={resending}
          className="inline-flex items-center gap-1.5 font-semibold text-brand-primary hover:text-brand-primary-hover disabled:opacity-50"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 ${resending ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          <span>Gửi lại mã OTP</span>
        </button>
        <Link
          href="/customer/login"
          className="font-semibold text-slate-600 hover:text-slate-900"
        >
          Về trang đăng nhập
        </Link>
      </div>
    </div>
  );
}
