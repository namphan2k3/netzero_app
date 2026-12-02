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

const createSubUserBodySchema = z.object({
  fullName: z.string().trim().min(1, "Vui lòng nhập họ và tên").max(255),
  email: z.string().trim().email("Email không hợp lệ"),
  phoneNumber: z.string().trim().min(8, "Số điện thoại không hợp lệ").max(30),
  address: z.string().trim().max(500).nullable().optional(),
  password: z.string().min(6, "Mật khẩu phải có tối thiểu 6 ký tự").max(128),
  status: z.union([z.literal(0), z.literal(1)]).default(1),
  companyId: z.string().uuid("Vui lòng chọn cơ sở được phân quyền"),
  permissions: membershipPermissionsInputSchema.default({
    canView: true,
    canAdd: true,
    canEdit: true,
    canDelete: true,
    canExport: true,
  }),
});

export const dynamic = "force-dynamic";

export async function GET() {
  const requestId = createRequestId();
  try {
    const { customer } = await requireCustomerSession();
    assertParentCustomer(customer);

    const [subUsers, parentCompanies] = await Promise.all([
      customersService.listSubUsers(customer.id),
      companiesService.listForCustomer(customer.id),
    ]);

    const items = await Promise.all(
      subUsers.map(async (sub) => {
        const assigned = await companiesService.listForCustomer(sub.id);
        return {
          id: sub.id,
          fullName: sub.full_name ?? sub.email,
          email: sub.email,
          phoneNumber: sub.phone_number,
          address: sub.address,
          status: sub.status,
          createdAt: sub.created_at,
          memberships: assigned.map((m) => ({
            companyId: m.company.id,
            companyName: m.company.name,
            canView: m.membership.can_view,
            canAdd: m.membership.can_add,
            canEdit: m.membership.can_edit,
            canDelete: m.membership.can_delete,
            canExport: m.membership.can_export,
          })),
        };
      }),
    );

    return NextResponse.json(
      {
        ok: true,
        companies: parentCompanies.map((c) => ({
          id: c.company.id,
          name: c.company.name,
        })),
        items,
      },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "subUsers",
      action: "list",
      requestId,
    });
  }
}

export async function POST(request: Request) {
  const requestId = createRequestId();
  try {
    const { customer } = await requireCustomerSession();
    assertParentCustomer(customer);

    const body: unknown = await request.json();
    const parsed = createSubUserBodySchema.parse(body);

    await assertCompanyPermission(customer.id, parsed.companyId, "edit");

    const created = await customersService.createSubUser({
      parentCustomerId: customer.id,
      input: {
        fullName: parsed.fullName,
        email: parsed.email,
        phoneNumber: parsed.phoneNumber,
        address: parsed.address?.trim() || null,
        password: parsed.password,
        status: parsed.status,
      },
      requestId,
    });

    const membership = await companiesService.setMemberPermissions({
      targetCustomerId: created.id,
      companyId: parsed.companyId,
      permissions: { ...parsed.permissions, canView: true },
      actorId: customer.id,
      requestId,
    });

    return NextResponse.json(
      {
        ok: true,
        item: {
          id: created.id,
          fullName: created.full_name,
          email: created.email,
          phoneNumber: created.phone_number,
          status: created.status,
          membership,
        },
        message: `Đã tạo tài khoản con "${created.full_name}" thành công.`,
      },
      { status: 201, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "subUsers",
      action: "create",
      requestId,
    });
  }
}
