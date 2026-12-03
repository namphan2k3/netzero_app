import { NextResponse } from "next/server";
import { isAdminCatalogResource } from "@/features/admin-catalogs/registry";
import { adminCatalogsService } from "@/features/admin-catalogs/service";
import { handleApiError } from "@/lib/api-response";
import { requireAdminSession } from "@/lib/auth/tenant-guard";
import { createRequestId } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  context: { params: { resource: string; id: string } },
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
    const item = await adminCatalogsService.updateResource({
      resource: rawResource,
      id: context.params.id,
      input: body,
      actorId: adminId,
      requestId,
    });

    if (!item) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy bản ghi cần cập nhật." },
        { status: 404, headers: { "X-Request-Id": requestId } },
      );
    }

    return NextResponse.json(
      { ok: true, item },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "admin.catalogs",
      action: "PATCH",
      requestId,
    });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: { resource: string; id: string } },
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

    const deleted = await adminCatalogsService.deleteResource({
      resource: rawResource,
      id: context.params.id,
      actorId: adminId,
      requestId,
    });

    if (!deleted) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy bản ghi cần xóa." },
        { status: 404, headers: { "X-Request-Id": requestId } },
      );
    }

    return NextResponse.json(
      { ok: true, deleted: true },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "admin.catalogs",
      action: "DELETE",
      requestId,
    });
  }
}
