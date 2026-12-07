import type { Metadata } from "next";
import { AuthSplitShell } from "@/components/auth/auth-split-shell";
import { LoginForm } from "@/components/auth/login-form";
import { buildPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  searchParams,
}: {
  searchParams?: Record<string, string | string[] | undefined>;
}): Promise<Metadata> {
  return buildPageMetadata({
    path: "/customer/login",
    title: (siteName) => `Đăng Nhập Hệ Thống Tính Toán Phát Thải | ${siteName}`,
    description: (siteName) =>
      `Truy cập hệ thống ${siteName} để quản lý, tính toán và theo dõi phát thải khí nhà kính cho doanh nghiệp của bạn. Đăng nhập ngay để bắt đầu hành trình giảm phát thải.`,
    absoluteTitle: true,
    searchParams,
  });
}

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
      />
    </AuthSplitShell>
  );
}
