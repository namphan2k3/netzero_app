import type { Metadata } from "next";
import { CompaniesManager } from "@/components/account/companies-manager";
import { SaasShell } from "@/components/layout/saas-shell";
import { companiesService } from "@/features/companies/service";
import { getSaasShellContext } from "@/lib/saas-shell-data";
import { buildPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  searchParams,
}: {
  searchParams?: Record<string, string | string[] | undefined>;
}): Promise<Metadata> {
  return buildPageMetadata({
    path: "/tai-khoan/danh-sach-cong-ty",
    title: (siteName) => `Quản Lý Danh Sách Cơ Sở | Hệ Thống ${siteName}`,
    description: (siteName) =>
      `Xem và quản lý danh sách cơ sở của bạn trong hệ thống ${siteName}. Thêm, chỉnh sửa, hoặc theo dõi thông tin doanh nghiệp phục vụ cho việc tính toán phát thải khí nhà kính chính xác và hiệu quả.`,
    absoluteTitle: true,
    searchParams,
  });
}

export default async function CompaniesPage() {
  const shell = await getSaasShellContext();
  const memberships = await companiesService.listForCustomer(shell.user.id);

  return (
    <SaasShell context={shell} withDashboardBg={false}>
      <CompaniesManager
        initialItems={memberships}
        companyQuota={shell.user.companyQuota}
        isParent={shell.user.isParent}
        canCreateAccounts={shell.user.canCreateAccounts}
      />
    </SaasShell>
  );
}
