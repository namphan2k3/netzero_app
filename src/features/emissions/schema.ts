import { z } from "zod";
import {
  emissionDetailItemRowSchema,
  emissionRecordRowSchema,
  emissionSteelItemRowSchema,
} from "@/lib/db-schemas";

export const emissionRecordSchema = emissionRecordRowSchema;
export const emissionDetailItemSchema = emissionDetailItemRowSchema;
export const emissionSteelItemSchema = emissionSteelItemRowSchema;

export type EmissionRecordEntity = z.infer<typeof emissionRecordSchema>;
export type EmissionDetailItemEntity = z.infer<typeof emissionDetailItemSchema>;
export type EmissionSteelItemEntity = z.infer<typeof emissionSteelItemSchema>;

export interface EmissionRecordWithDetails {
  record: EmissionRecordEntity;
  details: EmissionDetailItemEntity[];
  steels: EmissionSteelItemEntity[];
}

export interface EmissionListFilter {
  companyIds: string[];
  scopeId?: string;
  year?: number;
  status?: 0 | 1;
}

export interface NewEmissionRecordPayload {
  id?: string;
  name: string | null;
  customer_id: string;
  company_id: string;
  scope_id: string | null;
  emission_id: string | null;
  fuel_id: string | null;
  gas_id: string | null;
  gwp_id: string | null;
  process_id: string | null;
  annual_id: string | null;
  source_label: string | null;
  amount: number | null;
  unit: string | null;
  heat: number | null;
  use_default: boolean;
  start_date: string | null;
  end_date: string | null;
  note: string | null;
  document_path: string | null;
  co2: number | null;
  ch4: number | null;
  n2o: number | null;
  result: number;
  status: 0 | 1;
  tree_age: number | null;
  tree_name: string | null;
  tree_type: string | null;
  tree_growth: string | null;
  detail_items?: Array<{
    detail_kind: EmissionDetailItemEntity["detail_kind"];
    payload: Record<string, unknown>;
    total: number | null;
  }>;
  steel_items?: Array<{
    steel_id: string | null;
    amount: number;
    total: number;
  }>;
}

export interface MonthlyEmissionPoint {
  monthNum: number;
  totalTco2e: number;
}

export interface ScopeSummaryRow {
  parentScopeId: string;
  parentScopeName: string;
  parentScopeSlug: string;
  currentYearTotal: number;
  previousYearTotal: number;
}

export interface YearlyCompanyEmissionRow {
  year: number;
  totalsByCompany: Record<string, number>;
}

export interface RecentActivityItem {
  id: string;
  title: string;
  companyId: string;
  companyName: string;
  scopeName: string;
  scopeHref: string;
  result: number;
  endDate: string | null;
  createdAt: string;
}

export interface DashboardBundle {
  year: number;
  availableYears: number[];
  kpi: {
    total: number;
    prevTotal: number;
    scope1: number;
    prevScope1: number;
    scope2: number;
    prevScope2: number;
    scope3: number;
    prevScope3: number;
  };
  monthlySeries: MonthlyEmissionPoint[];
  yearlyByCompany: YearlyCompanyEmissionRow[];
  activities: {
    items: RecentActivityItem[];
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
}

export const fixedCombustionBatchInputSchema = z.object({
  companyId: z.string().uuid(),
  scopeId: z.string().uuid(),
  emissionId: z.string().uuid(),
  gwpId: z.string().uuid(),
  startDate: z.string().min(10),
  endDate: z.string().min(10),
  note: z.string().nullable().optional(),
  documentPath: z.string().nullable().optional(),
  status: z.union([z.literal(0), z.literal(1)]).default(1),
  rows: z
    .array(
      z.object({
        fuelId: z.string().uuid(),
        amountUse: z.union([z.number(), z.string()]),
        unit: z.string().default("Nghìn tấn"),
        useDefault: z.boolean().default(true),
        customHeatingValue: z.union([z.number(), z.string()]).optional(),
        unitValue: z.string().default("TJ / 1000 tấn"),
      }),
    )
    .min(1),
});

export type FixedCombustionBatchInput = z.infer<
  typeof fixedCombustionBatchInputSchema
>;
