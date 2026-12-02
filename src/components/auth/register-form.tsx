"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, UserPlus } from "lucide-react";

export function RegisterForm() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError("Xác nhận mật khẩu không khớp.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email,
          phoneNumber,
          companyName: companyName || null,
          password,
        }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        email?: string;
        devCode?: string;
        error?: string;
      };

      if (!res.ok || !data.ok) {
        setError(data.error ?? "Đăng ký không thành công.");
        return;
      }

      const params = new URLSearchParams({ email: data.email ?? email.trim() });
      if (data.devCode) {
        params.set("devCode", data.devCode);
      }
      router.push(`/customer/active?${params.toString()}`);
    } catch {
      setError("Không thể kết nối tới máy chủ. Vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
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

      <form onSubmit={handleSubmit} className="space-y-3.5">
        <div>
          <label
            htmlFor="reg-fullname"
            className="mb-1 block text-caption-pill font-semibold text-slate-700"
          >
            Họ và tên <span className="text-rose-600">*</span>
          </label>
          <input
            id="reg-fullname"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Nhập họ tên người phụ trách"
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-body-sub text-slate-900 placeholder:text-slate-400 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
          />
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="reg-email"
              className="mb-1 block text-caption-pill font-semibold text-slate-700"
            >
              Email công việc <span className="text-rose-600">*</span>
            </label>
            <input
              id="reg-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ten@doanhnghiep.vn"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-body-sub text-slate-900 placeholder:text-slate-400 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
            />
          </div>
          <div>
            <label
              htmlFor="reg-phone"
              className="mb-1 block text-caption-pill font-semibold text-slate-700"
            >
              Số điện thoại <span className="text-rose-600">*</span>
            </label>
            <input
              id="reg-phone"
              type="tel"
              required
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value)}
              placeholder="09xx xxx xxx"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-body-sub text-slate-900 placeholder:text-slate-400 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
            />
          </div>
        </div>

        <div>
          <label
            htmlFor="reg-company"
            className="mb-1 block text-caption-pill font-semibold text-slate-700"
          >
            Tên doanh nghiệp / tổ chức
          </label>
          <input
            id="reg-company"
            type="text"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="Công ty TNHH / Cổ phần..."
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-body-sub text-slate-900 placeholder:text-slate-400 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
          />
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="reg-password"
              className="mb-1 block text-caption-pill font-semibold text-slate-700"
            >
              Mật khẩu <span className="text-rose-600">*</span>
            </label>
            <input
              id="reg-password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Tối thiểu 6 ký tự"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-body-sub text-slate-900 placeholder:text-slate-400 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
            />
          </div>
          <div>
            <label
              htmlFor="reg-confirm"
              className="mb-1 block text-caption-pill font-semibold text-slate-700"
            >
              Xác nhận mật khẩu <span className="text-rose-600">*</span>
            </label>
            <input
              id="reg-confirm"
              type="password"
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Nhập lại mật khẩu"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-body-sub text-slate-900 placeholder:text-slate-400 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="btn-lg mt-2 inline-flex w-full items-center justify-center gap-2 bg-brand-primary text-white shadow-sm transition hover:bg-brand-primary-hover disabled:opacity-60"
        >
          {submitting ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <UserPlus className="h-4 w-4" aria-hidden="true" />
          )}
          <span>{submitting ? "Đang tạo tài khoản..." : "Đăng ký tài khoản"}</span>
        </button>
      </form>

      <p className="text-center text-caption-pill text-slate-600">
        Đã có tài khoản?{" "}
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
