import type {
  CustomerOtpEntity,
  CustomerProfileEntity,
  OtpPurpose,
  ProfileUpdateInput,
  SubUserCreateInput,
} from "./schema";

export interface CustomerRepository {
  findById(customerId: string): Promise<CustomerProfileEntity | null>;
  findByEmail(email: string): Promise<CustomerProfileEntity | null>;
  listSubUsers(parentCustomerId: string): Promise<CustomerProfileEntity[]>;
  createSubUser(
    parentCustomerId: string,
    input: SubUserCreateInput,
    actorId?: string | null,
  ): Promise<CustomerProfileEntity>;
  updateProfile(
    customerId: string,
    input: ProfileUpdateInput,
    actorId?: string | null,
  ): Promise<CustomerProfileEntity | null>;
  markEmailVerified(customerId: string): Promise<CustomerProfileEntity | null>;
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
