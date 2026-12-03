import { NextResponse } from "next/server";
import { z } from "zod";
import { membershipPermissionsInputSchema } from "@/features/companies/schema";
import { companiesService } from "@/features/companies/service";
import { subUserUpdateInputSchema } from "@/features/customers/schema";
import { customersService } from "@/features/customers/service";
import { handleApiError } from "@/lib/api-response";
import { requireAdminSession } from "@/lib/auth/tenant-guard";
import { createRequestId } from "@/lib/logger";

export const dynamic = "force-dynamic";

const adminSubUserPatchSchema = subUserUpdateInputSchema.extend({
  permissions: z
    .array(
      z.object({
        companyId: z.string().uuid(),
        canView: z.boolean(),
        canAdd: z.boolean(),
        canEdit: z.boolean(),
        canDelete: z.boolean(),
        canExport: z.boolean(),
      }),
    )
    .optional(),
});

export async function PATCH(
  request: Request,
  context: { params: { id: string } },
) {
  const requestId = createRequestId();
  try {
    const { adminId } = await requireAdminSession(["admin"]);
    const target = await customersService.getById(context.params.id);
    if (!target || !target.parent_customer_id) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy tài khoản con." },
        { status: 404, headers: { "X-Request-Id": requestId } },
      );
    }

    const body: unknown = await request.json();
    const parsed = adminSubUserPatchSchema.parse(body);
    const updated = await customersService.updateSubUser({
      parentCustomerId: target.parent_customer_id,
      subUserId: target.id,
      input: parsed,
      requestId,
    });

    if (parsed.permissions?.length) {
      for (const perm of parsed.permissions) {
        await companiesService.setMemberPermissions({
          actorId: adminId,
          targetCustomerId: target.id,
          companyId: perm.companyId,
          permissions: membershipPermissionsInputSchema.parse(perm),
          requestId,
        });
      }
    }

    return NextResponse.json(
      { ok: true, item: updated },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "admin.customer_childs",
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
    await requireAdminSession(["admin"]);
    const target = await customersService.getById(context.params.id);
    if (!target || !target.parent_customer_id) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy tài khoản con." },
        { status: 404, headers: { "X-Request-Id": requestId } },
      );
    }

    const deleted = await customersService.deleteSubUser({
      parentCustomerId: target.parent_customer_id,
      subUserId: target.id,
      requestId,
    });
    return NextResponse.json(
      { ok: true, deleted },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "admin.customer_childs",
      action: "DELETE",
      requestId,
    });
  }
}
