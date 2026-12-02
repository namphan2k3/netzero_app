import "server-only";
import { revalidatePath } from "next/cache";
import { logger } from "@/lib/logger";

/**
 * Nơi DUY NHẤT trong hệ thống được phép gọi `revalidatePath` của Next.js
 * để kiểm soát tập trung việc làm mới cache cho các tuyến công khai và dashboard.
 */
export function revalidateNetZeroPaths(
  paths: string[],
  context?: { requestId?: string; actorId?: string | null },
): void {
  const uniquePaths = Array.from(new Set(paths.filter(Boolean)));
  for (const targetPath of uniquePaths) {
    revalidatePath(targetPath);
  }
  logger.info("Revalidated Next.js cache paths", {
    module: "cache",
    action: "revalidateNetZeroPaths",
    requestId: context?.requestId,
    actorId: context?.actorId,
    meta: { count: uniquePaths.length, paths: uniquePaths },
  });
}
