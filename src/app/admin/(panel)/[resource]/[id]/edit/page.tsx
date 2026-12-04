import type { Metadata } from "next";
import { notFound } from "next/navigation";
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
    title: `Cập nhật ${cfg.singular} | Quản trị CIC NetZero 2050`,
  };
}

export default async function AdminCatalogEditPage({
  params,
  searchParams,
}: {
  params: { resource: string; id: string };
  searchParams: { emissionId?: string; scopeId?: string };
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

  const emissionId = searchParams.emissionId ?? null;
  const { item, options, activeEmission, emissionName } =
    await adminCatalogsService.getResourceItem({
      resource: params.resource,
      id: params.id,
      emissionId,
    });

  if (!item) {
    notFound();
  }

  let backHref = `/admin/${params.resource}`;
  if (params.resource === "leakages" && activeEmission?.isMcl) {
    backHref = "/admin/emissions";
  } else if (emissionId) {
    backHref = `/admin/${params.resource}?emissionId=${encodeURIComponent(emissionId)}`;
  } else if (searchParams.scopeId) {
    backHref = `/admin/scopes?id=${encodeURIComponent(searchParams.scopeId)}`;
  }

  return (
    <AdminCatalogFormView
      resource={params.resource}
      mode="edit"
      initialRow={item}
      options={options}
      activeEmission={activeEmission}
      emissionName={emissionName}
      backHref={backHref}
    />
  );
}
