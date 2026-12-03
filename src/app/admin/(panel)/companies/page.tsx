import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminCompaniesView } from "@/components/admin/admin-companies-view";

export const metadata: Metadata = {
  title: "Quản lý Cơ sở / Nhà máy | Quản trị CIC NetZero 2050",
};

export default function AdminCompaniesPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-slate-100" />}>
      <AdminCompaniesView />
    </Suspense>
  );
}
