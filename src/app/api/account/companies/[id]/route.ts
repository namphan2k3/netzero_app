import { NextResponse } from "next/server";
import { z } from "zod";
import { companiesService } from "@/features/companies/service";
import { handleApiError } from "@/lib/api-response";
import {
  assertCompanyPermission,
  requireCustomerSession,
} from "@/lib/auth/tenant-guard";
import { createRequestId } from "@/lib/logger";

const companyPatchBodySchema = z.object({
  name: z.string().trim().min(1, "Vui lòng nhập tên cơ sở/công ty").max(255),
  businessField: z.string().trim().max(255).nullable().optional(),
  address: z.string().trim().min(1, "Vui lòng nhập địa chỉ cơ sở").max(500),
  email: z.string().trim().email("Email cơ sở không hợp lệ"),
  phoneNumber: z.string().trim().max(30).nullable().optional(),
  fax: z.string().trim().max(30).nullable().optional(),
  detail: z.string().trim().max(2000).nullable().optional(),
  logoUrl: z.string().trim().max(200000).nullable().optional(),
});

function emptyToNull(val: string | null | undefined): string | null {
  if (val === undefined || val === null) return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export async function PATCH(
  request: Request,
  context: { params: { id: string } },
) {
  const requestId = createRequestId();
  try {
    const { customer } = await requireCustomerSession();
    const companyId = context.params.id;
    await assertCompanyPermission(customer.id, companyId, "edit");

    const body: unknown = await request.json();
    const parsed = companyPatchBodySchema.parse(body);

    const updated = await companiesService.updateCompany({
      companyId,
      actorId: customer.id,
      input: {
        name: parsed.name,
        businessField: emptyToNull(parsed.businessField),
        address: parsed.address,
        email: parsed.email,
        phoneNumber: emptyToNull(parsed.phoneNumber),
        fax: emptyToNull(parsed.fax),
        detail: emptyToNull(parsed.detail),
        ...(parsed.logoUrl !== undefined
          ? { logoUrl: emptyToNull(parsed.logoUrl) }
          : {}),
      },
      requestId,
    });

    if (!updated) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy cơ sở cần cập nhật." },
        { status: 404, headers: { "X-Request-Id": requestId } },
      );
    }

    return NextResponse.json(
      {
        ok: true,
        company: updated,
        message: `Đã cập nhật thông tin cơ sở "${updated.name}".`,
      },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "companies",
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
    const companyId = context.params.id;
    await assertCompanyPermission(customer.id, companyId, "delete");

    const deleted = await companiesService.deleteCompany({
      companyId,
      actorId: customer.id,
      requestId,
    });

    if (!deleted) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy cơ sở cần xóa." },
        { status: 404, headers: { "X-Request-Id": requestId } },
      );
    }

    return NextResponse.json(
      { ok: true, message: "Đã xóa cơ sở khỏi danh sách." },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "companies",
      action: "delete",
      requestId,
    });
  }
}
