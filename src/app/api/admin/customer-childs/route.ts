import { NextResponse } from "next/server";
import { z } from "zod";
import { membershipPermissionsInputSchema } from "@/features/companies/schema";
import { companiesService } from "@/features/companies/service";
import { subUserCreateInputSchema } from "@/features/customers/schema";
import { customersService } from "@/features/customers/service";
import { handleApiError } from "@/lib/api-response";
import { requireAdminSession } from "@/lib/auth/tenant-guard";
import { createRequestId } from "@/lib/logger";

export const dynamic = "force-dynamic";

const adminSubUserCreateSchema = subUserCreateInputSchema.extend({
  parentCustomerId: z.string().uuid("Vui lòng chọn khách hàng chính."),
  permissions: z
    .array(
      z.object({
        companyId: z.string().uuid(),
        canView: z.boolean().default(true),
        canAdd: z.boolean().default(false),
        canEdit: z.boolean().default(false),
        canDelete: z.boolean().default(false),
        canExport: z.boolean().default(false),
      }),
    )
    .optional(),
});

export async function GET(request: Request) {
  const requestId = createRequestId();
  try {
    await requireAdminSession(["admin"]);
    const { searchParams } = new URL(request.url);
    const parentId = searchParams.get("parentId")?.trim() || "";

    const [allCustomers, { companies, memberships }] = await Promise.all([
      customersService.listAll(),
      companiesService.listAllForAdmin(),
    ]);

    const parents = allCustomers.filter((c) => c.parent_customer_id === null);
    const parentById = new Map(parents.map((p) => [p.id, p]));
    const companyById = new Map(companies.map((c) => [c.id, c]));

    const subUsers = allCustomers
      .filter((c) => c.parent_customer_id !== null)
      .filter((c) => (parentId ? c.parent_customer_id === parentId : true))
      .map((sub) => {
        const parent = sub.parent_customer_id
          ? parentById.get(sub.parent_customer_id)
          : null;
        const subMemberships = memberships
          .filter((m) => m.customer_id === sub.id)
          .map((m) => ({
            companyId: m.company_id,
            companyName: companyById.get(m.company_id)?.name ?? "Cơ sở",
            canView: m.can_view,
            canAdd: m.can_add,
            canEdit: m.can_edit,
            canDelete: m.can_delete,
            canExport: m.can_export,
          }));
        return {
          ...sub,
          parentName:
            parent?.full_name || parent?.username || parent?.email || "—",
          memberships: subMemberships,
        };
      });

    const parentOptions = parents.map((p) => {
      const parentCompanyIds = memberships
        .filter((m) => m.customer_id === p.id)
        .map((m) => m.company_id);
      return {
        id: p.id,
        name: p.full_name || p.username || p.email,
        email: p.email,
        companies: parentCompanyIds
          .map((cid) => companyById.get(cid))
          .filter((c): c is NonNullable<typeof c> => Boolean(c))
          .map((c) => ({ id: c.id, name: c.name })),
      };
    });

    return NextResponse.json(
      { ok: true, items: subUsers, parentOptions },
      { status: 200, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "admin.customer_childs",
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
    const parsed = adminSubUserCreateSchema.parse(body);

    const created = await customersService.createSubUser({
      parentCustomerId: parsed.parentCustomerId,
      input: parsed,
      requestId,
    });

    if (parsed.permissions?.length) {
      for (const perm of parsed.permissions) {
        await companiesService.setMemberPermissions({
          actorId: adminId,
          targetCustomerId: created.id,
          companyId: perm.companyId,
          permissions: membershipPermissionsInputSchema.parse(perm),
          requestId,
        });
      }
    }

    return NextResponse.json(
      { ok: true, item: created },
      { status: 201, headers: { "X-Request-Id": requestId } },
    );
  } catch (err) {
    return handleApiError(err, {
      module: "admin.customer_childs",
      action: "POST",
      requestId,
    });
  }
}
