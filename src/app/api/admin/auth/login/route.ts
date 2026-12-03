import { NextResponse } from "next/server";
import { adminLoginInputSchema } from "@/features/admin-users/schema";
import { adminUsersService } from "@/features/admin-users/service";
import { handleApiError } from "@/lib/api-response";
import { issueAdminSessionCookie } from "@/lib/auth/session-cookie";
import { createRequestId } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const requestId = createRequestId();
  try {
    const body: unknown = await request.json();
    const parsed = adminLoginInputSchema.parse(body);

    const auth = await adminUsersService.authenticate({
      identifier: parsed.identifier,
      password: parsed.password,
      requestId,
    });

    if (!auth.ok) {
      return NextResponse.json(
        { ok: false, code: auth.code, error: auth.reason },
        { status: 401, headers: { "X-Request-Id": requestId } },
      );
    }

    const res = NextResponse.json(
      {
        ok: true,
        admin: {
          id: auth.admin.id,
          username: auth.admin.username,
          fullName: auth.admin.full_name,
          email: auth.admin.email,
          role: auth.admin.role,
          phoneNumber: auth.admin.phone_number,
        },
      },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );

    await issueAdminSessionCookie(res, auth.admin, parsed.rememberMe);
    return res;
  } catch (err) {
    return handleApiError(err, {
      module: "admin.auth",
      action: "login",
      requestId,
    });
  }
}
