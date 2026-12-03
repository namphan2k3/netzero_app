import { NextResponse } from "next/server";
import { articlesService } from "@/features/articles/service";
import { handleApiError } from "@/lib/api-response";
import { requireCustomerSession } from "@/lib/auth/tenant-guard";
import { createRequestId } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const requestId = createRequestId();
  try {
    const { customer } = await requireCustomerSession();
    const { searchParams } = new URL(request.url);
    const rawType = searchParams.get("type");
    const articleType =
      rawType === "news" || rawType === "guide" || rawType === "term"
        ? rawType
        : "news";
    const page = Number(searchParams.get("page") ?? "1") || 1;
    const pageSize = Number(searchParams.get("pageSize") ?? "5") || 5;
    const query = searchParams.get("q") ?? undefined;

    const result = await articlesService.listPaginated({
      customerId: customer.id,
      articleType,
      page,
      pageSize,
      query,
    });

    return NextResponse.json(
      { ok: true, ...result },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "articles",
      action: "list",
      requestId,
    });
  }
}
