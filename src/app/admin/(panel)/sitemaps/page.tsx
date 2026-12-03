import type { Metadata } from "next";
import { AdminForbiddenView } from "@/components/admin/admin-forbidden-view";
import { AdminSitemapsView } from "@/components/admin/admin-sitemaps-view";
import { requireAdminSession } from "@/lib/auth/tenant-guard";

export const metadata: Metadata = {
  title: "Quản lý Sitemap XML | Quản trị CIC NetZero 2050",
};

export default async function AdminSitemapsPage() {
  const { admin } = await requireAdminSession();
  if (admin.role !== "admin") {
    return <AdminForbiddenView currentRole={admin.role} requiredRoles={["admin"]} />;
  }
  return <AdminSitemapsView />;
}
