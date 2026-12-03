import "server-only";
import { z } from "zod";
import { ensureUuid } from "@/lib/types";
import companiesRaw from "@/mocks/data/companies.json";
import membershipsRaw from "@/mocks/data/company_memberships.json";
import type { CompanyRepository } from "./repository";
import {
  companyMembershipSchema,
  companySchema,
  type CompanyEntity,
  type CompanyMembershipEntity,
} from "./schema";

const companiesStore: CompanyEntity[] = z.array(companySchema).parse(companiesRaw);
const membershipsStore: CompanyMembershipEntity[] = z
  .array(companyMembershipSchema)
  .parse(membershipsRaw);

export const mockCompanyRepo: CompanyRepository = {
  async findById(companyId) {
    return companiesStore.find((c) => c.id === companyId) ?? null;
  },

  async listAll() {
    return [...companiesStore].sort((a, b) =>
      b.created_at.localeCompare(a.created_at),
    );
  },

  async listAllMemberships() {
    return [...membershipsStore];
  },

  async listByCustomer(customerId) {
    const joined = membershipsStore
      .filter((m) => m.customer_id === customerId)
      .map((membership) => {
        const company = companiesStore.find((c) => c.id === membership.company_id);
        return company ? { company, membership } : null;
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
    return joined;
  },

  async getMembership(customerId, companyId) {
    return (
      membershipsStore.find(
        (m) => m.customer_id === customerId && m.company_id === companyId,
      ) ?? null
    );
  },

  async countByCustomer(customerId) {
    return membershipsStore.filter((m) => m.customer_id === customerId).length;
  },

  async createWithMembership(customerId, input, permissions) {
    const now = new Date().toISOString();
    const company: CompanyEntity = {
      id: ensureUuid(),
      legacy_id: null,
      name: input.name,
      logo_url: input.logoUrl ?? null,
      detail: input.detail ?? null,
      business_field: input.businessField ?? null,
      address: input.address ?? null,
      email: input.email ?? null,
      phone_number: input.phoneNumber ?? null,
      fax: input.fax ?? null,
      status: 1,
      created_at: now,
      updated_at: now,
    };
    const membership: CompanyMembershipEntity = {
      id: ensureUuid(),
      legacy_id: null,
      customer_id: customerId,
      company_id: company.id,
      can_view: permissions.canView,
      can_add: permissions.canAdd,
      can_edit: permissions.canEdit,
      can_delete: permissions.canDelete,
      can_export: permissions.canExport,
      created_at: now,
      updated_at: now,
    };
    companiesStore.push(company);
    membershipsStore.push(membership);
    return { company, membership };
  },

  async update(companyId, input) {
    const idx = companiesStore.findIndex((c) => c.id === companyId);
    if (idx === -1) return null;
    const prev = companiesStore[idx]!;
    const updated: CompanyEntity = {
      ...prev,
      name: input.name,
      business_field: input.businessField ?? prev.business_field,
      address: input.address ?? prev.address,
      detail: input.detail ?? prev.detail,
      email: input.email ?? prev.email,
      phone_number: input.phoneNumber ?? prev.phone_number,
      fax: input.fax ?? prev.fax,
      logo_url: input.logoUrl ?? prev.logo_url,
      updated_at: new Date().toISOString(),
    };
    companiesStore[idx] = updated;
    return updated;
  },

  async delete(companyId) {
    const idx = companiesStore.findIndex((c) => c.id === companyId);
    if (idx === -1) return false;
    companiesStore.splice(idx, 1);
    for (let i = membershipsStore.length - 1; i >= 0; i--) {
      if (membershipsStore[i]?.company_id === companyId) {
        membershipsStore.splice(i, 1);
      }
    }
    return true;
  },

  async upsertMembership(customerId, companyId, permissions) {
    const now = new Date().toISOString();
    const idx = membershipsStore.findIndex(
      (m) => m.customer_id === customerId && m.company_id === companyId,
    );
    if (idx !== -1) {
      const updated: CompanyMembershipEntity = {
        ...membershipsStore[idx]!,
        can_view: permissions.canView,
        can_add: permissions.canAdd,
        can_edit: permissions.canEdit,
        can_delete: permissions.canDelete,
        can_export: permissions.canExport,
        updated_at: now,
      };
      membershipsStore[idx] = updated;
      return updated;
    }
    const created: CompanyMembershipEntity = {
      id: ensureUuid(),
      legacy_id: null,
      customer_id: customerId,
      company_id: companyId,
      can_view: permissions.canView,
      can_add: permissions.canAdd,
      can_edit: permissions.canEdit,
      can_delete: permissions.canDelete,
      can_export: permissions.canExport,
      created_at: now,
      updated_at: now,
    };
    membershipsStore.push(created);
    return created;
  },
};
