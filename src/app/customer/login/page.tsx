import type { Metadata } from "next";
import { AuthSplitShell } from "@/components/auth/auth-split-shell";
import { LoginForm } from "@/components/auth/login-form";
import { env } from "@/lib/env";

export const metadata: Metadata = {
  title: "Đăng nhập tài khoản",
  description:
    "Đăng nhập hệ thống kiểm kê khí nhà kính CIC NetZero 2050 dành cho doanh nghiệp.",
};

interface LoginPageProps {
  searchParams: { next?: string; error?: string };
}

export default function CustomerLoginPage({ searchParams }: LoginPageProps) {
  return (
    <AuthSplitShell
      title="Chào mừng trở lại"
      subtitle="Đăng nhập để quản lý dữ liệu kiểm kê và báo cáo phát thải khí nhà kính của doanh nghiệp."
    >
      <LoginForm
        nextPath={searchParams.next}
        initialError={searchParams.error}
        isMockMode={env.DATA_SOURCE === "mock"}
      />
    </AuthSplitShell>
  );
}
