import type {
  CompanyEntity,
  CompanyMembershipEntity,
  CompanyUpsertInput,
  CompanyWithMembership,
  MembershipPermissionsInput,
} from "./schema";

export interface CompanyRepository {
  findById(companyId: string): Promise<CompanyEntity | null>;
  listAll(): Promise<CompanyEntity[]>;
  listAllMemberships(): Promise<CompanyMembershipEntity[]>;
  listByCustomer(customerId: string): Promise<CompanyWithMembership[]>;
  getMembership(
    customerId: string,
    companyId: string,
  ): Promise<CompanyMembershipEntity | null>;
  countByCustomer(customerId: string): Promise<number>;
  createWithMembership(
    customerId: string,
    input: CompanyUpsertInput,
    permissions: MembershipPermissionsInput,
    actorId?: string | null,
  ): Promise<CompanyWithMembership>;
  update(
    companyId: string,
    input: CompanyUpsertInput,
    actorId?: string | null,
  ): Promise<CompanyEntity | null>;
  delete(companyId: string, actorId?: string | null): Promise<boolean>;
  upsertMembership(
    customerId: string,
    companyId: string,
    permissions: MembershipPermissionsInput,
    actorId?: string | null,
  ): Promise<CompanyMembershipEntity>;
}
