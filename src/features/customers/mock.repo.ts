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

  async listSubUsers(parentCustomerId) {
    return customersStore.filter(
      (c) => c.parent_customer_id === parentCustomerId && c.deleted_at === null,
    );
  },

  async createSubUser(parentCustomerId, input) {
    const normalizedEmail = input.email.trim().toLowerCase();
    if (customersStore.some((c) => c.email.toLowerCase() === normalizedEmail)) {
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
      status: 1,
      last_login_at: null,
      session_revoked_at: null,
      deleted_at: null,
      created_at: now,
      updated_at: now,
    };
    customersStore.push(created);
    return created;
  },

  async updateProfile(customerId, input) {
    const idx = customersStore.findIndex((c) => c.id === customerId);
    if (idx === -1) return null;
    const prev = customersStore[idx]!;
    const updated: CustomerProfileEntity = {
      ...prev,
      full_name: input.fullName,
      phone_number: input.phoneNumber ?? prev.phone_number,
      address: input.address ?? prev.address,
      company_name: input.companyName ?? prev.company_name,
      company_field: input.companyField ?? prev.company_field,
      updated_at: new Date().toISOString(),
    };
    customersStore[idx] = updated;
    return updated;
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
};
