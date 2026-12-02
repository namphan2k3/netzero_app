import { z } from "zod";
import {
  companyMembershipRowSchema,
  companyRowSchema,
} from "@/lib/db-schemas";

export const companySchema = companyRowSchema;
export const companyMembershipSchema = companyMembershipRowSchema;

export type CompanyEntity = z.infer<typeof companySchema>;
export type CompanyMembershipEntity = z.infer<typeof companyMembershipSchema>;

export type CompanyPermissionAction =
  | "view"
  | "add"
  | "edit"
  | "delete"
  | "export";

export const companyUpsertInputSchema = z.object({
  name: z.string().trim().min(1, "Vui lòng nhập tên công ty/cơ sở").max(255),
  businessField: z.string().trim().max(255).nullable().optional(),
  address: z.string().trim().max(500).nullable().optional(),
  detail: z.string().trim().max(2000).nullable().optional(),
  email: z.string().trim().email("Email không hợp lệ").nullable().optional(),
  phoneNumber: z.string().trim().max(30).nullable().optional(),
  fax: z.string().trim().max(30).nullable().optional(),
  logoUrl: z.string().trim().nullable().optional(),
});

export type CompanyUpsertInput = z.infer<typeof companyUpsertInputSchema>;

export const membershipPermissionsInputSchema = z.object({
  canView: z.boolean().default(true),
  canAdd: z.boolean().default(false),
  canEdit: z.boolean().default(false),
  canDelete: z.boolean().default(false),
  canExport: z.boolean().default(false),
});

export type MembershipPermissionsInput = z.infer<
  typeof membershipPermissionsInputSchema
>;

export interface CompanyWithMembership {
  company: CompanyEntity;
  membership: CompanyMembershipEntity;
}
