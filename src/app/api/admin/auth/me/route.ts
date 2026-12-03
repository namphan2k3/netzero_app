import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import { requireAdminSession } from "@/lib/auth/tenant-guard";
import { createRequestId } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET() {
  const requestId = createRequestId();
  try {
    const { admin } = await requireAdminSession();
    return NextResponse.json(
      {
        ok: true,
        admin: {
          id: admin.id,
          username: admin.username,
          fullName: admin.full_name,
          email: admin.email,
          phoneNumber: admin.phone_number,
          role: admin.role,
          intro: admin.intro,
          avatarUrl: admin.avatar_url,
          createdAt: admin.created_at,
        },
      },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "admin.auth",
      action: "me",
      requestId,
    });
  }
}
