import { NextResponse } from "next/server";
import {
  CATALOG_CONFIGS,
  isAdminCatalogResource,
} from "@/features/admin-catalogs/registry";
import { adminCatalogsService } from "@/features/admin-catalogs/service";
import { handleApiError } from "@/lib/api-response";
import { requireAdminSession } from "@/lib/auth/tenant-guard";
import { createRequestId } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: { resource: string } },
) {
  const requestId = createRequestId();
  try {
    await requireAdminSession(["admin", "staff"]);
    const rawResource = context.params.resource ?? "";
    if (!isAdminCatalogResource(rawResource)) {
      return NextResponse.json(
        { ok: false, error: "Danh mục quản trị không hợp lệ." },
        { status: 404, headers: { "X-Request-Id": requestId } },
      );
    }

    const { searchParams } = new URL(request.url);
    const legacyIdRaw = searchParams.get("id");
    const legacyScopeId =
      legacyIdRaw && /^\d+$/.test(legacyIdRaw) ? Number(legacyIdRaw) : null;

    const cfg = CATALOG_CONFIGS[rawResource];
    const filterValue = cfg.filterKey
      ? searchParams.get(cfg.filterKey.param)
      : null;

    const data = await adminCatalogsService.listResource({
      resource: rawResource,
      legacyScopeId,
      filterValue,
    });

    return NextResponse.json(
      { ok: true, ...data },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "admin.catalogs",
      action: "GET",
      requestId,
    });
  }
}

export async function POST(
  request: Request,
  context: { params: { resource: string } },
) {
  const requestId = createRequestId();
  try {
    const { adminId } = await requireAdminSession(["admin", "staff"]);
    const rawResource = context.params.resource ?? "";
    if (!isAdminCatalogResource(rawResource)) {
      return NextResponse.json(
        { ok: false, error: "Danh mục quản trị không hợp lệ." },
        { status: 404, headers: { "X-Request-Id": requestId } },
      );
    }

    const body: unknown = await request.json();
    const item = await adminCatalogsService.createResource({
      resource: rawResource,
      input: body,
      actorId: adminId,
      requestId,
    });

    return NextResponse.json(
      { ok: true, item },
      { status: 201, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "admin.catalogs",
      action: "POST",
      requestId,
    });
  }
}
