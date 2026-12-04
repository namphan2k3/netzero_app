import type { MasterDataBundle } from "@/features/master-data/schema";

export const SPREADSHEET_TYPES = [
  "fixed",
  "mobile",
  "leak-mcl",
  "leak-pccc",
  "leak-xlnt",
  "process-cement",
  "process-steel",
  "process-coal",
  "electricity",
  "steam",
  "green-tree",
] as const;

export type SpreadsheetType = (typeof SPREADSHEET_TYPES)[number];

export function isSpreadsheetType(val: string): val is SpreadsheetType {
  return (SPREADSHEET_TYPES as readonly string[]).includes(val);
}

export const SPREADSHEET_META: Record<
  SpreadsheetType,
  { label: string; fileSlug: string; scopeSlug: string }
> = {
  fixed: {
    label: "Phạm vi 1 – Nguồn cố định",
    fileSlug: "mau-import-nguon-co-dinh",
    scopeSlug: "nguon-co-dinh",
  },
  mobile: {
    label: "Phạm vi 1 – Nguồn di động",
    fileSlug: "mau-import-nguon-di-dong",
    scopeSlug: "nguon-di-dong",
  },
  "leak-mcl": {
    label: "Phạm vi 1 – Rò rỉ Môi chất lạnh (MCL)",
    fileSlug: "mau-import-nguon-ro-ri-moi-chat-lanh",
    scopeSlug: "nguon-ro-ri",
  },
  "leak-pccc": {
    label: "Phạm vi 1 – Rò rỉ Bình chữa cháy CO₂ (PCCC)",
    fileSlug: "mau-import-nguon-ro-ri-binh-chua-chay",
    scopeSlug: "nguon-ro-ri",
  },
  "leak-xlnt": {
    label: "Phạm vi 1 – Rò rỉ Xử lý nước thải (XLNT)",
    fileSlug: "mau-import-nguon-ro-ri-xu-ly-nuoc-thai",
    scopeSlug: "nguon-ro-ri",
  },
  "process-cement": {
    label: "Phạm vi 1 – Sản xuất xi măng (12 tháng)",
    fileSlug: "mau-import-san-xuat-xi-mang",
    scopeSlug: "phat-thai-tu-qua-trinh-san-xuat",
  },
  "process-steel": {
    label: "Phạm vi 1 – Sản xuất thép (4 giai đoạn)",
    fileSlug: "mau-import-san-xuat-thep",
    scopeSlug: "phat-thai-tu-qua-trinh-san-xuat",
  },
  "process-coal": {
    label: "Phạm vi 1 – Khai thác than",
    fileSlug: "mau-import-khai-thac-than",
    scopeSlug: "phat-thai-tu-qua-trinh-san-xuat",
  },
  electricity: {
    label: "Phạm vi 2 – Điện đã mua",
    fileSlug: "mau-import-phat-thai-dien",
    scopeSlug: "phat-thai-gian-tiep-dien",
  },
  steam: {
    label: "Phạm vi 2 – Năng lượng hơi",
    fileSlug: "mau-import-phat-thai-hoi",
    scopeSlug: "phat-thai-gian-tiep-hoi",
  },
  "green-tree": {
    label: "Hấp thụ từ cây xanh",
    fileSlug: "mau-import-hap-thu-cay-xanh",
    scopeSlug: "hap-thu-tu-cay-xanh",
  },
};

export interface ImportRowError {
  rowNumber: number;
  column: string;
  message: string;
}

export interface TemplateBuildContext {
  bundle: MasterDataBundle;
  companies: Array<{ id: string; name: string }>;
}

export interface ImportParseContext {
  customerId: string;
  bundle: MasterDataBundle;
  writableCompanies: Array<{ id: string; name: string }>;
}

export const STATUS_OPTIONS = ["Bản Nháp", "Hoàn Thiện"] as const;
export const YES_NO_OPTIONS = ["Có", "Không"] as const;
export const COMBUSTION_UNITS = [
  "Nghìn tấn",
  "Triệu lít",
  "Nghìn m3",
  "TJ",
] as const;
export const TREE_TYPES_VN = ["Gỗ cứng", "Lá kim"] as const;
export const TREE_GROWTH_VN = ["Thấp", "Trung bình", "Cao"] as const;
