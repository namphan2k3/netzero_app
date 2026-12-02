import { NextResponse } from "next/server";
import { z } from "zod";
import { customersService } from "@/features/customers/service";
import { handleApiError } from "@/lib/api-response";
import { issueCustomerSessionCookie } from "@/lib/auth/session-cookie";
import { createRequestId } from "@/lib/logger";

const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập email, tên đăng nhập hoặc số điện thoại."),
  password: z.string().min(6, "Mật khẩu phải có tối thiểu 6 ký tự."),
  rememberMe: z.boolean().optional().default(true),
});

export async function POST(request: Request) {
  const requestId = createRequestId();
  try {
    const body: unknown = await request.json();
    const parsed = loginSchema.parse(body);

    const auth = await customersService.authenticateEmailPassword({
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

    const response = NextResponse.json(
      {
        ok: true,
        customer: {
          id: auth.customer.id,
          fullName: auth.customer.full_name,
          email: auth.customer.email,
          isParent: auth.customer.parent_customer_id === null,
        },
      },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );

    await issueCustomerSessionCookie(response, auth.customer, parsed.rememberMe);
    return response;
  } catch (err) {
    return handleApiError(err, { module: "auth", action: "login", requestId });
  }
}
