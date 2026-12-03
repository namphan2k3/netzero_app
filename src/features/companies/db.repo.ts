import "server-only";
import { z } from "zod";
import { createSupabaseActorClient, getSupabaseClient } from "@/lib/supabase";
import { ensureUuid, translatePgError } from "@/lib/types";
import type { CompanyRepository } from "./repository";
import { companyMembershipSchema, companySchema } from "./schema";

export const dbCompanyRepo: CompanyRepository = {
  async findById(companyId) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("companies")
      .select("*")
      .eq("id", companyId)
      .maybeSingle();
    if (error) throw new Error(translatePgError(error));
    return data ? companySchema.parse(data) : null;
  },

  async listAll() {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("companies")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) throw new Error(translatePgError(error));
    return z.array(companySchema).parse(data ?? []);
  },

  async listAllMemberships() {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("company_memberships")
      .select("*")
      .order("created_at", { ascending: true });
    if (error) throw new Error(translatePgError(error));
    return z.array(companyMembershipSchema).parse(data ?? []);
  },

  async listByCustomer(customerId) {
    const supabase = getSupabaseClient();
    const { data: memberships, error: mErr } = await supabase
      .from("company_memberships")
      .select("*")
      .eq("customer_id", customerId)
      .order("created_at", { ascending: true });
    if (mErr) throw new Error(translatePgError(mErr));

    const parsedMemberships = z.array(companyMembershipSchema).parse(memberships ?? []);
    if (!parsedMemberships.length) return [];

    const companyIds = parsedMemberships.map((m) => m.company_id);
    const { data: companies, error: cErr } = await supabase
      .from("companies")
      .select("*")
      .in("id", companyIds);
    if (cErr) throw new Error(translatePgError(cErr));

    const byId = new Map(
      z.array(companySchema).parse(companies ?? []).map((c) => [c.id, c]),
    );
    return parsedMemberships
      .map((membership) => {
        const company = byId.get(membership.company_id);
        return company ? { company, membership } : null;
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  },

  async getMembership(customerId, companyId) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("company_memberships")
      .select("*")
      .eq("customer_id", customerId)
      .eq("company_id", companyId)
      .maybeSingle();
    if (error) throw new Error(translatePgError(error));
    return data ? companyMembershipSchema.parse(data) : null;
  },

  async countByCustomer(customerId) {
    const supabase = getSupabaseClient();
    const { count, error } = await supabase
      .from("company_memberships")
      .select("id", { count: "exact", head: true })
      .eq("customer_id", customerId);
    if (error) throw new Error(translatePgError(error));
    return count ?? 0;
  },

  async createWithMembership(customerId, input, permissions, actorId) {
    const supabase = createSupabaseActorClient(actorId ?? customerId);
    const companyId = ensureUuid();
    const { data: companyData, error: cErr } = await supabase
      .from("companies")
      .insert({
        id: companyId,
        name: input.name,
        business_field: input.businessField ?? null,
        address: input.address ?? null,
        detail: input.detail ?? null,
        email: input.email ?? null,
        phone_number: input.phoneNumber ?? null,
        fax: input.fax ?? null,
        logo_url: input.logoUrl ?? null,
        status: 1,
      })
      .select("*")
      .single();
    if (cErr) throw new Error(translatePgError(cErr));

    const { data: memData, error: mErr } = await supabase
      .from("company_memberships")
      .insert({
        id: ensureUuid(),
        customer_id: customerId,
        company_id: companyId,
        can_view: permissions.canView,
        can_add: permissions.canAdd,
        can_edit: permissions.canEdit,
        can_delete: permissions.canDelete,
        can_export: permissions.canExport,
      })
      .select("*")
      .single();
    if (mErr) throw new Error(translatePgError(mErr));

    return {
      company: companySchema.parse(companyData),
      membership: companyMembershipSchema.parse(memData),
    };
  },

  async update(companyId, input, actorId) {
    const supabase = createSupabaseActorClient(actorId ?? null);
    const { data, error } = await supabase
      .from("companies")
      .update({
        name: input.name,
        business_field: input.businessField ?? null,
        address: input.address ?? null,
        detail: input.detail ?? null,
        email: input.email ?? null,
        phone_number: input.phoneNumber ?? null,
        fax: input.fax ?? null,
        logo_url: input.logoUrl ?? null,
      })
      .eq("id", companyId)
      .select("*")
      .maybeSingle();
    if (error) throw new Error(translatePgError(error));
    return data ? companySchema.parse(data) : null;
  },

  async delete(companyId, actorId) {
    const supabase = createSupabaseActorClient(actorId ?? null);
    const { error } = await supabase.from("companies").delete().eq("id", companyId);
    if (error) throw new Error(translatePgError(error));
    return true;
  },

  async upsertMembership(customerId, companyId, permissions, actorId) {
    const supabase = createSupabaseActorClient(actorId ?? null);
    const { data, error } = await supabase
      .from("company_memberships")
      .upsert(
        {
          customer_id: customerId,
          company_id: companyId,
          can_view: permissions.canView,
          can_add: permissions.canAdd,
          can_edit: permissions.canEdit,
          can_delete: permissions.canDelete,
          can_export: permissions.canExport,
        },
        { onConflict: "customer_id,company_id" },
      )
      .select("*")
      .single();
    if (error) throw new Error(translatePgError(error));
    return companyMembershipSchema.parse(data);
  },
};
