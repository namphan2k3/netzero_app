import type { Metadata } from "next";
import { DashboardView } from "@/components/dashboard/dashboard-view";
import { SaasShell } from "@/components/layout/saas-shell";
import { emissionsService } from "@/features/emissions/service";
import { getSaasShellContext } from "@/lib/saas-shell-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Bảng tóm tắt kiểm kê khí nhà kính",
  description:
    "Tổng quan phát thải Phạm vi 1, Phạm vi 2, Phạm vi 3, biểu đồ xu hướng theo tháng/năm và nhật ký hoạt động kiểm kê.",
};

export default async function DashboardPage() {
  const shell = await getSaasShellContext();
  const companyIds = shell.companies.map((c) => c.id);
  const companyNamesById = Object.fromEntries(
    shell.companies.map((c) => [c.id, c.name]),
  );
  const currentYear = new Date().getFullYear();

  const initialDashboard = await emissionsService.getDashboardBundle({
    companyIds,
    companyNamesById,
    year: currentYear,
    activityPage: 1,
    activityPageSize: 5,
  });

  return (
    <SaasShell context={shell} withDashboardBg>
      <DashboardView
        initialCompanies={shell.companies}
        initialDashboard={initialDashboard}
      />
    </SaasShell>
  );
}
