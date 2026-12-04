import type { Metadata } from "next";
import { AdminArticleFormView } from "@/components/admin/admin-article-form-view";
import { requireAdminSession } from "@/lib/auth/tenant-guard";

export const metadata: Metadata = {
  title: "Thêm bài viết chính sách | Quản trị CIC NetZero 2050",
};

export default async function AdminTermsCreateRoute() {
  await requireAdminSession(["admin", "staff", "user"]);
  return <AdminArticleFormView articleType="term" mode="create" />;
}
