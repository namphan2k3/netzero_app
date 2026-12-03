import { NextResponse } from "next/server";
import { seoRedirectUpsertSchema } from "@/features/cms/schema";
import { cmsService } from "@/features/cms/service";
import { handleApiError } from "@/lib/api-response";
import { requireAdminSession } from "@/lib/auth/tenant-guard";
import { createRequestId } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  context: { params: { id: string } },
) {
  const requestId = createRequestId();
  try {
    const { adminId } = await requireAdminSession(["admin", "staff", "user"]);
    const body: unknown = await request.json();
    const parsed = seoRedirectUpsertSchema.partial().parse(body);
    const item = await cmsService.updateRedirect({
      id: context.params.id,
      input: parsed,
      actorId: adminId,
      requestId,
    });
    if (!item) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy cấu hình chuyển hướng." },
        { status: 404, headers: { "X-Request-Id": requestId } },
      );
    }
    return NextResponse.json(
      { ok: true, item },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "admin.redirects",
      action: "PATCH",
      requestId,
    });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: { id: string } },
) {
  const requestId = createRequestId();
  try {
    const { adminId } = await requireAdminSession(["admin", "staff", "user"]);
    const deleted = await cmsService.deleteRedirect({
      id: context.params.id,
      actorId: adminId,
      requestId,
    });
    if (!deleted) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy cấu hình chuyển hướng để xóa." },
        { status: 404, headers: { "X-Request-Id": requestId } },
      );
    }
    return NextResponse.json(
      { ok: true, deleted: true },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "admin.redirects",
      action: "DELETE",
      requestId,
    });
  }
}
