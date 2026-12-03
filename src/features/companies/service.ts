import "server-only";
import { logger } from "@/lib/logger";
import { getCompanyRepo } from "@/lib/repo-factory";
import {
  companyUpsertInputSchema,
  membershipPermissionsInputSchema,
  type CompanyMembershipEntity,
  type CompanyPermissionAction,
  type CompanyUpsertInput,
  type MembershipPermissionsInput,
} from "./schema";

export function hasMembershipPermission(
  membership: CompanyMembershipEntity | null,
  action: CompanyPermissionAction,
): boolean {
  if (!membership) return false;
  switch (action) {
    case "view":
      return membership.can_view;
    case "add":
      return membership.can_add;
    case "edit":
      return membership.can_edit;
    case "delete":
      return membership.can_delete;
    case "export":
      return membership.can_export;
  }
}

export const companiesService = {
  async listAllForAdmin() {
    const [companies, memberships] = await Promise.all([
      getCompanyRepo().listAll(),
      getCompanyRepo().listAllMemberships(),
    ]);
    return { companies, memberships };
  },

  async adminCreateForCustomer(params: {
    customerId: string;
    actorId: string;
    input: CompanyUpsertInput;
    requestId?: string;
  }) {
    const parsed = companyUpsertInputSchema.parse(params.input);
    const created = await getCompanyRepo().createWithMembership(
      params.customerId,
      parsed,
      {
        canView: true,
        canAdd: true,
        canEdit: true,
        canDelete: true,
        canExport: true,
      },
      params.actorId,
    );
    logger.info("Admin created company for customer", {
      module: "companies.admin",
      action: "create",
      requestId: params.requestId,
      actorId: params.actorId,
      companyId: created.company.id,
      meta: { customerId: params.customerId },
    });
    return created;
  },

  async listForCustomer(customerId: string) {
    return getCompanyRepo().listByCustomer(customerId);
  },

  async getById(companyId: string) {
    return getCompanyRepo().findById(companyId);
  },

  async getMembership(customerId: string, companyId: string) {
    return getCompanyRepo().getMembership(customerId, companyId);
  },

  async countForCustomer(customerId: string) {
    return getCompanyRepo().countByCustomer(customerId);
  },

  async createForCustomer(params: {
    customerId: string;
    companyQuota: number;
    input: CompanyUpsertInput;
    requestId?: string;
  }) {
    const parsed = companyUpsertInputSchema.parse(params.input);
    const currentCount = await getCompanyRepo().countByCustomer(params.customerId);
    if (currentCount >= params.companyQuota) {
      throw new Error(
        `Bạn đã đạt giới hạn tạo tối đa ${params.companyQuota} công ty/cơ sở.`,
      );
    }

    const created = await getCompanyRepo().createWithMembership(
      params.customerId,
      parsed,
      {
        canView: true,
        canAdd: true,
        canEdit: true,
        canDelete: true,
        canExport: true,
      },
      params.customerId,
    );

    logger.info("Created company with owner membership", {
      module: "companies",
      action: "createForCustomer",
      requestId: params.requestId,
      actorId: params.customerId,
      companyId: created.company.id,
    });
    return created;
  },

  async updateCompany(params: {
    companyId: string;
    actorId: string;
    input: CompanyUpsertInput;
    requestId?: string;
  }) {
    const parsed = companyUpsertInputSchema.parse(params.input);
    const updated = await getCompanyRepo().update(
      params.companyId,
      parsed,
      params.actorId,
    );
    logger.info("Updated company", {
      module: "companies",
      action: "updateCompany",
      requestId: params.requestId,
      actorId: params.actorId,
      companyId: params.companyId,
    });
    return updated;
  },

  async deleteCompany(params: {
    companyId: string;
    actorId: string;
    requestId?: string;
  }) {
    const deleted = await getCompanyRepo().delete(params.companyId, params.actorId);
    logger.info("Deleted company", {
      module: "companies",
      action: "deleteCompany",
      requestId: params.requestId,
      actorId: params.actorId,
      companyId: params.companyId,
      meta: { deleted },
    });
    return deleted;
  },

  async setMemberPermissions(params: {
    targetCustomerId: string;
    companyId: string;
    permissions: MembershipPermissionsInput;
    actorId: string;
    requestId?: string;
  }) {
    const parsed = membershipPermissionsInputSchema.parse(params.permissions);
    const membership = await getCompanyRepo().upsertMembership(
      params.targetCustomerId,
      params.companyId,
      parsed,
      params.actorId,
    );
    logger.info("Updated company membership permissions", {
      module: "companies",
      action: "setMemberPermissions",
      requestId: params.requestId,
      actorId: params.actorId,
      companyId: params.companyId,
      meta: { targetCustomerId: params.targetCustomerId },
    });
    return membership;
  },
};
