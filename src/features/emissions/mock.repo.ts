import "server-only";
import { z } from "zod";
import { round3 } from "@/features/ghg-engine";
import { scopeRowSchema } from "@/lib/db-schemas";
import { ensureUuid } from "@/lib/types";
import detailsRaw from "@/mocks/data/emission_detail_items.json";
import recordsRaw from "@/mocks/data/emission_records.json";
import steelsRaw from "@/mocks/data/emission_steel_items.json";
import scopesRaw from "@/mocks/data/scopes.json";
import type { EmissionRepository } from "./repository";
import {
  emissionDetailItemSchema,
  emissionRecordSchema,
  emissionSteelItemSchema,
  type EmissionDetailItemEntity,
  type EmissionRecordEntity,
  type EmissionSteelItemEntity,
} from "./schema";

const recordsStore: EmissionRecordEntity[] = z
  .array(emissionRecordSchema)
  .parse(recordsRaw);
const detailsStore: EmissionDetailItemEntity[] = z
  .array(emissionDetailItemSchema)
  .parse(detailsRaw);
const steelsStore: EmissionSteelItemEntity[] = z
  .array(emissionSteelItemSchema)
  .parse(steelsRaw);
const scopesRef = z.array(scopeRowSchema).parse(scopesRaw);

export const mockEmissionRepo: EmissionRepository = {
  async list(filter) {
    const allowedSet = new Set(filter.companyIds);
    return recordsStore
      .filter((r) => {
        if (r.deleted_at !== null) return false;
        if (!r.company_id || !allowedSet.has(r.company_id)) return false;
        if (filter.scopeId && r.scope_id !== filter.scopeId) return false;
        if (filter.status !== undefined && r.status !== filter.status) return false;
        if (filter.year && (!r.end_date || !r.end_date.startsWith(String(filter.year)))) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  },

  async findById(recordId) {
    const record = recordsStore.find(
      (r) => r.id === recordId && r.deleted_at === null,
    );
    if (!record) return null;
    return {
      record,
      details: detailsStore.filter((d) => d.record_id === record.id),
      steels: steelsStore.filter((s) => s.record_id === record.id),
    };
  },

  async createBatch(records) {
    const now = new Date().toISOString();
    const createdIds: string[] = [];

    for (const item of records) {
      const id = ensureUuid(item.id);
      const record: EmissionRecordEntity = {
        id,
        legacy_id: null,
        name: item.name,
        customer_id: item.customer_id,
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
        deleted_at: null,
        created_at: now,
        updated_at: now,
      };
      recordsStore.push(record);

      for (const detail of item.detail_items ?? []) {
        detailsStore.push({
          id: ensureUuid(),
          legacy_id: null,
          record_id: id,
          detail_kind: detail.detail_kind,
          payload: detail.payload,
          total: detail.total,
          created_at: now,
          updated_at: now,
        });
      }

      for (const steel of item.steel_items ?? []) {
        steelsStore.push({
          id: ensureUuid(),
          legacy_id: null,
          record_id: id,
          steel_id: steel.steel_id,
          amount: steel.amount,
          total: steel.total,
          created_at: now,
          updated_at: now,
        });
      }

      createdIds.push(id);
    }

    return createdIds;
  },

  async updateRecord(recordId, item) {
    const idx = recordsStore.findIndex(
      (r) => r.id === recordId && r.deleted_at === null,
    );
    if (idx === -1) return false;
    const prev = recordsStore[idx]!;
    const now = new Date().toISOString();

    recordsStore[idx] = {
      ...prev,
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
      updated_at: now,
    };

    for (let i = detailsStore.length - 1; i >= 0; i--) {
      if (detailsStore[i]?.record_id === recordId) detailsStore.splice(i, 1);
    }
    for (const detail of item.detail_items ?? []) {
      detailsStore.push({
        id: ensureUuid(),
        legacy_id: null,
        record_id: recordId,
        detail_kind: detail.detail_kind,
        payload: detail.payload,
        total: detail.total,
        created_at: now,
        updated_at: now,
      });
    }

    for (let i = steelsStore.length - 1; i >= 0; i--) {
      if (steelsStore[i]?.record_id === recordId) steelsStore.splice(i, 1);
    }
    for (const steel of item.steel_items ?? []) {
      steelsStore.push({
        id: ensureUuid(),
        legacy_id: null,
        record_id: recordId,
        steel_id: steel.steel_id,
        amount: steel.amount,
        total: steel.total,
        created_at: now,
        updated_at: now,
      });
    }

    return true;
  },

  async bulkSoftDelete(recordIds, allowedCompanyIds) {
    const idSet = new Set(recordIds);
    const companySet = new Set(allowedCompanyIds);
    const now = new Date().toISOString();
    let count = 0;

    for (let i = 0; i < recordsStore.length; i++) {
      const r = recordsStore[i]!;
      if (
        idSet.has(r.id) &&
        r.company_id &&
        companySet.has(r.company_id) &&
        r.deleted_at === null
      ) {
        recordsStore[i] = { ...r, deleted_at: now, updated_at: now };
        count++;
      }
    }
    return count;
  },

  async getMonthlySummary(companyIds, year) {
    const allowed = new Set(companyIds);
    const totals = new Array<number>(12).fill(0);

    for (const r of recordsStore) {
      if (
        r.deleted_at !== null ||
        r.status !== 1 ||
        !r.company_id ||
        !allowed.has(r.company_id) ||
        !r.end_date
      ) {
        continue;
      }
      const [yStr, mStr] = r.end_date.split("-");
      if (Number(yStr) !== year) continue;
      const monthIdx = Number(mStr) - 1;
      if (monthIdx >= 0 && monthIdx < 12) {
        totals[monthIdx] = (totals[monthIdx] ?? 0) + r.result;
      }
    }

    return totals.map((val, idx) => ({
      monthNum: idx + 1,
      totalTco2e: round3(val),
    }));
  },

  async getScopeSummary(companyIds, year) {
    const allowed = new Set(companyIds);
    const parents = scopesRef
      .filter((s) => s.parent_id === null)
      .sort((a, b) => a.sort - b.sort);

    return parents.map((ps) => {
      const scopeIds = new Set([
        ps.id,
        ...scopesRef.filter((c) => c.parent_id === ps.id).map((c) => c.id),
      ]);
      let cur = 0;
      let prev = 0;
      for (const r of recordsStore) {
        if (
          r.deleted_at !== null ||
          r.status !== 1 ||
          !r.company_id ||
          !allowed.has(r.company_id) ||
          !r.scope_id ||
          !scopeIds.has(r.scope_id) ||
          !r.end_date
        ) {
          continue;
        }
        const y = Number(r.end_date.slice(0, 4));
        if (y === year) cur += r.result;
        else if (y === year - 1) prev += r.result;
      }
      return {
        parentScopeId: ps.id,
        parentScopeName: ps.name,
        parentScopeSlug: ps.slug,
        currentYearTotal: round3(cur),
        previousYearTotal: round3(prev),
      };
    });
  },
};
