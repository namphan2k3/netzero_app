import { NextResponse } from "next/server";
import { adminCreateInputSchema } from "@/features/admin-users/schema";
import { adminUsersService } from "@/features/admin-users/service";
import { handleApiError } from "@/lib/api-response";
import { requireAdminSession } from "@/lib/auth/tenant-guard";
import { createRequestId } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET() {
  const requestId = createRequestId();
  try {
    const { adminId } = await requireAdminSession(["admin"]);
    const items = await adminUsersService.listAll();
    return NextResponse.json(
      { ok: true, currentAdminId: adminId, items },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "admin.users",
      action: "GET",
      requestId,
    });
  }
}

export async function POST(request: Request) {
  const requestId = createRequestId();
  try {
    const { adminId } = await requireAdminSession(["admin"]);
    const body: unknown = await request.json();
    const parsed = adminCreateInputSchema.parse(body);
    const item = await adminUsersService.createAdmin({
      actorId: adminId,
      input: parsed,
      requestId,
    });
    return NextResponse.json(
      { ok: true, item },
      { status: 201, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "admin.users",
      action: "POST",
      requestId,
    });
  }
}
