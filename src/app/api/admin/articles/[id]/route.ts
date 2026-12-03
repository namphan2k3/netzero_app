import { NextResponse } from "next/server";
import { articleUpsertInputSchema } from "@/features/articles/schema";
import { articlesService } from "@/features/articles/service";
import { handleApiError } from "@/lib/api-response";
import { requireAdminSession } from "@/lib/auth/tenant-guard";
import { createRequestId } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: { id: string } },
) {
  const requestId = createRequestId();
  try {
    await requireAdminSession(["admin", "staff", "user"]);
    const item = await articlesService.getByIdForAdmin(context.params.id);
    if (!item) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy bài viết." },
        { status: 404, headers: { "X-Request-Id": requestId } },
      );
    }
    return NextResponse.json(
      { ok: true, item },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "admin.articles",
      action: "GET_BY_ID",
      requestId,
    });
  }
}

export async function PATCH(
  request: Request,
  context: { params: { id: string } },
) {
  const requestId = createRequestId();
  try {
    const { adminId } = await requireAdminSession(["admin", "staff", "user"]);
    const body: unknown = await request.json();
    const parsed = articleUpsertInputSchema.partial().parse(body);
    const item = await articlesService.updateForAdmin({
      id: context.params.id,
      input: parsed,
      actorId: adminId,
      requestId,
    });
    if (!item) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy bài viết." },
        { status: 404, headers: { "X-Request-Id": requestId } },
      );
    }
    return NextResponse.json(
      { ok: true, item },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "admin.articles",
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
    const deleted = await articlesService.deleteForAdmin({
      id: context.params.id,
      actorId: adminId,
      requestId,
    });
    if (!deleted) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy bài viết để xóa." },
        { status: 404, headers: { "X-Request-Id": requestId } },
      );
    }
    return NextResponse.json(
      { ok: true, deleted: true },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "admin.articles",
      action: "DELETE",
      requestId,
    });
  }
}
