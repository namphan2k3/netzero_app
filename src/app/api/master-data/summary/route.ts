import { NextResponse } from "next/server";
import { articlesService } from "@/features/articles/service";
import { masterDataService } from "@/features/master-data/service";
import { createRequestId, logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET(): Promise<NextResponse> {
  const requestId = createRequestId();
  const startedAt = Date.now();

  try {
    const [scopeTree, gwpEditions, news, guides] = await Promise.all([
      masterDataService.getActiveScopeTree(),
      masterDataService.getActiveGwpEditions(),
      articlesService.listPublished({ articleType: "news" }),
      articlesService.listPublished({ articleType: "guide" }),
    ]);

    logger.info("Master data summary fetched", {
      module: "api.master-data.summary",
      action: "GET",
      requestId,
      durationMs: Date.now() - startedAt,
      meta: {
        scopes: scopeTree.length,
        gwpEditions: gwpEditions.length,
        news: news.length,
        guides: guides.length,
      },
    });

    return NextResponse.json(
      {
        status: "ok",
        requestId,
        counts: {
          parentScopes: scopeTree.length,
          gwpEditions: gwpEditions.length,
          publishedNews: news.length,
          publishedGuides: guides.length,
        },
        gwpEditions: gwpEditions.map((g) => ({ id: g.id, name: g.name })),
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
          "X-Request-Id": requestId,
        },
      },
    );
  } catch (error) {
    logger.error("Failed to fetch master data summary", {
      module: "api.master-data.summary",
      action: "GET",
      requestId,
      durationMs: Date.now() - startedAt,
      error,
    });
    return NextResponse.json(
      { status: "error", message: "Không thể tải danh mục hệ số.", requestId },
      { status: 500, headers: { "X-Request-Id": requestId } },
    );
  }
}
