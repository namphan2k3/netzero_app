import { NextResponse } from "next/server";
import { adminCatalogsService } from "@/features/admin-catalogs/service";
import { handleApiError } from "@/lib/api-response";
import { requireAdminSession } from "@/lib/auth/tenant-guard";
import { createRequestId } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET() {
  const requestId = createRequestId();
  try {
    const { admin } = await requireAdminSession(["admin", "staff"]);
    const summary = await adminCatalogsService.getAdminDashboardSummary();
    return NextResponse.json(
      {
        ok: true,
        admin: {
          id: admin.id,
          username: admin.username,
          fullName: admin.full_name,
          role: admin.role,
        },
        summary,
      },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "admin.dashboard",
      action: "GET",
      requestId,
    });
  }
}
