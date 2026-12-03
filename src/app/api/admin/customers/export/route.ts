import { NextResponse } from "next/server";
import { reportsService } from "@/features/reports/service";
import { handleApiError } from "@/lib/api-response";
import { requireAdminSession } from "@/lib/auth/tenant-guard";
import { createRequestId } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET() {
  const requestId = createRequestId();
  try {
    const admin = await requireAdminSession(["admin"]);
    const { buffer, filename, contentType } =
      await reportsService.generateAdminCustomersExport({
        adminId: admin.adminId,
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
      module: "admin.customers",
      action: "exportExcel",
      requestId,
    });
  }
}
