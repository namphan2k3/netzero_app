import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminCompanyFormView } from "@/components/admin/admin-company-form-view";
import { AdminForbiddenView } from "@/components/admin/admin-forbidden-view";
import { companiesService } from "@/features/companies/service";
import { requireAdminSession } from "@/lib/auth/tenant-guard";

export const metadata: Metadata = {
  title: "Cập nhật cơ sở | Quản trị CIC NetZero 2050",
};

export default async function AdminCompaniesEditPage({
  params,
}: {
  params: { id: string };
}) {
  const { admin } = await requireAdminSession();
  if (admin.role !== "admin") {
    return (
      <AdminForbiddenView requiredRoleLabel="Quản trị" currentRole={admin.role} />
    );
  }
  const { companies } = await companiesService.listAllForAdmin();
  const company = companies.find((c) => c.id === params.id) ?? null;
  if (!company) notFound();
  return <AdminCompanyFormView mode="edit" initialCompany={company} />;
}
