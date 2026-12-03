import type { SupportedScopeSlug } from "@/features/emissions/builders";

export interface CompanyWithPerms {
  id: string;
  name: string;
  permissions: {
    canView: boolean;
    canAdd: boolean;
    canEdit: boolean;
    canDelete: boolean;
    canExport: boolean;
  };
}

export interface InventoryRow {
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

export interface WorkspaceOptions {
  emissions: Array<{ id: string; name: string; slug: string }>;
  gwpEditions: Array<{ id: string; name: string }>;
  fuelsByEmission: Record<
    string,
    Array<{ id: string; name: string; defaultHeat: number | null }>
  >;
  refrigerantsByGwp: Record<
    string,
    Array<{ id: string; name: string; gwp: number | null }>
  >;
  leakageParents: Array<{
    id: string;
    name: string;
    children: Array<{ id: string; name: string }>;
  }>;
  steelFurnaces: Array<{ id: string; name: string }>;
  annuals: Array<{ id: string; year: number; value: number }>;
  treeAges: string[];
}

export interface ScopeWorkspacePayload {
  meta: {
    slug: SupportedScopeSlug;
    titleUpper: string;
    metricLabel: string;
    routePath: string;
    description: string;
    note: string;
  };
  totalTco2e: number;
  availableYears: number[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
  rows: InventoryRow[];
  options: WorkspaceOptions;
}

export interface EditRecordData {
  record: {
    id: string;
    company_id: string | null;
    emission_id: string | null;
    fuel_id: string | null;
    gas_id: string | null;
    gwp_id: string | null;
    annual_id: string | null;
    amount: number | null;
    unit: string | null;
    heat: number | null;
    use_default: boolean;
    start_date: string | null;
    end_date: string | null;
    note: string | null;
    document_path: string | null;
    status: 0 | 1;
    tree_age: number | null;
    tree_name: string | null;
    tree_type: string | null;
    tree_growth: string | null;
  };
  details: Array<{
    detail_kind: string;
    payload: Record<string, unknown>;
    total: number | null;
  }>;
  steels: Array<{
    steel_id: string | null;
    amount: number;
    total: number;
  }>;
}

export function formatVnNumber(value: number | null | undefined, maxDecimals = 2): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "0";
  return new Intl.NumberFormat("vi-VN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  }).format(value);
}

export function formatVnDate(isoDate: string | null | undefined): string {
  if (!isoDate) return "—";
  const parts = isoDate.slice(0, 10).split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}
