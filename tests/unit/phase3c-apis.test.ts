import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const cookieJar = new Map<string, string>();

vi.mock("next/headers", () => ({
  cookies: () => ({
    get: (name: string) => {
      const value = cookieJar.get(name);
      return value ? { name, value } : undefined;
    },
  }),
}));

import { GET as articlesGet } from "@/app/api/articles/route";
import { GET as articleDetailGet } from "@/app/api/articles/[slug]/route";
import { POST as bulkDeletePost } from "@/app/api/emissions/bulk-delete/route";
import { POST as createRecordPost } from "@/app/api/emissions/records/route";
import {
  DELETE as deleteRecord,
  GET as getRecord,
  PATCH as patchRecord,
} from "@/app/api/emissions/records/[id]/route";
import { GET as workspaceGet } from "@/app/api/emissions/workspace/route";
import { GET as privateDocGet } from "@/app/api/private-docs/route";
import { GET as resultsGet } from "@/app/api/results/route";
import { sanitizeArticleHtml } from "@/features/articles/sanitize";
import { masterDataService } from "@/features/master-data/service";
import {
  CUSTOMER_SESSION_COOKIE,
  signSessionToken,
} from "@/lib/auth/session-token";
import {
  MAX_EVIDENCE_BYTES,
  validateEvidenceFile,
} from "@/lib/storage/private-docs";

const MOCK_OWNER_ID = "0f92b7f7-6881-402d-a58a-3aca015e00a9"; // customer-368
const MOCK_OWNER_EMAIL = "customer-368@mock.netzero.local";
const OTHER_COMPANY_ID = "00000000-0000-4000-8000-000000000099";

async function loginAsOwner() {
  const token = await signSessionToken("customer", {
    sub: MOCK_OWNER_ID,
    email: MOCK_OWNER_EMAIL,
    role: "customer",
  });
  cookieJar.set(CUSTOMER_SESSION_COOKIE, token);
}

describe("Phase 3C APIs: All 11 GHG Branches, Private Docs, Results & Articles", () => {
  beforeEach(() => {
    cookieJar.clear();
  });

  it("blocks unauthenticated access to workspace, results, and private-docs with 401", async () => {
    const r1 = await workspaceGet(
      new Request("http://localhost/api/emissions/workspace?scopeSlug=nguon-co-dinh"),
    );
    const r2 = await resultsGet(new Request("http://localhost/api/results"));
    const r3 = await privateDocGet(
      new Request(
        "http://localhost/api/private-docs?recordId=00000000-0000-4000-8000-000000000001",
      ),
    );
    expect(r1.status).toBe(401);
    expect(r2.status).toBe(401);
    expect(r3.status).toBe(401);
  });

  it("validates evidence file formats and 5MB size limit cleanly", () => {
    expect(
      validateEvidenceFile({ fileName: "hoa-don.pdf", sizeBytes: 1024 }).ok,
    ).toBe(true);
    expect(
      validateEvidenceFile({ fileName: "sap.xlsx", sizeBytes: 2048 }).ok,
    ).toBe(true);
    expect(
      validateEvidenceFile({ fileName: "malware.exe", sizeBytes: 100 }).ok,
    ).toBe(false);
    expect(
      validateEvidenceFile({
        fileName: "huge.pdf",
        sizeBytes: MAX_EVIDENCE_BYTES + 1,
      }).ok,
    ).toBe(false);
  });

  it("sanitizes article HTML by stripping scripts and broken localhost images", () => {
    const dirty =
      '<p>Hello</p><script>alert(1)</script><img src="http://localhost:8000/broken.png" /><img src="images/logo-cic.png" onclick="evil()" />';
    const clean = sanitizeArticleHtml(dirty);
    expect(clean).not.toContain("<script");
    expect(clean).not.toContain("localhost:8000");
    expect(clean).not.toContain("onclick");
    expect(clean).toContain('src="/images/logo-cic.png"');
  });

  it("enforces tenant permission guard (403) when creating record for unauthorized company", async () => {
    await loginAsOwner();
    const res = await createRecordPost(
      new Request("http://localhost/api/emissions/records", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scopeSlug: "hap-thu-tu-cay-xanh",
          payload: {
            companyId: OTHER_COMPANY_ID,
            startDate: "2026-01-01",
            endDate: "2026-12-31",
            status: 1,
            rows: [
              {
                treeName: "Xà cừ",
                treeAge: "5",
                treeCount: 10,
                treeType: "hard_wood",
                growthRate: "M",
              },
            ],
          },
        }),
      }),
    );
    expect(res.status).toBe(403);
  });

  it("creates, reads, updates, and soft-deletes records across all 7 scopes (11 GHG branches)", async () => {
    await loginAsOwner();

    // 1. Fetch fixed combustion workspace to obtain owner's valid company & master IDs
    const wsRes = await workspaceGet(
      new Request(
        "http://localhost/api/emissions/workspace?scopeSlug=nguon-co-dinh",
      ),
    );
    expect(wsRes.status).toBe(200);
    const wsJson = (await wsRes.json()) as {
      ok: boolean;
      companies: Array<{ id: string }>;
      workspace: {
        options: {
          emissions: Array<{ id: string; slug: string }>;
          gwpEditions: Array<{ id: string }>;
          fuelsByEmission: Record<string, Array<{ id: string }>>;
        };
      };
    };
    const companyId = wsJson.companies[0]!.id;
    const gwpId = wsJson.workspace.options.gwpEditions[0]!.id;
    const fixedEmId = wsJson.workspace.options.emissions[0]!.id;
    const fixedFuelId = wsJson.workspace.options.fuelsByEmission[fixedEmId]![0]!.id;
    const bundle = await masterDataService.getMasterBundle();

    const createdIds: string[] = [];

    // Helper to POST + verify 201
    async function createOne(scopeSlug: string, payload: Record<string, unknown>) {
      const res = await createRecordPost(
        new Request("http://localhost/api/emissions/records", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ scopeSlug, payload }),
        }),
      );
      const body = (await res.json()) as {
        ok: boolean;
        ids?: string[];
        error?: string;
      };
      expect(res.status, `${scopeSlug} failed: ${body.error ?? ""}`).toBe(201);
      expect(body.ok).toBe(true);
      expect(body.ids?.length).toBeGreaterThan(0);
      createdIds.push(...(body.ids ?? []));
      return body.ids![0]!;
    }

    // Branch 1: Fixed Combustion
    const fixedId = await createOne("nguon-co-dinh", {
      companyId,
      emissionId: fixedEmId,
      gwpId,
      startDate: "2026-01-01",
      endDate: "2026-12-31",
      status: 1,
      rows: [{ fuelId: fixedFuelId, unit: "Nghìn tấn", amountUse: 1.5, useDefault: true }],
    });

    // Verify GET + PATCH on Fixed Combustion
    const getFixedRes = await getRecord(
      new Request(`http://localhost/api/emissions/records/${fixedId}`),
      { params: { id: fixedId } },
    );
    expect(getFixedRes.status).toBe(200);

    const patchFixedRes = await patchRecord(
      new Request(`http://localhost/api/emissions/records/${fixedId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scopeSlug: "nguon-co-dinh",
          payload: {
            companyId,
            emissionId: fixedEmId,
            gwpId,
            startDate: "2026-01-01",
            endDate: "2026-12-31",
            status: 1,
            note: "Updated in test",
            rows: [{ fuelId: fixedFuelId, unit: "Nghìn tấn", amountUse: 2, useDefault: true }],
          },
        }),
      }),
      { params: { id: fixedId } },
    );
    expect(patchFixedRes.status).toBe(200);

    // Branch 2: Mobile Combustion
    const mobileWsRes = await workspaceGet(
      new Request("http://localhost/api/emissions/workspace?scopeSlug=nguon-di-dong"),
    );
    const mobileWs = (await mobileWsRes.json()) as typeof wsJson;
    const mobileEmId = mobileWs.workspace.options.emissions[0]!.id;
    const mobileFuelId =
      mobileWs.workspace.options.fuelsByEmission[mobileEmId]![0]!.id;
    await createOne("nguon-di-dong", {
      companyId,
      emissionId: mobileEmId,
      gwpId,
      startDate: "2026-01-01",
      endDate: "2026-12-31",
      status: 1,
      rows: [{ fuelId: mobileFuelId, unit: "Triệu lít", amountUse: 0.25, useDefault: true }],
    });

    // Branch 3, 4, 5: Leak MCL (opt1 + opt2), PCCC, XLNT
    const mclEm = bundle.emissions.find((e) => e.slug === "moi-chat-lanh")!;
    const pcccEm = bundle.emissions.find((e) => e.slug === "binh-chua-chay")!;
    const xlntEm = bundle.emissions.find((e) => e.slug === "xu-ly-nuoc-thai")!;
    const refrigerant = bundle.gases.find(
      (g) => g.parent_id === gwpId && !["CO2", "CH4", "N2O"].includes(g.name),
    )!;
    await createOne("nguon-ro-ri", {
      branch: "mcl",
      companyId,
      emissionId: mclEm.id,
      gwpId,
      option: "option1",
      startDate: "2026-01-01",
      endDate: "2026-12-31",
      status: 1,
      rows: [{ gasId: refrigerant.id, value: 12 }],
    });
    await createOne("nguon-ro-ri", {
      branch: "pccc",
      companyId,
      emissionId: pcccEm.id,
      gwpId,
      rateOption: "default",
      startDate: "2026-01-01",
      endDate: "2026-12-31",
      status: 1,
      rows: [{ amountPerCylinderKg: 5, totalCylinders: 20, dischargedCylinders: 2 }],
    });
    const xlntParent = bundle.emissions.find((e) => e.parent_id === xlntEm.id)!;
    const xlntChild = bundle.emissions.find((e) => e.parent_id === xlntParent.id)!;
    await createOne("nguon-ro-ri", {
      branch: "xlnt",
      companyId,
      emissionId: xlntEm.id,
      gwpId,
      leakageParentId: xlntParent.id,
      leakageChildId: xlntChild.id,
      option: "option1",
      bodIn: 250,
      bodOut: 30,
      amoniIn: 40,
      amoniOut: 10,
      totalWaterM3: 1000,
      startDate: "2026-01-01",
      endDate: "2026-12-31",
      status: 1,
    });

    // Branch 6, 7, 8: Process Cement, Steel, Coal
    const cementEm = bundle.emissions.find((e) => e.slug === "san-xuat-xi-mang")!;
    const steelEm = bundle.emissions.find((e) => e.slug === "san-xuat-thep")!;
    const coalEm = bundle.emissions.find((e) => e.slug === "khai-thac-than")!;
    const gd4Parent = bundle.steels.find((s) => s.slug === "qua-trinh-luyen-thep")!;
    const gd4Child = bundle.steels.find((s) => s.parent_id === gd4Parent.id)!;
    await createOne("phat-thai-tu-qua-trinh-san-xuat", {
      branch: "cement",
      companyId,
      emissionId: cementEm.id,
      month: 1,
      limestone: 1000,
      caoLimestone: 52,
      mgoLimestone: 1.5,
      clay: 200,
      caoClay: 2,
      mgoClay: 1,
      cementAmount: 850,
      startDate: "2026-01-01",
      endDate: "2026-01-31",
      status: 1,
    });
    await createOne("phat-thai-tu-qua-trinh-san-xuat", {
      branch: "steel",
      companyId,
      emissionId: steelEm.id,
      gwpId,
      cokeAmount: 100,
      cokeOption: "yes",
      sinterAmount: 50,
      ironProductAmount: 80,
      ironToSteelAmount: 20,
      furnaceRows: [{ steelId: gd4Child.id, amount: 120 }],
      startDate: "2026-01-01",
      endDate: "2026-12-31",
      status: 1,
    });
    await createOne("phat-thai-tu-qua-trinh-san-xuat", {
      branch: "coal",
      companyId,
      emissionId: coalEm.id,
      gwpId,
      amountUndergroundDuring: 500,
      amountSurfaceDuring: 100,
      amountUndergroundPost: 500,
      amountSurfacePost: 100,
      startDate: "2026-01-01",
      endDate: "2026-12-31",
      status: 1,
    });

    // Branch 9: Scope 2 Electricity
    const elecEm = bundle.emissions.find((e) => e.slug === "tieu-thu-dien")!;
    const annual = bundle.annuals[0]!;
    await createOne("phat-thai-gian-tiep-dien", {
      companyId,
      emissionId: elecEm.id,
      gwpId,
      startDate: "2026-01-01",
      endDate: "2026-12-31",
      status: 1,
      rows: [{ annualId: annual.id, amountUseMwh: 250 }],
    });

    // Branch 10: Scope 2 Steam
    const steamEm = bundle.emissions.find((e) => e.slug === "nang-luong-hoi")!;
    await createOne("phat-thai-gian-tiep-hoi", {
      companyId,
      emissionId: steamEm.id,
      gwpId,
      startDate: "2026-01-01",
      endDate: "2026-12-31",
      status: 1,
      rows: [
        {
          fuelId: fixedFuelId,
          pressure: 10,
          amountUseTons: 50,
          enthalpy: 2778,
          efficiency: 85,
        },
      ],
    });

    // Branch 11: Green Tree Absorption
    const treeId = await createOne("hap-thu-tu-cay-xanh", {
      companyId,
      startDate: "2026-01-01",
      endDate: "2026-12-31",
      status: 1,
      rows: [
        {
          treeName: "Cây xà cừ",
          treeAge: "10",
          treeCount: 100,
          treeType: "hard_wood",
          growthRate: "M",
        },
      ],
    });

    // Results summary should reflect confirmed Scope 1 + Scope 2 + Green Tree
    const resultsRes = await resultsGet(
      new Request(
        `http://localhost/api/results?year=2026&companyId=${encodeURIComponent(companyId)}`,
      ),
    );
    expect(resultsRes.status).toBe(200);
    const resultsJson = (await resultsRes.json()) as {
      ok: boolean;
      results: { totalEmissions: number; greenAbsorption: number; groups: unknown[] };
    };
    expect(resultsJson.results.totalEmissions).toBeGreaterThan(0);
    expect(resultsJson.results.greenAbsorption).toBeGreaterThan(0);
    expect(resultsJson.results.groups.length).toBeGreaterThanOrEqual(2);

    // Delete single + bulk delete cleanup
    const delSingleRes = await deleteRecord(
      new Request(`http://localhost/api/emissions/records/${treeId}`, {
        method: "DELETE",
      }),
      { params: { id: treeId } },
    );
    expect(delSingleRes.status).toBe(200);

    const remainingIds = createdIds.filter((id) => id !== treeId);
    const bulkRes = await bulkDeletePost(
      new Request("http://localhost/api/emissions/bulk-delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recordIds: remainingIds }),
      }),
    );
    expect(bulkRes.status).toBe(200);
    const bulkJson = (await bulkRes.json()) as { ok: boolean; deletedCount: number };
    expect(bulkJson.deletedCount).toBe(remainingIds.length);
  });

  it("lists news with pagination, resolves legacy slugs, and marks articles as read", async () => {
    await loginAsOwner();
    const listRes = await articlesGet(
      new Request("http://localhost/api/articles?type=news&page=1&pageSize=5"),
    );
    expect(listRes.status).toBe(200);
    const listJson = (await listRes.json()) as {
      ok: boolean;
      items: Array<{ id: string; slug: string; isRead: boolean }>;
      total: number;
    };
    expect(listJson.items.length).toBeGreaterThan(0);

    const first = listJson.items[0]!;
    const detailRes = await articleDetailGet(
      new Request(`http://localhost/api/articles/${first.slug}`),
      { params: { slug: `${first.slug}-999` } },
    );
    expect(detailRes.status).toBe(200);
    const detailJson = (await detailRes.json()) as {
      ok: boolean;
      article: { id: string; title: string; categoryLabel: string };
      unreadCount: number;
    };
    expect(detailJson.article.id).toBe(first.id);
    expect(detailJson.article.categoryLabel).toBe("Tin tức");
    expect(typeof detailJson.unreadCount).toBe("number");
  });
});
