import "server-only";
import { z } from "zod";
import { createSupabaseActorClient, getSupabaseClient } from "@/lib/supabase";
import { translatePgError } from "@/lib/types";
import type { EmissionRepository } from "./repository";
import {
  emissionDetailItemSchema,
  emissionRecordSchema,
  emissionSteelItemSchema,
  type MonthlyEmissionPoint,
  type ScopeSummaryRow,
} from "./schema";

export const dbEmissionRepo: EmissionRepository = {
  async list(filter) {
    if (!filter.companyIds.length) return [];
    const supabase = getSupabaseClient();
    let query = supabase
      .from("emission_records")
      .select("*")
      .in("company_id", filter.companyIds)
      .is("deleted_at", null)
      .order("created_at", { ascending: false });

    if (filter.scopeId) query = query.eq("scope_id", filter.scopeId);
    if (filter.status !== undefined) query = query.eq("status", filter.status);
    if (filter.year) {
      query = query
        .gte("end_date", `${filter.year}-01-01`)
        .lte("end_date", `${filter.year}-12-31`);
    }

    const { data, error } = await query;
    if (error) throw new Error(translatePgError(error));
    return z.array(emissionRecordSchema).parse(data ?? []);
  },

  async findById(recordId) {
    const supabase = getSupabaseClient();
    const { data: rec, error } = await supabase
      .from("emission_records")
      .select("*")
      .eq("id", recordId)
      .is("deleted_at", null)
      .maybeSingle();
    if (error) throw new Error(translatePgError(error));
    if (!rec) return null;

    const [detailsRes, steelsRes] = await Promise.all([
      supabase.from("emission_detail_items").select("*").eq("record_id", recordId),
      supabase.from("emission_steel_items").select("*").eq("record_id", recordId),
    ]);
    if (detailsRes.error) throw new Error(translatePgError(detailsRes.error));
    if (steelsRes.error) throw new Error(translatePgError(steelsRes.error));

    return {
      record: emissionRecordSchema.parse(rec),
      details: z.array(emissionDetailItemSchema).parse(detailsRes.data ?? []),
      steels: z.array(emissionSteelItemSchema).parse(steelsRes.data ?? []),
    };
  },

  async createBatch(records, actorId) {
    const supabase = createSupabaseActorClient(actorId ?? null);
    const { data, error } = await supabase.rpc("create_emission_batch", {
      p_records: records,
    });
    if (error) throw new Error(translatePgError(error));
    return z.array(z.string().uuid()).parse(data ?? []);
  },

  async bulkSoftDelete(recordIds, allowedCompanyIds, actorId) {
    const supabase = createSupabaseActorClient(actorId ?? null);
    const { data, error } = await supabase.rpc("bulk_soft_delete_emissions", {
      p_record_ids: recordIds,
      p_company_ids: allowedCompanyIds,
    });
    if (error) throw new Error(translatePgError(error));
    return typeof data === "number" ? data : 0;
  },

  async getMonthlySummary(companyIds, year): Promise<MonthlyEmissionPoint[]> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.rpc("get_company_monthly_emissions", {
      p_company_ids: companyIds,
      p_year: year,
    });
    if (error) throw new Error(translatePgError(error));
    return ((data ?? []) as Array<{ month_num: number; total_tco2e: number }>).map(
      (row) => ({
        monthNum: Number(row.month_num),
        totalTco2e: Number(row.total_tco2e),
      }),
    );
  },

  async getScopeSummary(companyIds, year): Promise<ScopeSummaryRow[]> {
    const supabase = getSupabaseClient();
    const { data, error } = await supabase.rpc("get_company_scope_summary", {
      p_company_ids: companyIds,
      p_year: year,
    });
    if (error) throw new Error(translatePgError(error));
    return (
      (data ?? []) as Array<{
        parent_scope_id: string;
        parent_scope_name: string;
        parent_scope_slug: string;
        current_year_total: number;
        previous_year_total: number;
      }>
    ).map((row) => ({
      parentScopeId: row.parent_scope_id,
      parentScopeName: row.parent_scope_name,
      parentScopeSlug: row.parent_scope_slug,
      currentYearTotal: Number(row.current_year_total),
      previousYearTotal: Number(row.previous_year_total),
    }));
  },
};
