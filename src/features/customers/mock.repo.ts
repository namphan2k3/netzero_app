import "server-only";
import { z } from "zod";
import { ensureUuid } from "@/lib/types";
import customersRaw from "@/mocks/data/customer_profiles.json";
import type { CustomerRepository } from "./repository";
import {
  customerProfileSchema,
  type CustomerOtpEntity,
  type CustomerProfileEntity,
} from "./schema";

const customersStore: CustomerProfileEntity[] = z
  .array(customerProfileSchema)
  .parse(customersRaw);
const otpsStore: CustomerOtpEntity[] = [];

export const mockCustomerRepo: CustomerRepository = {
  async findById(customerId) {
    return (
      customersStore.find((c) => c.id === customerId && c.deleted_at === null) ??
      null
    );
  },

  async findByEmail(email) {
    const normalized = email.trim().toLowerCase();
    return (
      customersStore.find(
        (c) => c.email.toLowerCase() === normalized && c.deleted_at === null,
      ) ?? null
    );
  },

  async findByIdentifier(identifier) {
    const normalized = identifier.trim().toLowerCase();
    return (
      customersStore.find(
        (c) =>
          c.deleted_at === null &&
          (c.email.toLowerCase() === normalized ||
            (c.username?.toLowerCase() ?? "") === normalized ||
            (c.phone_number?.trim() ?? "") === identifier.trim()),
      ) ?? null
    );
  },

  async listAll() {
    return customersStore
      .filter((c) => c.deleted_at === null)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  async listSubUsers(parentCustomerId) {
    return customersStore.filter(
      (c) => c.parent_customer_id === parentCustomerId && c.deleted_at === null,
    );
  },

  async registerCustomer(input) {
    const normalizedEmail = input.email.trim().toLowerCase();
    if (
      customersStore.some(
        (c) => c.email.toLowerCase() === normalizedEmail && c.deleted_at === null,
      )
    ) {
      throw new Error("Email này đã được sử dụng trong hệ thống.");
    }
    const now = new Date().toISOString();
    const created: CustomerProfileEntity = {
      id: ensureUuid(),
      legacy_id: null,
      parent_customer_id: null,
      username: normalizedEmail.split("@")[0] ?? normalizedEmail,
      full_name: input.fullName,
      last_name: null,
      email: normalizedEmail,
      phone_number: input.phoneNumber,
      address: null,
      gender: null,
      birth_date: null,
      avatar_url: null,
      company_name: input.companyName ?? null,
      company_field: null,
      company_quota: 1,
      role: 1,
      oauth_provider: null,
      oauth_provider_id: null,
      google_id: null,
      facebook_id: null,
      email_verified: false,
      status: 0,
      last_login_at: null,
      session_revoked_at: null,
      deleted_at: null,
      created_at: now,
      updated_at: now,
    };
    customersStore.push(created);
    return created;
  },

  async createSubUser(parentCustomerId, input) {
    const normalizedEmail = input.email.trim().toLowerCase();
    if (
      customersStore.some(
        (c) => c.email.toLowerCase() === normalizedEmail && c.deleted_at === null,
      )
    ) {
      throw new Error("Email này đã được sử dụng trong hệ thống.");
    }
    const now = new Date().toISOString();
    const created: CustomerProfileEntity = {
      id: ensureUuid(),
      legacy_id: null,
      parent_customer_id: parentCustomerId,
      username: normalizedEmail.split("@")[0] ?? normalizedEmail,
      full_name: input.fullName,
      last_name: null,
      email: normalizedEmail,
      phone_number: input.phoneNumber ?? null,
      address: input.address ?? null,
      gender: null,
      birth_date: null,
      avatar_url: null,
      company_name: null,
      company_field: null,
      company_quota: 0,
      role: 2,
      oauth_provider: null,
      oauth_provider_id: null,
      google_id: null,
      facebook_id: null,
      email_verified: true,
      status: input.status ?? 1,
      last_login_at: null,
      session_revoked_at: null,
      deleted_at: null,
      created_at: now,
      updated_at: now,
    };
    customersStore.push(created);
    return created;
  },

  async updateSubUser(subUserId, parentCustomerId, input) {
    const idx = customersStore.findIndex(
      (c) =>
        c.id === subUserId &&
        c.parent_customer_id === parentCustomerId &&
        c.deleted_at === null,
    );
    if (idx === -1) return null;
    const prev = customersStore[idx]!;
    const updated: CustomerProfileEntity = {
      ...prev,
      full_name: input.fullName,
      email: input.email ? input.email.trim().toLowerCase() : prev.email,
      phone_number: input.phoneNumber ?? prev.phone_number,
      address: input.address ?? prev.address,
      status: input.status,
      updated_at: new Date().toISOString(),
    };
    customersStore[idx] = updated;
    return updated;
  },

  async softDeleteSubUser(subUserId, parentCustomerId) {
    const idx = customersStore.findIndex(
      (c) =>
        c.id === subUserId &&
        c.parent_customer_id === parentCustomerId &&
        c.deleted_at === null,
    );
    if (idx === -1) return false;
    const now = new Date().toISOString();
    customersStore[idx] = {
      ...customersStore[idx]!,
      status: 0,
      deleted_at: now,
      updated_at: now,
    };
    return true;
  },

  async updateProfile(customerId, input) {
    const idx = customersStore.findIndex((c) => c.id === customerId);
    if (idx === -1) return null;
    const prev = customersStore[idx]!;
    const updated: CustomerProfileEntity = {
      ...prev,
      full_name: input.fullName,
      phone_number:
        input.phoneNumber !== undefined ? input.phoneNumber : prev.phone_number,
      address: input.address !== undefined ? input.address : prev.address,
      company_name:
        input.companyName !== undefined ? input.companyName : prev.company_name,
      company_field:
        input.companyField !== undefined
          ? input.companyField
          : prev.company_field,
      avatar_url:
        input.avatarUrl !== undefined ? input.avatarUrl : prev.avatar_url,
      updated_at: new Date().toISOString(),
    };
    customersStore[idx] = updated;
    return updated;
  },

  async adminCreateCustomer(input) {
    const email = input.email.trim().toLowerCase();
    const dup = customersStore.some(
      (c) => c.deleted_at === null && c.email.toLowerCase() === email,
    );
    if (dup) {
      throw new Error("Email khách hàng này đã tồn tại trên hệ thống.");
    }
    const now = new Date().toISOString();
    const created: CustomerProfileEntity = {
      id: ensureUuid(),
      legacy_id: null,
      parent_customer_id: null,
      username: input.username?.trim() || email.split("@")[0] || null,
      full_name: input.fullName,
      last_name: null,
      email,
      phone_number: input.phoneNumber ?? null,
      address: input.address ?? null,
      gender: null,
      birth_date: null,
      avatar_url: null,
      company_name: input.companyName ?? null,
      company_field: input.companyField ?? null,
      company_quota: input.companyQuota ?? 1,
      can_create_accounts: input.canCreateAccounts ?? true,
      role: 0,
      oauth_provider: null,
      oauth_provider_id: null,
      google_id: null,
      facebook_id: null,
      email_verified: input.status === 1,
      status: input.status ?? 1,
      last_login_at: null,
      session_revoked_at: null,
      deleted_at: null,
      created_at: now,
      updated_at: now,
    };
    customersStore.unshift(created);
    return created;
  },

  async adminUpdateCustomer(customerId, input) {
    const idx = customersStore.findIndex(
      (c) => c.id === customerId && c.deleted_at === null,
    );
    if (idx === -1) return null;
    const prev = customersStore[idx]!;
    const updated: CustomerProfileEntity = {
      ...prev,
      full_name: input.fullName,
      username: input.username !== undefined ? input.username : prev.username,
      email: input.email ? input.email.trim().toLowerCase() : prev.email,
      phone_number:
        input.phoneNumber !== undefined ? input.phoneNumber : prev.phone_number,
      address: input.address !== undefined ? input.address : prev.address,
      company_name:
        input.companyName !== undefined ? input.companyName : prev.company_name,
      company_field:
        input.companyField !== undefined
          ? input.companyField
          : prev.company_field,
      company_quota: input.companyQuota ?? prev.company_quota,
      can_create_accounts:
        input.canCreateAccounts !== undefined
          ? input.canCreateAccounts
          : prev.can_create_accounts,
      status: input.status ?? prev.status,
      email_verified: input.status === 1 ? true : prev.email_verified,
      updated_at: new Date().toISOString(),
    };
    customersStore[idx] = updated;
    return updated;
  },

  async adminUpdateStatus(customerId, status) {
    const idx = customersStore.findIndex(
      (c) => c.id === customerId && c.deleted_at === null,
    );
    if (idx === -1) return null;
    const prev = customersStore[idx]!;
    const updated: CustomerProfileEntity = {
      ...prev,
      status,
      email_verified: status === 1 ? true : prev.email_verified,
      updated_at: new Date().toISOString(),
    };
    customersStore[idx] = updated;
    return updated;
  },

  async adminSoftDeleteCustomer(customerId) {
    const idx = customersStore.findIndex(
      (c) => c.id === customerId && c.deleted_at === null,
    );
    if (idx === -1) return false;
    const now = new Date().toISOString();
    customersStore[idx] = {
      ...customersStore[idx]!,
      status: 0,
      deleted_at: now,
      updated_at: now,
    };
    return true;
  },

  async markEmailVerified(customerId) {
    const idx = customersStore.findIndex((c) => c.id === customerId);
    if (idx === -1) return null;
    const updated: CustomerProfileEntity = {
      ...customersStore[idx]!,
      email_verified: true,
      status: 1,
      updated_at: new Date().toISOString(),
    };
    customersStore[idx] = updated;
    return updated;
  },

  async touchLastLogin(customerId) {
    const idx = customersStore.findIndex((c) => c.id === customerId);
    if (idx !== -1) {
      const now = new Date().toISOString();
      customersStore[idx] = {
        ...customersStore[idx]!,
        last_login_at: now,
      };
    }
  },

  async revokeSessions(customerId) {
    const revokedAt = new Date().toISOString();
    const idx = customersStore.findIndex((c) => c.id === customerId);
    if (idx !== -1) {
      customersStore[idx] = {
        ...customersStore[idx]!,
        session_revoked_at: revokedAt,
        updated_at: revokedAt,
      };
    }
    return revokedAt;
  },

  async createOtp(params) {
    const created: CustomerOtpEntity = {
      id: ensureUuid(),
      customer_id: params.customerId,
      email: params.email.trim().toLowerCase(),
      code_hash: params.codeHash,
      purpose: params.purpose,
      expires_at: params.expiresAt,
      consumed_at: null,
      attempts: 0,
      created_at: new Date().toISOString(),
    };
    otpsStore.push(created);
    return created;
  },

  async findLatestActiveOtp(email, purpose) {
    const normalized = email.trim().toLowerCase();
    const matching = otpsStore
      .filter(
        (o) =>
          o.email === normalized &&
          o.purpose === purpose &&
          o.consumed_at === null,
      )
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
    return matching[0] ?? null;
  },

  async incrementOtpAttempts(otpId) {
    const idx = otpsStore.findIndex((o) => o.id === otpId);
    if (idx === -1) return 0;
    const next = otpsStore[idx]!.attempts + 1;
    otpsStore[idx] = { ...otpsStore[idx]!, attempts: next };
    return next;
  },

  async consumeOtp(otpId) {
    const idx = otpsStore.findIndex((o) => o.id === otpId);
    if (idx !== -1) {
      otpsStore[idx] = {
        ...otpsStore[idx]!,
        consumed_at: new Date().toISOString(),
      };
    }
  },

  async findByOAuthProvider(provider, providerId) {
    return (
      customersStore.find(
        (c) =>
          c.deleted_at === null &&
          ((c.oauth_provider === provider && c.oauth_provider_id === providerId) ||
            (provider === "google" && c.google_id === providerId) ||
            (provider === "facebook" && c.facebook_id === providerId)),
      ) ?? null
    );
  },

  async linkOAuthAccount(customerId, params) {
    const idx = customersStore.findIndex(
      (c) => c.id === customerId && c.deleted_at === null,
    );
    if (idx === -1) return null;
    const prev = customersStore[idx]!;
    const updated: CustomerProfileEntity = {
      ...prev,
      oauth_provider: params.provider,
      oauth_provider_id: params.providerId,
      google_id: params.provider === "google" ? params.providerId : prev.google_id,
      facebook_id:
        params.provider === "facebook" ? params.providerId : prev.facebook_id,
      avatar_url: params.avatarUrl ?? prev.avatar_url,
      email_verified: params.markEmailVerified ? true : prev.email_verified,
      updated_at: new Date().toISOString(),
    };
    customersStore[idx] = updated;
    return updated;
  },

  async createOAuthCustomer(params) {
    const email = params.email.trim().toLowerCase();
    const baseUser = (params.fullName || email.split("@")[0] || "user")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "user";
    let username = baseUser;
    let i = 1;
    while (customersStore.some((c) => c.username === username)) {
      username = `${baseUser}${i++}`;
    }
    const now = new Date().toISOString();
    const created: CustomerProfileEntity = {
      id: ensureUuid(),
      legacy_id: null,
      parent_customer_id: null,
      username,
      full_name: params.fullName,
      last_name: null,
      email,
      phone_number: null,
      address: null,
      gender: null,
      birth_date: null,
      avatar_url: params.avatarUrl ?? null,
      company_name: null,
      company_field: null,
      company_quota: 1,
      can_create_accounts: false,
      role: 1,
      oauth_provider: params.provider,
      oauth_provider_id: params.providerId,
      google_id: params.provider === "google" ? params.providerId : null,
      facebook_id: params.provider === "facebook" ? params.providerId : null,
      email_verified: true,
      status: params.status,
      last_login_at: null,
      session_revoked_at: null,
      deleted_at: null,
      created_at: now,
      updated_at: now,
    };
    customersStore.push(created);
    return created;
  },
};
