import { NextResponse } from "next/server";
import { emissionsService } from "@/features/emissions/service";
import { handleApiError } from "@/lib/api-response";
import {
  assertCompanyPermission,
  requireCustomerSession,
} from "@/lib/auth/tenant-guard";
import { createRequestId } from "@/lib/logger";
import {
  readLocalPrivateEvidence,
  resolveEvidenceDownload,
} from "@/lib/storage/private-docs";
import { isValidUuid } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const requestId = createRequestId();
  try {
    const { customer } = await requireCustomerSession();
    const { searchParams } = new URL(request.url);
    const recordId = searchParams.get("recordId") ?? "";
    const shouldDownload = searchParams.get("download") === "1";

    if (!isValidUuid(recordId)) {
      return NextResponse.json(
        { ok: false, error: "Mã bản ghi minh chứng không hợp lệ." },
        { status: 400, headers: { "X-Request-Id": requestId } },
      );
    }

    const found = await emissionsService.getById(recordId);
    if (!found || !found.record.company_id || !found.record.document_path) {
      return NextResponse.json(
        { ok: false, error: "Bản ghi chưa đính kèm tệp minh chứng." },
        { status: 404, headers: { "X-Request-Id": requestId } },
      );
    }

    await assertCompanyPermission(customer.id, found.record.company_id, "view");

    if (shouldDownload) {
      const local = await readLocalPrivateEvidence(found.record.document_path);
      if (!local) {
        return NextResponse.json(
          { ok: false, error: "Không tìm thấy tệp minh chứng trên bộ nhớ bảo mật." },
          { status: 404, headers: { "X-Request-Id": requestId } },
        );
      }

      return new NextResponse(Buffer.from(local.bytes), {
        status: 200,
        headers: {
          "Content-Type": local.contentType,
          "Content-Disposition": `attachment; filename="${encodeURIComponent(local.fileName)}"`,
          "Cache-Control": "private, no-store",
          "X-Request-Id": requestId,
        },
      });
    }

    const resolved = await resolveEvidenceDownload({
      recordId,
      documentPath: found.record.document_path,
      expiresInSec: 900,
    });

    return NextResponse.json(
      {
        ok: true,
        signedUrl: resolved.signedUrl,
        expiresInSec: resolved.expiresInSec,
        mode: resolved.mode,
      },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "storage",
      action: "getPrivateDoc",
      requestId,
    });
  }
}
