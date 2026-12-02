import "server-only";
import crypto from "node:crypto";
import { env } from "@/lib/env";
import { logger } from "@/lib/logger";

export interface MailPayload {
  to: string;
  subject: string;
  text: string;
  html?: string;
  purpose: "activate_otp" | "reset_password_otp" | "welcome_sub_user" | "notification";
  requestId?: string;
}

export interface MailSendResult {
  ok: boolean;
  mode: "mock" | "smtp";
  messageId: string;
  error?: string;
}

/**
 * Tầng gửi email trừu tượng:
 * - MAIL_MODE=mock: ghi structured log an toàn (không để lộ nội dung OTP trong production)
 * - MAIL_MODE=smtp: sẵn sàng kết nối SMTP mới của CIC (SMTP Gmail cũ đã xác minh 535 BadCredentials)
 */
export async function sendTransactionalMail(
  payload: MailPayload,
): Promise<MailSendResult> {
  const messageId = `nz-mail-${crypto.randomUUID()}`;

  if (env.MAIL_MODE === "mock") {
    logger.info("Transactional mail dispatched in mock mode", {
      module: "mail",
      action: payload.purpose,
      requestId: payload.requestId,
      meta: {
        to: payload.to,
        subject: payload.subject,
        messageId,
        mode: "mock",
      },
    });
    return { ok: true, mode: "mock", messageId };
  }

  if (!env.SMTP_HOST || !env.SMTP_USER || !env.SMTP_PASS) {
    logger.error("SMTP mode enabled but SMTP credentials are incomplete", {
      module: "mail",
      action: payload.purpose,
      requestId: payload.requestId,
      meta: { hostConfigured: Boolean(env.SMTP_HOST), to: payload.to },
    });
    return {
      ok: false,
      mode: "smtp",
      messageId,
      error: "Thiếu cấu hình SMTP (SMTP_HOST, SMTP_USER, SMTP_PASS).",
    };
  }

  // SMTP transport wiring (nodemailer / Resend) will be enabled once CIC issues active SMTP credentials.
  logger.warn("SMTP transport pending active CIC SMTP credentials", {
    module: "mail",
    action: payload.purpose,
    requestId: payload.requestId,
    meta: { host: env.SMTP_HOST, port: env.SMTP_PORT, to: payload.to },
  });
  return {
    ok: false,
    mode: "smtp",
    messageId,
    error: "Chưa kích hoạt máy chủ SMTP chính thức. Vui lòng dùng MAIL_MODE=mock ở môi trường dev.",
  };
}

export function generateNumericOtp(digits = 6): string {
  const min = 10 ** (digits - 1);
  const max = 10 ** digits - 1;
  return String(crypto.randomInt(min, max + 1));
}

export function hashOtpCode(email: string, code: string): string {
  return crypto
    .createHash("sha256")
    .update(`${email.trim().toLowerCase()}:${code.trim()}`)
    .digest("hex");
}
