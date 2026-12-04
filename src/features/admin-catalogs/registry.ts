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
  | "emissionsByLegacyId"
  | "fuels"
  | "activeFuels"
  | "gases"
  | "parentGases"
  | "gasNames"
  | "processes"
  | "steelProcesses"
  | "otherProcesses"
  | "parentSteels"
  | "parentScopes"
  | "fuelUnits";

export interface CatalogColumnDef {
  key: string;
  label: string;
  align?: "left" | "center" | "right";
  kind?:
    | "text"
    | "number"
    | "status"
    | "boolean"
    | "date"
    | "relation"
    | "image"
    | "html";
  relationSource?: CatalogOptionSource;
  emptyFallback?: string;
}

export interface CatalogFieldDef {
  name: string;
  label: string;
  type: CatalogFieldType;
  required?: boolean;
  readOnlyOnEdit?: boolean;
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
  panelTitle: string;
  singular: string;
  createButtonLabel: string;
  description: string;
  allowCreate: boolean;
  allowDelete: boolean;
  filterKey?: {
    param: string;
    field: string;
    label: string;
    optionSource: CatalogOptionSource;
  };
  columns: CatalogColumnDef[];
  fields: CatalogFieldDef[];
  parentFields?: CatalogFieldDef[];
}

export const CATALOG_CONFIGS: Record<
  AdminCatalogResource,
  CatalogResourceConfig
> = {
  fueles: {
    resource: "fueles",
    table: "fuels",
    title: "Quản lý loại nhiên liệu",
    panelTitle: "Danh sách loại nhiên liệu",
    singular: "loại nhiên liệu",
    createButtonLabel: "Thêm loại nhiên liệu",
    description: "",
    allowCreate: true,
    allowDelete: true,
    columns: [
      { key: "name", label: "Tên nhiên liệu", align: "left" },
      { key: "unit", label: "Đơn vị tính", align: "center" },
      { key: "value", label: "Nhiệt trị (Tj/1000 tấn)", align: "center", kind: "number" },
      { key: "value_million", label: "Nhiệt trị (Tj/triệu lít)", align: "center", kind: "number" },
      { key: "sort", label: "Thứ tự", align: "center", kind: "number" },
      { key: "created_at", label: "Thêm lúc", align: "center", kind: "date" },
      { key: "updated_at", label: "Cập nhật", align: "center", kind: "date" },
      { key: "status", label: "Trạng thái", align: "center", kind: "status" },
    ],
    fields: [
      { name: "name", label: "Tên nhiên liệu", type: "text", required: true, placeholder: "Nhập tên nhiên liệu" },
      { name: "unit", label: "Đơn vị tính", type: "select", required: true, optionSource: "fuelUnits" },
      { name: "value", label: "Nhiệt trị theo IPCC (Tj/1000 tấn)", type: "number", required: true, step: "any", placeholder: "Nhập nhiệt trị" },
      { name: "value_million", label: "Nhiệt trị theo IPCC (Tj/triệu lít)", type: "number", required: true, step: "any", placeholder: "Nhập nhiệt trị" },
      { name: "sort", label: "Thứ tự", type: "number", placeholder: "0" },
      { name: "status", label: "Trạng thái", type: "status", required: true },
    ],
  },
  gases: {
    resource: "gases",
    table: "gases",
    title: "Quản lý hệ số GWP",
    panelTitle: "Danh sách hệ số GWP",
    singular: "hệ số GWP",
    createButtonLabel: "Thêm hệ số GWP",
    description: "",
    allowCreate: true,
    allowDelete: false,
    columns: [
      { key: "name", label: "Hệ số GWP", align: "left" },
      { key: "parent_id", label: "Ấn bản cha", align: "left", kind: "relation", relationSource: "parentGases" },
      { key: "value", label: "Giá trị GWP", align: "right", kind: "number" },
      { key: "sort", label: "Thứ tự", align: "center", kind: "number" },
      { key: "created_at", label: "Thêm lúc", align: "center", kind: "date" },
      { key: "updated_at", label: "Cập nhật", align: "center", kind: "date" },
      { key: "status", label: "Trạng thái", align: "center", kind: "status" },
    ],
    parentFields: [
      { name: "name", label: "Tên hệ số GWP", type: "text", required: true, placeholder: "VD: AR5, AR6" },
      { name: "sort", label: "Thứ tự", type: "number", required: true, placeholder: "0" },
      { name: "status", label: "Trạng thái", type: "status", required: true },
    ],
    fields: [
      { name: "parent_id", label: "Loại hệ số GWP", type: "select", required: true, optionSource: "parentGases" },
      { name: "name", label: "Tên khí", type: "text", required: true, placeholder: "Nhập tên khí" },
      { name: "value", label: "Giá trị", type: "number", required: true, step: "any", placeholder: "Nhập giá trị" },
      { name: "sort", label: "Thứ tự", type: "number", required: true, placeholder: "Nhập thứ tự" },
      { name: "status", label: "Trạng thái hiển thị", type: "status", required: true },
    ],
  },
  annuals: {
    resource: "annuals",
    table: "annuals",
    title: "Quản lý hệ số phát thải của năm",
    panelTitle: "Danh sách hệ số phát thải của năm",
    singular: "hệ số phát thải của năm",
    createButtonLabel: "Thêm hệ số phát thải của năm",
    description: "",
    allowCreate: true,
    allowDelete: true,
    columns: [
      { key: "year", label: "Năm", align: "center" },
      { key: "value", label: "Giá trị", align: "center", kind: "number" },
      { key: "sort", label: "Thứ tự", align: "center", kind: "number" },
      { key: "created_at", label: "Thêm lúc", align: "center", kind: "date" },
      { key: "updated_at", label: "Cập nhật", align: "center", kind: "date" },
    ],
    fields: [
      { name: "year", label: "Năm", type: "number", required: true, placeholder: "2025" },
      { name: "value", label: "Giá trị", type: "number", required: true, step: "any", placeholder: "0.6592" },
      { name: "sort", label: "Thứ tự", type: "number", placeholder: "0" },
    ],
  },
  emissions: {
    resource: "emissions",
    table: "emissions",
    title: "Quản lý loại hình phát thải",
    panelTitle: "Danh sách loại hình phát thải",
    singular: "nguồn phát thải",
    createButtonLabel: "Thêm nguồn phát thải",
    description: "",
    allowCreate: true,
    allowDelete: false,
    columns: [
      { key: "name", label: "Loại hình phát thải", align: "left" },
      { key: "parent_id", label: "Nhóm cha", align: "left", kind: "relation", relationSource: "parentEmissions" },
      { key: "sort", label: "Thứ tự", align: "center", kind: "number" },
      { key: "created_at", label: "Thêm lúc", align: "center", kind: "date" },
      { key: "updated_at", label: "Cập nhật", align: "center", kind: "date" },
      { key: "status", label: "Trạng thái", align: "center", kind: "status" },
    ],
    parentFields: [
      { name: "name", label: "Tên nguồn phát thải", type: "text", required: true, readOnlyOnEdit: true, placeholder: "Nhập tên nguồn phát thải" },
      { name: "sort", label: "Thứ tự", type: "number", required: true, placeholder: "0" },
      { name: "status", label: "Trạng thái", type: "status", required: true },
    ],
    fields: [
      { name: "parent_id", label: "Nguồn phát thải", type: "select", required: true, optionSource: "parentEmissions" },
      { name: "name", label: "Tên loại hình phát thải", type: "text", required: true, placeholder: "Nhập tên loại" },
      { name: "sort", label: "Thứ tự", type: "number", required: true, placeholder: "Nhập thứ tự" },
      { name: "status", label: "Trạng thái hiển thị", type: "status", required: true },
    ],
  },
  factors: {
    resource: "factors",
    table: "factors",
    title: "Quản lý hệ số phát thải",
    panelTitle: "Danh sách hệ số phát thải",
    singular: "hệ số phát thải",
    createButtonLabel: "Thêm hệ số phát thải",
    description: "",
    allowCreate: true,
    allowDelete: true,
    filterKey: {
      param: "emissionId",
      field: "emission_id",
      label: "Loại hình phát thải",
      optionSource: "emissions",
    },
    columns: [
      { key: "fuel_id", label: "Loại nhiên liệu", align: "left", kind: "relation", relationSource: "fuels" },
      { key: "name", label: "Hệ số phát thải", align: "center" },
      { key: "value", label: "Giá trị", align: "center", kind: "number" },
      { key: "sort", label: "Thứ tự", align: "center", kind: "number" },
      { key: "created_at", label: "Thêm lúc", align: "center", kind: "date" },
      { key: "updated_at", label: "Cập nhật", align: "center", kind: "date" },
      { key: "status", label: "Trạng thái", align: "center", kind: "status" },
    ],
    fields: [
      { name: "emission_id", label: "Loại hình phát thải", type: "select", optionSource: "emissions", nullable: true },
      { name: "fuel_id", label: "Loại nhiên liệu", type: "select", required: true, optionSource: "activeFuels", nullable: true },
      { name: "name", label: "Tên hệ số", type: "select", required: true, optionSource: "gasNames" },
      { name: "value", label: "Giá trị", type: "number", required: true, step: "any", placeholder: "Nhập giá trị" },
      { name: "sort", label: "Thứ tự", type: "number", required: true, placeholder: "0" },
      { name: "status", label: "Trạng thái", type: "status", required: true },
    ],
  },
  leakages: {
    resource: "leakages",
    table: "leakages",
    title: "Quản lý hệ số rò rỉ",
    panelTitle: "Danh sách hệ số rò rỉ",
    singular: "hệ số rò rỉ",
    createButtonLabel: "Thêm hệ số rò rỉ",
    description: "",
    allowCreate: true,
    allowDelete: true,
    filterKey: {
      param: "emissionId",
      field: "emission_id",
      label: "Nguồn rò rỉ",
      optionSource: "emissions",
    },
    columns: [
      { key: "gas_id", label: "Loại khí", align: "left", kind: "relation", relationSource: "gases", emptyFallback: "Dùng chung" },
      { key: "new_rate", label: "Lượng lắp đặt mới", align: "center", kind: "number" },
      { key: "available_rate", label: "Lượng có trong hệ thống", align: "center", kind: "number" },
      { key: "disposal_rate", label: "Lượng có thải bỏ", align: "center", kind: "number" },
      { key: "sort", label: "Thứ tự", align: "center", kind: "number" },
      { key: "created_at", label: "Thêm lúc", align: "center", kind: "date" },
      { key: "updated_at", label: "Cập nhật", align: "center", kind: "date" },
      { key: "status", label: "Trạng thái", align: "center", kind: "status" },
    ],
    fields: [
      { name: "new_rate", label: "Lượng lắp đặt mới", type: "number", required: true, step: "any", placeholder: "Nhập %" },
      { name: "available_rate", label: "Lượng có trong hệ thống", type: "number", required: true, step: "any", placeholder: "Nhập %" },
      { name: "disposal_rate", label: "Lượng thải bỏ", type: "number", required: true, step: "any", placeholder: "Nhập %" },
      { name: "sort", label: "Thứ tự", type: "number", required: true, placeholder: "0" },
      { name: "status", label: "Trạng thái", type: "status", required: true },
    ],
  },
  processes: {
    resource: "processes",
    table: "processes",
    title: "Quản lý quá trình sản xuất",
    panelTitle: "Danh sách quá trình sản xuất",
    singular: "quá trình sản xuất",
    createButtonLabel: "Thêm quá trình sản xuất",
    description: "",
    allowCreate: true,
    allowDelete: true,
    columns: [
      { key: "name", label: "Tên quá trình", align: "left" },
      { key: "value", label: "Giá trị", align: "center", kind: "number" },
      { key: "process_type", label: "Phân loại", align: "center", kind: "number" },
      { key: "sort", label: "Thứ tự", align: "center", kind: "number" },
      { key: "created_at", label: "Thêm lúc", align: "center", kind: "date" },
      { key: "updated_at", label: "Cập nhật", align: "center", kind: "date" },
    ],
    fields: [
      { name: "name", label: "Tên quá trình", type: "text", required: true },
      { name: "value", label: "Giá trị hệ số", type: "number", step: "any" },
      { name: "process_type", label: "Phân loại (0: Thép, 1: Khác)", type: "number" },
      { name: "sort", label: "Thứ tự", type: "number" },
    ],
  },
  steels: {
    resource: "steels",
    table: "steels",
    title: "Quản lý hệ số phát thải sản xuất thép",
    panelTitle: "Danh sách hệ số phát thải sản xuất thép",
    singular: "giai đoạn sản xuất thép",
    createButtonLabel: "Thêm giai đoạn",
    description: "",
    allowCreate: true,
    allowDelete: false,
    columns: [
      { key: "name", label: "Tên giai đoạn", align: "left" },
      { key: "sort", label: "Thứ tự", align: "center", kind: "number" },
      { key: "created_at", label: "Thêm lúc", align: "center", kind: "date" },
      { key: "updated_at", label: "Cập nhật", align: "center", kind: "date" },
      { key: "status", label: "Trạng thái", align: "center", kind: "status" },
    ],
    parentFields: [
      { name: "name", label: "Giai đoạn", type: "text", required: true, placeholder: "Nhập tên giai đoạn" },
      { name: "sort", label: "Thứ tự", type: "number", required: true, placeholder: "0" },
      { name: "status", label: "Trạng thái", type: "status", required: true },
    ],
    fields: [
      { name: "name", label: "Tên hệ số", type: "textarea", required: true, placeholder: "Nhập tên hệ số" },
      { name: "unit", label: "Đơn vị tính", type: "text", required: true, placeholder: "Nhập giá trị" },
      { name: "step", label: "Bậc HSPT", type: "text", required: true, placeholder: "Nhập giá trị" },
      { name: "co2_factor", label: "HSPT CO2", type: "number", required: true, step: "any", placeholder: "Nhập giá trị" },
      { name: "ch4_factor", label: "HSPT CH4", type: "number", required: true, step: "any", placeholder: "Nhập giá trị" },
      { name: "sort", label: "Thứ tự", type: "number", required: true, placeholder: "Nhập thứ tự" },
      { name: "status", label: "Trạng thái hiển thị", type: "status", required: true },
    ],
  },
  green_trees: {
    resource: "green_trees",
    table: "green_trees",
    title: "Quản lý hệ số hấp thụ của cây xanh",
    panelTitle: "Danh sách hệ số hấp thụ của cây xanh",
    singular: "hệ số hấp thụ cây xanh",
    createButtonLabel: "Thêm hệ số hấp thụ của cây xanh",
    description: "",
    allowCreate: true,
    allowDelete: true,
    columns: [
      { key: "age_label", label: "Tuổi cây", align: "center" },
      { key: "hw_s", label: "HW Slow", align: "center", kind: "number" },
      { key: "hw_m", label: "HW Moderate", align: "center", kind: "number" },
      { key: "hw_f", label: "HW Fast", align: "center", kind: "number" },
      { key: "c_s", label: "Conifer Slow", align: "center", kind: "number" },
      { key: "c_m", label: "Conifer Moderate", align: "center", kind: "number" },
      { key: "c_f", label: "Conifer Fast", align: "center", kind: "number" },
      { key: "sort", label: "Thứ tự", align: "center", kind: "number" },
      { key: "created_at", label: "Thêm lúc", align: "center", kind: "date" },
      { key: "updated_at", label: "Cập nhật", align: "center", kind: "date" },
      { key: "status", label: "Trạng thái", align: "center", kind: "status" },
    ],
    fields: [
      { name: "age_label", label: "Tuổi cây", type: "number", required: true, step: "any", placeholder: "Nhập tuổi cây" },
      { name: "hw_s", label: "HW Slow", type: "number", required: true, step: "any" },
      { name: "hw_m", label: "HW Moderate", type: "number", required: true, step: "any" },
      { name: "hw_f", label: "HW Fast", type: "number", required: true, step: "any" },
      { name: "c_s", label: "Conifer Slow", type: "number", required: true, step: "any" },
      { name: "c_m", label: "Conifer Moderate", type: "number", required: true, step: "any" },
      { name: "c_f", label: "Conifer Fast", type: "number", required: true, step: "any" },
      { name: "sort", label: "Thứ tự", type: "number", required: true, placeholder: "Thứ tự" },
      { name: "status", label: "Trạng thái", type: "status", required: true },
    ],
  },
  scopes: {
    resource: "scopes",
    table: "scopes",
    title: "Quản lý phạm vi",
    panelTitle: "Danh sách phạm vi",
    singular: "phạm vi",
    createButtonLabel: "Thêm phạm vi",
    description: "",
    allowCreate: false,
    allowDelete: false,
    columns: [
      { key: "name", label: "Tên nguồn", align: "left" },
      { key: "image_url", label: "Hình ảnh background", align: "center", kind: "image" },
      { key: "description", label: "Giới thiệu", align: "left", kind: "html" },
      { key: "note", label: "Lưu ý", align: "left", kind: "html" },
      { key: "emission_legacy_id", label: "Loại hình phát thải", align: "center", kind: "relation", relationSource: "emissionsByLegacyId" },
      { key: "sort", label: "Thứ tự", align: "center", kind: "number" },
      { key: "status", label: "Trạng thái", align: "center", kind: "status" },
    ],
    fields: [
      { name: "name", label: "Tên nguồn", type: "text", required: true, readOnlyOnEdit: true },
      { name: "image_url", label: "Hình ảnh background", type: "image", placeholder: "/images/background-dashboard.png" },
      { name: "description", label: "Giới thiệu", type: "richtext" },
      { name: "note", label: "Lưu ý", type: "richtext" },
      { name: "emission_legacy_id", label: "Loại hình phát thải", type: "select", optionSource: "emissionsByLegacyId", nullable: true },
      { name: "sort", label: "Thứ tự", type: "number", required: true },
      { name: "status", label: "Trạng thái", type: "status", required: true },
    ],
  },
};
