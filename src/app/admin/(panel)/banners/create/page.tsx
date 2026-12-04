import type { Metadata } from "next";
import { AdminBannerFormView } from "@/components/admin/admin-banner-form-view";
import { requireAdminSession } from "@/lib/auth/tenant-guard";

export const metadata: Metadata = {
  title: "Thêm banner | Quản trị CIC NetZero 2050",
};

export default async function AdminBannerCreatePage() {
  await requireAdminSession(["admin", "staff", "user"]);
  return <AdminBannerFormView mode="create" />;
}
