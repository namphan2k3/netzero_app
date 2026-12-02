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
    <AuthSplitShell title="Cấp lại mật khẩu">
      <ForgetPasswordForm />
    </AuthSplitShell>
  );
}
