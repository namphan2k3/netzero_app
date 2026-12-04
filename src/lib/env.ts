import { z } from "zod";

const emptyToUndefined = (val: unknown): unknown => {
  if (typeof val === "string" && val.trim() === "") {
    return undefined;
  }
  return val;
};

const optionalUrl = z.preprocess(emptyToUndefined, z.string().url().optional());
const optionalNonEmpty = z.preprocess(
  emptyToUndefined,
  z.string().min(1).optional(),
);

export const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  DATA_SOURCE: z.enum(["mock", "db"]).default("mock"),
  NEXT_PUBLIC_SITE_URL: z
    .string()
    .url()
    .default("http://localhost:3000"),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),

  SUPABASE_URL: optionalUrl,
  NEXT_PUBLIC_SUPABASE_URL: optionalUrl,
  SUPABASE_AUTH_URL: optionalUrl,
  SUPABASE_PUBLIC_URL: optionalUrl,
  SUPABASE_ANON_KEY: optionalNonEmpty,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: optionalNonEmpty,
  SUPABASE_SERVICE_ROLE_KEY: optionalNonEmpty,
  SUPABASE_DB_SCHEMA: z
    .string()
    .regex(/^[a-z0-9_]+$/i, "SUPABASE_DB_SCHEMA chỉ được chứa chữ, số và dấu gạch dưới")
    .default("cic_netzero"),
  SUPABASE_STORAGE_BUCKET: z
    .string()
    .regex(/^[a-z0-9-_]+$/i, "SUPABASE_STORAGE_BUCKET không hợp lệ")
    .default("cic-netzero-public"),
  SUPABASE_PRIVATE_DOCS_BUCKET: z
    .string()
    .regex(/^[a-z0-9-_]+$/i, "SUPABASE_PRIVATE_DOCS_BUCKET không hợp lệ")
    .default("cic-netzero-private-docs"),
  DATABASE_URL: optionalNonEmpty,

  ADMIN_SESSION_SECRET: optionalNonEmpty,
  CUSTOMER_SESSION_SECRET: optionalNonEmpty,

  GOOGLE_OAUTH_ENABLED: z.enum(["true", "false"]).default("true"),
  FACEBOOK_OAUTH_ENABLED: z.enum(["true", "false"]).default("true"),
  GOOGLE_CLIENT_ID: optionalNonEmpty,
  GOOGLE_CLIENT_SECRET: optionalNonEmpty,
  GOOGLE_REDIRECT_URI: optionalUrl,
  FACEBOOK_CLIENT_ID: optionalNonEmpty,
  FACEBOOK_CLIENT_SECRET: optionalNonEmpty,
  FACEBOOK_REDIRECT_URI: optionalUrl,

  MAIL_MODE: z.enum(["mock", "smtp"]).default("mock"),
  SMTP_HOST: optionalNonEmpty,
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: optionalNonEmpty,
  SMTP_PASS: optionalNonEmpty,
  MAIL_FROM_NAME: z.string().min(1).default("CIC NetZero"),
  MAIL_FROM_ADDRESS: z.string().email().default("info@cic.com.vn"),
});

export type AppEnv = z.infer<typeof envSchema>;

export function parseEnv(
  sourceEnv: Record<string, string | undefined> = process.env,
): AppEnv {
  return envSchema.parse({
    NODE_ENV: sourceEnv.NODE_ENV,
    DATA_SOURCE: sourceEnv.DATA_SOURCE,
    NEXT_PUBLIC_SITE_URL: sourceEnv.NEXT_PUBLIC_SITE_URL,
    LOG_LEVEL: sourceEnv.LOG_LEVEL,
    SUPABASE_URL: sourceEnv.SUPABASE_URL ?? sourceEnv.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_URL: sourceEnv.NEXT_PUBLIC_SUPABASE_URL,
    SUPABASE_AUTH_URL: sourceEnv.SUPABASE_AUTH_URL,
    SUPABASE_PUBLIC_URL: sourceEnv.SUPABASE_PUBLIC_URL,
    SUPABASE_ANON_KEY:
      sourceEnv.SUPABASE_ANON_KEY ?? sourceEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: sourceEnv.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    SUPABASE_SERVICE_ROLE_KEY: sourceEnv.SUPABASE_SERVICE_ROLE_KEY,
    SUPABASE_DB_SCHEMA: sourceEnv.SUPABASE_DB_SCHEMA,
    SUPABASE_STORAGE_BUCKET: sourceEnv.SUPABASE_STORAGE_BUCKET,
    SUPABASE_PRIVATE_DOCS_BUCKET: sourceEnv.SUPABASE_PRIVATE_DOCS_BUCKET,
    DATABASE_URL: sourceEnv.DATABASE_URL,
    ADMIN_SESSION_SECRET: sourceEnv.ADMIN_SESSION_SECRET,
    CUSTOMER_SESSION_SECRET: sourceEnv.CUSTOMER_SESSION_SECRET,
    GOOGLE_OAUTH_ENABLED: sourceEnv.GOOGLE_OAUTH_ENABLED,
    FACEBOOK_OAUTH_ENABLED: sourceEnv.FACEBOOK_OAUTH_ENABLED,
    GOOGLE_CLIENT_ID: sourceEnv.GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET: sourceEnv.GOOGLE_CLIENT_SECRET,
    GOOGLE_REDIRECT_URI: sourceEnv.GOOGLE_REDIRECT_URI,
    FACEBOOK_CLIENT_ID: sourceEnv.FACEBOOK_CLIENT_ID,
    FACEBOOK_CLIENT_SECRET: sourceEnv.FACEBOOK_CLIENT_SECRET,
    FACEBOOK_REDIRECT_URI: sourceEnv.FACEBOOK_REDIRECT_URI,
    MAIL_MODE: sourceEnv.MAIL_MODE,
    SMTP_HOST: sourceEnv.SMTP_HOST,
    SMTP_PORT: sourceEnv.SMTP_PORT,
    SMTP_USER: sourceEnv.SMTP_USER,
    SMTP_PASS: sourceEnv.SMTP_PASS,
    MAIL_FROM_NAME: sourceEnv.MAIL_FROM_NAME,
    MAIL_FROM_ADDRESS: sourceEnv.MAIL_FROM_ADDRESS,
  });
}

/**
 * Bảo vệ môi trường Production:
 * Cấm tuyệt đối chạy DATA_SOURCE=mock, thiếu khóa Supabase hoặc thiếu session secret trên Production.
 */
export function validateProductionEnv(
  sourceEnv: Record<string, string | undefined> = process.env,
): void {
  if (sourceEnv.NODE_ENV !== "production") return;

  const dataSource = sourceEnv.DATA_SOURCE ?? "mock";
  const supabaseUrl =
    sourceEnv.SUPABASE_URL ?? sourceEnv.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = sourceEnv.SUPABASE_SERVICE_ROLE_KEY;
  const adminSecret = sourceEnv.ADMIN_SESSION_SECRET;
  const customerSecret = sourceEnv.CUSTOMER_SESSION_SECRET;

  if (dataSource !== "db" || !supabaseUrl || !serviceKey) {
    throw new Error(
      "[CIC NetZero Security] Production bắt buộc cấu hình DATA_SOURCE=db cùng SUPABASE_URL và SUPABASE_SERVICE_ROLE_KEY.",
    );
  }

  if (
    !adminSecret ||
    adminSecret.length < 32 ||
    !customerSecret ||
    customerSecret.length < 32
  ) {
    throw new Error(
      "[CIC NetZero Security] Production bắt buộc cấu hình ADMIN_SESSION_SECRET và CUSTOMER_SESSION_SECRET tối thiểu 32 ký tự.",
    );
  }
}

export const env: AppEnv = parseEnv(process.env);
