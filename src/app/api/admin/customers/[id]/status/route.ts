import { NextResponse } from "next/server";
import { adminCustomerStatusSchema } from "@/features/customers/schema";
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
    const { adminId } = await requireAdminSession(["admin", "staff"]);
    const body: unknown = await request.json();
    const parsed = adminCustomerStatusSchema.parse(body);
    const item = await customersService.adminUpdateStatus({
      actorId: adminId,
      customerId: context.params.id,
      status: parsed.status,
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
      module: "admin.customers.status",
      action: "PATCH",
      requestId,
    });
  }
}
