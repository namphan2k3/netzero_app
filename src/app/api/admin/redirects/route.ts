import { NextResponse } from "next/server";
import { seoRedirectUpsertSchema } from "@/features/cms/schema";
import { cmsService } from "@/features/cms/service";
import { handleApiError } from "@/lib/api-response";
import { requireAdminSession } from "@/lib/auth/tenant-guard";
import { createRequestId } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET() {
  const requestId = createRequestId();
  try {
    await requireAdminSession(["admin", "staff", "user"]);
    const items = await cmsService.listRedirects();
    return NextResponse.json(
      { ok: true, items },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "admin.redirects",
      action: "GET",
      requestId,
    });
  }
}

export async function POST(request: Request) {
  const requestId = createRequestId();
  try {
    const { adminId } = await requireAdminSession(["admin", "staff", "user"]);
    const body: unknown = await request.json();
    const parsed = seoRedirectUpsertSchema.parse(body);
    const item = await cmsService.createRedirect({
      input: parsed,
      actorId: adminId,
      requestId,
    });
    return NextResponse.json(
      { ok: true, item },
      { status: 201, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "admin.redirects",
      action: "POST",
      requestId,
    });
  }
}
