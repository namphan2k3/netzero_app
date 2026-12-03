import "server-only";
import {
  updateSupabaseAuthPassword,
  verifySupabasePasswordLogin,
} from "@/lib/auth/supabase-auth";
import { env } from "@/lib/env";
import { logger } from "@/lib/logger";
import {
  generateNumericOtp,
  hashOtpCode,
  sendTransactionalMail,
} from "@/lib/mail";
import { getCustomerRepo } from "@/lib/repo-factory";
import {
  adminCustomerCreateSchema,
  adminCustomerStatusSchema,
  adminCustomerUpdateSchema,
  profileUpdateInputSchema,
  registerCustomerInputSchema,
  subUserCreateInputSchema,
  subUserUpdateInputSchema,
  type AdminCustomerCreateInput,
  type AdminCustomerUpdateInput,
  type CustomerProfileEntity,
  type OtpPurpose,
  type ProfileUpdateInput,
  type RegisterCustomerInput,
  type SubUserCreateInput,
  type SubUserUpdateInput,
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

  async getByIdentifier(identifier: string) {
    return getCustomerRepo().findByIdentifier(identifier);
  },

  async listAll() {
    return getCustomerRepo().listAll();
  },

  async listSubUsers(parentCustomerId: string) {
    return getCustomerRepo().listSubUsers(parentCustomerId);
  },

  async authenticateEmailPassword(params: {
    identifier: string;
    password: string;
    requestId?: string;
  }): Promise<
    | { ok: true; customer: CustomerProfileEntity }
    | { ok: false; code: string; reason: string }
  > {
    const cleaned = params.identifier.trim();
    if (!cleaned || params.password.length < 6) {
      return {
        ok: false,
        code: "INVALID_CREDENTIALS",
        reason: "Email/tên đăng nhập hoặc mật khẩu không chính xác.",
      };
    }

    const customer = await getCustomerRepo().findByIdentifier(cleaned);
    if (!customer) {
      return {
        ok: false,
        code: "INVALID_CREDENTIALS",
        reason: "Tài khoản không tồn tại trong hệ thống.",
      };
    }

    if (customer.status !== 1) {
      return {
        ok: false,
        code: customer.email_verified ? "ACCOUNT_DISABLED" : "EMAIL_UNVERIFIED",
        reason: customer.email_verified
          ? "Tài khoản đang bị tạm khóa. Vui lòng liên hệ quản trị viên CIC."
          : "Tài khoản chưa được kích hoạt OTP qua email.",
      };
    }

    if (env.DATA_SOURCE === "db") {
      const authRes = await verifySupabasePasswordLogin(
        customer.email,
        params.password,
      );
      if (!authRes.ok) {
        return {
          ok: false,
          code: "INVALID_CREDENTIALS",
          reason: authRes.error,
        };
      }
    }

    await getCustomerRepo().touchLastLogin(customer.id);
    logger.info("Customer logged in successfully", {
      module: "customers",
      action: "authenticateEmailPassword",
      requestId: params.requestId,
      actorId: customer.id,
      meta: { dataSource: env.DATA_SOURCE },
    });

    return { ok: true, customer };
  },

  async registerCustomer(params: {
    input: RegisterCustomerInput;
    requestId?: string;
  }) {
    const parsed = registerCustomerInputSchema.parse(params.input);
    const created = await getCustomerRepo().registerCustomer(parsed);
    const otp = await this.issueOtp({
      customerId: created.id,
      email: created.email,
      purpose: "activate",
      requestId: params.requestId,
    });
    logger.info("Registered new customer pending OTP activation", {
      module: "customers",
      action: "registerCustomer",
      requestId: params.requestId,
      actorId: created.id,
    });
    return { customer: created, otp };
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

  async updateSubUser(params: {
    subUserId: string;
    parentCustomerId: string;
    input: SubUserUpdateInput;
    requestId?: string;
  }) {
    const parsed = subUserUpdateInputSchema.parse(params.input);
    const updated = await getCustomerRepo().updateSubUser(
      params.subUserId,
      params.parentCustomerId,
      parsed,
      params.parentCustomerId,
    );
    if (updated && updated.status === 0) {
      await getCustomerRepo().revokeSessions(updated.id);
    }
    logger.info("Updated sub-user account", {
      module: "customers",
      action: "updateSubUser",
      requestId: params.requestId,
      actorId: params.parentCustomerId,
      meta: { subUserId: params.subUserId },
    });
    return updated;
  },

  async deleteSubUser(params: {
    subUserId: string;
    parentCustomerId: string;
    requestId?: string;
  }) {
    const deleted = await getCustomerRepo().softDeleteSubUser(
      params.subUserId,
      params.parentCustomerId,
      params.parentCustomerId,
    );
    if (deleted) {
      await getCustomerRepo().revokeSessions(params.subUserId);
    }
    logger.info("Deleted sub-user account", {
      module: "customers",
      action: "deleteSubUser",
      requestId: params.requestId,
      actorId: params.parentCustomerId,
      meta: { subUserId: params.subUserId, deleted },
    });
    return deleted;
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

  async changePassword(params: {
    customerId: string;
    newPassword: string;
    requestId?: string;
  }) {
    if (params.newPassword.length < 6) {
      throw new Error("Mật khẩu mới phải có tối thiểu 6 ký tự.");
    }
    if (env.DATA_SOURCE === "db") {
      const res = await updateSupabaseAuthPassword(
        params.customerId,
        params.newPassword,
      );
      if (!res.ok) {
        throw new Error(res.error ?? "Không thể cập nhật mật khẩu trên hệ thống.");
      }
    }
    const revokedAt = await this.revokeAllSessions(
      params.customerId,
      params.requestId,
    );
    return { revokedAt };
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

    const exposeDevCode =
      env.NODE_ENV !== "production" || env.DATA_SOURCE === "mock";

    return {
      expiresAt,
      ...(exposeDevCode ? { devCode: code } : {}),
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

  async adminCreateCustomer(params: {
    actorId: string;
    input: AdminCustomerCreateInput;
    requestId?: string;
  }) {
    const parsed = adminCustomerCreateSchema.parse(params.input);
    const created = await getCustomerRepo().adminCreateCustomer(
      parsed,
      params.actorId,
    );
    logger.info("Admin created customer account", {
      module: "customers.admin",
      action: "create",
      requestId: params.requestId,
      actorId: params.actorId,
      meta: { customerId: created.id },
    });
    return created;
  },

  async adminUpdateCustomer(params: {
    actorId: string;
    customerId: string;
    input: AdminCustomerUpdateInput;
    requestId?: string;
  }) {
    const parsed = adminCustomerUpdateSchema.parse(params.input);
    const updated = await getCustomerRepo().adminUpdateCustomer(
      params.customerId,
      parsed,
      params.actorId,
    );
    if (updated && parsed.status !== 1) {
      await getCustomerRepo().revokeSessions(params.customerId);
    }
    return updated;
  },

  async adminUpdateStatus(params: {
    actorId: string;
    customerId: string;
    status: 0 | 1 | 2;
    requestId?: string;
  }) {
    const parsed = adminCustomerStatusSchema.parse({ status: params.status });
    const updated = await getCustomerRepo().adminUpdateStatus(
      params.customerId,
      parsed.status,
      params.actorId,
    );
    if (updated && parsed.status !== 1) {
      await getCustomerRepo().revokeSessions(params.customerId);
    }
    return updated;
  },

  async adminSoftDeleteCustomer(params: {
    actorId: string;
    customerId: string;
    requestId?: string;
  }) {
    await getCustomerRepo().revokeSessions(params.customerId);
    return getCustomerRepo().adminSoftDeleteCustomer(
      params.customerId,
      params.actorId,
    );
  },
};
