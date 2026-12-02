import "server-only";
import { logger } from "@/lib/logger";
import {
  generateNumericOtp,
  hashOtpCode,
  sendTransactionalMail,
} from "@/lib/mail";
import { getCustomerRepo } from "@/lib/repo-factory";
import {
  profileUpdateInputSchema,
  subUserCreateInputSchema,
  type OtpPurpose,
  type ProfileUpdateInput,
  type SubUserCreateInput,
} from "./schema";

const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes
const OTP_MAX_ATTEMPTS = 5;

export const customersService = {
  async getById(customerId: string) {
    return getCustomerRepo().findById(customerId);
  },

  async getByEmail(email: string) {
    return getCustomerRepo().findByEmail(email);
  },

  async listSubUsers(parentCustomerId: string) {
    return getCustomerRepo().listSubUsers(parentCustomerId);
  },

  async createSubUser(params: {
    parentCustomerId: string;
    input: SubUserCreateInput;
    requestId?: string;
  }) {
    const parsed = subUserCreateInputSchema.parse(params.input);
    const created = await getCustomerRepo().createSubUser(
      params.parentCustomerId,
      parsed,
      params.parentCustomerId,
    );
    logger.info("Created sub-user account", {
      module: "customers",
      action: "createSubUser",
      requestId: params.requestId,
      actorId: params.parentCustomerId,
      meta: { subUserId: created.id },
    });
    return created;
  },

  async updateProfile(params: {
    customerId: string;
    input: ProfileUpdateInput;
    requestId?: string;
  }) {
    const parsed = profileUpdateInputSchema.parse(params.input);
    const updated = await getCustomerRepo().updateProfile(
      params.customerId,
      parsed,
      params.customerId,
    );
    logger.info("Updated customer profile", {
      module: "customers",
      action: "updateProfile",
      requestId: params.requestId,
      actorId: params.customerId,
    });
    return updated;
  },

  async revokeAllSessions(customerId: string, requestId?: string) {
    const revokedAt = await getCustomerRepo().revokeSessions(customerId);
    logger.info("Revoked customer sessions", {
      module: "customers",
      action: "revokeAllSessions",
      requestId,
      actorId: customerId,
    });
    return revokedAt;
  },

  async issueOtp(params: {
    customerId: string;
    email: string;
    purpose: OtpPurpose;
    requestId?: string;
  }): Promise<{ expiresAt: string; devCode?: string }> {
    const code = generateNumericOtp(6);
    const expiresAt = new Date(Date.now() + OTP_TTL_MS).toISOString();
    const codeHash = hashOtpCode(params.email, code);

    await getCustomerRepo().createOtp({
      customerId: params.customerId,
      email: params.email,
      codeHash,
      purpose: params.purpose,
      expiresAt,
    });

    await sendTransactionalMail({
      to: params.email,
      subject:
        params.purpose === "activate"
          ? "Mã OTP kích hoạt tài khoản CIC NetZero"
          : "Mã OTP đặt lại mật khẩu CIC NetZero",
      text: `Mã xác thực của bạn có hiệu lực trong 10 phút: ${code}`,
      purpose:
        params.purpose === "activate" ? "activate_otp" : "reset_password_otp",
      requestId: params.requestId,
    });

    return {
      expiresAt,
      ...(process.env.NODE_ENV !== "production" ? { devCode: code } : {}),
    };
  },

  async verifyOtp(params: {
    email: string;
    purpose: OtpPurpose;
    code: string;
    nowMs?: number;
  }): Promise<{ ok: true; customerId: string } | { ok: false; reason: string }> {
    const repo = getCustomerRepo();
    const otp = await repo.findLatestActiveOtp(params.email, params.purpose);
    if (!otp) {
      return { ok: false, reason: "Mã OTP không tồn tại hoặc đã được sử dụng." };
    }

    const nowMs = params.nowMs ?? Date.now();
    if (Date.parse(otp.expires_at) <= nowMs) {
      return { ok: false, reason: "Mã OTP đã hết hạn. Vui lòng yêu cầu mã mới." };
    }

    if (otp.attempts >= OTP_MAX_ATTEMPTS) {
      return { ok: false, reason: "Bạn đã nhập sai OTP quá số lần cho phép." };
    }

    const expectedHash = hashOtpCode(params.email, params.code);
    if (expectedHash !== otp.code_hash) {
      await repo.incrementOtpAttempts(otp.id);
      return { ok: false, reason: "Mã OTP không chính xác." };
    }

    await repo.consumeOtp(otp.id);
    if (params.purpose === "activate") {
      await repo.markEmailVerified(otp.customer_id);
    }

    return { ok: true, customerId: otp.customer_id };
  },
};
