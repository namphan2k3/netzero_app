import type { Metadata } from "next";
import { CompaniesManager } from "@/components/account/companies-manager";
import { SaasShell } from "@/components/layout/saas-shell";
import { companiesService } from "@/features/companies/service";
import { getSaasShellContext } from "@/lib/saas-shell-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Danh sách cơ sở",
  description:
    "Quản lý danh sách công ty, nhà máy và cơ sở sản xuất trực thuộc doanh nghiệp trên CIC NetZero.",
};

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
