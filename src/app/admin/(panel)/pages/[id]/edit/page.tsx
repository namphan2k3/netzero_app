import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminPageFormView } from "@/components/admin/admin-page-form-view";
import { cmsService } from "@/features/cms/service";
import { requireAdminSession } from "@/lib/auth/tenant-guard";

export const metadata: Metadata = {
  title: "Cập nhật trang | Quản trị CIC NetZero 2050",
};

export default async function AdminPageEditRoute({
  params,
}: {
  params: { id: string };
}) {
  await requireAdminSession(["admin", "staff", "user"]);
  const pages = await cmsService.listPages();
  const page = pages.find((p) => p.id === params.id) ?? null;
  if (!page) notFound();
  return <AdminPageFormView mode="edit" initialPage={page} />;
}
