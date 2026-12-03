import { NextResponse } from "next/server";
import { companiesService } from "@/features/companies/service";
import { isSupportedScopeSlug } from "@/features/emissions/builders";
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
    const scopeSlug = searchParams.get("scopeSlug") ?? "";

    if (!isSupportedScopeSlug(scopeSlug)) {
      return NextResponse.json(
        { ok: false, error: "Phạm vi kiểm kê không hợp lệ." },
        { status: 400, headers: { "X-Request-Id": requestId } },
      );
    }

    const rawYear = searchParams.get("year");
    const year = rawYear && /^\d{4}$/.test(rawYear) ? Number(rawYear) : null;
    const companyId = searchParams.get("companyId") || null;
    const page = Number(searchParams.get("page") ?? "1") || 1;
    const pageSize = Number(searchParams.get("pageSize") ?? "10") || 10;

    const myCompanies = await companiesService.listForCustomer(customer.id);
    const viewable = myCompanies.filter((c) => c.membership.can_view);
    const viewableIds = viewable.map((c) => c.company.id);

    const companyNamesById: Record<string, string> = {};
    for (const c of viewable) {
      companyNamesById[c.company.id] = c.company.name;
    }

    const safeCompanyId =
      companyId && viewableIds.includes(companyId) ? companyId : null;

    const workspace = await emissionsService.getScopeWorkspace({
      scopeSlug,
      companyIds: viewableIds,
      companyNamesById,
      year,
      companyId: safeCompanyId,
      page,
      pageSize,
    });

    return NextResponse.json(
      {
        ok: true,
        workspace,
        companies: viewable.map((c) => ({
          id: c.company.id,
          name: c.company.name,
          permissions: {
            canView: c.membership.can_view,
            canAdd: c.membership.can_add,
            canEdit: c.membership.can_edit,
            canDelete: c.membership.can_delete,
            canExport: c.membership.can_export,
          },
        })),
      },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "emissions",
      action: "getWorkspace",
      requestId,
    });
  }
}
