import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AuthGuardError } from "@/lib/auth/tenant-guard";
import { logger } from "@/lib/logger";

export function handleApiError(
  err: unknown,
  context: { module: string; action: string; requestId: string },
): NextResponse {
  if (err instanceof AuthGuardError) {
    logger.warn(err.message, {
      module: context.module,
      action: context.action,
      requestId: context.requestId,
      meta: { code: err.code, status: err.status },
    });
    return NextResponse.json(
      { ok: false, code: err.code, error: err.message },
      { status: err.status, headers: { "X-Request-Id": context.requestId } },
    );
  }

  if (err instanceof ZodError) {
    const firstIssue = err.issues[0]?.message ?? "Dữ liệu đầu vào không hợp lệ.";
    return NextResponse.json(
      { ok: false, code: "VALIDATION_ERROR", error: firstIssue },
      { status: 400, headers: { "X-Request-Id": context.requestId } },
    );
  }

  const message =
    err instanceof Error ? err.message : "Đã xảy ra lỗi xử lý trên máy chủ.";
  logger.error(message, {
    module: context.module,
    action: context.action,
    requestId: context.requestId,
    error: err,
  });

  const status = message.includes("giới hạn") || message.includes("hạn mức")
    ? 403
    : message.includes("đã được sử dụng") || message.includes("đã tồn tại")
      ? 409
      : 400;

  return NextResponse.json(
    { ok: false, code: "REQUEST_FAILED", error: message },
    { status, headers: { "X-Request-Id": context.requestId } },
  );
}
