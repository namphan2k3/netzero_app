import { round3 } from "@/features/ghg-engine";
import { decodeHtmlToText } from "@/lib/format";
import type { MasterDataBundle } from "@/features/master-data/schema";
import type { SupportedScopeSlug } from "./builders";
import type { EmissionRecordEntity } from "./schema";

export interface ScopeMetaCopy {
  slug: SupportedScopeSlug;
  titleUpper: string;
  metricLabel: string;
  routePath: string;
  description: string;
  note: string;
  parentEmissionSlug: string | null;
}

export const SCOPE_META_COPY: Record<SupportedScopeSlug, ScopeMetaCopy> = {
  "nguon-co-dinh": {
    slug: "nguon-co-dinh",
    titleUpper: "NGUỒN CỐ ĐỊNH",
    metricLabel: "Tổng lượng khí thải",
    routePath: "/pham-vi-1/nguon-co-dinh",
    description:
      "Carbon dioxide (CO₂), methane (CH₄) và nitrous oxide (N₂O) là ba loại khí nhà kính (GHG) chính phát thải khi đốt cháy nhiên liệu tại các thiết bị đốt cố định như lò hơi, lò nung, lò sấy, máy phát điện dự phòng và thiết bị đốt công nghiệp thuộc quyền kiểm soát của cơ sở.",
    note: "Lưu ý: Ghi nhận đầy đủ nhiên liệu đốt trong sản xuất, dịch vụ và thử nghiệm R&D. Bạn có thể chọn nhiệt trị mặc định theo IPCC 2006 hoặc tự nhập nhiệt trị thực tế của lô nhiên liệu.",
    parentEmissionSlug: "nguon-co-dinh",
  },
  "nguon-di-dong": {
    slug: "nguon-di-dong",
    titleUpper: "NGUỒN DI ĐỘNG",
    metricLabel: "Tổng lượng khí thải",
    routePath: "/pham-vi-1/nguon-di-dong",
    description:
      "Phát thải trực tiếp từ quá trình đốt cháy nhiên liệu trên các phương tiện và thiết bị di động thuộc sở hữu hoặc quyền vận hành của doanh nghiệp, bao gồm giao thông đường bộ (ô tô, xe tải, xe nâng), đường sắt, đường thủy nội địa và máy thi công di động.",
    note: "Lưu ý: Chỉ tính lượng nhiên liệu tiêu thụ của phương tiện do doanh nghiệp trực tiếp sở hữu hoặc thuê vận hành (không tính dịch vụ vận tải thuê ngoài thuộc Phạm vi 3).",
    parentEmissionSlug: "nguon-di-dong",
  },
  "nguon-ro-ri": {
    slug: "nguon-ro-ri",
    titleUpper: "NGUỒN RÒ RỈ",
    metricLabel: "Tổng lượng khí thải",
    routePath: "/pham-vi-1/nguon-ro-ri",
    description:
      "Phát thải phát tán (fugitive emissions) do rò rỉ môi chất lạnh từ hệ thống điều hòa/chiller, rò rỉ và xả khí CO₂ từ bình chữa cháy PCCC, và phát thải CH₄/N₂O phát sinh trong quá trình xử lý nước thải tại cơ sở.",
    note: "Lưu ý: Chọn đúng nguồn phát thải (Môi chất lạnh, Bình chữa cháy CO₂ hoặc Xử lý nước thải) và ấn bản hệ số GWP (AR4/AR5/AR6) phù hợp với kỳ báo cáo kiểm kê.",
    parentEmissionSlug: "nguon-ro-ri",
  },
  "phat-thai-tu-qua-trinh-san-xuat": {
    slug: "phat-thai-tu-qua-trinh-san-xuat",
    titleUpper: "PHÁT THẢI TỪ QUÁ TRÌNH SẢN XUẤT",
    metricLabel: "Tổng lượng khí thải",
    routePath: "/pham-vi-1/qua-trinh-san-xuat",
    description:
      "Phát thải khí nhà kính phát sinh trực tiếp từ các phản ứng hóa học, vật lý trong quá trình sản xuất công nghiệp (IPPU), bao gồm nung đá vôi/đất sét sản xuất clinker – xi măng, luyện cốc/thiêu kết/luyện gang/luyện thép và khai thác than.",
    note: "Lưu ý: Dữ liệu sản lượng và hàm lượng CaO/MgO cần khớp với nhật ký vận hành nhà máy và báo cáo phòng thí nghiệm định kỳ theo tháng hoặc năm.",
    parentEmissionSlug: "phat-thai-tu-qua-trinh-san-xuat",
  },
  "phat-thai-gian-tiep-dien": {
    slug: "phat-thai-gian-tiep-dien",
    titleUpper: "ĐIỆN ĐÃ MUA",
    metricLabel: "Tổng lượng khí thải",
    routePath: "/pham-vi-2/phat-thai-gian-tiep-dien",
    description:
      "Phát thải gián tiếp (Phạm vi 2) từ việc mua và tiêu thụ điện năng lưới quốc gia phục vụ hoạt động sản xuất, kinh doanh và văn phòng, được tính theo hệ số phát thải lưới điện Việt Nam công bố hằng năm.",
    note: "Lưu ý: Quy đổi sản lượng điện từ hóa đơn EVN sang đơn vị MWh (1 MWh = 1.000 kWh) và chọn đúng năm áp dụng hệ số phát thải lưới điện.",
    parentEmissionSlug: "tieu-thu-dien",
  },
  "phat-thai-gian-tiep-hoi": {
    slug: "phat-thai-gian-tiep-hoi",
    titleUpper: "NĂNG LƯỢNG HƠI",
    metricLabel: "Tổng lượng khí thải",
    routePath: "/pham-vi-2/phat-thai-gian-tiep-hoi",
    description:
      "Phát thải gián tiếp (Phạm vi 2) từ việc mua hơi nước, nhiệt năng từ nhà cung cấp bên ngoài, được tính dựa trên loại nhiên liệu phát hơi, lượng hơi sử dụng, enthalpy hơi (kJ/kg) và hiệu suất lò hơi (%).",
    note: "Lưu ý: Hiệu suất lò hơi (%) phải lớn hơn 0 (thường từ 70% đến 95%). Nếu tự vận hành lò hơi tại cơ sở, hãy khai báo tại mục Nguồn cố định (Phạm vi 1).",
    parentEmissionSlug: "nang-luong-hoi",
  },
  "hap-thu-tu-cay-xanh": {
    slug: "hap-thu-tu-cay-xanh",
    titleUpper: "HẤP THỤ TỪ CÂY XANH",
    metricLabel: "Tổng lượng hấp thụ",
    routePath: "/hap-thu-tu-cay-xanh",
    description:
      "Ước tính lượng CO₂ được hấp thụ và lưu trữ hằng năm nhờ hệ thống cây xanh trồng trong khuôn viên nhà máy, khu công nghiệp hoặc dự án trồng rừng bù trừ của doanh nghiệp.",
    note: "Lưu ý: Lượng hấp thụ CO₂ từ cây xanh được theo dõi tách biệt với tổng phát thải Phạm vi 1 & 2 theo nguyên tắc minh bạch của ISO 14064-1.",
    parentEmissionSlug: null,
  },
};

export interface InventoryTableRow {
  id: string;
  scopeSlug: SupportedScopeSlug;
  emissionName: string;
  amount: number | null;
  unit: string | null;
  fuelOrEfLabel: string;
  efSourceLabel: string;
  startDate: string | null;
  endDate: string | null;
  companyId: string;
  companyName: string;
  result: number;
  status: 0 | 1;
  hasDocument: boolean;
  editHref: string;
  treeName: string | null;
  treeAge: number | null;
  treeType: string | null;
  treeGrowth: string | null;
}

export function buildScopeWorkspaceData(params: {
  scopeSlug: SupportedScopeSlug;
  allScopeRecords: EmissionRecordEntity[];
  bundle: MasterDataBundle;
  companyNamesById: Record<string, string>;
  year: number | null;
  companyId: string | null;
  page: number;
  pageSize: number;
}) {
  const {
    scopeSlug,
    allScopeRecords,
    bundle,
    companyNamesById,
    year,
    companyId,
    page,
    pageSize,
  } = params;

  const baseMeta = SCOPE_META_COPY[scopeSlug];
  const dbScope = bundle.scopes.find((s) => s.slug === scopeSlug) ?? null;
  const dbDesc = decodeHtmlToText(dbScope?.description);
  const dbNote = decodeHtmlToText(dbScope?.note);
  const meta = {
    ...baseMeta,
    description: dbDesc || baseMeta.description,
    note: dbNote || baseMeta.note,
  };
  const emissionById = new Map(bundle.emissions.map((e) => [e.id, e]));
  const fuelById = new Map(bundle.fuels.map((f) => [f.id, f]));
  const gasById = new Map(bundle.gases.map((g) => [g.id, g]));
  const annualById = new Map(bundle.annuals.map((a) => [a.id, a]));

  const yearSet = new Set<number>();
  for (const r of allScopeRecords) {
    if (!r.end_date) continue;
    const y = Number(r.end_date.slice(0, 4));
    if (Number.isFinite(y) && y >= 2015 && y <= 2100) yearSet.add(y);
  }
  const availableYears = Array.from(yearSet).sort((a, b) => b - a);

  const filtered = allScopeRecords.filter((r) => {
    if (companyId && r.company_id !== companyId) return false;
    if (year && (!r.end_date || !r.end_date.startsWith(String(year)))) {
      return false;
    }
    return true;
  });

  const totalTco2e = round3(
    filtered
      .filter((r) => r.status === 1)
      .reduce((acc, r) => acc + r.result, 0),
  );

  const totalCount = filtered.length;
  const safeSize = Math.min(Math.max(pageSize, 1), 50);
  const totalPages = Math.max(1, Math.ceil(totalCount / safeSize));
  const safePage = Math.min(Math.max(page, 1), totalPages);
  const startIdx = (safePage - 1) * safeSize;

  const rows: InventoryTableRow[] = filtered
    .slice(startIdx, startIdx + safeSize)
    .map((r) => {
      const em = r.emission_id ? emissionById.get(r.emission_id) : undefined;
      const fuel = r.fuel_id ? fuelById.get(r.fuel_id) : undefined;
      const gas = r.gas_id ? gasById.get(r.gas_id) : undefined;
      const gwp = r.gwp_id ? gasById.get(r.gwp_id) : undefined;
      const annual = r.annual_id ? annualById.get(r.annual_id) : undefined;

      const fuelOrEfLabel =
        fuel?.name ??
        gas?.name ??
        (annual ? `Lưới điện ${annual.year} (${annual.value})` : null) ??
        r.source_label ??
        "—";

      return {
        id: r.id,
        scopeSlug,
        emissionName: em?.name ?? meta.titleUpper,
        amount: r.amount,
        unit: r.unit,
        fuelOrEfLabel,
        efSourceLabel: gwp?.name ?? "IPCC",
        startDate: r.start_date,
        endDate: r.end_date,
        companyId: r.company_id ?? "",
        companyName:
          (r.company_id ? companyNamesById[r.company_id] : undefined) ?? "Cơ sở",
        result: round3(r.result),
        status: r.status,
        hasDocument: Boolean(r.document_path),
        editHref: `${meta.routePath}/cap-nhat/${r.id}`,
        treeName: r.tree_name,
        treeAge: r.tree_age,
        treeType: r.tree_type,
        treeGrowth: r.tree_growth,
      };
    });

  // Build scope-specific master data options
  const parentEmission = meta.parentEmissionSlug
    ? bundle.emissions.find(
        (e) => e.slug === meta.parentEmissionSlug && e.parent_id === null,
      )
    : undefined;

  let childEmissions = parentEmission
    ? bundle.emissions
        .filter((e) => e.parent_id === parentEmission.id)
        .sort((a, b) => a.sort - b.sort)
    : [];

  if (childEmissions.length === 0 && parentEmission) {
    childEmissions = [parentEmission];
  } else if (
    scopeSlug === "phat-thai-gian-tiep-dien" ||
    scopeSlug === "phat-thai-gian-tiep-hoi"
  ) {
    const scope2Exact = bundle.emissions.filter(
      (e) =>
        e.slug ===
        (scopeSlug === "phat-thai-gian-tiep-dien"
          ? "tieu-thu-dien"
          : "nang-luong-hoi"),
    );
    if (scope2Exact.length > 0) childEmissions = scope2Exact;
  }

  const gwpEditions = bundle.gases
    .filter((g) => g.parent_id === null && g.status === 1)
    .sort((a, b) => a.sort - b.sort)
    .map((g) => ({ id: g.id, name: g.name }));

  const fuelsByEmission: Record<
    string,
    Array<{ id: string; name: string; defaultHeat: number | null }>
  > = {};

  for (const em of childEmissions) {
    const allowedFuelIds = new Set(
      bundle.factors
        .filter((f) => f.emission_id === em.id && f.status === 1 && f.fuel_id)
        .map((f) => f.fuel_id as string),
    );
    const list = bundle.fuels
      .filter((fl) => fl.status === 1 && allowedFuelIds.has(fl.id))
      .sort((a, b) => a.sort - b.sort)
      .map((fl) => ({
        id: fl.id,
        name: fl.name,
        defaultHeat: fl.value,
      }));
    fuelsByEmission[em.id] =
      list.length > 0
        ? list
        : bundle.fuels
            .filter((fl) => fl.status === 1)
            .sort((a, b) => a.sort - b.sort)
            .map((fl) => ({
              id: fl.id,
              name: fl.name,
              defaultHeat: fl.value,
            }));
  }

  const refrigerantsByGwp: Record<
    string,
    Array<{ id: string; name: string; gwp: number | null }>
  > = {};
  for (const gwp of gwpEditions) {
    const seenGasNames = new Set<string>();
    refrigerantsByGwp[gwp.id] = bundle.gases
      .filter(
        (g) =>
          g.parent_id === gwp.id &&
          g.status === 1 &&
          !["CO2", "CH4", "N2O"].includes(g.name.trim().toUpperCase()),
      )
      .sort((a, b) => a.sort - b.sort)
      .filter((g) => {
        const key = g.name.trim().toLowerCase();
        if (seenGasNames.has(key)) return false;
        seenGasNames.add(key);
        return true;
      })
      .map((g) => ({ id: g.id, name: g.name, gwp: g.value }));
  }

  const steelGd4Parent = bundle.steels.find(
    (s) => s.slug === "qua-trinh-luyen-thep" && s.parent_id === null,
  );
  const steelFurnaces = steelGd4Parent
    ? bundle.steels
        .filter((s) => s.parent_id === steelGd4Parent.id && s.status === 1)
        .sort((a, b) => a.sort - b.sort)
        .map((s) => ({ id: s.id, name: s.name }))
    : [];

  const xlntRoot = bundle.emissions.find((e) => e.slug === "xu-ly-nuoc-thai");
  const leakageParents = xlntRoot
    ? bundle.emissions
        .filter((e) => e.parent_id === xlntRoot.id)
        .sort((a, b) => a.sort - b.sort)
        .map((parent) => ({
          id: parent.id,
          name: parent.name,
          children: bundle.emissions
            .filter((c) => c.parent_id === parent.id)
            .sort((a, b) => a.sort - b.sort)
            .map((c) => ({ id: c.id, name: c.name })),
        }))
    : [];

  const annuals = [...bundle.annuals]
    .sort((a, b) => a.sort - b.sort || a.year - b.year)
    .map((a) => ({ id: a.id, year: a.year, value: a.value }));

  const treeAges = [...bundle.greenTrees]
    .filter((t) => t.status === 1)
    .sort((a, b) => a.sort - b.sort)
    .map((t) => t.age_label);

  return {
    meta,
    totalTco2e,
    availableYears,
    pagination: {
      page: safePage,
      pageSize: safeSize,
      total: totalCount,
      totalPages,
    },
    rows,
    options: {
      emissions: childEmissions.map((e) => ({
        id: e.id,
        name: e.name,
        slug: e.slug,
      })),
      gwpEditions,
      fuelsByEmission,
      refrigerantsByGwp,
      leakageParents,
      steelFurnaces,
      annuals,
      treeAges,
    },
  };
}
