import "server-only";
import { z } from "zod";
import { createSupabaseActorClient, getSupabaseClient } from "@/lib/supabase";
import { ensureUuid, translatePgError } from "@/lib/types";
import type { AdminUserRepository } from "./repository";
import { adminProfileSchema } from "./schema";

export const dbAdminUserRepo: AdminUserRepository = {
  async findById(adminId) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("admin_profiles")
      .select("*")
      .eq("id", adminId)
      .is("deleted_at", null)
      .maybeSingle();
    if (error) throw new Error(translatePgError(error));
    return data ? adminProfileSchema.parse(data) : null;
  },

  async findByIdentifier(identifier) {
    const cleaned = identifier.trim();
    const supabase = getSupabaseClient();
    const query =
      cleaned.toLowerCase() === "admin"
        ? supabase
            .from("admin_profiles")
            .select("*")
            .or("username.ilike.admin,legacy_id.eq.1")
            .is("deleted_at", null)
            .limit(1)
            .maybeSingle()
        : supabase
            .from("admin_profiles")
            .select("*")
            .or(`username.ilike.${cleaned},email.ilike.${cleaned}`)
            .is("deleted_at", null)
            .limit(1)
            .maybeSingle();
    const { data, error } = await query;
    if (error) throw new Error(translatePgError(error));
    return data ? adminProfileSchema.parse(data) : null;
  },

  async listAll() {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("admin_profiles")
      .select("*")
      .is("deleted_at", null)
      .order("created_at", { ascending: true });
    if (error) throw new Error(translatePgError(error));
    const roleRank: Record<string, number> = { admin: 1, staff: 2, user: 3 };
    return z
      .array(adminProfileSchema)
      .parse(data ?? [])
      .sort(
        (a, b) =>
          (roleRank[a.role] ?? 9) - (roleRank[b.role] ?? 9) ||
          a.created_at.localeCompare(b.created_at),
      );
  },

  async create(input, actorId) {
    const supabase = createSupabaseActorClient(actorId ?? null);
    const { data, error } = await supabase
      .from("admin_profiles")
      .insert({
        id: ensureUuid(),
        username: input.username.trim(),
        full_name: input.fullName.trim(),
        email: input.email.trim().toLowerCase(),
        phone_number: input.phoneNumber?.trim() || null,
        intro: input.intro ?? null,
        role: input.role,
        status: input.status ?? 1,
      })
      .select("*")
      .single();
    if (error) throw new Error(translatePgError(error));
    return adminProfileSchema.parse(data);
  },

  async update(adminId, input, actorId) {
    const supabase = createSupabaseActorClient(actorId ?? null);
    const prev = await this.findById(adminId);
    if (!prev) return null;
    const roleOrStatusChanged =
      prev.role !== input.role || prev.status !== input.status;
    const now = new Date().toISOString();
    const { data, error } = await supabase
      .from("admin_profiles")
      .update({
        ...(input.username ? { username: input.username.trim() } : {}),
        full_name: input.fullName.trim(),
        ...(input.email ? { email: input.email.trim().toLowerCase() } : {}),
        phone_number: input.phoneNumber?.trim() || null,
        ...(input.intro !== undefined ? { intro: input.intro } : {}),
        role: input.role,
        status: input.status,
        ...(roleOrStatusChanged ? { session_revoked_at: now } : {}),
      })
      .eq("id", adminId)
      .is("deleted_at", null)
      .select("*")
      .maybeSingle();
    if (error) throw new Error(translatePgError(error));
    return data ? adminProfileSchema.parse(data) : null;
  },

  async updateProfile(adminId, input, actorId) {
    const supabase = createSupabaseActorClient(actorId ?? adminId);
    const { data, error } = await supabase
      .from("admin_profiles")
      .update({
        full_name: input.fullName.trim(),
        phone_number: input.phoneNumber?.trim() || null,
        intro: input.intro ?? null,
      })
      .eq("id", adminId)
      .is("deleted_at", null)
      .select("*")
      .maybeSingle();
    if (error) throw new Error(translatePgError(error));
    return data ? adminProfileSchema.parse(data) : null;
  },

  async softDelete(adminId, actorId) {
    const supabase = createSupabaseActorClient(actorId ?? null);
    const now = new Date().toISOString();
    const { data, error } = await supabase
      .from("admin_profiles")
      .update({ deleted_at: now, session_revoked_at: now })
      .eq("id", adminId)
      .is("deleted_at", null)
      .select("id")
      .maybeSingle();
    if (error) throw new Error(translatePgError(error));
    return Boolean(data);
  },

  async revokeSessions(adminId) {
    const supabase = getSupabaseClient();
    const now = new Date().toISOString();
    const { error } = await supabase
      .from("admin_profiles")
      .update({ session_revoked_at: now })
      .eq("id", adminId);
    if (error) throw new Error(translatePgError(error));
    return now;
  },
};
