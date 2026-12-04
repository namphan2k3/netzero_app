import { NextResponse } from "next/server";
import { z } from "zod";
import { membershipPermissionsInputSchema } from "@/features/companies/schema";
import { companiesService } from "@/features/companies/service";
import { customersService } from "@/features/customers/service";
import { handleApiError } from "@/lib/api-response";
import {
  assertCompanyPermission,
  assertParentCustomer,
  requireCustomerSession,
} from "@/lib/auth/tenant-guard";
import { createRequestId } from "@/lib/logger";

const patchSubUserBodySchema = z.object({
  fullName: z.string().trim().min(1, "Vui lòng nhập họ và tên").max(255),
  email: z.string().trim().email("Email không hợp lệ").optional(),
  phoneNumber: z.string().trim().max(30).nullable().optional(),
  address: z.string().trim().max(500).nullable().optional(),
  password: z
    .string()
    .min(6, "Mật khẩu mới phải có tối thiểu 6 ký tự")
    .max(128)
    .optional(),
  status: z.union([z.literal(0), z.literal(1), z.literal(2)]),
  companyId: z.string().uuid().optional(),
  permissions: membershipPermissionsInputSchema.optional(),
});

export async function PATCH(
  request: Request,
  context: { params: { id: string } },
) {
  const requestId = createRequestId();
  try {
    const { customer } = await requireCustomerSession();
    assertParentCustomer(customer);

    const subUserId = context.params.id;
    const body: unknown = await request.json();
    const parsed = patchSubUserBodySchema.parse(body);

    const updated = await customersService.updateSubUser({
      subUserId,
      parentCustomerId: customer.id,
      input: {
        fullName: parsed.fullName,
        ...(parsed.email ? { email: parsed.email } : {}),
        phoneNumber: parsed.phoneNumber ?? null,
        address: parsed.address?.trim() || null,
        ...(parsed.password ? { password: parsed.password } : {}),
        status: parsed.status,
      },
      requestId,
    });

    if (!updated) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy tài khoản con cần cập nhật." },
        { status: 404, headers: { "X-Request-Id": requestId } },
      );
    }

    if (parsed.companyId && parsed.permissions) {
      await assertCompanyPermission(customer.id, parsed.companyId, "edit");
      await companiesService.setMemberPermissions({
        targetCustomerId: updated.id,
        companyId: parsed.companyId,
        permissions: parsed.permissions,
        actorId: customer.id,
        requestId,
      });
    }

    return NextResponse.json(
      {
        ok: true,
        message: `Đã cập nhật tài khoản "${updated.full_name}".`,
      },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "subUsers",
      action: "update",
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
    const { customer } = await requireCustomerSession();
    assertParentCustomer(customer);

    const subUserId = context.params.id;
    const deleted = await customersService.deleteSubUser({
      subUserId,
      parentCustomerId: customer.id,
      requestId,
    });

    if (!deleted) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy tài khoản con cần xóa." },
        { status: 404, headers: { "X-Request-Id": requestId } },
      );
    }

    return NextResponse.json(
      { ok: true, message: "Đã xóa tài khoản con và thu hồi phiên truy cập." },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "subUsers",
      action: "delete",
      requestId,
    });
  }
}
