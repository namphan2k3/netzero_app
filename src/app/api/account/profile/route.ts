import { NextResponse } from "next/server";
import { z } from "zod";
import { customersService } from "@/features/customers/service";
import { handleApiError } from "@/lib/api-response";
import { issueCustomerSessionCookie } from "@/lib/auth/session-cookie";
import { requireCustomerSession } from "@/lib/auth/tenant-guard";
import { createRequestId } from "@/lib/logger";

const profilePatchSchema = z.object({
  fullName: z.string().trim().min(1, "Vui lòng nhập họ tên").max(255),
  phoneNumber: z.string().trim().max(30).nullable().optional(),
  address: z.string().trim().max(500).nullable().optional(),
  companyName: z.string().trim().max(255).nullable().optional(),
  companyField: z.string().trim().max(255).nullable().optional(),
  avatarUrl: z.string().trim().max(250000).nullable().optional(),
  newPassword: z.string().optional(),
  confirmPassword: z.string().optional(),
});

function emptyToNull(val: string | null | undefined): string | null {
  if (val === undefined || val === null) return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export const dynamic = "force-dynamic";

export async function GET() {
  const requestId = createRequestId();
  try {
    const { customer } = await requireCustomerSession();
    return NextResponse.json(
      {
        ok: true,
        profile: {
          id: customer.id,
          fullName: customer.full_name,
          email: customer.email,
          phoneNumber: customer.phone_number,
          address: customer.address,
          companyName: customer.company_name,
          companyField: customer.company_field,
          avatarUrl: customer.avatar_url,
          companyQuota: customer.company_quota,
          isParent: customer.parent_customer_id === null,
        },
      },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "account",
      action: "getProfile",
      requestId,
    });
  }
}

export async function PATCH(request: Request) {
  const requestId = createRequestId();
  try {
    const { customer } = await requireCustomerSession();
    const body: unknown = await request.json();
    const parsed = profilePatchSchema.parse(body);

    const wantsPasswordChange = Boolean(
      parsed.newPassword && parsed.newPassword.length > 0,
    );
    if (wantsPasswordChange) {
      if ((parsed.newPassword ?? "").length < 6) {
        return NextResponse.json(
          {
            ok: false,
            code: "VALIDATION_ERROR",
            error: "Mật khẩu mới phải có tối thiểu 6 ký tự.",
          },
          { status: 400, headers: { "X-Request-Id": requestId } },
        );
      }
      if (parsed.newPassword !== parsed.confirmPassword) {
        return NextResponse.json(
          {
            ok: false,
            code: "VALIDATION_ERROR",
            error: "Xác nhận mật khẩu mới không khớp.",
          },
          { status: 400, headers: { "X-Request-Id": requestId } },
        );
      }
    }

    const updated = await customersService.updateProfile({
      customerId: customer.id,
      input: {
        fullName: parsed.fullName,
        phoneNumber: emptyToNull(parsed.phoneNumber),
        address: emptyToNull(parsed.address),
        companyName: emptyToNull(parsed.companyName),
        companyField: emptyToNull(parsed.companyField),
        ...(parsed.avatarUrl !== undefined
          ? { avatarUrl: emptyToNull(parsed.avatarUrl) }
          : {}),
      },
      requestId,
    });

    if (!updated) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy hồ sơ tài khoản." },
        { status: 404, headers: { "X-Request-Id": requestId } },
      );
    }

    let passwordUpdated = false;
    let revokedAtMs: number | undefined;
    if (wantsPasswordChange && parsed.newPassword) {
      const { revokedAt } = await customersService.changePassword({
        customerId: customer.id,
        newPassword: parsed.newPassword,
        requestId,
      });
      revokedAtMs = Date.parse(revokedAt) + 1000;
      passwordUpdated = true;
    }

    const response = NextResponse.json(
      {
        ok: true,
        passwordUpdated,
        message: passwordUpdated
          ? "Đã cập nhật hồ sơ và đổi mật khẩu thành công."
          : "Đã cập nhật hồ sơ tài khoản thành công.",
        profile: {
          id: updated.id,
          fullName: updated.full_name,
          email: updated.email,
          phoneNumber: updated.phone_number,
          address: updated.address,
          companyName: updated.company_name,
          companyField: updated.company_field,
          avatarUrl: updated.avatar_url,
          companyQuota: updated.company_quota,
          isParent: updated.parent_customer_id === null,
        },
      },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );

    if (passwordUpdated) {
      await issueCustomerSessionCookie(response, updated, true, revokedAtMs);
    }

    return response;
  } catch (err) {
    return handleApiError(err, {
      module: "account",
      action: "updateProfile",
      requestId,
    });
  }
}
