import "server-only";
import { cookies } from "next/headers";
import type { CompanyPermissionAction } from "@/features/companies/schema";
import {
  companiesService,
  hasMembershipPermission,
} from "@/features/companies/service";
import type { CustomerProfileEntity } from "@/features/customers/schema";
import { customersService } from "@/features/customers/service";
import {
  CUSTOMER_SESSION_COOKIE,
  isSessionRevoked,
  verifySessionToken,
} from "./session-token";

export class AuthGuardError extends Error {
  readonly status: 401 | 403;
  readonly code: string;

  constructor(status: 401 | 403, code: string, message: string) {
    super(message);
    this.name = "AuthGuardError";
    this.status = status;
    this.code = code;
  }
}

export interface AuthenticatedCustomer {
  customer: CustomerProfileEntity;
  sessionIssuedAt: number;
}

/**
 * Xác thực phiên khách hàng SaaS từ cookie `nz_customer_session` (hoặc token truyền trực tiếp khi test),
 * đồng thời kiểm tra tài khoản còn hoạt động và chưa bị thu hồi phiên (`session_revoked_at`).
 */
export async function requireCustomerSession(
  tokenOverride?: string | null,
): Promise<AuthenticatedCustomer> {
  const token =
    tokenOverride !== undefined
      ? tokenOverride
      : cookies().get(CUSTOMER_SESSION_COOKIE)?.value;

  const payload = await verifySessionToken("customer", token);
  if (!payload) {
    throw new AuthGuardError(
      401,
      "UNAUTHENTICATED",
      "Vui lòng đăng nhập để sử dụng chức năng này.",
    );
  }

  const customer = await customersService.getById(payload.sub);
  if (!customer || customer.status !== 1 || customer.deleted_at !== null) {
    throw new AuthGuardError(
      401,
      "ACCOUNT_INACTIVE",
      "Tài khoản không tồn tại hoặc đang bị tạm khóa.",
    );
  }

  if (isSessionRevoked(payload.iat, customer.session_revoked_at)) {
    throw new AuthGuardError(
      401,
      "SESSION_REVOKED",
      "Phiên đăng nhập đã hết hiệu lực. Vui lòng đăng nhập lại.",
    );
  }

  return { customer, sessionIssuedAt: payload.iat };
}

/**
 * Kiểm tra quyền multi-tenant trên công ty ứng với 5 cờ thực tế (`view`, `add`, `edit`, `delete`, `export`).
 */
export async function assertCompanyPermission(
  customerId: string,
  companyId: string,
  action: CompanyPermissionAction,
): Promise<void> {
  const membership = await companiesService.getMembership(customerId, companyId);
  if (!hasMembershipPermission(membership, action)) {
    throw new AuthGuardError(
      403,
      "FORBIDDEN_COMPANY_ACTION",
      `Bạn không có quyền "${action}" đối với công ty/cơ sở này.`,
    );
  }
}

/**
 * Chỉ tài khoản cha (`parent_customer_id === null`) mới được quản lý tài khoản con & cấp quyền.
 */
export function assertParentCustomer(customer: CustomerProfileEntity): void {
  if (customer.parent_customer_id !== null) {
    throw new AuthGuardError(
      403,
      "FORBIDDEN_SUB_USER",
      "Chỉ tài khoản chính (quản trị doanh nghiệp) mới có quyền quản lý người dùng con.",
    );
  }
}

/**
 * Kiểm tra hạn mức số lượng công ty (`company_quota`) trước khi tạo công ty mới.
 */
export async function assertWithinCompanyQuota(
  customer: CustomerProfileEntity,
): Promise<void> {
  const currentCount = await companiesService.countForCustomer(customer.id);
  if (currentCount >= customer.company_quota) {
    throw new AuthGuardError(
      403,
      "COMPANY_QUOTA_EXCEEDED",
      `Tài khoản đã đạt hạn mức tối đa ${customer.company_quota} công ty/cơ sở.`,
    );
  }
}
