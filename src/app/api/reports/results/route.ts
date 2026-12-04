import { NextResponse } from "next/server";
import { reportsService } from "@/features/reports/service";
import type { ReportExportFormat } from "@/features/reports/types";
import { handleApiError } from "@/lib/api-response";
import { requireCustomerSession } from "@/lib/auth/tenant-guard";
import { createRequestId } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const requestId = createRequestId();
  try {
    const { customer } = await requireCustomerSession();
    const { searchParams } = new URL(request.url);

    const rawFormat = (searchParams.get("format") ?? "xlsx").toLowerCase();
    if (rawFormat !== "pdf" && rawFormat !== "docx" && rawFormat !== "xlsx") {
      return NextResponse.json(
        {
          ok: false,
          code: "INVALID_FORMAT",
          error:
            'Định dạng xuất không hợp lệ (chỉ hỗ trợ "pdf", "docx" hoặc "xlsx").',
        },
        { status: 400, headers: { "X-Request-Id": requestId } },
      );
    }

    const rawYear = searchParams.get("year");
    const year = rawYear && /^\d{4}$/.test(rawYear) ? Number(rawYear) : null;
    const companyId = searchParams.get("companyId") || null;
    const scopeId = searchParams.get("scopeId") || null;

    const { buffer, filename, contentType } =
      await reportsService.generateResultsReport({
        customerId: customer.id,
        format: rawFormat as ReportExportFormat,
        year,
        companyId,
        scopeId,
        requestId,
      });

    return new NextResponse(Buffer.from(buffer), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
        "X-Request-Id": requestId,
      },
    });
  } catch (err) {
    return handleApiError(err, {
      module: "reports",
      action: "exportResults",
      requestId,
    });
  }
}
