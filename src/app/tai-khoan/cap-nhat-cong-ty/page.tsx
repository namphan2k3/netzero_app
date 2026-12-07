import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { EditCompanyView } from "@/components/account/edit-company-view";
import { SaasShell } from "@/components/layout/saas-shell";
import { companiesService } from "@/features/companies/service";
import { getSaasShellContext } from "@/lib/saas-shell-data";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Cập nhật thông tin công ty",
};

export default async function EditCompanyPage({
  searchParams,
}: {
  searchParams: { id?: string };
}) {
  const shell = await getSaasShellContext();
  if (!searchParams.id) {
    redirect("/tai-khoan/danh-sach-cong-ty");
  }
  const list = await companiesService.listForCustomer(shell.user.id);
  const entry = list.find((c) => c.company.id === searchParams.id) ?? null;
  if (!entry || !entry.membership.can_edit) {
    notFound();
  }

  return (
    <SaasShell context={shell} withDashboardBg={false}>
      <EditCompanyView company={entry.company} />
    </SaasShell>
  );
}
