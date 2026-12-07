"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2 } from "lucide-react";

const DEFAULT_TERM_HREF =
  "/bai-viet/chinh-sach-su-dung-va-bao-mat-thong-tin-tren-website-507";

export function RegisterForm({
  termHref = DEFAULT_TERM_HREF,
}: {
  termHref?: string;
} = {}) {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedPolicy, setAcceptedPolicy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!acceptedPolicy) {
      setError("Vui lòng đồng ý với Điều khoản & điều kiện và Chính sách Quyền riêng tư.");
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
          companyName,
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
    <div className="space-y-3.5">
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-300/60 bg-rose-950/75 px-4 py-2.5 text-caption-pill font-medium text-rose-100"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3">
        <div>
          <label
            htmlFor="reg-fullname"
            className="mb-1 block text-caption-pill font-semibold text-emerald-300"
          >
            Họ và tên <span className="text-rose-400">*</span>
          </label>
          <input
            id="reg-fullname"
            type="text"
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Nhập họ tên của bạn"
            className="w-full rounded-full border border-white/40 bg-white/10 px-5 py-2 text-body-sub text-white placeholder:text-white/70 focus:border-emerald-300 focus:bg-white/15 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="reg-company"
            className="mb-1 block text-caption-pill font-semibold text-emerald-300"
          >
            Đơn vị công tác <span className="text-rose-400">*</span>
          </label>
          <input
            id="reg-company"
            type="text"
            required
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            placeholder="Nhập tên đơn vị công tác"
            className="w-full rounded-full border border-white/40 bg-white/10 px-5 py-2 text-body-sub text-white placeholder:text-white/70 focus:border-emerald-300 focus:bg-white/15 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="reg-email"
            className="mb-1 block text-caption-pill font-semibold text-emerald-300"
          >
            Email <span className="text-rose-400">*</span>
          </label>
          <input
            id="reg-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Nhập email của bạn"
            className="w-full rounded-full border border-white/40 bg-white/10 px-5 py-2 text-body-sub text-white placeholder:text-white/70 focus:border-emerald-300 focus:bg-white/15 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="reg-phone"
            className="mb-1 block text-caption-pill font-semibold text-emerald-300"
          >
            Số điện thoại <span className="text-rose-400">*</span>
          </label>
          <input
            id="reg-phone"
            type="tel"
            required
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            placeholder="Nhập số điện thoại của bạn"
            className="w-full rounded-full border border-white/40 bg-white/10 px-5 py-2 text-body-sub text-white placeholder:text-white/70 focus:border-emerald-300 focus:bg-white/15 focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="reg-password"
            className="mb-1 block text-caption-pill font-semibold text-emerald-300"
          >
            Mật khẩu <span className="text-rose-400">*</span>
          </label>
          <div className="relative">
            <input
              id="reg-password"
              type={showPassword ? "text" : "password"}
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Tạo mật khẩu"
              className="w-full rounded-full border border-white/40 bg-white/10 py-2 pl-5 pr-12 text-body-sub text-white placeholder:text-white/70 focus:border-emerald-300 focus:bg-white/15 focus:outline-none"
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

        <label className="flex cursor-pointer items-start gap-2.5 pt-1 text-caption-min text-white/90">
          <input
            type="checkbox"
            required
            checked={acceptedPolicy}
            onChange={(e) => setAcceptedPolicy(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-white/50 text-emerald-500"
          />
          <span>
            Tôi đồng ý với các mục và chính sách dưới đây{" "}
            <a
              href={termHref}
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-emerald-300 underline hover:text-emerald-200"
            >
              Điều khoản &amp; điều kiện
            </a>{" "}
            và{" "}
            <a
              href={termHref}
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-emerald-300 underline hover:text-emerald-200"
            >
              Chính sách Quyền riêng tư
            </a>
          </span>
        </label>

        <button
          type="submit"
          disabled={submitting}
          className="nz-btn-green inline-flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-body-sub shadow-md"
        >
          {submitting && (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          )}
          <span>{submitting ? "Đang tạo tài khoản..." : "Đăng ký"}</span>
        </button>
      </form>

      <p className="pt-1 text-center text-caption-pill text-white/90">
        Bạn đã có tài khoản?{" "}
        <Link
          href="/customer/login"
          className="font-bold text-emerald-300 hover:underline"
        >
          Đăng nhập
        </Link>
      </p>
    </div>
  );
}
