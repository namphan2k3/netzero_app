import { NextResponse } from "next/server";
import { adminUsersService } from "@/features/admin-users/service";
import { handleApiError } from "@/lib/api-response";
import { createRequestId } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const requestId = createRequestId();
  try {
    const body = (await request.json()) as { email?: string };
    const result = await adminUsersService.requestPasswordReset({
      email: body.email ?? "",
      requestId,
    });
    return NextResponse.json(result, {
      status: 200,
      headers: { "X-Request-Id": requestId },
    });
  } catch (err) {
    return handleApiError(err, {
      module: "admin.auth",
      action: "forgotPassword",
      requestId,
    });
  }
}
