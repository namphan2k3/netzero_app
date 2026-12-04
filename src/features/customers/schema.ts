import { z } from "zod";
import { customerProfileRowSchema } from "@/lib/db-schemas";

export const customerProfileSchema = customerProfileRowSchema.extend({
  session_revoked_at: z.string().nullable().optional(),
});

export type CustomerProfileEntity = z.infer<typeof customerProfileSchema>;

export const otpPurposeSchema = z.enum(["activate", "reset_password"]);
export type OtpPurpose = z.infer<typeof otpPurposeSchema>;

export const customerOtpSchema = z.object({
  id: z.string().uuid(),
  customer_id: z.string().uuid(),
  email: z.string().email(),
  code_hash: z.string().min(1),
  purpose: otpPurposeSchema,
  expires_at: z.string(),
  consumed_at: z.string().nullable(),
  attempts: z.number().int().min(0),
  created_at: z.string(),
});

export type CustomerOtpEntity = z.infer<typeof customerOtpSchema>;

export const subUserCreateInputSchema = z.object({
  fullName: z.string().trim().min(1, "Vui lòng nhập họ tên").max(255),
  email: z.string().trim().email("Email không hợp lệ"),
  phoneNumber: z.string().trim().max(30).nullable().optional(),
  address: z.string().trim().max(500).nullable().optional(),
  password: z
    .string()
    .min(6, "Mật khẩu phải có tối thiểu 6 ký tự")
    .max(128)
    .optional(),
  status: z.union([z.literal(0), z.literal(1)]).optional().default(1),
});

export type SubUserCreateInput = z.input<typeof subUserCreateInputSchema>;

export const subUserUpdateInputSchema = z.object({
  fullName: z.string().trim().min(1, "Vui lòng nhập họ tên").max(255),
  email: z.string().trim().email("Email không hợp lệ").optional(),
  phoneNumber: z.string().trim().max(30).nullable().optional(),
  address: z.string().trim().max(500).nullable().optional(),
  password: z
    .string()
    .min(6, "Mật khẩu mới phải có tối thiểu 6 ký tự")
    .max(128)
    .optional(),
  status: z.union([z.literal(0), z.literal(1), z.literal(2)]),
});

export type SubUserUpdateInput = z.infer<typeof subUserUpdateInputSchema>;

export const registerCustomerInputSchema = z.object({
  fullName: z.string().trim().min(2, "Vui lòng nhập họ tên").max(255),
  email: z.string().trim().email("Email không hợp lệ"),
  phoneNumber: z.string().trim().min(8, "Số điện thoại không hợp lệ").max(30),
  companyName: z.string().trim().max(255).nullable().optional(),
  password: z.string().min(6, "Mật khẩu phải có tối thiểu 6 ký tự").max(128),
});

export type RegisterCustomerInput = z.infer<typeof registerCustomerInputSchema>;

export const profileUpdateInputSchema = z.object({
  fullName: z.string().trim().min(1, "Vui lòng nhập họ tên").max(255),
  phoneNumber: z.string().trim().max(30).nullable().optional(),
  address: z.string().trim().max(500).nullable().optional(),
  companyName: z.string().trim().max(255).nullable().optional(),
  companyField: z.string().trim().max(255).nullable().optional(),
  avatarUrl: z.string().trim().max(250000).nullable().optional(),
});

export type ProfileUpdateInput = z.infer<typeof profileUpdateInputSchema>;

export const adminCustomerCreateSchema = z.object({
  fullName: z.string().trim().min(1, "Vui lòng nhập tên khách hàng.").max(255),
  username: z.string().trim().max(120).nullable().optional(),
  email: z.string().trim().email("Email không hợp lệ."),
  password: z
    .string()
    .min(6, "Mật khẩu phải có tối thiểu 6 ký tự.")
    .max(128)
    .optional(),
  phoneNumber: z.string().trim().max(30).nullable().optional(),
  address: z.string().trim().max(500).nullable().optional(),
  companyName: z.string().trim().max(255).nullable().optional(),
  companyField: z.string().trim().max(255).nullable().optional(),
  companyQuota: z.coerce.number().int().min(0).max(500).default(1),
  canCreateAccounts: z.boolean().optional().default(true),
  status: z.union([z.literal(0), z.literal(1), z.literal(2)]).default(1),
});

export const adminCustomerUpdateSchema = z.object({
  fullName: z.string().trim().min(1, "Vui lòng nhập tên khách hàng.").max(255),
  username: z.string().trim().max(120).nullable().optional(),
  email: z.string().trim().email("Email không hợp lệ.").optional(),
  password: z
    .string()
    .min(6, "Mật khẩu mới phải có tối thiểu 6 ký tự.")
    .max(128)
    .optional(),
  phoneNumber: z.string().trim().max(30).nullable().optional(),
  address: z.string().trim().max(500).nullable().optional(),
  companyName: z.string().trim().max(255).nullable().optional(),
  companyField: z.string().trim().max(255).nullable().optional(),
  companyQuota: z.coerce.number().int().min(0).max(500).default(1),
  canCreateAccounts: z.boolean().optional(),
  status: z.union([z.literal(0), z.literal(1), z.literal(2)]).default(1),
});

export const adminCustomerStatusSchema = z.object({
  status: z.union([z.literal(0), z.literal(1), z.literal(2)]),
});

export type AdminCustomerCreateInput = z.input<typeof adminCustomerCreateSchema>;
export type AdminCustomerUpdateInput = z.input<typeof adminCustomerUpdateSchema>;
