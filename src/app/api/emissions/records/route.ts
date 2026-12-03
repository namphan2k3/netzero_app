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

const createBodySchema = z.object({
  scopeSlug: z.string().min(1),
  payload: z.record(z.unknown()),
});

export async function POST(request: Request) {
  const requestId = createRequestId();
  try {
    const { customer } = await requireCustomerSession();
    const body: unknown = await request.json();
    const parsed = createBodySchema.parse(body);

    if (!isSupportedScopeSlug(parsed.scopeSlug)) {
      return NextResponse.json(
        { ok: false, error: "Phạm vi kiểm kê không hợp lệ." },
        { status: 400, headers: { "X-Request-Id": requestId } },
      );
    }

    const companyId =
      typeof parsed.payload.companyId === "string" ? parsed.payload.companyId : "";
    if (!companyId) {
      return NextResponse.json(
        { ok: false, error: "Vui lòng chọn cơ sở trước khi lưu." },
        { status: 400, headers: { "X-Request-Id": requestId } },
      );
    }

    await assertCompanyPermission(customer.id, companyId, "add");

    const myCompanies = await companiesService.listForCustomer(customer.id);
    const companyName =
      myCompanies.find((c) => c.company.id === companyId)?.company.name ?? "Cơ sở";

    const result = await emissionsService.createScopeRecords({
      scopeSlug: parsed.scopeSlug,
      customerId: customer.id,
      companyName,
      input: parsed.payload,
      requestId,
    });

    return NextResponse.json(
      { ok: true, ids: result.ids, count: result.count },
      { status: 201, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "emissions",
      action: "createRecords",
      requestId,
    });
  }
}
