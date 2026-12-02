import { NextResponse } from "next/server";
import { z } from "zod";
import { otpPurposeSchema } from "@/features/customers/schema";
import { customersService } from "@/features/customers/service";
import { handleApiError } from "@/lib/api-response";
import { createRequestId } from "@/lib/logger";

const resendCooldownMap = new Map<string, number>();
const COOLDOWN_MS = 30_000;

const resendOtpSchema = z.object({
  email: z.string().trim().email("Email không hợp lệ."),
  purpose: otpPurposeSchema.default("activate"),
});

export async function POST(request: Request) {
  const requestId = createRequestId();
  try {
    const body: unknown = await request.json();
    const parsed = resendOtpSchema.parse(body);
    const key = `${parsed.purpose}:${parsed.email.toLowerCase()}`;
    const lastSent = resendCooldownMap.get(key) ?? 0;
    const now = Date.now();

    if (now - lastSent < COOLDOWN_MS) {
      const waitSec = Math.ceil((COOLDOWN_MS - (now - lastSent)) / 1000);
      return NextResponse.json(
        {
          ok: false,
          code: "RATE_LIMITED",
          error: `Vui lòng đợi ${waitSec} giây trước khi yêu cầu gửi lại mã OTP.`,
        },
        { status: 429, headers: { "X-Request-Id": requestId } },
      );
    }

    const customer = await customersService.getByEmail(parsed.email);
    if (!customer) {
      return NextResponse.json(
        {
          ok: true,
          message:
            "Nếu email tồn tại trong hệ thống, mã OTP mới đã được gửi tới hộp thư của bạn.",
        },
        { status: 200, headers: { "X-Request-Id": requestId } },
      );
    }

    const otp = await customersService.issueOtp({
      customerId: customer.id,
      email: customer.email,
      purpose: parsed.purpose,
      requestId,
    });
    resendCooldownMap.set(key, now);

    return NextResponse.json(
      {
        ok: true,
        expiresAt: otp.expiresAt,
        ...(otp.devCode ? { devCode: otp.devCode } : {}),
        message: "Đã gửi lại mã OTP 6 số tới email của bạn.",
      },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "auth",
      action: "resendOtp",
      requestId,
    });
  }
}
