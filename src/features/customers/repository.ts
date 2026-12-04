import type {
  AdminCustomerCreateInput,
  AdminCustomerUpdateInput,
  CustomerOtpEntity,
  CustomerProfileEntity,
  OtpPurpose,
  ProfileUpdateInput,
  RegisterCustomerInput,
  SubUserCreateInput,
  SubUserUpdateInput,
} from "./schema";

export interface CustomerRepository {
  findById(customerId: string): Promise<CustomerProfileEntity | null>;
  findByEmail(email: string): Promise<CustomerProfileEntity | null>;
  findByIdentifier(identifier: string): Promise<CustomerProfileEntity | null>;
  findByOAuthProvider(
    provider: "google" | "facebook",
    providerId: string,
  ): Promise<CustomerProfileEntity | null>;
  linkOAuthAccount(
    customerId: string,
    params: {
      provider: "google" | "facebook";
      providerId: string;
      avatarUrl?: string | null;
      markEmailVerified?: boolean;
    },
  ): Promise<CustomerProfileEntity | null>;
  createOAuthCustomer(params: {
    provider: "google" | "facebook";
    providerId: string;
    email: string;
    fullName: string;
    avatarUrl?: string | null;
    status: 0 | 1;
  }): Promise<CustomerProfileEntity>;
  listAll(): Promise<CustomerProfileEntity[]>;
  listSubUsers(parentCustomerId: string): Promise<CustomerProfileEntity[]>;
  registerCustomer(
    input: RegisterCustomerInput,
  ): Promise<CustomerProfileEntity>;
  createSubUser(
    parentCustomerId: string,
    input: SubUserCreateInput,
    actorId?: string | null,
  ): Promise<CustomerProfileEntity>;
  updateSubUser(
    subUserId: string,
    parentCustomerId: string,
    input: SubUserUpdateInput,
    actorId?: string | null,
  ): Promise<CustomerProfileEntity | null>;
  softDeleteSubUser(
    subUserId: string,
    parentCustomerId: string,
    actorId?: string | null,
  ): Promise<boolean>;
  updateProfile(
    customerId: string,
    input: ProfileUpdateInput,
    actorId?: string | null,
  ): Promise<CustomerProfileEntity | null>;
  adminCreateCustomer(
    input: AdminCustomerCreateInput,
    actorId?: string | null,
  ): Promise<CustomerProfileEntity>;
  adminUpdateCustomer(
    customerId: string,
    input: AdminCustomerUpdateInput,
    actorId?: string | null,
  ): Promise<CustomerProfileEntity | null>;
  adminUpdateStatus(
    customerId: string,
    status: 0 | 1 | 2,
    actorId?: string | null,
  ): Promise<CustomerProfileEntity | null>;
  adminSoftDeleteCustomer(
    customerId: string,
    actorId?: string | null,
  ): Promise<boolean>;
  markEmailVerified(customerId: string): Promise<CustomerProfileEntity | null>;
  touchLastLogin(customerId: string): Promise<void>;
  revokeSessions(customerId: string): Promise<string>;
  createOtp(params: {
    customerId: string;
    email: string;
    codeHash: string;
    purpose: OtpPurpose;
    expiresAt: string;
  }): Promise<CustomerOtpEntity>;
  findLatestActiveOtp(
    email: string,
    purpose: OtpPurpose,
  ): Promise<CustomerOtpEntity | null>;
  incrementOtpAttempts(otpId: string): Promise<number>;
  consumeOtp(otpId: string): Promise<void>;
}
