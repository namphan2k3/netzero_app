import "server-only";
import { z } from "zod";
import { ensureUuid } from "@/lib/types";
import adminProfilesRaw from "@/mocks/data/admin_profiles.json";
import type { AdminUserRepository } from "./repository";
import { adminProfileSchema, type AdminProfileEntity } from "./schema";

const adminsStore: AdminProfileEntity[] = z
  .array(adminProfileSchema)
  .parse(adminProfilesRaw);

export const mockAdminUserRepo: AdminUserRepository = {
  async findById(adminId) {
    return (
      adminsStore.find((a) => a.id === adminId && a.deleted_at === null) ?? null
    );
  },

  async findByIdentifier(identifier) {
    const norm = identifier.trim().toLowerCase();
    return (
      adminsStore.find(
        (a) =>
          a.deleted_at === null &&
          (a.username.toLowerCase() === norm ||
            a.email.toLowerCase() === norm ||
            (norm === "admin" && a.legacy_id === 1)),
      ) ?? null
    );
  },

  async listAll() {
    const roleRank: Record<string, number> = { admin: 1, staff: 2, user: 3 };
    return adminsStore
      .filter((a) => a.deleted_at === null)
      .sort(
        (a, b) =>
          (roleRank[a.role] ?? 9) - (roleRank[b.role] ?? 9) ||
          a.created_at.localeCompare(b.created_at),
      );
  },

  async create(input) {
    const normEmail = input.email.trim().toLowerCase();
    const normUser = input.username.trim().toLowerCase();
    if (
      adminsStore.some(
        (a) =>
          a.deleted_at === null &&
          (a.email.toLowerCase() === normEmail ||
            a.username.toLowerCase() === normUser),
      )
    ) {
      throw new Error("Tên đăng nhập hoặc email quản trị đã tồn tại.");
    }
    const now = new Date().toISOString();
    const created: AdminProfileEntity = {
      id: ensureUuid(),
      legacy_id: null,
      username: input.username.trim(),
      full_name: input.fullName.trim(),
      email: normEmail,
      phone_number: input.phoneNumber?.trim() || null,
      role: input.role,
      avatar_url: null,
      intro: input.intro ?? null,
      status: input.status ?? 1,
      session_revoked_at: null,
      deleted_at: null,
      created_at: now,
      updated_at: now,
    };
    adminsStore.push(created);
    return created;
  },

  async update(adminId, input) {
    const idx = adminsStore.findIndex(
      (a) => a.id === adminId && a.deleted_at === null,
    );
    if (idx === -1) return null;
    const prev = adminsStore[idx]!;
    const roleOrStatusChanged =
      prev.role !== input.role || prev.status !== input.status;
    const now = new Date().toISOString();
    const updated: AdminProfileEntity = {
      ...prev,
      username: input.username?.trim() || prev.username,
      full_name: input.fullName.trim(),
      email: input.email ? input.email.trim().toLowerCase() : prev.email,
      phone_number: input.phoneNumber?.trim() || null,
      intro: input.intro !== undefined ? input.intro : prev.intro,
      role: input.role,
      status: input.status,
      session_revoked_at: roleOrStatusChanged ? now : prev.session_revoked_at,
      updated_at: now,
    };
    adminsStore[idx] = updated;
    return updated;
  },

  async updateProfile(adminId, input) {
    const idx = adminsStore.findIndex(
      (a) => a.id === adminId && a.deleted_at === null,
    );
    if (idx === -1) return null;
    const prev = adminsStore[idx]!;
    const updated: AdminProfileEntity = {
      ...prev,
      full_name: input.fullName.trim(),
      phone_number: input.phoneNumber?.trim() || null,
      intro: input.intro ?? prev.intro,
      updated_at: new Date().toISOString(),
    };
    adminsStore[idx] = updated;
    return updated;
  },

  async softDelete(adminId) {
    const idx = adminsStore.findIndex(
      (a) => a.id === adminId && a.deleted_at === null,
    );
    if (idx === -1) return false;
    const now = new Date().toISOString();
    adminsStore[idx] = {
      ...adminsStore[idx]!,
      deleted_at: now,
      session_revoked_at: now,
      updated_at: now,
    };
    return true;
  },

  async revokeSessions(adminId) {
    const now = new Date().toISOString();
    const idx = adminsStore.findIndex((a) => a.id === adminId);
    if (idx !== -1) {
      adminsStore[idx] = {
        ...adminsStore[idx]!,
        session_revoked_at: now,
        updated_at: now,
      };
    }
    return now;
  },
};
