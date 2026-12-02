import "server-only";
import { env } from "@/lib/env";
import { registerLogSink, type StructuredLogEntry } from "@/lib/logger";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase";

let sinkRegistered = false;

/**
 * Đăng ký sink ghi tự động log `warn`/`error` vào bảng `cic_netzero.system_error_logs`
 * khi ứng dụng chạy ở chế độ `DATA_SOURCE=db`.
 */
export function initDatabaseLogSink(): void {
  if (sinkRegistered) return;
  sinkRegistered = true;

  if (env.DATA_SOURCE !== "db" || !isSupabaseConfigured()) {
    return;
  }

  registerLogSink(async (entry: StructuredLogEntry) => {
    if (entry.level !== "warn" && entry.level !== "error") return;
    const supabase = getSupabaseClient();
    await supabase.from("system_error_logs").insert({
      level: entry.level,
      module: entry.module,
      action: entry.action,
      message: entry.message,
      request_id: entry.requestId,
      actor_id: entry.actorId ?? null,
      company_id: entry.companyId ?? null,
      meta: entry.meta ?? null,
      error_detail: entry.error ?? null,
    });
  });
}
