import type { Metadata } from "next";
import { AuthSplitShell } from "@/components/auth/auth-split-shell";
import { OtpActivateForm } from "@/components/auth/otp-activate-form";
import { buildPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  searchParams,
}: {
  searchParams?: Record<string, string | string[] | undefined>;
}): Promise<Metadata> {
  return buildPageMetadata({
    path: "/customer/active",
    title: (siteName) => `Kích Hoạt Tài Khoản | Hệ Thống ${siteName}`,
    description: (siteName) =>
      `Xác nhận email để kích hoạt tài khoản và bắt đầu sử dụng hệ thống tính toán phát thải khí nhà kính ${siteName}. Bước quan trọng để bảo mật và truy cập đầy đủ tính năng.`,
    absoluteTitle: true,
    searchParams,
  });
}

interface ActivePageProps {
  searchParams: { email?: string; devCode?: string };
}

export default function CustomerActivePage({ searchParams }: ActivePageProps) {
  return (
    <AuthSplitShell title="Xác thực tài khoản">
      <OtpActivateForm
        initialEmail={searchParams.email}
        initialDevCode={searchParams.devCode}
      />
    </AuthSplitShell>
  );
}
