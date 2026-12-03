import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminCompaniesView } from "@/components/admin/admin-companies-view";
import { AdminForbiddenView } from "@/components/admin/admin-forbidden-view";
import { requireAdminSession } from "@/lib/auth/tenant-guard";

export const metadata: Metadata = {
  title: "Quản lý cơ sở / nhà máy | Quản trị CIC NetZero 2050",
};

export default async function AdminCompaniesPage() {
  const { admin } = await requireAdminSession();
  if (admin.role !== "admin") {
    return <AdminForbiddenView currentRole={admin.role} requiredRoles={["admin"]} />;
  }
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-slate-100" />}>
      <AdminCompaniesView />
    </Suspense>
  );
}
