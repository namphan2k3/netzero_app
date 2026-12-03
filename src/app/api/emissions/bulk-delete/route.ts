import { NextResponse } from "next/server";
import { z } from "zod";
import { companiesService } from "@/features/companies/service";
import { emissionsService } from "@/features/emissions/service";
import { handleApiError } from "@/lib/api-response";
import { requireCustomerSession } from "@/lib/auth/tenant-guard";
import { createRequestId } from "@/lib/logger";

const bulkDeleteSchema = z.object({
  recordIds: z.array(z.string().uuid()).min(1, "Chưa chọn bản ghi nào để xóa."),
});

export async function POST(request: Request) {
  const requestId = createRequestId();
  try {
    const { customer } = await requireCustomerSession();
    const body: unknown = await request.json();
    const parsed = bulkDeleteSchema.parse(body);

    const myCompanies = await companiesService.listForCustomer(customer.id);
    const deletableCompanyIds = myCompanies
      .filter((c) => c.membership.can_delete)
      .map((c) => c.company.id);

    if (deletableCompanyIds.length === 0) {
      return NextResponse.json(
        { ok: false, error: "Bạn không có quyền xóa dữ liệu kiểm kê." },
        { status: 403, headers: { "X-Request-Id": requestId } },
      );
    }

    const deletedCount = await emissionsService.bulkSoftDelete({
      recordIds: parsed.recordIds,
      allowedCompanyIds: deletableCompanyIds,
      actorId: customer.id,
      requestId,
    });

    return NextResponse.json(
      { ok: true, deletedCount },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "emissions",
      action: "bulkDelete",
      requestId,
    });
  }
}
