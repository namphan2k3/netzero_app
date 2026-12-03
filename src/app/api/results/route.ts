import { NextResponse } from "next/server";
import { companiesService } from "@/features/companies/service";
import { emissionsService } from "@/features/emissions/service";
import { handleApiError } from "@/lib/api-response";
import { requireCustomerSession } from "@/lib/auth/tenant-guard";
import { createRequestId } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const requestId = createRequestId();
  try {
    const { customer } = await requireCustomerSession();
    const { searchParams } = new URL(request.url);

    const rawYear = searchParams.get("year");
    const year = rawYear && /^\d{4}$/.test(rawYear) ? Number(rawYear) : null;
    const requestedCompanyId = searchParams.get("companyId") || null;
    const scopeId = searchParams.get("scopeId") || null;

    const myCompanies = await companiesService.listForCustomer(customer.id);
    const viewable = myCompanies.filter((c) => c.membership.can_view);
    const viewableIds = viewable.map((c) => c.company.id);

    const safeCompanyId =
      requestedCompanyId && viewableIds.includes(requestedCompanyId)
        ? requestedCompanyId
        : null;

    const results = await emissionsService.getResultsSummary({
      companyIds: viewableIds,
      year,
      companyId: safeCompanyId,
      scopeId,
    });

    const selectedCompany = safeCompanyId
      ? viewable.find((c) => c.company.id === safeCompanyId)
      : viewable[0];

    const canExport = selectedCompany
      ? selectedCompany.membership.can_export
      : viewable.some((c) => c.membership.can_export);

    return NextResponse.json(
      {
        ok: true,
        results,
        canExport,
        companies: viewable.map((c) => ({
          id: c.company.id,
          name: c.company.name,
          canExport: c.membership.can_export,
        })),
      },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "results",
      action: "getSummary",
      requestId,
    });
  }
}
