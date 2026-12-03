import { NextResponse } from "next/server";
import { adminCustomerUpdateSchema } from "@/features/customers/schema";
import { customersService } from "@/features/customers/service";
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
    const parsed = adminCustomerUpdateSchema.parse(body);
    const item = await customersService.adminUpdateCustomer({
      actorId: adminId,
      customerId: context.params.id,
      input: parsed,
      requestId,
    });
    if (!item) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy khách hàng." },
        { status: 404, headers: { "X-Request-Id": requestId } },
      );
    }
    return NextResponse.json(
      { ok: true, item },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "admin.customers",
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
    const deleted = await customersService.adminSoftDeleteCustomer({
      actorId: adminId,
      customerId: context.params.id,
      requestId,
    });
    if (!deleted) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy khách hàng để xóa." },
        { status: 404, headers: { "X-Request-Id": requestId } },
      );
    }
    return NextResponse.json(
      { ok: true, deleted: true },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "admin.customers",
      action: "DELETE",
      requestId,
    });
  }
}
