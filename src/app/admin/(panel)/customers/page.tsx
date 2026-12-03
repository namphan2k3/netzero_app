import type { Metadata } from "next";
import { AdminCustomersView } from "@/components/admin/admin-customers-view";

export const metadata: Metadata = {
  title: "Quản lý khách hàng | Quản trị CIC NetZero 2050",
};

export default function AdminCustomersPage() {
  return <AdminCustomersView />;
}
