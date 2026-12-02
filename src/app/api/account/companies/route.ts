import { NextResponse } from "next/server";
import { z } from "zod";
import { companiesService } from "@/features/companies/service";
import { handleApiError } from "@/lib/api-response";
import {
  assertParentCustomer,
  assertWithinCompanyQuota,
  requireCustomerSession,
} from "@/lib/auth/tenant-guard";
import { createRequestId } from "@/lib/logger";

const companyInputBodySchema = z.object({
  name: z.string().trim().min(1, "Vui lòng nhập tên cơ sở/công ty").max(255),
  businessField: z.string().trim().max(255).nullable().optional(),
  address: z.string().trim().min(1, "Vui lòng nhập địa chỉ cơ sở").max(500),
  email: z.string().trim().email("Email cơ sở không hợp lệ"),
  phoneNumber: z.string().trim().max(30).nullable().optional(),
  fax: z.string().trim().max(30).nullable().optional(),
  detail: z.string().trim().max(2000).nullable().optional(),
  logoUrl: z.string().trim().max(200000).nullable().optional(),
});

function emptyToNull(val: string | null | undefined): string | null {
  if (val === undefined || val === null) return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export const dynamic = "force-dynamic";

export async function GET() {
  const requestId = createRequestId();
  try {
    const { customer } = await requireCustomerSession();
    const list = await companiesService.listForCustomer(customer.id);

    return NextResponse.json(
      {
        ok: true,
        quota: {
          used: list.length,
          limit: customer.company_quota,
          canCreate:
            customer.parent_customer_id === null &&
            list.length < customer.company_quota,
        },
        items: list,
      },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "companies",
      action: "list",
      requestId,
    });
  }
}

export async function POST(request: Request) {
  const requestId = createRequestId();
  try {
    const { customer } = await requireCustomerSession();
    assertParentCustomer(customer);
    await assertWithinCompanyQuota(customer);

    const body: unknown = await request.json();
    const parsed = companyInputBodySchema.parse(body);

    const created = await companiesService.createForCustomer({
      customerId: customer.id,
      companyQuota: customer.company_quota,
      input: {
        name: parsed.name,
        businessField: emptyToNull(parsed.businessField),
        address: parsed.address,
        email: parsed.email,
        phoneNumber: emptyToNull(parsed.phoneNumber),
        fax: emptyToNull(parsed.fax),
        detail: emptyToNull(parsed.detail),
        logoUrl: emptyToNull(parsed.logoUrl),
      },
      requestId,
    });

    return NextResponse.json(
      {
        ok: true,
        item: created,
        message: `Đã thêm cơ sở "${created.company.name}" thành công.`,
      },
      { status: 201, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "companies",
      action: "create",
      requestId,
    });
  }
}
