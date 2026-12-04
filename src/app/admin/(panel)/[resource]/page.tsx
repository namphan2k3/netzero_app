import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AdminCatalogView } from "@/components/admin/admin-catalog-view";
import { AdminForbiddenView } from "@/components/admin/admin-forbidden-view";
import {
  AdminGroupedCatalogView,
  type GroupedCatalogResource,
} from "@/components/admin/admin-grouped-catalog-view";
import {
  CATALOG_CONFIGS,
  isAdminCatalogResource,
} from "@/features/admin-catalogs/registry";
import { adminCatalogsService } from "@/features/admin-catalogs/service";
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
  };
}

export default async function AdminCatalogPage({
  params,
  searchParams,
}: {
  params: { resource: string };
  searchParams: { emissionId?: string; id?: string };
}) {
  if (!isAdminCatalogResource(params.resource)) {
    notFound();
  }

  const { admin } = await requireAdminSession();
  if (admin.role !== "admin" && admin.role !== "staff") {
    return (
      <AdminForbiddenView
        requiredRoleLabel="Quản trị hoặc Nhân viên"
        currentRole={admin.role}
      />
    );
  }

  // 1:1 LeakagesController@index for Môi chất lạnh: redirect directly to edit single record (NO list, NO create, NO delete)
  if (params.resource === "leakages" && searchParams.emissionId) {
    const data = await adminCatalogsService.listResource({
      resource: "leakages",
      filterValue: searchParams.emissionId,
    });
    if (data.activeEmission?.isMcl) {
      let target = data.rows[0];
      if (!target) {
        target = await adminCatalogsService.createResource({
          resource: "leakages",
          input: {
            emission_id: data.activeEmission.id,
            new_rate: 0,
            available_rate: 0,
            disposal_rate: 0,
            sort: 0,
            status: 1,
          },
          actorId: admin.id,
        });
      }
      if (target?.id) {
        redirect(
          `/admin/leakages/${String(target.id)}/edit?emissionId=${encodeURIComponent(data.activeEmission.id)}`,
        );
      }
    }
  }

  return (
    <Suspense
      fallback={<div className="h-64 animate-pulse rounded bg-slate-200/70" />}
    >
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
