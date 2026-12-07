import { NextResponse } from "next/server";
import { companiesService } from "@/features/companies/service";
import { adminCustomerCreateSchema } from "@/features/customers/schema";
import { customersService } from "@/features/customers/service";
import { handleApiError } from "@/lib/api-response";
import { requireAdminSession } from "@/lib/auth/tenant-guard";
import { createRequestId } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET() {
  const requestId = createRequestId();
  try {
    const session = await requireAdminSession(["admin", "staff"]);
    const [allCustomers, { companies, memberships }] = await Promise.all([
      customersService.listAll(),
      companiesService.listAllForAdmin(),
    ]);

    const companyById = new Map(companies.map((c) => [c.id, c]));
    const parents = allCustomers.filter((c) => c.parent_customer_id === null);
    const childrenByParent = new Map<string, typeof allCustomers>();
    for (const c of allCustomers) {
      if (!c.parent_customer_id) continue;
      const list = childrenByParent.get(c.parent_customer_id) ?? [];
      list.push(c);
      childrenByParent.set(c.parent_customer_id, list);
    }

    const companiesByCustomer = new Map<
      string,
      Array<{ id: string; name: string; business_field: string | null }>
    >();
    for (const m of memberships) {
      const comp = companyById.get(m.company_id);
      if (!comp) continue;
      const list = companiesByCustomer.get(m.customer_id) ?? [];
      if (!list.some((x) => x.id === comp.id)) {
        list.push({
          id: comp.id,
          name: comp.name,
          business_field: comp.business_field,
        });
      }
      companiesByCustomer.set(m.customer_id, list);
    }

    const items = parents.map((cust) => {
      const custCompanies = companiesByCustomer.get(cust.id) ?? [];
      const subUsers = (childrenByParent.get(cust.id) ?? []).map((sub) => ({
        id: sub.id,
        username: sub.username,
        full_name: sub.full_name,
        email: sub.email,
        status: sub.status,
      }));
      return {
        ...cust,
        companies: custCompanies,
        sub_users: subUsers,
      };
    });

    return NextResponse.json(
      { ok: true, role: session.role, items },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "admin.customers",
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
    const parsed = adminCustomerCreateSchema.parse(body);
    const item = await customersService.adminCreateCustomer({
      actorId: adminId,
      input: parsed,
      requestId,
    });
    return NextResponse.json(
      { ok: true, item },
      { status: 201, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "admin.customers",
      action: "POST",
      requestId,
    });
  }
}
