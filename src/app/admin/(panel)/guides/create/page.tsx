import type { Metadata } from "next";
import { AdminArticleFormView } from "@/components/admin/admin-article-form-view";
import { requireAdminSession } from "@/lib/auth/tenant-guard";

export const metadata: Metadata = {
  title: "Thêm bài viết hướng dẫn | Quản trị CIC NetZero 2050",
};

export default async function AdminGuidesCreateRoute() {
  await requireAdminSession(["admin", "staff", "user"]);
  return <AdminArticleFormView articleType="guide" mode="create" />;
}
