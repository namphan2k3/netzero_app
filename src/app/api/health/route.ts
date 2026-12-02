import { NextResponse } from "next/server";
import { getSystemHealth } from "@/features/system/service";
import { createRequestId, logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  const requestId = createRequestId();
  const startedAt = Date.now();

  try {
    const health = getSystemHealth();
    logger.info("Healthcheck completed", {
      module: "api.health",
      action: "GET",
      requestId,
      durationMs: Date.now() - startedAt,
      meta: {
        dataSource: health.dataSource,
        dbSchema: health.dbSchema,
        supabaseConfigured: health.supabaseConfigured,
      },
    });

    return NextResponse.json(
      { ...health, requestId },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
          "X-Request-Id": requestId,
        },
      },
    );
  } catch (error) {
    logger.error("Healthcheck failed", {
      module: "api.health",
      action: "GET",
      requestId,
      durationMs: Date.now() - startedAt,
      error,
    });
    return NextResponse.json(
      {
        status: "error",
        message: "Healthcheck failed",
        requestId,
      },
      { status: 500, headers: { "X-Request-Id": requestId } },
    );
  }
}
