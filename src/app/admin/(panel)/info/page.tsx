import type { Metadata } from "next";
import { AdminForbiddenView } from "@/components/admin/admin-forbidden-view";
import { AdminSettingsView } from "@/components/admin/admin-settings-view";
import { requireAdminSession } from "@/lib/auth/tenant-guard";

export const metadata: Metadata = {
  title: "Cài đặt hệ thống & Mẫu báo cáo | Quản trị CIC NetZero 2050",
};

export default async function AdminInfoPage() {
  const { admin } = await requireAdminSession();
  if (admin.role === "user") {
    return <AdminForbiddenView currentRole={admin.role} requiredRoles={["admin", "staff"]} />;
  }
  return <AdminSettingsView />;
}
