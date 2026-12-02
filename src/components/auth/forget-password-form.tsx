"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { KeyRound, Loader2, Send } from "lucide-react";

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
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
      };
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

      {step === "request" ? (
        <form onSubmit={handleRequestOtp} className="space-y-4">
          <div>
            <label
              htmlFor="fp-email"
              className="mb-1.5 block text-caption-pill font-semibold text-slate-700"
            >
              Email đã đăng ký tài khoản
            </label>
            <input
              id="fp-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ten@doanhnghiep.vn"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-body-sub text-slate-900 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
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
              <Send className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{submitting ? "Đang gửi mã..." : "Gửi mã xác thực OTP"}</span>
          </button>
        </form>
      ) : (
        <form onSubmit={handleReset} className="space-y-4">
          <div>
            <label
              htmlFor="fp-code"
              className="mb-1.5 block text-caption-pill font-semibold text-slate-700"
            >
              Mã OTP 6 số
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
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-center font-mono text-title-card font-bold tracking-[0.35em] text-slate-900 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
            />
          </div>

          <div>
            <label
              htmlFor="fp-new-pass"
              className="mb-1.5 block text-caption-pill font-semibold text-slate-700"
            >
              Mật khẩu mới
            </label>
            <input
              id="fp-new-pass"
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Tối thiểu 6 ký tự"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-body-sub text-slate-900 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
            />
          </div>

          <div>
            <label
              htmlFor="fp-confirm-pass"
              className="mb-1.5 block text-caption-pill font-semibold text-slate-700"
            >
              Xác nhận mật khẩu mới
            </label>
            <input
              id="fp-confirm-pass"
              type="password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Nhập lại mật khẩu mới"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-body-sub text-slate-900 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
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
              <KeyRound className="h-4 w-4" aria-hidden="true" />
            )}
            <span>
              {submitting ? "Đang cập nhật..." : "Xác nhận đặt lại mật khẩu"}
            </span>
          </button>
        </form>
      )}

      <p className="text-center text-caption-pill text-slate-600">
        Nhớ lại mật khẩu?{" "}
        <Link
          href="/customer/login"
          className="font-bold text-brand-primary hover:text-brand-primary-hover hover:underline"
        >
          Quay lại đăng nhập
        </Link>
      </p>
    </div>
  );
}
