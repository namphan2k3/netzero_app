import { NextResponse } from "next/server";
import { registerCustomerInputSchema } from "@/features/customers/schema";
import { customersService } from "@/features/customers/service";
import { handleApiError } from "@/lib/api-response";
import { createRequestId } from "@/lib/logger";

export async function POST(request: Request) {
  const requestId = createRequestId();
  try {
    const body: unknown = await request.json();
    const parsed = registerCustomerInputSchema.parse(body);
    const { customer, otp } = await customersService.registerCustomer({
      input: parsed,
      requestId,
    });

    return NextResponse.json(
      {
        ok: true,
        email: customer.email,
        expiresAt: otp.expiresAt,
        ...(otp.devCode ? { devCode: otp.devCode } : {}),
        message:
          "Đăng ký thành công. Vui lòng nhập mã OTP 6 số vừa gửi tới email của bạn để kích hoạt tài khoản.",
      },
      { status: 201, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "auth",
      action: "register",
      requestId,
    });
  }
}
