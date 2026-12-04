import type { Metadata } from "next";
import { AdminRedirectFormView } from "@/components/admin/admin-redirect-form-view";
import { requireAdminSession } from "@/lib/auth/tenant-guard";

export const metadata: Metadata = {
  title: "Thêm chuyển hướng | Quản trị CIC NetZero 2050",
};

export default async function AdminRedirectCreateRoute() {
  await requireAdminSession(["admin", "staff", "user"]);
  return <AdminRedirectFormView mode="create" />;
}
