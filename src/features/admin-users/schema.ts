import { z } from "zod";
import { adminProfileRowSchema } from "@/lib/db-schemas";

export const adminRoleSchema = z.enum(["admin", "staff", "user"]);
export type AdminRole = z.infer<typeof adminRoleSchema>;

export const adminProfileSchema = adminProfileRowSchema.extend({
  session_revoked_at: z.string().nullable().optional().default(null),
});

export type AdminProfileEntity = z.infer<typeof adminProfileSchema>;

export const adminLoginInputSchema = z.object({
  identifier: z.string().trim().min(1, "Vui lòng nhập tên đăng nhập hoặc email."),
  password: z.string().min(6, "Mật khẩu tối thiểu 6 ký tự."),
  rememberMe: z.boolean().optional().default(true),
});

export const adminProfileUpdateSchema = z.object({
  fullName: z.string().trim().min(2, "Họ tên tối thiểu 2 ký tự.").max(120),
  phoneNumber: z.string().trim().max(30).nullable().optional(),
  intro: z.string().max(4000).nullable().optional(),
});

export const adminPasswordChangeSchema = z.object({
  currentPassword: z.string().min(6, "Vui lòng nhập mật khẩu hiện tại.").optional(),
  newPassword: z.string().min(6, "Mật khẩu mới tối thiểu 6 ký tự.").max(128),
});

export const adminCreateInputSchema = z.object({
  username: z.string().trim().min(3, "Tên đăng nhập tối thiểu 3 ký tự.").max(60),
  fullName: z.string().trim().min(2, "Họ tên tối thiểu 2 ký tự.").max(120),
  email: z.string().trim().email("Email không hợp lệ."),
  phoneNumber: z.string().trim().max(30).nullable().optional(),
  password: z
    .string()
    .min(6, "Mật khẩu tối thiểu 6 ký tự.")
    .max(128)
    .optional(),
  intro: z.string().max(4000).nullable().optional(),
  role: adminRoleSchema,
  status: z.union([z.literal(0), z.literal(1)]).optional().default(1),
});

export const adminUpdateInputSchema = z.object({
  username: z.string().trim().min(3, "Tên đăng nhập tối thiểu 3 ký tự.").max(60).optional(),
  fullName: z.string().trim().min(2).max(120),
  email: z.string().trim().email("Email không hợp lệ.").optional(),
  phoneNumber: z.string().trim().max(30).nullable().optional(),
  password: z
    .string()
    .min(6, "Mật khẩu mới tối thiểu 6 ký tự.")
    .max(128)
    .optional(),
  intro: z.string().max(4000).nullable().optional(),
  role: adminRoleSchema,
  status: z.union([z.literal(0), z.literal(1)]).optional().default(1),
});

export const adminForgotPasswordSchema = z.object({
  email: z.string().trim().email("Email quản trị không hợp lệ."),
});

export type AdminLoginInput = z.infer<typeof adminLoginInputSchema>;
export type AdminProfileUpdateInput = z.infer<typeof adminProfileUpdateSchema>;
export type AdminCreateInput = z.input<typeof adminCreateInputSchema>;
export type AdminUpdateInput = z.infer<typeof adminUpdateInputSchema>;
