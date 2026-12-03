import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminCustomerChildsView } from "@/components/admin/admin-customer-childs-view";
import { AdminForbiddenView } from "@/components/admin/admin-forbidden-view";
import { requireAdminSession } from "@/lib/auth/tenant-guard";

export const metadata: Metadata = {
  title: "Quản lý tài khoản con | Quản trị CIC NetZero 2050",
};

export default async function AdminCustomerChildsPage() {
  const { admin } = await requireAdminSession();
  if (admin.role !== "admin") {
    return <AdminForbiddenView currentRole={admin.role} requiredRoles={["admin"]} />;
  }
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-slate-100" />}>
      <AdminCustomerChildsView />
    </Suspense>
  );
}
