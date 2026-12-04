import "server-only";
import { z } from "zod";
import { createSupabaseActorClient, getSupabaseClient } from "@/lib/supabase";
import { ensureUuid, translatePgError } from "@/lib/types";
import type { CustomerRepository } from "./repository";
import { customerOtpSchema, customerProfileSchema } from "./schema";

export const dbCustomerRepo: CustomerRepository = {
  async findById(customerId) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("customer_profiles")
      .select("*")
      .eq("id", customerId)
      .is("deleted_at", null)
      .maybeSingle();
    if (error) throw new Error(translatePgError(error));
    return data ? customerProfileSchema.parse(data) : null;
  },

  async findByEmail(email) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("customer_profiles")
      .select("*")
      .ilike("email", email.trim())
      .is("deleted_at", null)
      .maybeSingle();
    if (error) throw new Error(translatePgError(error));
    return data ? customerProfileSchema.parse(data) : null;
  },

  async findByIdentifier(identifier) {
    const cleaned = identifier.trim();
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("customer_profiles")
      .select("*")
      .or(
        `email.ilike.${cleaned},username.ilike.${cleaned},phone_number.eq.${cleaned}`,
      )
      .is("deleted_at", null)
      .limit(1)
      .maybeSingle();
    if (error) throw new Error(translatePgError(error));
    return data ? customerProfileSchema.parse(data) : null;
  },

  async listAll() {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("customer_profiles")
      .select("*")
      .is("deleted_at", null)
      .order("created_at", { ascending: false });
    if (error) throw new Error(translatePgError(error));
    return z.array(customerProfileSchema).parse(data ?? []);
  },

  async listSubUsers(parentCustomerId) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("customer_profiles")
      .select("*")
      .eq("parent_customer_id", parentCustomerId)
      .is("deleted_at", null)
      .order("created_at", { ascending: false });
    if (error) throw new Error(translatePgError(error));
    return z.array(customerProfileSchema).parse(data ?? []);
  },

  async registerCustomer(input) {
    const supabase = getSupabaseClient();
    const email = input.email.trim().toLowerCase();
    const { data, error } = await supabase
      .from("customer_profiles")
      .insert({
        id: ensureUuid(),
        parent_customer_id: null,
        username: email.split("@")[0] ?? email,
        full_name: input.fullName,
        email,
        phone_number: input.phoneNumber,
        company_name: input.companyName ?? null,
        company_quota: 1,
        role: 1,
        email_verified: false,
        status: 0,
      })
      .select("*")
      .single();
    if (error) throw new Error(translatePgError(error));
    return customerProfileSchema.parse(data);
  },

  async createSubUser(parentCustomerId, input, actorId) {
    const supabase = createSupabaseActorClient(actorId ?? parentCustomerId);
    const email = input.email.trim().toLowerCase();
    const { data, error } = await supabase
      .from("customer_profiles")
      .insert({
        id: ensureUuid(),
        parent_customer_id: parentCustomerId,
        username: email.split("@")[0] ?? email,
        full_name: input.fullName,
        email,
        phone_number: input.phoneNumber ?? null,
        address: input.address ?? null,
        company_quota: 0,
        role: 2,
        email_verified: true,
        status: input.status ?? 1,
      })
      .select("*")
      .single();
    if (error) throw new Error(translatePgError(error));
    return customerProfileSchema.parse(data);
  },

  async updateSubUser(subUserId, parentCustomerId, input, actorId) {
    const supabase = createSupabaseActorClient(actorId ?? parentCustomerId);
    const payload: Record<string, unknown> = {
      full_name: input.fullName,
      phone_number: input.phoneNumber ?? null,
      address: input.address ?? null,
      status: input.status,
    };
    if (input.email) {
      payload.email = input.email.trim().toLowerCase();
    }
    const { data, error } = await supabase
      .from("customer_profiles")
      .update(payload)
      .eq("id", subUserId)
      .eq("parent_customer_id", parentCustomerId)
      .is("deleted_at", null)
      .select("*")
      .maybeSingle();
    if (error) throw new Error(translatePgError(error));
    return data ? customerProfileSchema.parse(data) : null;
  },

  async softDeleteSubUser(subUserId, parentCustomerId, actorId) {
    const supabase = createSupabaseActorClient(actorId ?? parentCustomerId);
    const { data, error } = await supabase
      .from("customer_profiles")
      .update({ status: 0, deleted_at: new Date().toISOString() })
      .eq("id", subUserId)
      .eq("parent_customer_id", parentCustomerId)
      .is("deleted_at", null)
      .select("id")
      .maybeSingle();
    if (error) throw new Error(translatePgError(error));
    return Boolean(data);
  },

  async updateProfile(customerId, input, actorId) {
    const supabase = createSupabaseActorClient(actorId ?? customerId);
    const payload: Record<string, unknown> = {
      full_name: input.fullName,
      phone_number: input.phoneNumber ?? null,
      address: input.address ?? null,
      company_name: input.companyName ?? null,
      company_field: input.companyField ?? null,
    };
    if (input.avatarUrl !== undefined) {
      payload.avatar_url = input.avatarUrl;
    }
    const { data, error } = await supabase
      .from("customer_profiles")
      .update(payload)
      .eq("id", customerId)
      .select("*")
      .maybeSingle();
    if (error) throw new Error(translatePgError(error));
    return data ? customerProfileSchema.parse(data) : null;
  },

  async adminCreateCustomer(input, actorId) {
    const supabase = createSupabaseActorClient(actorId ?? null);
    const email = input.email.trim().toLowerCase();
    const { data, error } = await supabase
      .from("customer_profiles")
      .insert({
        id: ensureUuid(),
        parent_customer_id: null,
        username: input.username?.trim() || email.split("@")[0] || null,
        full_name: input.fullName,
        email,
        phone_number: input.phoneNumber ?? null,
        address: input.address ?? null,
        company_name: input.companyName ?? null,
        company_field: input.companyField ?? null,
        company_quota: input.companyQuota ?? 5,
        role: 0,
        email_verified: input.status === 1,
        status: input.status ?? 1,
      })
      .select("*")
      .single();
    if (error) throw new Error(translatePgError(error));
    return customerProfileSchema.parse(data);
  },

  async adminUpdateCustomer(customerId, input, actorId) {
    const supabase = createSupabaseActorClient(actorId ?? null);
    const payload: Record<string, unknown> = {
      full_name: input.fullName,
      username: input.username ?? null,
      phone_number: input.phoneNumber ?? null,
      address: input.address ?? null,
      company_name: input.companyName ?? null,
      company_field: input.companyField ?? null,
      company_quota: input.companyQuota,
      status: input.status,
      updated_at: new Date().toISOString(),
    };
    if (input.email) {
      payload.email = input.email.trim().toLowerCase();
    }
    if (input.canCreateAccounts !== undefined) {
      payload.can_create_accounts = input.canCreateAccounts;
    }
    if (input.status === 1) {
      payload.email_verified = true;
    }
    const { data, error } = await supabase
      .from("customer_profiles")
      .update(payload)
      .eq("id", customerId)
      .is("deleted_at", null)
      .select("*")
      .maybeSingle();
    if (error) throw new Error(translatePgError(error));
    return data ? customerProfileSchema.parse(data) : null;
  },

  async adminUpdateStatus(customerId, status, actorId) {
    const supabase = createSupabaseActorClient(actorId ?? null);
    const payload: Record<string, unknown> = {
      status,
      updated_at: new Date().toISOString(),
    };
    if (status === 1) {
      payload.email_verified = true;
    }
    const { data, error } = await supabase
      .from("customer_profiles")
      .update(payload)
      .eq("id", customerId)
      .is("deleted_at", null)
      .select("*")
      .maybeSingle();
    if (error) throw new Error(translatePgError(error));
    return data ? customerProfileSchema.parse(data) : null;
  },

  async adminSoftDeleteCustomer(customerId, actorId) {
    const supabase = createSupabaseActorClient(actorId ?? null);
    const now = new Date().toISOString();
    const { data, error } = await supabase
      .from("customer_profiles")
      .update({ status: 0, deleted_at: now, updated_at: now })
      .eq("id", customerId)
      .is("deleted_at", null)
      .select("id")
      .maybeSingle();
    if (error) throw new Error(translatePgError(error));
    return Boolean(data);
  },

  async markEmailVerified(customerId) {
    const supabase = createSupabaseActorClient(customerId);
    const { data, error } = await supabase
      .from("customer_profiles")
      .update({ email_verified: true, status: 1 })
      .eq("id", customerId)
      .select("*")
      .maybeSingle();
    if (error) throw new Error(translatePgError(error));
    return data ? customerProfileSchema.parse(data) : null;
  },

  async touchLastLogin(customerId) {
    const supabase = getSupabaseClient();
    await supabase
      .from("customer_profiles")
      .update({ last_login_at: new Date().toISOString() })
      .eq("id", customerId);
  },

  async revokeSessions(customerId) {
    const revokedAt = new Date().toISOString();
    const supabase = createSupabaseActorClient(customerId);
    const { error } = await supabase
      .from("customer_profiles")
      .update({ session_revoked_at: revokedAt })
      .eq("id", customerId);
    if (error) throw new Error(translatePgError(error));
    return revokedAt;
  },

  async createOtp(params) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("customer_otps")
      .insert({
        id: ensureUuid(),
        customer_id: params.customerId,
        email: params.email.trim().toLowerCase(),
        code_hash: params.codeHash,
        purpose: params.purpose,
        expires_at: params.expiresAt,
      })
      .select("*")
      .single();
    if (error) throw new Error(translatePgError(error));
    return customerOtpSchema.parse(data);
  },

  async findLatestActiveOtp(email, purpose) {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase
      .from("customer_otps")
      .select("*")
      .eq("email", email.trim().toLowerCase())
      .eq("purpose", purpose)
      .is("consumed_at", null)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error) throw new Error(translatePgError(error));
    return data ? customerOtpSchema.parse(data) : null;
  },

  async incrementOtpAttempts(otpId) {
    const supabase = getSupabaseClient();
    const { data: current } = await supabase
      .from("customer_otps")
      .select("attempts")
      .eq("id", otpId)
      .maybeSingle();
    const next = ((current as { attempts?: number } | null)?.attempts ?? 0) + 1;
    await supabase
      .from("customer_otps")
      .update({ attempts: next })
      .eq("id", otpId);
    return next;
  },

  async consumeOtp(otpId) {
    const supabase = getSupabaseClient();
    await supabase
      .from("customer_otps")
      .update({ consumed_at: new Date().toISOString() })
      .eq("id", otpId);
  },

  async findByOAuthProvider(provider, providerId) {
    const supabase = getSupabaseClient();
    const socialCol = provider === "google" ? "google_id" : "facebook_id";
    const { data, error } = await supabase
      .from("customer_profiles")
      .select("*")
      .or(
        `and(oauth_provider.eq.${provider},oauth_provider_id.eq.${providerId}),${socialCol}.eq.${providerId}`,
      )
      .is("deleted_at", null)
      .limit(1)
      .maybeSingle();
    if (error) throw new Error(translatePgError(error));
    return data ? customerProfileSchema.parse(data) : null;
  },

  async linkOAuthAccount(customerId, params) {
    const supabase = createSupabaseActorClient(customerId);
    const patch: Record<string, unknown> = {
      oauth_provider: params.provider,
      oauth_provider_id: params.providerId,
      [params.provider === "google" ? "google_id" : "facebook_id"]:
        params.providerId,
    };
    if (params.avatarUrl) patch.avatar_url = params.avatarUrl;
    if (params.markEmailVerified) patch.email_verified = true;
    const { data, error } = await supabase
      .from("customer_profiles")
      .update(patch)
      .eq("id", customerId)
      .is("deleted_at", null)
      .select("*")
      .maybeSingle();
    if (error) throw new Error(translatePgError(error));
    return data ? customerProfileSchema.parse(data) : null;
  },

  async createOAuthCustomer(params) {
    const supabase = getSupabaseClient();
    const email = params.email.trim().toLowerCase();
    const slug =
      (params.fullName || email.split("@")[0] || "user")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || "user";
    const username = `${slug}-${Date.now().toString(36).slice(-4)}`;
    const { data, error } = await supabase
      .from("customer_profiles")
      .insert({
        id: ensureUuid(),
        parent_customer_id: null,
        username,
        full_name: params.fullName,
        email,
        avatar_url: params.avatarUrl ?? null,
        company_quota: 1,
        role: 1,
        oauth_provider: params.provider,
        oauth_provider_id: params.providerId,
        google_id: params.provider === "google" ? params.providerId : null,
        facebook_id: params.provider === "facebook" ? params.providerId : null,
        email_verified: true,
        status: params.status,
      })
      .select("*")
      .single();
    if (error) throw new Error(translatePgError(error));
    return customerProfileSchema.parse(data);
  },
};
