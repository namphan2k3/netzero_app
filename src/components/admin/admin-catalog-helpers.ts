import type { CatalogColumnDef } from "@/features/admin-catalogs/registry";
import { decodeHtmlToText } from "@/lib/format";
import type { ClientOptionsMap } from "./admin-catalog-modal";

export const EMPTY_CATALOG_OPTIONS: ClientOptionsMap = {
  emissions: [],
  parentEmissions: [],
  emissionsByLegacyId: [],
  fuels: [],
  activeFuels: [],
  gases: [],
  parentGases: [],
  gasNames: [],
  processes: [],
  steelProcesses: [],
  otherProcesses: [],
  parentSteels: [],
  parentScopes: [],
  fuelUnits: [],
};

export const XLNT_LEAKAGE_COLUMNS: CatalogColumnDef[] = [
  { key: "emission_id", label: "Loại nước thải", align: "left", kind: "relation", relationSource: "emissions" },
  { key: "bo", label: "Giá trị BO", align: "center", kind: "number" },
  { key: "mcf", label: "Giá trị MCF", align: "center", kind: "number" },
  { key: "sort", label: "Thứ tự", align: "center", kind: "number" },
  { key: "created_at", label: "Thêm lúc", align: "center", kind: "date" },
  { key: "updated_at", label: "Cập nhật", align: "center", kind: "date" },
  { key: "status", label: "Trạng thái", align: "center", kind: "status" },
];

export function formatAdminDateTime(raw: unknown): string {
  if (typeof raw !== "string" || !raw) return "—";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const mo = String(d.getMonth() + 1).padStart(2, "0");
  return `${hh}:${mm} ${dd}/${mo}/${d.getFullYear()}`;
}

export function formatCatalogCellValue(
  row: Record<string, unknown>,
  col: CatalogColumnDef,
  options: ClientOptionsMap,
): string {
  const val = row[col.key];
  if (val === null || val === undefined || val === "") {
    return col.emptyFallback ?? "—";
  }
  if (col.kind === "relation" && col.relationSource) {
    const match = (options[col.relationSource] ?? []).find(
      (o) => o.value === String(val),
    );
    return match ? match.label : String(val);
  }
  if (col.kind === "number") {
    const n = Number(val);
    return Number.isFinite(n)
      ? n.toLocaleString("en-US", {
          useGrouping: false,
          maximumFractionDigits: 6,
        })
      : String(val);
  }
  if (col.kind === "date") {
    return formatAdminDateTime(val);
  }
  if (col.kind === "html") {
    return typeof val === "string" ? decodeHtmlToText(val) || "—" : "—";
  }
  return String(val);
}
