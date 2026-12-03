import { NextResponse } from "next/server";
import { cmsService } from "@/features/cms/service";
import { handleApiError } from "@/lib/api-response";
import { requireAdminSession } from "@/lib/auth/tenant-guard";
import { createRequestId } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET() {
  const requestId = createRequestId();
  try {
    await requireAdminSession(["admin", "staff", "user"]);
    const items = await cmsService.listMedia();
    return NextResponse.json(
      { ok: true, items },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "admin.media",
      action: "GET",
      requestId,
    });
  }
}

export async function POST(request: Request) {
  const requestId = createRequestId();
  try {
    const { adminId } = await requireAdminSession(["admin", "staff", "user"]);
    const formData = await request.formData();
    const file = formData.get("file");
    const alt = formData.get("alt");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { ok: false, error: "Vui lòng chọn tệp hình ảnh để tải lên." },
        { status: 400, headers: { "X-Request-Id": requestId } },
      );
    }

    const arrayBuf = await file.arrayBuffer();
    const item = await cmsService.uploadMedia({
      fileName: file.name || "image.png",
      mimeType: file.type || "application/octet-stream",
      buffer: Buffer.from(arrayBuf),
      alt: typeof alt === "string" ? alt : null,
      actorId: adminId,
      requestId,
    });

    return NextResponse.json(
      { ok: true, item },
      { status: 201, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "admin.media",
      action: "POST",
      requestId,
    });
  }
}
