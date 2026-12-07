import type { Metadata } from "next";
import { AuthSplitShell } from "@/components/auth/auth-split-shell";
import { ForgetPasswordForm } from "@/components/auth/forget-password-form";
import { buildPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  searchParams,
}: {
  searchParams?: Record<string, string | string[] | undefined>;
}): Promise<Metadata> {
  return buildPageMetadata({
    path: "/customer/forget-password",
    title: (siteName) => `Quên Mật Khẩu | Khôi Phục Tài Khoản ${siteName}`,
    description: (siteName) =>
      `Nhập email để khôi phục quyền truy cập vào hệ thống tính toán phát thải khí nhà kính ${siteName}. Bảo mật và nhanh chóng.`,
    absoluteTitle: true,
    searchParams,
  });
}

export default function CustomerForgetPasswordPage() {
  return (
    <AuthSplitShell title="Cấp lại mật khẩu">
      <ForgetPasswordForm />
    </AuthSplitShell>
  );
}
