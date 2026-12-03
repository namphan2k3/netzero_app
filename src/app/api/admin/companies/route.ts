import { NextResponse } from "next/server";
import { z } from "zod";
import { companyUpsertInputSchema } from "@/features/companies/schema";
import { companiesService } from "@/features/companies/service";
import { customersService } from "@/features/customers/service";
import { handleApiError } from "@/lib/api-response";
import { requireAdminSession } from "@/lib/auth/tenant-guard";
import { createRequestId } from "@/lib/logger";

export const dynamic = "force-dynamic";

const adminCompanyCreateSchema = companyUpsertInputSchema.extend({
  customerId: z.string().uuid("Vui lòng chọn khách hàng sở hữu cơ sở."),
});

export async function GET(request: Request) {
  const requestId = createRequestId();
  try {
    await requireAdminSession(["admin"]);
    const { searchParams } = new URL(request.url);
    const filterCustomerId = searchParams.get("customerId")?.trim() || "";

    const [{ companies, memberships }, allCustomers] = await Promise.all([
      companiesService.listAllForAdmin(),
      customersService.listAll(),
    ]);

    const customerById = new Map(allCustomers.map((c) => [c.id, c]));
    const ownersByCompany = new Map<
      string,
      { id: string; name: string; email: string }
    >();
    const memberCountByCompany = new Map<string, number>();

    for (const m of memberships) {
      memberCountByCompany.set(
        m.company_id,
        (memberCountByCompany.get(m.company_id) ?? 0) + 1,
      );
      const cust = customerById.get(m.customer_id);
      if (cust && cust.parent_customer_id === null && !ownersByCompany.has(m.company_id)) {
        ownersByCompany.set(m.company_id, {
          id: cust.id,
          name: cust.full_name || cust.username || cust.email,
          email: cust.email,
        });
      }
    }

    const items = companies
      .map((comp) => ({
        ...comp,
        owner: ownersByCompany.get(comp.id) ?? null,
        memberCount: memberCountByCompany.get(comp.id) ?? 0,
      }))
      .filter((item) =>
        filterCustomerId ? item.owner?.id === filterCustomerId : true,
      );

    const parentCustomers = allCustomers
      .filter((c) => c.parent_customer_id === null)
      .map((c) => ({
        id: c.id,
        name: c.full_name || c.username || c.email,
        email: c.email,
      }));

    return NextResponse.json(
      { ok: true, items, parentCustomers },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "admin.companies",
      action: "GET",
      requestId,
    });
  }
}

export async function POST(request: Request) {
  const requestId = createRequestId();
  try {
    const { adminId } = await requireAdminSession(["admin"]);
    const body: unknown = await request.json();
    const parsed = adminCompanyCreateSchema.parse(body);
    const created = await companiesService.adminCreateForCustomer({
      customerId: parsed.customerId,
      actorId: adminId,
      input: parsed,
      requestId,
    });
    return NextResponse.json(
      { ok: true, item: created.company },
      { status: 201, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "admin.companies",
      action: "POST",
      requestId,
    });
  }
}
