import { NextResponse } from "next/server";
import { z } from "zod";
import { customersService } from "@/features/customers/service";
import { handleApiError } from "@/lib/api-response";
import { createRequestId } from "@/lib/logger";

const resetSchema = z.object({
  email: z.string().trim().email("Email không hợp lệ."),
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Mã OTP gồm đúng 6 chữ số."),
  newPassword: z
    .string()
    .min(6, "Mật khẩu mới phải có tối thiểu 6 ký tự.")
    .max(128),
});

export async function POST(request: Request) {
  const requestId = createRequestId();
  try {
    const body: unknown = await request.json();
    const parsed = resetSchema.parse(body);

    const verified = await customersService.verifyOtp({
      email: parsed.email,
      code: parsed.code,
      purpose: "reset_password",
    });

    if (!verified.ok) {
      return NextResponse.json(
        { ok: false, code: "INVALID_OTP", error: verified.reason },
        { status: 400, headers: { "X-Request-Id": requestId } },
      );
    }

    await customersService.changePassword({
      customerId: verified.customerId,
      newPassword: parsed.newPassword,
      requestId,
    });

    return NextResponse.json(
      {
        ok: true,
        message:
          "Đặt lại mật khẩu thành công. Toàn bộ phiên đăng nhập cũ đã được thu hồi.",
      },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "auth",
      action: "resetPassword",
      requestId,
    });
  }
}
