import type { Metadata } from "next";
import { ProfileForm } from "@/components/account/profile-form";
import { SaasShell } from "@/components/layout/saas-shell";
import { getSaasShellContext } from "@/lib/saas-shell-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Hồ sơ tài khoản",
  description:
    "Cập nhật thông tin doanh nghiệp, thông tin liên hệ và mật khẩu đăng nhập CIC NetZero.",
};

export default async function AccountProfilePage() {
  const shell = await getSaasShellContext();
  return (
    <SaasShell context={shell} withDashboardBg={false}>
      <ProfileForm initialUser={shell.user} />
    </SaasShell>
  );
}
