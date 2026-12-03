import type {
  AdminCreateInput,
  AdminProfileEntity,
  AdminProfileUpdateInput,
  AdminUpdateInput,
} from "./schema";

export interface AdminUserRepository {
  findById(adminId: string): Promise<AdminProfileEntity | null>;
  findByIdentifier(identifier: string): Promise<AdminProfileEntity | null>;
  listAll(): Promise<AdminProfileEntity[]>;
  create(
    input: AdminCreateInput,
    actorId?: string | null,
  ): Promise<AdminProfileEntity>;
  update(
    adminId: string,
    input: AdminUpdateInput,
    actorId?: string | null,
  ): Promise<AdminProfileEntity | null>;
  updateProfile(
    adminId: string,
    input: AdminProfileUpdateInput,
    actorId?: string | null,
  ): Promise<AdminProfileEntity | null>;
  softDelete(adminId: string, actorId?: string | null): Promise<boolean>;
  revokeSessions(adminId: string): Promise<string>;
}
