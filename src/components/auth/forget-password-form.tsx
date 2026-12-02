"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

export function ForgetPasswordForm() {
  const router = useRouter();
  const [step, setStep] = useState<"request" | "reset">("request");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [devCode, setDevCode] = useState<string | undefined>();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleRequestOtp(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        devCode?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Không thể gửi yêu cầu đặt lại mật khẩu.");
        return;
      }
      setDevCode(data.devCode);
      setNotice(data.message ?? "Đã gửi mã OTP đặt lại mật khẩu.");
      setStep("reset");
    } catch {
      setError("Không thể kết nối tới máy chủ.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReset(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (newPassword !== confirmPassword) {
      setError("Xác nhận mật khẩu mới không khớp.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code, newPassword }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Đặt lại mật khẩu thất bại.");
        return;
      }
      router.push("/customer/login");
    } catch {
      setError("Không thể kết nối tới máy chủ.");
    } finally {
      setSubmitting(false);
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

      {step === "request" ? (
        <form onSubmit={handleRequestOtp} className="space-y-4">
          <div>
            <label
              htmlFor="fp-email"
              className="mb-1.5 block text-caption-pill font-semibold text-emerald-300"
            >
              Địa chỉ Email <span className="text-rose-400">*</span>
            </label>
            <input
              id="fp-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Nhập địa chỉ email đã đăng ký của bạn"
              className="w-full rounded-full border border-white/40 bg-white/10 px-5 py-2.5 text-body-sub text-white placeholder:text-white/70 focus:border-emerald-300 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="nz-btn-green inline-flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-body-sub shadow-md"
          >
            {submitting && (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            )}
            <span>
              {submitting ? "Đang gửi mã..." : "Cập nhật mật khẩu"}
            </span>
          </button>

          <Link
            href="/customer/login"
            className="flex w-full items-center justify-center rounded-full bg-slate-950/75 py-2.5 text-body-sub font-semibold text-white transition hover:bg-slate-950"
          >
            Đăng nhập
          </Link>
        </form>
      ) : (
        <form onSubmit={handleReset} className="space-y-3.5">
          <div>
            <label
              htmlFor="fp-code"
              className="mb-1 block text-caption-pill font-semibold text-emerald-300"
            >
              Mã OTP 6 chữ số <span className="text-rose-400">*</span>
            </label>
            <input
              id="fp-code"
              type="text"
              inputMode="numeric"
              maxLength={6}
              required
              value={code}
              onChange={(e) =>
                setCode(e.target.value.replace(/\D/g, "").slice(0, 6))
              }
              placeholder="000000"
              className="w-full rounded-full border border-white/40 bg-white/10 px-5 py-2.5 text-center font-mono text-title-card tracking-[0.35em] text-white focus:border-emerald-300 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="fp-new-pass"
              className="mb-1 block text-caption-pill font-semibold text-emerald-300"
            >
              Mật khẩu mới <span className="text-rose-400">*</span>
            </label>
            <input
              id="fp-new-pass"
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Nhập mật khẩu mới"
              className="w-full rounded-full border border-white/40 bg-white/10 px-5 py-2.5 text-body-sub text-white placeholder:text-white/70 focus:border-emerald-300 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="fp-confirm-pass"
              className="mb-1 block text-caption-pill font-semibold text-emerald-300"
            >
              Nhập lại mật khẩu mới <span className="text-rose-400">*</span>
            </label>
            <input
              id="fp-confirm-pass"
              type="password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Nhập lại mật khẩu mới"
              className="w-full rounded-full border border-white/40 bg-white/10 px-5 py-2.5 text-body-sub text-white placeholder:text-white/70 focus:border-emerald-300 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="nz-btn-green inline-flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-body-sub shadow-md"
          >
            {submitting && (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            )}
            <span>
              {submitting ? "Đang cập nhật..." : "Xác nhận đổi mật khẩu"}
            </span>
          </button>

          <Link
            href="/customer/login"
            className="flex w-full items-center justify-center rounded-full bg-slate-950/75 py-2.5 text-body-sub font-semibold text-white transition hover:bg-slate-950"
          >
            Đăng nhập
          </Link>
        </form>
      )}
    </div>
  );
}
