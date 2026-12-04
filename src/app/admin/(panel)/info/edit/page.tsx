import type { Metadata } from "next";
import { AdminForbiddenView } from "@/components/admin/admin-forbidden-view";
import { AdminSettingsEditView } from "@/components/admin/admin-settings-edit-view";
import { cmsService } from "@/features/cms/service";
import { requireAdminSession } from "@/lib/auth/tenant-guard";

export const metadata: Metadata = {
  title: "Cập nhật thông tin website | Quản trị CIC NetZero 2050",
};

export default async function AdminInfoEditPage() {
  const { admin } = await requireAdminSession();
  if (admin.role !== "admin" && admin.role !== "staff") {
    return (
      <AdminForbiddenView
        requiredRoleLabel="Quản trị hoặc Nhân viên"
        currentRole={admin.role}
      />
    );
  }
  const settings = await cmsService.getSiteSettingsForAdmin();
  return <AdminSettingsEditView initialSettings={settings} />;
}
