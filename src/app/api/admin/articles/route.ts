import { NextResponse } from "next/server";
import { articleUpsertInputSchema, type ArticleType } from "@/features/articles/schema";
import { articlesService } from "@/features/articles/service";
import { handleApiError } from "@/lib/api-response";
import { requireAdminSession } from "@/lib/auth/tenant-guard";
import { createRequestId } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const requestId = createRequestId();
  try {
    await requireAdminSession(["admin", "staff", "user"]);
    const { searchParams } = new URL(request.url);
    const typeParam = searchParams.get("type");
    const articleType: ArticleType | undefined =
      typeParam === "news" || typeParam === "guide" || typeParam === "term"
        ? typeParam
        : undefined;
    const query = searchParams.get("q") ?? undefined;
    const items = await articlesService.listAllForAdmin({ articleType, query });
    return NextResponse.json(
      { ok: true, items },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "admin.articles",
      action: "GET",
      requestId,
    });
  }
}

export async function POST(request: Request) {
  const requestId = createRequestId();
  try {
    const { adminId } = await requireAdminSession(["admin", "staff", "user"]);
    const body: unknown = await request.json();
    const parsed = articleUpsertInputSchema.parse(body);
    const item = await articlesService.createForAdmin({
      input: parsed,
      actorId: adminId,
      requestId,
    });
    return NextResponse.json(
      { ok: true, item },
      { status: 201, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "admin.articles",
      action: "POST",
      requestId,
    });
  }
}
