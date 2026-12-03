import { NextResponse } from "next/server";
import { cmsService } from "@/features/cms/service";
import { handleApiError } from "@/lib/api-response";
import { requireAdminSession } from "@/lib/auth/tenant-guard";
import { createRequestId } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function DELETE(
  _request: Request,
  context: { params: { id: string } },
) {
  const requestId = createRequestId();
  try {
    const { adminId } = await requireAdminSession(["admin", "staff", "user"]);
    const deleted = await cmsService.deleteMedia({
      id: context.params.id,
      actorId: adminId,
      requestId,
    });
    if (!deleted) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy tệp media để xóa." },
        { status: 404, headers: { "X-Request-Id": requestId } },
      );
    }
    return NextResponse.json(
      { ok: true, deleted: true },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "admin.media",
      action: "DELETE",
      requestId,
    });
  }
}
