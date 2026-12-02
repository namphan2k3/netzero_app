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
    const url = new URL(request.url);

    const rawYear = Number(url.searchParams.get("year"));
    const year =
      Number.isInteger(rawYear) && rawYear >= 2015 && rawYear <= 2100
        ? rawYear
        : new Date().getFullYear();

    const chartCompanyId =
      url.searchParams.get("chartCompanyId")?.trim() || undefined;
    const activityCompanyId =
      url.searchParams.get("activityCompanyId")?.trim() || undefined;
    const rawPage = Number(url.searchParams.get("page"));
    const activityPage =
      Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;

    const memberships = await companiesService.listForCustomer(customer.id);
    const companies = memberships.map((m) => ({
      id: m.company.id,
      name: m.company.name,
      businessField: m.company.business_field,
    }));
    const companyIds = companies.map((c) => c.id);
    const companyNamesById = Object.fromEntries(
      companies.map((c) => [c.id, c.name]),
    );

    const dashboard = await emissionsService.getDashboardBundle({
      companyIds,
      companyNamesById,
      year,
      chartCompanyId,
      activityCompanyId,
      activityPage,
      activityPageSize: 5,
    });

    return NextResponse.json(
      { ok: true, companies, dashboard },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "dashboard",
      action: "get",
      requestId,
    });
  }
}
