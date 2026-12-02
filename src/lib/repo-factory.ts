import "server-only";
import { env } from "@/lib/env";

export type DataSourceMode = "mock" | "db";

/**
 * Điểm DUY NHẤT quyết định nguồn dữ liệu (`mock` JSON hay `db` Supabase) cho toàn bộ hệ thống.
 * Hỗ trợ ghi đè theo từng entity (ví dụ `DATA_SOURCE_SCOPES=db`, `DATA_SOURCE_ARTICLES=db`).
 */
export function resolveDataSource(
  entityKey?: string,
  sourceEnv: Record<string, string | undefined> = process.env,
): DataSourceMode {
  if (entityKey) {
    const normalized = entityKey.trim().toUpperCase().replace(/[^A-Z0-9_]/g, "_");
    const override = sourceEnv[`DATA_SOURCE_${normalized}`];
    if (override === "db" || override === "mock") {
      return override;
    }
  }
  return env.DATA_SOURCE;
}
