import type { Metadata } from "next";
import { AuthSplitShell } from "@/components/auth/auth-split-shell";
import { ForgetPasswordForm } from "@/components/auth/forget-password-form";

export const metadata: Metadata = {
  title: "Khôi phục mật khẩu",
  description:
    "Yêu cầu mã xác thực OTP qua email và đặt lại mật khẩu tài khoản CIC NetZero.",
};

export default function CustomerForgetPasswordPage() {
  return (
    <AuthSplitShell
      title="Quên mật khẩu"
      subtitle="Nhập email đã đăng ký để nhận mã xác thực OTP và thiết lập mật khẩu mới."
    >
      <ForgetPasswordForm />
    </AuthSplitShell>
  );
}
