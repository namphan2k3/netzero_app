import type { Metadata } from "next";
import { DashboardView } from "@/components/dashboard/dashboard-view";
import { SaasShell } from "@/components/layout/saas-shell";
import { emissionsService } from "@/features/emissions/service";
import { getSaasShellContext } from "@/lib/saas-shell-data";
import { buildPageMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  searchParams,
}: {
  searchParams?: Record<string, string | string[] | undefined>;
}): Promise<Metadata> {
  return buildPageMetadata({
    path: "/",
    pageSlugOverride: "tinh-toan-phat-thai-nha-kinh",
    title: (siteName) =>
      `${siteName} – Hệ Thống Tính Toán Phát Thải Khí Nhà Kính Chính Xác`,
    description: (siteName) =>
      `${siteName} giúp doanh nghiệp theo dõi, tính toán và quản lý lượng khí nhà kính phát thải một cách hiệu quả. Hướng tới phát triển bền vững và giảm thiểu tác động môi trường.`,
    absoluteTitle: true,
    searchParams,
  });
}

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
