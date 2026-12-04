import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminRedirectFormView } from "@/components/admin/admin-redirect-form-view";
import { cmsService } from "@/features/cms/service";
import { requireAdminSession } from "@/lib/auth/tenant-guard";

export const metadata: Metadata = {
  title: "Cập nhật chuyển hướng | Quản trị CIC NetZero 2050",
};

export default async function AdminRedirectEditRoute({
  params,
}: {
  params: { id: string };
}) {
  await requireAdminSession(["admin", "staff", "user"]);
  const redirects = await cmsService.listRedirects();
  const item = redirects.find((r) => r.id === params.id) ?? null;
  if (!item) notFound();
  return <AdminRedirectFormView mode="edit" initialRedirect={item} />;
}
