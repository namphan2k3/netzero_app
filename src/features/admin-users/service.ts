import "server-only";
import crypto from "node:crypto";
import { AuthGuardError } from "@/lib/auth/tenant-guard";
import {
  syncSupabaseAuthUser,
  updateSupabaseAuthPassword,
  verifySupabasePasswordLogin,
} from "@/lib/auth/supabase-auth";
import { env } from "@/lib/env";
import { logger } from "@/lib/logger";
import { sendTransactionalMail } from "@/lib/mail";
import { getAdminUserRepo } from "@/lib/repo-factory";
import {
  adminCreateInputSchema,
  adminForgotPasswordSchema,
  adminLoginInputSchema,
  adminPasswordChangeSchema,
  adminProfileUpdateSchema,
  adminUpdateInputSchema,
  type AdminCreateInput,
  type AdminProfileEntity,
  type AdminProfileUpdateInput,
  type AdminUpdateInput,
} from "./schema";

const MOCK_DEFAULT_ADMIN_PASSWORDS = new Set([
  "admin_cic",
  "password123",
  "admin_password",
]);
const mockAdminPasswords = new Map<string, string>();

export const adminUsersService = {
  async getById(adminId: string) {
    return getAdminUserRepo().findById(adminId);
  },

  async listAll() {
    return getAdminUserRepo().listAll();
  },

  async authenticate(params: {
    identifier: string;
    password: string;
    requestId?: string;
  }): Promise<
    | { ok: true; admin: AdminProfileEntity }
    | { ok: false; code: string; reason: string }
  > {
    const parsed = adminLoginInputSchema.safeParse(params);
    if (!parsed.success) {
      return {
        ok: false,
        code: "INVALID_CREDENTIALS",
        reason: parsed.error.issues[0]?.message ?? "Thông tin đăng nhập không hợp lệ.",
      };
    }

    const admin = await getAdminUserRepo().findByIdentifier(parsed.data.identifier);
    if (!admin) {
      return {
        ok: false,
        code: "INVALID_CREDENTIALS",
        reason: "Tài khoản quản trị không tồn tại.",
      };
    }

    if (admin.status !== 1 || admin.deleted_at !== null) {
      return {
        ok: false,
        code: "ADMIN_ACCOUNT_DISABLED",
        reason: "Tài khoản quản trị đang bị tạm khóa.",
      };
    }

    if (env.DATA_SOURCE === "db") {
      const authRes = await verifySupabasePasswordLogin(
        admin.email,
        parsed.data.password,
      );
      if (!authRes.ok) {
        return {
          ok: false,
          code: "INVALID_CREDENTIALS",
          reason: authRes.error,
        };
      }
    } else {
      const savedMockPw = mockAdminPasswords.get(admin.id);
      const validMockPw = savedMockPw
        ? parsed.data.password === savedMockPw
        : MOCK_DEFAULT_ADMIN_PASSWORDS.has(parsed.data.password);
      if (!validMockPw) {
        return {
          ok: false,
          code: "INVALID_CREDENTIALS",
          reason: "Tên đăng nhập hoặc mật khẩu quản trị không chính xác.",
        };
      }
    }

    logger.info("Admin logged in successfully", {
      module: "admin.auth",
      action: "login",
      requestId: params.requestId,
      actorId: admin.id,
      meta: { role: admin.role, dataSource: env.DATA_SOURCE },
    });

    return { ok: true, admin };
  },

  async updateProfile(params: {
    adminId: string;
    input: AdminProfileUpdateInput;
    requestId?: string;
  }) {
    const parsed = adminProfileUpdateSchema.parse(params.input);
    const updated = await getAdminUserRepo().updateProfile(
      params.adminId,
      parsed,
      params.adminId,
    );
    logger.info("Updated admin profile", {
      module: "admin.profile",
      action: "updateProfile",
      requestId: params.requestId,
      actorId: params.adminId,
    });
    return updated;
  },

  async changePassword(params: {
    adminId: string;
    currentPassword?: string;
    newPassword: string;
    requestId?: string;
  }) {
    const parsed = adminPasswordChangeSchema.parse(params);
    const admin = await getAdminUserRepo().findById(params.adminId);
    if (!admin) {
      throw new Error("Tài khoản quản trị không tồn tại.");
    }

    if (env.DATA_SOURCE === "db") {
      let targetAuthId = admin.id;
      if (parsed.currentPassword) {
        const check = await verifySupabasePasswordLogin(
          admin.email,
          parsed.currentPassword,
        );
        if (!check.ok) {
          throw new Error("Mật khẩu hiện tại không chính xác.");
        }
        if (check.userId && check.userId !== "local-dev-selfhost") {
          targetAuthId = check.userId;
        }
      }
      const updRes = await updateSupabaseAuthPassword(
        targetAuthId,
        parsed.newPassword,
      );
      if (!updRes.ok) {
        throw new Error(
          updRes.error ?? "Không thể cập nhật mật khẩu trên hệ thống xác thực.",
        );
      }
    }

    const revokedAt = await getAdminUserRepo().revokeSessions(admin.id);
    logger.info("Changed admin password and revoked old sessions", {
      module: "admin.profile",
      action: "changePassword",
      requestId: params.requestId,
      actorId: admin.id,
    });
    return { admin, revokedAt };
  },

  async createAdmin(params: {
    actorId: string;
    input: AdminCreateInput;
    requestId?: string;
  }) {
    const parsed = adminCreateInputSchema.parse(params.input);
    const created = await getAdminUserRepo().create(parsed, params.actorId);
    if (parsed.password) {
      if (env.DATA_SOURCE === "db") {
        const authSync = await syncSupabaseAuthUser({
          userId: created.id,
          email: created.email,
          password: parsed.password,
          fullName: created.full_name ?? created.username,
          role: created.role,
        });
        if (!authSync.ok) {
          throw new Error(
            authSync.error ?? "Không thể đồng bộ mật khẩu tài khoản quản trị.",
          );
        }
      } else {
        mockAdminPasswords.set(created.id, parsed.password);
      }
    }
    logger.info("Created admin account", {
      module: "admin.users",
      action: "create",
      requestId: params.requestId,
      actorId: params.actorId,
      meta: { createdAdminId: created.id, role: created.role },
    });
    return created;
  },

  async updateAdmin(params: {
    actorId: string;
    targetAdminId: string;
    input: AdminUpdateInput;
    requestId?: string;
  }) {
    const parsed = adminUpdateInputSchema.parse(params.input);
    if (
      params.actorId === params.targetAdminId &&
      (parsed.role !== "admin" || parsed.status !== 1)
    ) {
      throw new AuthGuardError(
        400,
        "SELF_DEMOTION_FORBIDDEN",
        "Không thể tự hạ quyền hoặc tự khóa chính tài khoản quản trị đang đăng nhập.",
      );
    }
    const previous = await getAdminUserRepo().findById(params.targetAdminId);
    const updated = await getAdminUserRepo().update(
      params.targetAdminId,
      parsed,
      params.actorId,
    );
    if (updated && parsed.password) {
      if (env.DATA_SOURCE === "db") {
        const authSync = await syncSupabaseAuthUser({
          userId: updated.id,
          email: updated.email,
          password: parsed.password,
          fullName: updated.full_name ?? updated.username,
          role: updated.role,
        });
        if (!authSync.ok) {
          throw new Error(
            authSync.error ?? "Không thể cập nhật mật khẩu tài khoản quản trị.",
          );
        }
      } else {
        mockAdminPasswords.set(updated.id, parsed.password);
      }
      await getAdminUserRepo().revokeSessions(updated.id);
    }
    if (
      updated &&
      previous &&
      (previous.role !== updated.role || updated.status === 0)
    ) {
      await getAdminUserRepo().revokeSessions(updated.id);
    }
    logger.info("Updated admin account", {
      module: "admin.users",
      action: "update",
      requestId: params.requestId,
      actorId: params.actorId,
      meta: { targetAdminId: params.targetAdminId, role: parsed.role },
    });
    return updated;
  },

  async requestPasswordReset(params: { email: string; requestId?: string }) {
    const parsed = adminForgotPasswordSchema.parse({ email: params.email });
    const admin = await getAdminUserRepo().findByIdentifier(parsed.email);
    if (admin && admin.status === 1 && admin.deleted_at === null) {
      const tempPassword = `Nz@${crypto.randomBytes(5).toString("hex")}`;
      if (env.DATA_SOURCE === "db") {
        await syncSupabaseAuthUser({
          userId: admin.id,
          email: admin.email,
          password: tempPassword,
          fullName: admin.full_name ?? admin.username,
          role: admin.role,
        });
      }
      await getAdminUserRepo().revokeSessions(admin.id);
      await sendTransactionalMail({
        to: admin.email,
        subject: "Cấp lại mật khẩu quản trị hệ thống CIC NetZero 2050",
        text: `Mật khẩu quản trị tạm thời của bạn là: ${tempPassword}. Vui lòng đăng nhập và đổi lại mật khẩu ngay tại /admin/profile.`,
        purpose: "reset_password_otp",
        requestId: params.requestId,
      });
      logger.info("Admin password reset dispatched", {
        module: "admin.auth",
        action: "forgotPassword",
        requestId: params.requestId,
        actorId: admin.id,
      });
    }
    return {
      ok: true,
      message:
        "Nếu email quản trị tồn tại trong hệ thống, mật khẩu cấp lại đã được gửi tới hộp thư của bạn.",
    };
  },

  async deleteAdmin(params: {
    actorId: string;
    targetAdminId: string;
    requestId?: string;
  }) {
    if (params.actorId === params.targetAdminId) {
      throw new AuthGuardError(
        400,
        "SELF_DEMOTION_FORBIDDEN",
        "Không thể tự xóa tài khoản quản trị đang đăng nhập.",
      );
    }
    await getAdminUserRepo().revokeSessions(params.targetAdminId);
    const deleted = await getAdminUserRepo().softDelete(
      params.targetAdminId,
      params.actorId,
    );
    logger.info("Soft deleted admin account", {
      module: "admin.users",
      action: "delete",
      requestId: params.requestId,
      actorId: params.actorId,
      meta: { targetAdminId: params.targetAdminId, deleted },
    });
    return deleted;
  },
};
