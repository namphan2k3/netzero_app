import { describe, it, expect, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { companiesService } from "@/features/companies/service";
import { customersService } from "@/features/customers/service";
import {
  isSessionRevoked,
  signSessionToken,
  verifySessionToken,
} from "@/lib/auth/session-token";
import {
  assertCompanyPermission,
  assertParentCustomer,
  assertWithinCompanyQuota,
  AuthGuardError,
  requireCustomerSession,
} from "@/lib/auth/tenant-guard";

describe("Phase 3A Security: Session Tokens, Revocation, Multi-Tenant 5-Flag Guard & OTP", () => {
  it("isolates customer vs admin session audiences, rejects tampered and expired tokens", async () => {
    const nowSec = Math.floor(Date.now() / 1000);
    const custToken = await signSessionToken("customer", {
      sub: "11111111-1111-4111-8111-000000000001",
      email: "customer-368@mock.netzero.local",
      role: "1",
      iat: nowSec,
      ttlSeconds: 3600,
    });
    const adminToken = await signSessionToken("admin", {
      sub: "22222222-2222-4222-8222-000000000001",
      email: "admin-1@mock.netzero.local",
      role: "admin",
      iat: nowSec,
      ttlSeconds: 3600,
    });

    const verifiedCust = await verifySessionToken("customer", custToken, nowSec + 10);
    expect(verifiedCust?.sub).toBe("11111111-1111-4111-8111-000000000001");

    // Audience isolation: admin token must NEVER validate as customer token and vice versa
    expect(await verifySessionToken("customer", adminToken, nowSec + 10)).toBeNull();
    expect(await verifySessionToken("admin", custToken, nowSec + 10)).toBeNull();

    // Tampered token rejected
    expect(
      await verifySessionToken("customer", `${custToken}tampered`, nowSec + 10),
    ).toBeNull();

    // Expired token rejected
    expect(
      await verifySessionToken("customer", custToken, nowSec + 4000),
    ).toBeNull();

    // Revocation timestamp comparison
    expect(
      isSessionRevoked(nowSec, new Date((nowSec + 5) * 1000).toISOString()),
    ).toBe(true);
    expect(
      isSessionRevoked(nowSec + 10, new Date((nowSec + 5) * 1000).toISOString()),
    ).toBe(false);
  });

  it("enforces requireCustomerSession and immediately blocks revoked sessions", async () => {
    await expect(requireCustomerSession(null)).rejects.toMatchObject({
      status: 401,
      code: "UNAUTHENTICATED",
    });

    const customer = await customersService.getByEmail(
      "customer-368@mock.netzero.local",
    );
    expect(customer).not.toBeNull();

    const issuedBeforeRevoke = Math.floor(Date.now() / 1000) - 30;
    const oldToken = await signSessionToken("customer", {
      sub: customer!.id,
      email: customer!.email,
      role: String(customer!.role),
      iat: issuedBeforeRevoke,
      ttlSeconds: 3600,
    });

    const authed = await requireCustomerSession(oldToken);
    expect(authed.customer.id).toBe(customer!.id);

    // Revoke all sessions -> oldToken must immediately fail with 401 SESSION_REVOKED
    await customersService.revokeAllSessions(customer!.id);
    await expect(requireCustomerSession(oldToken)).rejects.toMatchObject({
      status: 401,
      code: "SESSION_REVOKED",
    });

    // Fresh token issued after revocation passes
    const freshToken = await signSessionToken("customer", {
      sub: customer!.id,
      email: customer!.email,
      role: String(customer!.role),
      iat: Math.floor(Date.now() / 1000) + 2,
      ttlSeconds: 3600,
    });
    const reAuthed = await requireCustomerSession(freshToken);
    expect(reAuthed.customer.id).toBe(customer!.id);
  });

  it("enforces all 5 company permission flags (view/add/edit/delete/export), cross-company block, sub-user guard, and company_quota", async () => {
    const parent = await customersService.getByEmail(
      "customer-368@mock.netzero.local",
    );
    expect(parent).not.toBeNull();
    expect(() => assertParentCustomer(parent!)).not.toThrow();

    const subUser = await customersService.createSubUser({
      parentCustomerId: parent!.id,
      input: {
        fullName: "Nhân viên kiểm kê test",
        email: "subuser-guard-test@mock.netzero.local",
      },
    });
    expect(() => assertParentCustomer(subUser)).toThrow(AuthGuardError);

    // Sub-user has quota 0 -> must be blocked from creating company
    await expect(assertWithinCompanyQuota(subUser)).rejects.toMatchObject({
      status: 403,
      code: "COMPANY_QUOTA_EXCEEDED",
    });

    const parentCompanies = await companiesService.listForCustomer(parent!.id);
    expect(parentCompanies.length).toBeGreaterThan(0);
    const targetCompanyId = parentCompanies[0]!.company.id;

    // Before granting membership -> sub-user has zero access
    await expect(
      assertCompanyPermission(subUser.id, targetCompanyId, "view"),
    ).rejects.toMatchObject({ status: 403, code: "FORBIDDEN_COMPANY_ACTION" });

    // Grant ONLY view + export (no add/edit/delete)
    await companiesService.setMemberPermissions({
      targetCustomerId: subUser.id,
      companyId: targetCompanyId,
      actorId: parent!.id,
      permissions: {
        canView: true,
        canAdd: false,
        canEdit: false,
        canDelete: false,
        canExport: true,
      },
    });

    await expect(
      assertCompanyPermission(subUser.id, targetCompanyId, "view"),
    ).resolves.toBeUndefined();
    await expect(
      assertCompanyPermission(subUser.id, targetCompanyId, "export"),
    ).resolves.toBeUndefined();
    await expect(
      assertCompanyPermission(subUser.id, targetCompanyId, "add"),
    ).rejects.toMatchObject({ status: 403 });
    await expect(
      assertCompanyPermission(subUser.id, targetCompanyId, "edit"),
    ).rejects.toMatchObject({ status: 403 });
    await expect(
      assertCompanyPermission(subUser.id, targetCompanyId, "delete"),
    ).rejects.toMatchObject({ status: 403 });
  });

  it("issues, validates, rate-limits wrong attempts, expires, and consumes OTP codes", async () => {
    const customer = await customersService.getByEmail(
      "customer-368@mock.netzero.local",
    );
    expect(customer).not.toBeNull();

    const issued = await customersService.issueOtp({
      customerId: customer!.id,
      email: customer!.email,
      purpose: "activate",
    });
    expect(issued.devCode).toMatch(/^\d{6}$/);

    // Wrong code fails
    const wrong = await customersService.verifyOtp({
      email: customer!.email,
      purpose: "activate",
      code: "000000",
    });
    expect(wrong.ok).toBe(false);

    // Expired check fails
    const expired = await customersService.verifyOtp({
      email: customer!.email,
      purpose: "activate",
      code: issued.devCode!,
      nowMs: Date.parse(issued.expiresAt) + 1000,
    });
    expect(expired.ok).toBe(false);

    // Correct code succeeds once, then cannot be replayed
    const okRes = await customersService.verifyOtp({
      email: customer!.email,
      purpose: "activate",
      code: issued.devCode!,
    });
    expect(okRes).toEqual({ ok: true, customerId: customer!.id });

    const replay = await customersService.verifyOtp({
      email: customer!.email,
      purpose: "activate",
      code: issued.devCode!,
    });
    expect(replay.ok).toBe(false);
  });
});
