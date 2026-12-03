import { NextResponse } from "next/server";
import { siteSettingsUpdateSchema } from "@/features/cms/schema";
import { cmsService } from "@/features/cms/service";
import { handleApiError } from "@/lib/api-response";
import { requireAdminSession } from "@/lib/auth/tenant-guard";
import { createRequestId } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET() {
  const requestId = createRequestId();
  try {
    await requireAdminSession(["admin", "staff"]);
    const item = await cmsService.getSiteSettingsForAdmin();
    return NextResponse.json(
      { ok: true, item },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "admin.settings",
      action: "GET",
      requestId,
    });
  }
}

export async function PATCH(request: Request) {
  const requestId = createRequestId();
  try {
    const { adminId } = await requireAdminSession(["admin", "staff"]);
    const body: unknown = await request.json();
    const parsed = siteSettingsUpdateSchema.parse(body);
    const item = await cmsService.updateSiteSettings({
      input: parsed,
      actorId: adminId,
      requestId,
    });
    return NextResponse.json(
      { ok: true, item },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "admin.settings",
      action: "PATCH",
      requestId,
    });
  }
}
