import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AdminCatalogView } from "@/components/admin/admin-catalog-view";
import {
  AdminGroupedCatalogView,
  type GroupedCatalogResource,
} from "@/components/admin/admin-grouped-catalog-view";
import {
  CATALOG_CONFIGS,
  isAdminCatalogResource,
} from "@/features/admin-catalogs/registry";
import { requireAdminSession } from "@/lib/auth/tenant-guard";

const GROUPED_RESOURCES = new Set<string>(["gases", "emissions", "steels"]);

export async function generateMetadata({
  params,
}: {
  params: { resource: string };
}): Promise<Metadata> {
  if (!isAdminCatalogResource(params.resource)) {
    return { title: "Không tìm thấy danh mục | CIC NetZero 2050" };
  }
  const cfg = CATALOG_CONFIGS[params.resource];
  return {
    title: `${cfg.title} | Quản trị CIC NetZero 2050`,
    description: cfg.description,
  };
}

export default async function AdminCatalogPage({
  params,
}: {
  params: { resource: string };
}) {
  if (!isAdminCatalogResource(params.resource)) {
    notFound();
  }

  const { admin } = await requireAdminSession();
  if (admin.role !== "admin" && admin.role !== "staff") {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
        Bạn không có quyền truy cập danh mục hệ số phát thải (yêu cầu vai trò{" "}
        <strong>Quản trị viên</strong> hoặc <strong>Chuyên viên hệ số</strong>).
      </div>
    );
  }

  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-slate-200/70" />}>
      {GROUPED_RESOURCES.has(params.resource) ? (
        <AdminGroupedCatalogView
          resource={params.resource as GroupedCatalogResource}
        />
      ) : (
        <AdminCatalogView resource={params.resource} />
      )}
    </Suspense>
  );
}
