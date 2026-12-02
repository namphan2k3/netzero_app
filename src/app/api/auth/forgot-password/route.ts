import { NextResponse } from "next/server";
import { z } from "zod";
import { customersService } from "@/features/customers/service";
import { handleApiError } from "@/lib/api-response";
import { createRequestId } from "@/lib/logger";

const forgotSchema = z.object({
  email: z.string().trim().email("Vui lòng nhập email hợp lệ."),
});

export async function POST(request: Request) {
  const requestId = createRequestId();
  try {
    const body: unknown = await request.json();
    const parsed = forgotSchema.parse(body);

    const customer = await customersService.getByEmail(parsed.email);
    if (!customer) {
      return NextResponse.json(
        {
          ok: true,
          message:
            "Nếu email tồn tại trong hệ thống, mã OTP đặt lại mật khẩu đã được gửi.",
        },
        { status: 200, headers: { "X-Request-Id": requestId } },
      );
    }

    const otp = await customersService.issueOtp({
      customerId: customer.id,
      email: customer.email,
      purpose: "reset_password",
      requestId,
    });

    return NextResponse.json(
      {
        ok: true,
        expiresAt: otp.expiresAt,
        ...(otp.devCode ? { devCode: otp.devCode } : {}),
        message: "Đã gửi mã OTP đặt lại mật khẩu tới email của bạn.",
      },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "auth",
      action: "forgotPassword",
      requestId,
    });
  }
}
