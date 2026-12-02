import { describe, it, expect, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { articlesService } from "@/features/articles/service";
import { companiesService } from "@/features/companies/service";
import { customersService } from "@/features/customers/service";
import { emissionsService } from "@/features/emissions/service";
import { masterDataService } from "@/features/master-data/service";

describe("Phase 3A Domain Services (5-File Modules on Real Normalized Data)", () => {
  it("masterDataService builds active scope tree, GWP editions, and fuels for emission", async () => {
    const tree = await masterDataService.getActiveScopeTree();
    expect(tree.length).toBeGreaterThanOrEqual(3);

    const gwpEditions = await masterDataService.getActiveGwpEditions();
    expect(gwpEditions.map((g) => g.name)).toEqual(
      expect.arrayContaining(["AR5", "AR6"]),
    );

    const energyEmission = await masterDataService.findEmissionBySlug(
      "cong-nghiep-nang-luong",
    );
    expect(energyEmission).not.toBeNull();
    const fuels = await masterDataService.getFuelsForEmission(energyEmission!.id);
    expect(fuels.length).toBeGreaterThan(0);
  });

  it("companiesService enforces quota on creation and supports update/delete", async () => {
    const customer = await customersService.getByEmail(
      "customer-368@mock.netzero.local",
    );
    expect(customer).not.toBeNull();

    const current = await companiesService.countForCustomer(customer!.id);
    await expect(
      companiesService.createForCustomer({
        customerId: customer!.id,
        companyQuota: current,
        input: { name: "Blocked Over Quota Co." },
      }),
    ).rejects.toThrow(/giới hạn/);

    const created = await companiesService.createForCustomer({
      customerId: customer!.id,
      companyQuota: current + 2,
      input: {
        name: "Nhà máy Thử nghiệm NetZero",
        businessField: "Năng lượng",
        address: "Hà Nội",
      },
    });
    expect(created.membership.can_export).toBe(true);
    expect(created.membership.can_delete).toBe(true);

    const updated = await companiesService.updateCompany({
      companyId: created.company.id,
      actorId: customer!.id,
      input: { name: "Nhà máy Thử nghiệm NetZero (Đã cập nhật)" },
    });
    expect(updated?.name).toContain("Đã cập nhật");

    const deleted = await companiesService.deleteCompany({
      companyId: created.company.id,
      actorId: customer!.id,
    });
    expect(deleted).toBe(true);
  });

  it("emissionsService computes Fixed Combustion via ghg-engine, aggregates dashboard, and enforces tenant-safe bulk soft delete", async () => {
    const customer = await customersService.getByEmail(
      "customer-368@mock.netzero.local",
    );
    const companyList = await companiesService.listForCustomer(customer!.id);
    const company = companyList[0]!.company;
    const scope = await masterDataService.findScopeBySlug("nguon-co-dinh");
    const emission = await masterDataService.findEmissionBySlug(
      "cong-nghiep-nang-luong",
    );
    const gwpEditions = await masterDataService.getActiveGwpEditions();
    const ar6 = gwpEditions.find((g) => g.name === "AR6")!;
    const fuels = await masterDataService.getFuelsForEmission(emission!.id);
    const fuel = fuels[0]!;

    const ids = await emissionsService.createFixedCombustionBatch({
      customerId: customer!.id,
      companyName: company.name,
      input: {
        companyId: company.id,
        scopeId: scope!.id,
        emissionId: emission!.id,
        gwpId: ar6.id,
        startDate: "2026-07-01",
        endDate: "2026-07-31",
        status: 1,
        rows: [
          {
            fuelId: fuel.id,
            amountUse: "10,5",
            unit: "Nghìn tấn",
            useDefault: true,
            unitValue: "TJ / 1000 tấn",
          },
        ],
      },
    });
    expect(ids.length).toBe(1);

    const created = await emissionsService.getById(ids[0]!);
    expect(created?.record.result).toBeGreaterThan(0);

    const stats = await emissionsService.getDashboardStats([company.id], 2026);
    expect(stats.monthly.length).toBe(12);
    expect(stats.byScope.length).toBeGreaterThanOrEqual(3);

    // Cross-tenant delete attempt with a different companyId must delete 0 records
    const wrongTenantDeleted = await emissionsService.bulkSoftDelete({
      recordIds: ids,
      allowedCompanyIds: ["00000000-0000-4000-8000-000000000099"],
      actorId: customer!.id,
    });
    expect(wrongTenantDeleted).toBe(0);

    // Authorized tenant delete succeeds
    const validDeleted = await emissionsService.bulkSoftDelete({
      recordIds: ids,
      allowedCompanyIds: [company.id],
      actorId: customer!.id,
    });
    expect(validDeleted).toBe(1);
    expect(await emissionsService.getById(ids[0]!)).toBeNull();
  });

  it("articlesService serves both news (contents) and guides (services) and persists customer_article_reads", async () => {
    const news = await articlesService.listPublished({ articleType: "news" });
    const guides = await articlesService.listPublished({ articleType: "guide" });
    expect(news.length).toBeGreaterThan(0);
    expect(guides.length).toBeGreaterThan(0);

    const customer = await customersService.getByEmail(
      "customer-368@mock.netzero.local",
    );
    const guide = guides[0]!;
    await articlesService.markArticleAsRead(customer!.id, guide.id);
    const readIds = await articlesService.listReadArticleIds(customer!.id);
    expect(readIds).toContain(guide.id);
  });
});
