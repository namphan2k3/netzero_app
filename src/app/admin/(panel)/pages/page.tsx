import type { Metadata } from "next";
import { AdminPagesView } from "@/components/admin/admin-pages-view";

export const metadata: Metadata = {
  title: "Quản lý Meta Description | Quản trị CIC NetZero 2050",
};

export default function AdminPagesPage() {
  return <AdminPagesView />;
}
