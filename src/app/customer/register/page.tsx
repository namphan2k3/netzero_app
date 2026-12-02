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
    <AuthSplitShell title="Đăng ký">
      <RegisterForm />
    </AuthSplitShell>
  );
}
