import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { AdminCatalogFormView } from "@/components/admin/admin-catalog-form-view";
import { AdminForbiddenView } from "@/components/admin/admin-forbidden-view";
import {
  CATALOG_CONFIGS,
  isAdminCatalogResource,
} from "@/features/admin-catalogs/registry";
import { adminCatalogsService } from "@/features/admin-catalogs/service";
import { requireAdminSession } from "@/lib/auth/tenant-guard";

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
    title: `Thêm ${cfg.singular} | Quản trị CIC NetZero 2050`,
  };
}

export default async function AdminCatalogCreatePage({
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

  const cfg = CATALOG_CONFIGS[params.resource];
  if (!cfg.allowCreate) {
    redirect(`/admin/${params.resource}`);
  }

  const emissionId = searchParams.emissionId ?? null;
  const { options, activeEmission } = await adminCatalogsService.listResource({
    resource: params.resource,
    filterValue: emissionId,
  });

  if (params.resource === "leakages" && activeEmission?.isMcl) {
    redirect(`/admin/leakages?emissionId=${activeEmission.id}`);
  }

  const backHref = emissionId
    ? `/admin/${params.resource}?emissionId=${encodeURIComponent(emissionId)}`
    : `/admin/${params.resource}`;

  return (
    <AdminCatalogFormView
      resource={params.resource}
      mode="create"
      options={options}
      activeEmission={activeEmission}
      backHref={backHref}
    />
  );
}
