import { z } from "zod";
import { siteSettingsRowSchema } from "@/lib/db-schemas";

const uuidStr = z.string().uuid();
const nullableStr = z.string().nullable();
const nullableInt = z.number().int().nullable();
const isoTs = z.string().min(10);

export const bannerSchema = z.object({
  id: uuidStr,
  legacy_id: nullableInt,
  name: z.string().min(1),
  link: nullableStr,
  image_url: nullableStr,
  alt: nullableStr,
  meta: nullableStr,
  banner_type: z.number().int(),
  sort: z.number().int(),
  status: z.union([z.literal(0), z.literal(1)]),
  created_at: isoTs,
  updated_at: isoTs,
});

export const pageSchema = z.object({
  id: uuidStr,
  legacy_id: nullableInt,
  title: z.string().min(1),
  slug: z.string().min(1),
  summary: nullableStr,
  content: nullableStr,
  seo_title: nullableStr,
  link: nullableStr,
  status: z.union([z.literal(0), z.literal(1)]),
  deleted_at: nullableStr,
  created_at: isoTs,
  updated_at: isoTs,
});

export const seoRedirectSchema = z.object({
  id: uuidStr,
  legacy_id: nullableInt,
  source_path: z.string().min(1),
  target_path: z.string().min(1),
  sort: z.number().int(),
  status: z.union([z.literal(0), z.literal(1)]),
  created_at: isoTs,
  updated_at: isoTs,
});

export const siteSettingsSchema = siteSettingsRowSchema;

export const mediaAssetSchema = z.object({
  id: uuidStr,
  bucket: z.string().min(1),
  object_path: z.string().min(1),
  public_url: nullableStr,
  mime_type: nullableStr,
  size_bytes: z.number().int().nullable(),
  alt: nullableStr,
  uploaded_by: uuidStr.nullable(),
  created_at: isoTs,
});

export type BannerEntity = z.infer<typeof bannerSchema>;
export type PageEntity = z.infer<typeof pageSchema>;
export type SeoRedirectEntity = z.infer<typeof seoRedirectSchema>;
export type SiteSettingsEntity = z.infer<typeof siteSettingsSchema>;
export type MediaAssetEntity = z.infer<typeof mediaAssetSchema>;

export const bannerUpsertSchema = z.object({
  name: z.string().trim().min(1, "Vui lòng nhập tên banner.").max(300),
  link: z.string().trim().max(500).nullable().optional(),
  image_url: z.string().trim().max(1000).nullable().optional(),
  alt: z.string().trim().max(255).nullable().optional(),
  meta: z.string().trim().max(255).nullable().optional(),
  banner_type: z.coerce.number().int().min(1).max(4).default(1),
  sort: z.coerce.number().int().min(0).max(9999).default(0),
  status: z.union([z.literal(0), z.literal(1)]).default(1),
});

export const pageUpsertSchema = z.object({
  title: z.string().trim().min(1, "Vui lòng nhập tiêu đề trang.").max(300),
  slug: z.string().trim().max(255).optional(),
  seo_title: z.string().trim().max(300).nullable().optional(),
  summary: z.string().trim().max(1000).nullable().optional(),
  content: z.string().nullable().optional(),
  link: z.string().trim().max(500).nullable().optional(),
  status: z.union([z.literal(0), z.literal(1)]).default(1),
});

export const seoRedirectUpsertSchema = z.object({
  source_path: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập đường dẫn nguồn.")
    .max(500),
  target_path: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập đường dẫn đích.")
    .max(500),
  sort: z.coerce.number().int().min(0).max(9999).default(0),
  status: z.union([z.literal(0), z.literal(1)]).default(1),
});

export const siteSettingsUpdateSchema = z.object({
  site_name: z.string().trim().min(1, "Vui lòng nhập tên website.").max(200),
  slogan: z.string().trim().max(300).nullable().optional(),
  logo_url: z.string().trim().max(1000).nullable().optional(),
  logo_top_url: z.string().trim().max(1000).nullable().optional(),
  logo_cic_url: z.string().trim().max(1000).nullable().optional(),
  logo_app_url: z.string().trim().max(1000).nullable().optional(),
  logo_footer_url: z.string().trim().max(1000).nullable().optional(),
  email: z.string().trim().max(200).nullable().optional(),
  phone_number: z.string().trim().max(100).nullable().optional(),
  address: z.string().trim().max(500).nullable().optional(),
  tax_code: z.string().trim().max(100).nullable().optional(),
  copyright_text: z.string().trim().max(500).nullable().optional(),
  social_links: z.record(z.string().nullable()).optional(),
  export_enabled: z.boolean().optional(),
  export_description: z.string().max(10000).nullable().optional(),
  export_footer: z.string().max(4000).nullable().optional(),
  mail_setup: z.string().max(4000).nullable().optional(),
});

export const mediaCreateSchema = z.object({
  bucket: z.string().trim().min(1).max(120),
  object_path: z.string().trim().min(1).max(500),
  public_url: z.string().trim().max(2000000).nullable().optional(),
  mime_type: z.string().trim().max(100).nullable().optional(),
  size_bytes: z.number().int().min(0).nullable().optional(),
  alt: z.string().trim().max(255).nullable().optional(),
  uploaded_by: uuidStr.nullable().optional(),
});

export type BannerUpsertInput = z.infer<typeof bannerUpsertSchema>;
export type PageUpsertInput = z.infer<typeof pageUpsertSchema>;
export type SeoRedirectUpsertInput = z.infer<typeof seoRedirectUpsertSchema>;
export type SiteSettingsUpdateInput = z.infer<typeof siteSettingsUpdateSchema>;
export type MediaCreateInput = z.infer<typeof mediaCreateSchema>;

export const MASKED_SECRET_PLACEHOLDER = "••••••••";

export function maskMailSetup(raw: string | null): string | null {
  if (!raw || !raw.trim()) return raw;
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      const clone: Record<string, unknown> = { ...parsed };
      for (const key of Object.keys(clone)) {
        if (/pass|secret|token|key/i.test(key) && clone[key]) {
          clone[key] = MASKED_SECRET_PLACEHOLDER;
        }
      }
      return JSON.stringify(clone, null, 2);
    }
  } catch {
    // Fallback line-based key=value masking
  }
  return raw.replace(
    /^(\s*(?:MAIL_PASSWORD|SMTP_PASS|PASSWORD|SECRET)\s*[:=]\s*)(.+)$/gim,
    `$1${MASKED_SECRET_PLACEHOLDER}`,
  );
}

export function slugifyVietnamese(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120) || "trang";
}
