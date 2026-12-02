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
});

export type SubUserCreateInput = z.infer<typeof subUserCreateInputSchema>;

export const profileUpdateInputSchema = z.object({
  fullName: z.string().trim().min(1, "Vui lòng nhập họ tên").max(255),
  phoneNumber: z.string().trim().max(30).nullable().optional(),
  address: z.string().trim().max(500).nullable().optional(),
  companyName: z.string().trim().max(255).nullable().optional(),
  companyField: z.string().trim().max(255).nullable().optional(),
});

export type ProfileUpdateInput = z.infer<typeof profileUpdateInputSchema>;
