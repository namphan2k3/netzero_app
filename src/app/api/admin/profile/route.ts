import { NextResponse } from "next/server";
import {
  adminPasswordChangeSchema,
  adminProfileUpdateSchema,
} from "@/features/admin-users/schema";
import { adminUsersService } from "@/features/admin-users/service";
import { handleApiError } from "@/lib/api-response";
import { issueAdminSessionCookie } from "@/lib/auth/session-cookie";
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
        profile: {
          id: admin.id,
          username: admin.username,
          fullName: admin.full_name,
          email: admin.email,
          phoneNumber: admin.phone_number,
          role: admin.role,
          intro: admin.intro,
        },
      },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "admin.profile",
      action: "GET",
      requestId,
    });
  }
}

export async function PATCH(request: Request) {
  const requestId = createRequestId();
  try {
    const { adminId } = await requireAdminSession();
    const body = (await request.json()) as Record<string, unknown>;

    if (body.mode === "password") {
      const parsed = adminPasswordChangeSchema.parse(body);
      const { admin, revokedAt } = await adminUsersService.changePassword({
        adminId,
        currentPassword: parsed.currentPassword,
        newPassword: parsed.newPassword,
        requestId,
      });

      const res = NextResponse.json(
        {
          ok: true,
          message:
            "Đổi mật khẩu thành công. Các phiên đăng nhập cũ đã được thu hồi.",
        },
        { status: 200, headers: { "X-Request-Id": requestId } },
      );
      await issueAdminSessionCookie(
        res,
        admin,
        true,
        new Date(revokedAt).getTime() + 1000,
      );
      return res;
    }

    const parsed = adminProfileUpdateSchema.parse(body);
    const updated = await adminUsersService.updateProfile({
      adminId,
      input: parsed,
      requestId,
    });

    return NextResponse.json(
      {
        ok: true,
        profile: updated
          ? {
              id: updated.id,
              username: updated.username,
              fullName: updated.full_name,
              email: updated.email,
              phoneNumber: updated.phone_number,
              role: updated.role,
              intro: updated.intro,
            }
          : null,
      },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "admin.profile",
      action: "PATCH",
      requestId,
    });
  }
}
