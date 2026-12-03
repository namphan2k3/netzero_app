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

  async updateRecord(recordId, item, actorId) {
    const supabase = createSupabaseActorClient(actorId ?? null);
    const { data, error } = await supabase
      .from("emission_records")
      .update({
        name: item.name,
        company_id: item.company_id,
        scope_id: item.scope_id,
        emission_id: item.emission_id,
        fuel_id: item.fuel_id,
        gas_id: item.gas_id,
        gwp_id: item.gwp_id,
        process_id: item.process_id,
        annual_id: item.annual_id,
        source_label: item.source_label,
        amount: item.amount,
        unit: item.unit,
        heat: item.heat,
        use_default: item.use_default,
        start_date: item.start_date,
        end_date: item.end_date,
        note: item.note,
        document_path: item.document_path,
        co2: item.co2,
        ch4: item.ch4,
        n2o: item.n2o,
        result: item.result,
        status: item.status,
        tree_age: item.tree_age,
        tree_name: item.tree_name,
        tree_type: item.tree_type,
        tree_growth: item.tree_growth,
        updated_at: new Date().toISOString(),
      })
      .eq("id", recordId)
      .is("deleted_at", null)
      .select("id")
      .maybeSingle();

    if (error) throw new Error(translatePgError(error));
    if (!data) return false;

    const delDetails = await supabase
      .from("emission_detail_items")
      .delete()
      .eq("record_id", recordId);
    if (delDetails.error) throw new Error(translatePgError(delDetails.error));

    if (item.detail_items && item.detail_items.length > 0) {
      const insDetails = await supabase.from("emission_detail_items").insert(
        item.detail_items.map((d) => ({
          record_id: recordId,
          detail_kind: d.detail_kind,
          payload: d.payload,
          total: d.total,
        })),
      );
      if (insDetails.error) throw new Error(translatePgError(insDetails.error));
    }

    const delSteels = await supabase
      .from("emission_steel_items")
      .delete()
      .eq("record_id", recordId);
    if (delSteels.error) throw new Error(translatePgError(delSteels.error));

    if (item.steel_items && item.steel_items.length > 0) {
      const insSteels = await supabase.from("emission_steel_items").insert(
        item.steel_items.map((s) => ({
          record_id: recordId,
          steel_id: s.steel_id,
          amount: s.amount,
          total: s.total,
        })),
      );
      if (insSteels.error) throw new Error(translatePgError(insSteels.error));
    }

    return true;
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
