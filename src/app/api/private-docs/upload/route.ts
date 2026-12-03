import { NextResponse } from "next/server";
import { handleApiError } from "@/lib/api-response";
import {
  assertCompanyPermission,
  requireCustomerSession,
} from "@/lib/auth/tenant-guard";
import { createRequestId } from "@/lib/logger";
import {
  MAX_EVIDENCE_BYTES,
  uploadEvidenceDocument,
} from "@/lib/storage/private-docs";
import { isValidUuid } from "@/lib/types";

export async function POST(request: Request) {
  const requestId = createRequestId();
  try {
    const { customer } = await requireCustomerSession();
    const formData = await request.formData();
    const file = formData.get("file");
    const companyId = String(formData.get("companyId") ?? "");

    if (!isValidUuid(companyId)) {
      return NextResponse.json(
        { ok: false, error: "Vui lòng chọn cơ sở hợp lệ trước khi tải minh chứng." },
        { status: 400, headers: { "X-Request-Id": requestId } },
      );
    }

    try {
      await assertCompanyPermission(customer.id, companyId, "add");
    } catch {
      await assertCompanyPermission(customer.id, companyId, "edit");
    }

    if (!(file instanceof File)) {
      return NextResponse.json(
        { ok: false, error: "Không tìm thấy tệp minh chứng tải lên." },
        { status: 400, headers: { "X-Request-Id": requestId } },
      );
    }

    if (file.size > MAX_EVIDENCE_BYTES) {
      return NextResponse.json(
        { ok: false, error: "Tệp minh chứng vượt quá dung lượng tối đa 5MB." },
        { status: 400, headers: { "X-Request-Id": requestId } },
      );
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const uploaded = await uploadEvidenceDocument({
      companyId,
      fileName: file.name,
      bytes,
    });

    if (!uploaded.ok || !uploaded.objectPath) {
      return NextResponse.json(
        { ok: false, error: uploaded.error ?? "Tải tệp minh chứng thất bại." },
        { status: 400, headers: { "X-Request-Id": requestId } },
      );
    }

    return NextResponse.json(
      {
        ok: true,
        objectPath: uploaded.objectPath,
        fileName: file.name,
      },
      { status: 201, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "storage",
      action: "uploadEvidence",
      requestId,
    });
  }
}
