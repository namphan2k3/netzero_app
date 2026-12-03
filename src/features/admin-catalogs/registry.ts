export const ADMIN_CATALOG_RESOURCES = [
  "fueles",
  "gases",
  "annuals",
  "emissions",
  "factors",
  "leakages",
  "processes",
  "steels",
  "green_trees",
  "scopes",
] as const;

export type AdminCatalogResource = (typeof ADMIN_CATALOG_RESOURCES)[number];

export function isAdminCatalogResource(
  value: string,
): value is AdminCatalogResource {
  return (ADMIN_CATALOG_RESOURCES as readonly string[]).includes(value);
}

export type CatalogFieldType =
  | "text"
  | "number"
  | "textarea"
  | "richtext"
  | "image"
  | "select"
  | "boolean"
  | "status";

export type CatalogOptionSource =
  | "emissions"
  | "parentEmissions"
  | "fuels"
  | "gases"
  | "parentGases"
  | "processes"
  | "parentSteels"
  | "parentScopes";

export interface CatalogColumnDef {
  key: string;
  label: string;
  align?: "left" | "center" | "right";
  kind?: "text" | "number" | "status" | "boolean" | "date" | "relation";
  relationSource?: CatalogOptionSource;
}

export interface CatalogFieldDef {
  name: string;
  label: string;
  type: CatalogFieldType;
  required?: boolean;
  placeholder?: string;
  optionSource?: CatalogOptionSource;
  nullable?: boolean;
  step?: string;
}

export interface CatalogResourceConfig {
  resource: AdminCatalogResource;
  table:
    | "fuels"
    | "gases"
    | "annuals"
    | "emissions"
    | "factors"
    | "leakages"
    | "processes"
    | "steels"
    | "green_trees"
    | "scopes";
  title: string;
  singular: string;
  description: string;
  filterKey?: {
    param: string;
    field: string;
    label: string;
    optionSource: CatalogOptionSource;
  };
  columns: CatalogColumnDef[];
  fields: CatalogFieldDef[];
}

export const CATALOG_CONFIGS: Record<
  AdminCatalogResource,
  CatalogResourceConfig
> = {
  fueles: {
    resource: "fueles",
    table: "fuels",
    title: "Quản lý nhiên liệu",
    singular: "nhiên liệu",
    description:
      "Danh mục loại nhiên liệu, đơn vị chuẩn và nhiệt trị mặc định (TJ/1000 tấn & TJ/triệu lít) dùng cho Phạm vi 1 & Hơi.",
    columns: [
      { key: "name", label: "Tên nhiên liệu" },
      { key: "unit", label: "Đơn vị tính", align: "center" },
      { key: "value", label: "Nhiệt trị (TJ/1000 tấn)", align: "right", kind: "number" },
      { key: "value_million", label: "Nhiệt trị (TJ/triệu lít)", align: "right", kind: "number" },
      { key: "sort", label: "Thứ tự", align: "center", kind: "number" },
      { key: "status", label: "Trạng thái", align: "center", kind: "status" },
    ],
    fields: [
      { name: "name", label: "Tên nhiên liệu", type: "text", required: true },
      { name: "unit", label: "Đơn vị tính", type: "text", placeholder: "Nghìn tấn / Triệu lít" },
      { name: "value", label: "Nhiệt trị (TJ/1000 tấn)", type: "number", step: "any" },
      { name: "value_million", label: "Nhiệt trị (TJ/triệu lít)", type: "number", step: "any" },
      { name: "sort", label: "Thứ tự hiển thị", type: "number" },
      { name: "status", label: "Trạng thái", type: "status" },
    ],
  },
  gases: {
    resource: "gases",
    table: "gases",
    title: "Quản lý hệ số GWP",
    singular: "hệ số GWP / khí",
    description:
      "Ấn bản GWP (AR5, AR6) và hệ số tiềm năng nóng lên toàn cầu của từng khí (CO₂, CH₄, N₂O, Môi chất lạnh).",
    filterKey: {
      param: "parentId",
      field: "parent_id",
      label: "Ấn bản GWP cha",
      optionSource: "parentGases",
    },
    columns: [
      { key: "name", label: "Tên ấn bản / Loại khí" },
      { key: "parent_id", label: "Thuộc ấn bản", kind: "relation", relationSource: "parentGases" },
      { key: "value", label: "Hệ số GWP", align: "right", kind: "number" },
      { key: "is_default", label: "Mặc định", align: "center", kind: "boolean" },
      { key: "sort", label: "Thứ tự", align: "center", kind: "number" },
      { key: "status", label: "Trạng thái", align: "center", kind: "status" },
    ],
    fields: [
      { name: "name", label: "Tên ấn bản hoặc loại khí", type: "text", required: true },
      { name: "parent_id", label: "Ấn bản GWP cha (để trống nếu là ấn bản gốc)", type: "select", optionSource: "parentGases", nullable: true },
      { name: "value", label: "Giá trị GWP", type: "number", step: "any" },
      { name: "is_default", label: "Đặt làm mặc định", type: "boolean" },
      { name: "sort", label: "Thứ tự", type: "number" },
      { name: "status", label: "Trạng thái", type: "status" },
    ],
  },
  annuals: {
    resource: "annuals",
    table: "annuals",
    title: "Quản lý hệ số phát thải năm",
    singular: "hệ số phát thải lưới điện",
    description:
      "Hệ số phát thải lưới điện quốc gia Việt Nam (tCO₂/MWh) công bố theo từng năm áp dụng cho Phạm vi 2 – Điện.",
    columns: [
      { key: "year", label: "Năm", align: "center", kind: "number" },
      { key: "value", label: "Hệ số (tCO₂/MWh)", align: "right", kind: "number" },
      { key: "sort", label: "Thứ tự", align: "center", kind: "number" },
      { key: "updated_at", label: "Cập nhật", align: "center", kind: "date" },
    ],
    fields: [
      { name: "year", label: "Năm áp dụng", type: "number", required: true, placeholder: "2025" },
      { name: "value", label: "Giá trị hệ số (tCO₂/MWh)", type: "number", required: true, step: "any" },
      { name: "sort", label: "Thứ tự", type: "number" },
    ],
  },
  emissions: {
    resource: "emissions",
    table: "emissions",
    title: "Quản lý loại hình phát thải",
    singular: "loại hình phát thải",
    description:
      "Cây danh mục nguồn phát thải cha/con dùng cho Cố định, Di động, Rò rỉ (MCL/PCCC/XLNT) và Quá trình sản xuất.",
    filterKey: {
      param: "parentId",
      field: "parent_id",
      label: "Nhóm cha",
      optionSource: "parentEmissions",
    },
    columns: [
      { key: "name", label: "Tên loại hình phát thải" },
      { key: "parent_id", label: "Nhóm cha", kind: "relation", relationSource: "parentEmissions" },
      { key: "slug", label: "Slug" },
      { key: "value", label: "Hệ số mặc định", align: "right", kind: "number" },
      { key: "sort", label: "Thứ tự", align: "center", kind: "number" },
      { key: "status", label: "Trạng thái", align: "center", kind: "status" },
    ],
    fields: [
      { name: "name", label: "Tên loại hình phát thải", type: "text", required: true },
      { name: "slug", label: "Slug (tự tạo nếu để trống)", type: "text" },
      { name: "parent_id", label: "Nhóm phát thải cha", type: "select", optionSource: "emissions", nullable: true },
      { name: "value", label: "Giá trị hệ số (nếu có)", type: "number", step: "any" },
      { name: "is_default", label: "Mặc định", type: "boolean" },
      { name: "sort", label: "Thứ tự", type: "number" },
      { name: "status", label: "Trạng thái", type: "status" },
    ],
  },
  factors: {
    resource: "factors",
    table: "factors",
    title: "Quản lý hệ số phát thải (EF)",
    singular: "hệ số phát thải",
    description:
      "Bảng hệ số phát thải CO₂ / CH₄ / N₂O gắn theo Loại hình phát thải và Nhiên liệu (đã khắc phục lỗi 500 bản cũ).",
    filterKey: {
      param: "emissionId",
      field: "emission_id",
      label: "Loại hình phát thải",
      optionSource: "emissions",
    },
    columns: [
      { key: "name", label: "Tên khí / Hệ số" },
      { key: "emission_id", label: "Loại hình phát thải", kind: "relation", relationSource: "emissions" },
      { key: "fuel_id", label: "Nhiên liệu", kind: "relation", relationSource: "fuels" },
      { key: "process_id", label: "Quá trình SX", kind: "relation", relationSource: "processes" },
      { key: "value", label: "Giá trị EF", align: "right", kind: "number" },
      { key: "sort", label: "Thứ tự", align: "center", kind: "number" },
      { key: "status", label: "Trạng thái", align: "center", kind: "status" },
    ],
    fields: [
      { name: "name", label: "Tên khí / Hệ số (VD: CO2, CH4, N2O)", type: "text", required: true },
      { name: "emission_id", label: "Loại hình phát thải", type: "select", optionSource: "emissions", nullable: true },
      { name: "fuel_id", label: "Nhiên liệu", type: "select", optionSource: "fuels", nullable: true },
      { name: "process_id", label: "Quá trình (nếu có)", type: "select", optionSource: "processes", nullable: true },
      { name: "value", label: "Giá trị hệ số EF", type: "number", step: "any" },
      { name: "sort", label: "Thứ tự", type: "number" },
      { name: "status", label: "Trạng thái", type: "status" },
    ],
  },
  leakages: {
    resource: "leakages",
    table: "leakages",
    title: "Quản lý hệ số rò rỉ",
    singular: "hệ số rò rỉ",
    description:
      "Hệ số rò rỉ lắp đặt mới, vận hành, thải bỏ cho Môi chất lạnh và hệ số B₀ / MCF cho Xử lý nước thải.",
    filterKey: {
      param: "emissionId",
      field: "emission_id",
      label: "Nguồn phát thải rò rỉ",
      optionSource: "emissions",
    },
    columns: [
      { key: "gas_id", label: "Loại khí / MCL", kind: "relation", relationSource: "gases" },
      { key: "emission_id", label: "Nguồn rò rỉ", kind: "relation", relationSource: "emissions" },
      { key: "new_rate", label: "Lắp đặt mới", align: "right", kind: "number" },
      { key: "available_rate", label: "Vận hành", align: "right", kind: "number" },
      { key: "disposal_rate", label: "Thải bỏ", align: "right", kind: "number" },
      { key: "bo", label: "B₀ (XLNT)", align: "right", kind: "number" },
      { key: "mcf", label: "MCF (XLNT)", align: "right", kind: "number" },
      { key: "status", label: "Trạng thái", align: "center", kind: "status" },
    ],
    fields: [
      { name: "emission_id", label: "Nguồn phát thải rò rỉ", type: "select", optionSource: "emissions", nullable: true },
      { name: "gas_id", label: "Loại khí / Môi chất lạnh", type: "select", optionSource: "gases", nullable: true },
      { name: "new_rate", label: "Tỷ lệ lắp đặt mới (%)", type: "number", step: "any" },
      { name: "available_rate", label: "Tỷ lệ vận hành (%)", type: "number", step: "any" },
      { name: "disposal_rate", label: "Tỷ lệ thải bỏ (%)", type: "number", step: "any" },
      { name: "bo", label: "Hệ số B₀ (XLNT)", type: "number", step: "any" },
      { name: "mcf", label: "Hệ số MCF (XLNT)", type: "number", step: "any" },
      { name: "sort", label: "Thứ tự", type: "number" },
      { name: "status", label: "Trạng thái", type: "status" },
    ],
  },
  processes: {
    resource: "processes",
    table: "processes",
    title: "Quản lý quá trình sản xuất",
    singular: "hệ số quá trình sản xuất",
    description:
      "Hệ số công nghệ cho quá trình sản xuất công nghiệp (Xi măng, Khai thác than hầm lò / lộ thiên).",
    columns: [
      { key: "name", label: "Tên công đoạn / Hệ số" },
      { key: "slug", label: "Slug" },
      { key: "value", label: "Giá trị hệ số", align: "right", kind: "number" },
      { key: "process_type", label: "Phân loại", align: "center", kind: "number" },
      { key: "sort", label: "Thứ tự", align: "center", kind: "number" },
    ],
    fields: [
      { name: "name", label: "Tên quá trình / hệ số", type: "text", required: true },
      { name: "slug", label: "Slug (tự tạo nếu để trống)", type: "text" },
      { name: "value", label: "Giá trị hệ số", type: "number", step: "any" },
      { name: "process_type", label: "Mã phân loại (process_type)", type: "number" },
      { name: "is_default", label: "Mặc định", type: "boolean" },
      { name: "sort", label: "Thứ tự", type: "number" },
    ],
  },
  steels: {
    resource: "steels",
    table: "steels",
    title: "Quản lý hệ số QTSX thép",
    singular: "hệ số sản xuất thép",
    description:
      "4 giai đoạn luyện cốc, thiêu kết, luyện gang, luyện thép (EAF/BOF/OHF) cùng hệ số CO₂ và CH₄.",
    filterKey: {
      param: "parentId",
      field: "parent_id",
      label: "Giai đoạn cha",
      optionSource: "parentSteels",
    },
    columns: [
      { key: "name", label: "Tên giai đoạn / Công nghệ" },
      { key: "parent_id", label: "Thuộc giai đoạn", kind: "relation", relationSource: "parentSteels" },
      { key: "co2_factor", label: "Hệ số CO₂", align: "right", kind: "number" },
      { key: "ch4_factor", label: "Hệ số CH₄", align: "right", kind: "number" },
      { key: "sort", label: "Thứ tự", align: "center", kind: "number" },
      { key: "status", label: "Trạng thái", align: "center", kind: "status" },
    ],
    fields: [
      { name: "name", label: "Tên giai đoạn / Công nghệ lò", type: "text", required: true },
      { name: "slug", label: "Slug (tự tạo nếu để trống)", type: "text" },
      { name: "parent_id", label: "Giai đoạn cha", type: "select", optionSource: "parentSteels", nullable: true },
      { name: "unit", label: "Đơn vị", type: "text", placeholder: "Tấn" },
      { name: "step", label: "Mã bước (GD1..GD4)", type: "text" },
      { name: "co2_factor", label: "Hệ số CO₂", type: "number", step: "any" },
      { name: "ch4_factor", label: "Hệ số CH₄", type: "number", step: "any" },
      { name: "sort", label: "Thứ tự", type: "number" },
      { name: "status", label: "Trạng thái", type: "status" },
    ],
  },
  green_trees: {
    resource: "green_trees",
    table: "green_trees",
    title: "Quản lý hệ số hấp thụ cây xanh",
    singular: "mốc tuổi cây xanh",
    description:
      "Bảng 60 mốc tuổi hấp thụ CO₂ theo nhóm Gỗ cứng (HW Slow/Moderate/Fast) và Gỗ mềm/Lá kim (Conifer Slow/Moderate/Fast).",
    columns: [
      { key: "age_label", label: "Tuổi cây", align: "center" },
      { key: "hw_s", label: "HW Slow", align: "right", kind: "number" },
      { key: "hw_m", label: "HW Mod", align: "right", kind: "number" },
      { key: "hw_f", label: "HW Fast", align: "right", kind: "number" },
      { key: "c_s", label: "Con Slow", align: "right", kind: "number" },
      { key: "c_m", label: "Con Mod", align: "right", kind: "number" },
      { key: "c_f", label: "Con Fast", align: "right", kind: "number" },
      { key: "status", label: "Trạng thái", align: "center", kind: "status" },
    ],
    fields: [
      { name: "age_label", label: "Nhãn tuổi cây (VD: 1, 2, ... 60)", type: "text", required: true },
      { name: "hw_s", label: "Gỗ cứng – Tăng trưởng Thấp (HW Slow)", type: "number", step: "any" },
      { name: "hw_m", label: "Gỗ cứng – Trung bình (HW Moderate)", type: "number", step: "any" },
      { name: "hw_f", label: "Gỗ cứng – Cao (HW Fast)", type: "number", step: "any" },
      { name: "c_s", label: "Gỗ mềm – Thấp (Conifer Slow)", type: "number", step: "any" },
      { name: "c_m", label: "Gỗ mềm – Trung bình (Conifer Moderate)", type: "number", step: "any" },
      { name: "c_f", label: "Gỗ mềm – Cao (Conifer Fast)", type: "number", step: "any" },
      { name: "sort", label: "Thứ tự", type: "number" },
      { name: "status", label: "Trạng thái", type: "status" },
    ],
  },
  scopes: {
    resource: "scopes",
    table: "scopes",
    title: "Quản lý phạm vi phát thải",
    singular: "phạm vi",
    description:
      "Cấu hình tên, mô tả giới thiệu, lưu ý hướng dẫn và thứ tự cho Phạm vi 1, Phạm vi 2, Phạm vi 3, Cây xanh và Kết quả.",
    filterKey: {
      param: "parentId",
      field: "parent_id",
      label: "Phạm vi cha",
      optionSource: "parentScopes",
    },
    columns: [
      { key: "name", label: "Tên phạm vi / Nguồn" },
      { key: "description", label: "Giới thiệu" },
      { key: "note", label: "Lưu ý" },
      { key: "sort", label: "Thứ tự", align: "center", kind: "number" },
      { key: "status", label: "Trạng thái", align: "center", kind: "status" },
    ],
    fields: [
      { name: "name", label: "Tên phạm vi / nguồn", type: "text", required: true },
      { name: "slug", label: "Slug (tự tạo nếu để trống)", type: "text" },
      { name: "parent_id", label: "Phạm vi cha", type: "select", optionSource: "parentScopes", nullable: true },
      { name: "scope_type", label: "Mã loại phạm vi (scope_type)", type: "number" },
      { name: "emission_legacy_id", label: "Mã nguồn phát thải liên kết (emission_id)", type: "number" },
      { name: "description", label: "Giới thiệu (hiển thị đầu trang tính toán)", type: "richtext" },
      { name: "note", label: "Lưu ý quan trọng", type: "richtext" },
      { name: "image_url", label: "Ảnh nền / Ảnh minh họa", type: "image" },
      { name: "sort", label: "Thứ tự", type: "number" },
      { name: "status", label: "Trạng thái", type: "status" },
    ],
  },
};
