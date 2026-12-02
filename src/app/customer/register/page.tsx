import type { Metadata } from "next";
import { AuthSplitShell } from "@/components/auth/auth-split-shell";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = {
  title: "Đăng ký tài khoản doanh nghiệp",
  description:
    "Khởi tạo tài khoản mới trên nền tảng kiểm kê khí nhà kính CIC NetZero 2050.",
};

export default function CustomerRegisterPage() {
  return (
    <AuthSplitShell
      title="Đăng ký tài khoản"
      subtitle="Khởi tạo không gian kiểm kê khí nhà kính chuẩn ISO 14064-1 cho doanh nghiệp của bạn."
    >
      <RegisterForm />
    </AuthSplitShell>
  );
}
