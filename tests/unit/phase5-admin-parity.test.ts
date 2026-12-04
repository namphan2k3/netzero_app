import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { CATALOG_CONFIGS } from "@/features/admin-catalogs/registry";
import { adminCatalogsService } from "@/features/admin-catalogs/service";
import { adminUsersService } from "@/features/admin-users/service";
import { cmsService } from "@/features/cms/service";
import { companiesService } from "@/features/companies/service";
import { customersService } from "@/features/customers/service";
import { calculateLeakPccc } from "@/features/ghg-engine";
import { getPublicSiteBranding } from "@/lib/public-site-settings";

describe("Admin Deep Parity Fixes (10 Legacy Parity Gaps)", () => {
  it("rejects wrong admin password in mock mode and rejects PCCC total < discharged", async () => {
    const wrong = await adminUsersService.authenticate({
      identifier: "admin",
      password: "wrong_password_123",
    });
    expect(wrong.ok).toBe(false);

    expect(() =>
      calculateLeakPccc({
        amountPerCylinderKg: 25,
        totalCylinders: 0,
        dischargedCylinders: 1,
        leakRatePercent: 5,
      }),
    ).toThrow(/Tổng số lượng bình/);
  });

  it("supports password + intro on Admin Users and Admin Forgot Password reset", async () => {
    const actor = await adminUsersService.authenticate({
      identifier: "admin",
      password: "password123",
    });
    expect(actor.ok).toBe(true);
    if (!actor.ok) return;

    const suffix = Date.now();
    const created = await adminUsersService.createAdmin({
      actorId: actor.admin.id,
      input: {
        username: `parity_adm_${suffix}`,
        fullName: "Admin Parity Test",
        email: `parity-adm-${suffix}@mock.netzero.local`,
        password: "secret123",
        intro: "Quản trị viên kiểm thử",
        role: "staff",
        status: 1,
      },
    });
    expect(created.intro).toBe("Quản trị viên kiểm thử");

    const updated = await adminUsersService.updateAdmin({
      actorId: actor.admin.id,
      targetAdminId: created.id,
      input: {
        fullName: "Admin Parity Updated",
        password: "newsecret123",
        intro: "Đã cập nhật giới thiệu",
        role: "staff",
        status: 1,
      },
    });
    expect(updated?.intro).toBe("Đã cập nhật giới thiệu");

    const forgotRes = await adminUsersService.requestPasswordReset({
      email: created.email,
    });
    expect(forgotRes.ok).toBe(true);

    await adminUsersService.deleteAdmin({
      actorId: actor.admin.id,
      targetAdminId: created.id,
    });
  });

  it("auto-creates default company for admin-created customer and cascades soft-delete", async () => {
    const actor = await adminUsersService.authenticate({
      identifier: "admin",
      password: "password123",
    });
    if (!actor.ok) throw new Error("admin auth failed");

    const suffix = Date.now();
    const customer = await customersService.adminCreateCustomer({
      actorId: actor.admin.id,
      input: {
        fullName: `Doanh nghiệp Parity ${suffix}`,
        email: `parity-cust-${suffix}@mock.netzero.local`,
        password: "password123",
        companyName: `Nhà máy Parity ${suffix}`,
        companyField: "Sản xuất thép",
        companyQuota: 3,
        status: 0,
      },
    });

    const companiesBefore = await companiesService.listForCustomer(customer.id);
    expect(companiesBefore.some((m) => m.company.name.includes(`Nhà máy Parity ${suffix}`))).toBe(true);

    // Approve status 0 -> 1 (triggers activation email without throwing)
    const approved = await customersService.adminUpdateStatus({
      actorId: actor.admin.id,
      customerId: customer.id,
      status: 1,
    });
    expect(approved?.status).toBe(1);

    // Create sub-user then cascade soft-delete parent
    const sub = await customersService.createSubUser({
      parentCustomerId: customer.id,
      input: {
        fullName: "Nhân viên Parity",
        email: `parity-sub-${suffix}@mock.netzero.local`,
        password: "password123",
        status: 1,
      },
    });
    expect(sub.parent_customer_id).toBe(customer.id);

    const deleted = await customersService.adminSoftDeleteCustomer({
      actorId: actor.admin.id,
      customerId: customer.id,
    });
    expect(deleted).toBe(true);

    const subAfter = await customersService.getById(sub.id);
    expect(subAfter).toBeNull();
    const companiesAfter = await companiesService.listForCustomer(customer.id);
    expect(companiesAfter.length).toBe(0);
  });

  it("enforces catalog parity for leakages filterKey+B0/MCF, factors process_id, and scopes richtext+image", async () => {
    expect(CATALOG_CONFIGS.leakages.filterKey?.param).toBe("emissionId");
    expect(CATALOG_CONFIGS.factors.filterKey?.param).toBe("emissionId");
    expect(CATALOG_CONFIGS.scopes.allowCreate).toBe(false);
    expect(CATALOG_CONFIGS.scopes.allowDelete).toBe(false);
    expect(CATALOG_CONFIGS.fueles.fields.find((f) => f.name === "unit")?.type).toBe("select");
    expect(CATALOG_CONFIGS.steels.fields.find((f) => f.name === "step")?.label).toBe("Bậc HSPT");

    const scopeFields = Object.fromEntries(
      CATALOG_CONFIGS.scopes.fields.map((f) => [f.name, f.type]),
    );
    expect(scopeFields.description).toBe("richtext");
    expect(scopeFields.note).toBe("richtext");
    expect(scopeFields.image_url).toBe("image");
    expect(scopeFields.emission_legacy_id).toBe("select");

    const allLeakages = await adminCatalogsService.listResource({
      resource: "leakages",
    });
    const firstWithEmission = allLeakages.rows.find((r) => Boolean(r.emission_id));
    if (firstWithEmission) {
      const filtered = await adminCatalogsService.listResource({
        resource: "leakages",
        filterValue: String(firstWithEmission.emission_id),
      });
      expect(filtered.rows.length).toBeGreaterThan(0);
      expect(
        filtered.rows.every((r) => r.emission_id === firstWithEmission.emission_id),
      ).toBe(true);
    }
  });

  it("wires live CMS redirects, published static pages and public site branding", async () => {
    const actor = await adminUsersService.authenticate({
      identifier: "admin",
      password: "password123",
    });
    if (!actor.ok) throw new Error("admin auth failed");

    const suffix = Date.now();
    const redirect = await cmsService.createRedirect({
      actorId: actor.admin.id,
      input: {
        source_path: `/old-parity-${suffix}`,
        target_path: "/tin-tuc",
        sort: 1,
        status: 1,
      },
    });
    const resolved = await cmsService.resolveActiveRedirect(`/old-parity-${suffix}/`);
    expect(resolved).toBe("/tin-tuc");
    await cmsService.deleteRedirect({ id: redirect.id, actorId: actor.admin.id });

    const page = await cmsService.createPage({
      actorId: actor.admin.id,
      input: {
        title: `Trang Parity ${suffix}`,
        slug: `trang-parity-${suffix}`,
        seo_title: `SEO Parity ${suffix}`,
        summary: "Mô tả trang parity",
        content: "<p>Nội dung tĩnh hợp lệ</p>",
        status: 1,
      },
    });
    const foundPage = await cmsService.findPublishedPageBySlug(`trang-parity-${suffix}`);
    expect(foundPage?.seo_title).toBe(`SEO Parity ${suffix}`);
    await cmsService.deletePage({ id: page.id, actorId: actor.admin.id });

    const branding = await getPublicSiteBranding();
    expect(branding.siteName.length).toBeGreaterThan(0);
    expect(branding.loginBannerUrl.length).toBeGreaterThan(0);
  });
});
