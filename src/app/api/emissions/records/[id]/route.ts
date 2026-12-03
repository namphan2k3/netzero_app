import { NextResponse } from "next/server";
import { z } from "zod";
import { companiesService } from "@/features/companies/service";
import { isSupportedScopeSlug } from "@/features/emissions/builders";
import { emissionsService } from "@/features/emissions/service";
import { handleApiError } from "@/lib/api-response";
import {
  assertCompanyPermission,
  requireCustomerSession,
} from "@/lib/auth/tenant-guard";
import { createRequestId } from "@/lib/logger";
import { isValidUuid } from "@/lib/types";

export const dynamic = "force-dynamic";

const updateBodySchema = z.object({
  scopeSlug: z.string().min(1),
  payload: z.record(z.unknown()),
});

export async function GET(
  _request: Request,
  context: { params: { id: string } },
) {
  const requestId = createRequestId();
  try {
    const { customer } = await requireCustomerSession();
    const recordId = context.params.id;
    if (!isValidUuid(recordId)) {
      return NextResponse.json(
        { ok: false, error: "Mã bản ghi không hợp lệ." },
        { status: 400, headers: { "X-Request-Id": requestId } },
      );
    }

    const found = await emissionsService.getById(recordId);
    if (!found || !found.record.company_id) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy bản ghi kiểm kê." },
        { status: 404, headers: { "X-Request-Id": requestId } },
      );
    }

    await assertCompanyPermission(customer.id, found.record.company_id, "view");

    return NextResponse.json(
      { ok: true, data: found },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "emissions",
      action: "getRecord",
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
    const { customer } = await requireCustomerSession();
    const recordId = context.params.id;
    if (!isValidUuid(recordId)) {
      return NextResponse.json(
        { ok: false, error: "Mã bản ghi không hợp lệ." },
        { status: 400, headers: { "X-Request-Id": requestId } },
      );
    }

    const existing = await emissionsService.getById(recordId);
    if (!existing || !existing.record.company_id) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy bản ghi cần cập nhật." },
        { status: 404, headers: { "X-Request-Id": requestId } },
      );
    }

    await assertCompanyPermission(
      customer.id,
      existing.record.company_id,
      "edit",
    );

    const body: unknown = await request.json();
    const parsed = updateBodySchema.parse(body);
    if (!isSupportedScopeSlug(parsed.scopeSlug)) {
      return NextResponse.json(
        { ok: false, error: "Phạm vi kiểm kê không hợp lệ." },
        { status: 400, headers: { "X-Request-Id": requestId } },
      );
    }

    const targetCompanyId =
      typeof parsed.payload.companyId === "string"
        ? parsed.payload.companyId
        : existing.record.company_id;

    if (targetCompanyId !== existing.record.company_id) {
      await assertCompanyPermission(customer.id, targetCompanyId, "edit");
    }

    const myCompanies = await companiesService.listForCustomer(customer.id);
    const companyName =
      myCompanies.find((c) => c.company.id === targetCompanyId)?.company.name ??
      "Cơ sở";

    const updated = await emissionsService.updateScopeRecord({
      recordId,
      scopeSlug: parsed.scopeSlug,
      customerId: customer.id,
      companyName,
      input: {
        ...parsed.payload,
        companyId: targetCompanyId,
        documentPath:
          parsed.payload.documentPath !== undefined
            ? parsed.payload.documentPath
            : existing.record.document_path,
      },
      requestId,
    });

    return NextResponse.json(
      { ok: updated, id: recordId },
      { status: updated ? 200 : 404, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "emissions",
      action: "updateRecord",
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
    const recordId = context.params.id;
    if (!isValidUuid(recordId)) {
      return NextResponse.json(
        { ok: false, error: "Mã bản ghi không hợp lệ." },
        { status: 400, headers: { "X-Request-Id": requestId } },
      );
    }

    const existing = await emissionsService.getById(recordId);
    if (!existing || !existing.record.company_id) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy bản ghi cần xóa." },
        { status: 404, headers: { "X-Request-Id": requestId } },
      );
    }

    await assertCompanyPermission(
      customer.id,
      existing.record.company_id,
      "delete",
    );

    const deletedCount = await emissionsService.bulkSoftDelete({
      recordIds: [recordId],
      allowedCompanyIds: [existing.record.company_id],
      actorId: customer.id,
      requestId,
    });

    return NextResponse.json(
      { ok: deletedCount > 0, deletedCount },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "emissions",
      action: "deleteRecord",
      requestId,
    });
  }
}
