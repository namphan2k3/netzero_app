import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminBannerFormView } from "@/components/admin/admin-banner-form-view";
import { cmsService } from "@/features/cms/service";
import { requireAdminSession } from "@/lib/auth/tenant-guard";

export const metadata: Metadata = {
  title: "Cập nhật banner | Quản trị CIC NetZero 2050",
};

export default async function AdminBannerEditPage({
  params,
}: {
  params: { id: string };
}) {
  await requireAdminSession(["admin", "staff", "user"]);
  const banners = await cmsService.listBanners();
  const banner = banners.find((b) => b.id === params.id) ?? null;
  if (!banner) notFound();
  return <AdminBannerFormView mode="edit" initialBanner={banner} />;
}
