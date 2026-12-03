import type { Metadata } from "next";
import { AdminRedirectsView } from "@/components/admin/admin-redirects-view";

export const metadata: Metadata = {
  title: "Quản lý chuyển hướng | Quản trị CIC NetZero 2050",
};

export default function AdminRedirectsPage() {
  return <AdminRedirectsView />;
}
