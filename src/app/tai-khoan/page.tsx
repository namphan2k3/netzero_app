import type { Metadata } from "next";
import { ProfileForm } from "@/components/account/profile-form";
import { SaasShell } from "@/components/layout/saas-shell";
import { getSaasShellContext } from "@/lib/saas-shell-data";
import { buildPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  searchParams,
}: {
  searchParams?: Record<string, string | string[] | undefined>;
}): Promise<Metadata> {
  return buildPageMetadata({
    path: "/tai-khoan",
    title: (siteName) => `Cập Nhật Thông Tin Tài Khoản | Hệ Thống ${siteName}`,
    description:
      "Chỉnh sửa thông tin cá nhân, email, số điện thoại và mật khẩu tài khoản của bạn trong hệ thống Net Zero để đảm bảo chính xác và bảo mật.",
    absoluteTitle: true,
    searchParams,
  });
}

export default async function AccountProfilePage() {
  const shell = await getSaasShellContext();
  return (
    <SaasShell context={shell} withDashboardBg={false}>
      <ProfileForm initialUser={shell.user} />
    </SaasShell>
  );
}
