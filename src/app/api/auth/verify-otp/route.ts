import { NextResponse } from "next/server";
import { z } from "zod";
import { otpPurposeSchema } from "@/features/customers/schema";
import { customersService } from "@/features/customers/service";
import { handleApiError } from "@/lib/api-response";
import { issueCustomerSessionCookie } from "@/lib/auth/session-cookie";
import { createRequestId } from "@/lib/logger";

const verifyOtpSchema = z.object({
  email: z.string().trim().email("Email không hợp lệ."),
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Mã OTP gồm đúng 6 chữ số."),
  purpose: otpPurposeSchema.default("activate"),
});

export async function POST(request: Request) {
  const requestId = createRequestId();
  try {
    const body: unknown = await request.json();
    const parsed = verifyOtpSchema.parse(body);

    const verified = await customersService.verifyOtp({
      email: parsed.email,
      code: parsed.code,
      purpose: parsed.purpose,
    });

    if (!verified.ok) {
      return NextResponse.json(
        { ok: false, code: "INVALID_OTP", error: verified.reason },
        { status: 400, headers: { "X-Request-Id": requestId } },
      );
    }

    const customer = await customersService.getById(verified.customerId);
    const response = NextResponse.json(
      {
        ok: true,
        message:
          parsed.purpose === "activate"
            ? "Kích hoạt tài khoản thành công!"
            : "Xác thực mã OTP thành công!",
      },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );

    if (parsed.purpose === "activate" && customer && customer.status === 1) {
      await issueCustomerSessionCookie(response, customer, true);
    }

    return response;
  } catch (err) {
    return handleApiError(err, {
      module: "auth",
      action: "verifyOtp",
      requestId,
    });
  }
}
