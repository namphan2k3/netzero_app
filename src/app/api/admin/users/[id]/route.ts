import { NextResponse } from "next/server";
import { adminUpdateInputSchema } from "@/features/admin-users/schema";
import { adminUsersService } from "@/features/admin-users/service";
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
    const { adminId } = await requireAdminSession(["admin"]);
    const body: unknown = await request.json();
    const parsed = adminUpdateInputSchema.parse(body);
    const item = await adminUsersService.updateAdmin({
      actorId: adminId,
      targetAdminId: context.params.id,
      input: parsed,
      requestId,
    });
    if (!item) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy tài khoản quản trị." },
        { status: 404, headers: { "X-Request-Id": requestId } },
      );
    }
    return NextResponse.json(
      { ok: true, item },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "admin.users",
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
    const { adminId } = await requireAdminSession(["admin"]);
    const deleted = await adminUsersService.deleteAdmin({
      actorId: adminId,
      targetAdminId: context.params.id,
      requestId,
    });
    if (!deleted) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy tài khoản quản trị để xóa." },
        { status: 404, headers: { "X-Request-Id": requestId } },
      );
    }
    return NextResponse.json(
      { ok: true, deleted: true },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "admin.users",
      action: "DELETE",
      requestId,
    });
  }
}
