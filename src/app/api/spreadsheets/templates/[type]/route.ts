import { NextResponse } from "next/server";
import { companiesService } from "@/features/companies/service";
import { spreadsheetsService } from "@/features/spreadsheets/service";
import { isSpreadsheetType } from "@/features/spreadsheets/types";
import { handleApiError } from "@/lib/api-response";
import { requireCustomerSession } from "@/lib/auth/tenant-guard";
import { createRequestId } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: { type: string } },
) {
  const requestId = createRequestId();
  try {
    const { customer } = await requireCustomerSession();
    const type = context.params.type;
    if (!isSpreadsheetType(type)) {
      return NextResponse.json(
        { ok: false, error: "Loại mẫu Excel không hợp lệ." },
        { status: 400, headers: { "X-Request-Id": requestId } },
      );
    }

    const memberships = await companiesService.listForCustomer(customer.id);
    const writableCompanies = memberships
      .filter((m) => m.membership.can_add)
      .map((m) => ({ id: m.company.id, name: m.company.name }));

    const fallbackCompanies =
      writableCompanies.length > 0
        ? writableCompanies
        : memberships
            .filter((m) => m.membership.can_view)
            .map((m) => ({ id: m.company.id, name: m.company.name }));

    const { buffer, fileName } = await spreadsheetsService.generateTemplateBuffer({
      type,
      companies: fallbackCompanies,
    });

    return new NextResponse(Buffer.from(buffer), {
      status: 200,
      headers: {
        "Content-Type":
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${fileName}"`,
        "Cache-Control": "private, no-store",
        "X-Request-Id": requestId,
      },
    });
  } catch (err) {
    return handleApiError(err, {
      module: "spreadsheets",
      action: "downloadTemplate",
      requestId,
    });
  }
}
