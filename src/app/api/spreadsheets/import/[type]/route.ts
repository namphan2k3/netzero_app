import { NextResponse } from "next/server";
import { companiesService } from "@/features/companies/service";
import { spreadsheetsService } from "@/features/spreadsheets/service";
import { isSpreadsheetType } from "@/features/spreadsheets/types";
import { handleApiError } from "@/lib/api-response";
import { requireCustomerSession } from "@/lib/auth/tenant-guard";
import { createRequestId } from "@/lib/logger";

export async function POST(
  request: Request,
  context: { params: { type: string } },
) {
  const requestId = createRequestId();
  try {
    const { customer } = await requireCustomerSession();
    const type = context.params.type;
    if (!isSpreadsheetType(type)) {
      return NextResponse.json(
        { ok: false, error: "Loại dữ liệu Import Excel không hợp lệ." },
        { status: 400, headers: { "X-Request-Id": requestId } },
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json(
        { ok: false, error: "Vui lòng chọn tệp Excel (.xlsx) cần nhập." },
        { status: 400, headers: { "X-Request-Id": requestId } },
      );
    }

    const memberships = await companiesService.listForCustomer(customer.id);
    const writableCompanies = memberships
      .filter((m) => m.membership.can_add)
      .map((m) => ({ id: m.company.id, name: m.company.name }));

    const bytes = new Uint8Array(await file.arrayBuffer());
    const result = await spreadsheetsService.importSpreadsheetBuffer({
      type,
      bytes,
      customerId: customer.id,
      writableCompanies,
      requestId,
    });

    if (!result.ok) {
      return NextResponse.json(
        {
          ok: false,
          error: result.error,
          rowErrors: result.rowErrors ?? [],
        },
        { status: result.status, headers: { "X-Request-Id": requestId } },
      );
    }

    return NextResponse.json(
      {
        ok: true,
        importedCount: result.importedCount,
        ids: result.ids,
      },
      { status: 201, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "spreadsheets",
      action: "importExcel",
      requestId,
    });
  }
}
