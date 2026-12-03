import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminCustomerChildsView } from "@/components/admin/admin-customer-childs-view";

export const metadata: Metadata = {
  title: "Quản lý Tài khoản con | Quản trị CIC NetZero 2050",
};

export default function AdminCustomerChildsPage() {
  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-slate-100" />}>
      <AdminCustomerChildsView />
    </Suspense>
  );
}
