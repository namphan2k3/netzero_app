import type { Metadata } from "next";
import { AuthSplitShell } from "@/components/auth/auth-split-shell";
import { OtpActivateForm } from "@/components/auth/otp-activate-form";

export const metadata: Metadata = {
  title: "Kích hoạt tài khoản OTP",
  description: "Nhập mã xác thực OTP 6 chữ số để kích hoạt tài khoản CIC NetZero.",
};

interface ActivePageProps {
  searchParams: { email?: string; devCode?: string };
}

export default function CustomerActivePage({ searchParams }: ActivePageProps) {
  return (
    <AuthSplitShell
      title="Kích hoạt tài khoản"
      subtitle="Nhập mã xác thực OTP 6 chữ số đã được gửi tới email đăng ký của bạn."
    >
      <OtpActivateForm
        initialEmail={searchParams.email}
        initialDevCode={searchParams.devCode}
      />
    </AuthSplitShell>
  );
}
