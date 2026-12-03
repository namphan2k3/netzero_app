import "server-only";
import { cookies } from "next/headers";
import type { AdminProfileEntity } from "@/features/admin-users/schema";
import { adminUsersService } from "@/features/admin-users/service";
import type { CompanyPermissionAction } from "@/features/companies/schema";
import {
  companiesService,
  hasMembershipPermission,
} from "@/features/companies/service";
import type { CustomerProfileEntity } from "@/features/customers/schema";
import { customersService } from "@/features/customers/service";
import {
  ADMIN_SESSION_COOKIE,
  CUSTOMER_SESSION_COOKIE,
  isSessionRevoked,
  verifySessionToken,
  type SessionPayload,
} from "./session-token";

export class AuthGuardError extends Error {
  readonly status: 400 | 401 | 403;
  readonly code: string;

  constructor(status: 400 | 401 | 403, code: string, message: string) {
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

export interface AuthenticatedAdmin {
  adminId: string;
  email: string;
  role: "admin" | "staff" | "user";
  admin: AdminProfileEntity;
  session: SessionPayload;
}

/**
 * Xác thực phiên Quản trị viên từ cookie `nz_admin_session` (tách biệt hoàn toàn với `nz_customer_session`).
 * Kiểm tra tài khoản còn hoạt động, chưa bị thu hồi phiên (`session_revoked_at`) và khớp vai trò (`admin`, `staff`, `user`).
 */
export async function requireAdminSession(
  allowedRoles?: readonly ("admin" | "staff" | "user")[],
  tokenOverride?: string | null,
): Promise<AuthenticatedAdmin> {
  const token =
    tokenOverride !== undefined
      ? tokenOverride
      : cookies().get(ADMIN_SESSION_COOKIE)?.value;

  const payload = await verifySessionToken("admin", token);
  if (!payload) {
    throw new AuthGuardError(
      401,
      "ADMIN_UNAUTHENTICATED",
      "Vui lòng đăng nhập tài khoản quản trị để sử dụng chức năng này.",
    );
  }

  const admin = await adminUsersService.getById(payload.sub);
  if (!admin || admin.status !== 1 || admin.deleted_at !== null) {
    throw new AuthGuardError(
      401,
      "ADMIN_ACCOUNT_INACTIVE",
      "Tài khoản quản trị không tồn tại hoặc đang bị tạm khóa.",
    );
  }

  if (isSessionRevoked(payload.iat, admin.session_revoked_at)) {
    throw new AuthGuardError(
      401,
      "ADMIN_SESSION_REVOKED",
      "Phiên quản trị đã hết hiệu lực. Vui lòng đăng nhập lại.",
    );
  }

  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(admin.role)) {
    throw new AuthGuardError(
      403,
      "ADMIN_FORBIDDEN_ROLE",
      "Tài khoản quản trị của bạn không đủ quyền thực hiện thao tác này.",
    );
  }

  return {
    adminId: admin.id,
    email: admin.email,
    role: admin.role,
    admin,
    session: payload,
  };
}
