import crypto from "node:crypto";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_REGEX.test(value.trim());
}

/**
 * Bảo đảm mọi ID ghi xuống cột UUID PostgreSQL đều chuẩn RFC 4122,
 * tránh lỗi 22P02 từ các ID tạm của UI.
 */
export function ensureUuid(value?: string | null): string {
  if (value && isValidUuid(value)) {
    return value.trim();
  }
  return crypto.randomUUID();
}

export interface PgErrorLike {
  code?: string;
  message?: string;
  detail?: string;
}

export function isForeignKeyViolationError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  return (err as PgErrorLike).code === "23503";
}

export function isUniqueViolationError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  return (err as PgErrorLike).code === "23505";
}

export function isInvalidTextRepresentationError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  return (err as PgErrorLike).code === "22P02";
}

export function translatePgError(err: unknown): string {
  if (isUniqueViolationError(err)) {
    return "Dữ liệu bị trùng lặp với bản ghi đã tồn tại.";
  }
  if (isForeignKeyViolationError(err)) {
    return "Không thể thao tác do còn bản ghi phụ thuộc đang liên kết.";
  }
  if (isInvalidTextRepresentationError(err)) {
    return "Định dạng mã định danh hoặc kiểu dữ liệu không hợp lệ.";
  }
  return "Đã xảy ra lỗi khi xử lý dữ liệu. Vui lòng thử lại.";
}

export type ActionResult<T> =
  | { ok: true; data: T; requestId: string }
  | { ok: false; error: string; code?: string; requestId: string };

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
