import { NextResponse } from "next/server";
import { articlesService } from "@/features/articles/service";
import { handleApiError } from "@/lib/api-response";
import { requireCustomerSession } from "@/lib/auth/tenant-guard";
import { createRequestId } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: { slug: string } },
) {
  const requestId = createRequestId();
  try {
    const { customer } = await requireCustomerSession();
    const result = await articlesService.getDetailAndMarkRead({
      customerId: customer.id,
      rawSlug: context.params.slug,
    });

    if (!result) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy bài viết." },
        { status: 404, headers: { "X-Request-Id": requestId } },
      );
    }

    return NextResponse.json(
      { ok: true, ...result },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "articles",
      action: "getDetail",
      requestId,
    });
  }
}
