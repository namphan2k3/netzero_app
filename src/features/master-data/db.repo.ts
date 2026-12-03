import "server-only";
import { z } from "zod";
import { createSupabaseActorClient, getSupabaseClient } from "@/lib/supabase";
import { ensureUuid, translatePgError } from "@/lib/types";
import type { MasterDataRepository, MasterDataTableKey } from "./repository";
import {
  annualSchema,
  emissionSchema,
  factorSchema,
  fuelSchema,
  gasSchema,
  greenTreeSchema,
  leakageSchema,
  processSchema,
  scopeSchema,
  steelSchema,
} from "./schema";

const schemasByTable: Record<MasterDataTableKey, z.ZodType<Record<string, unknown>>> = {
  scopes: scopeSchema as unknown as z.ZodType<Record<string, unknown>>,
  emissions: emissionSchema as unknown as z.ZodType<Record<string, unknown>>,
  gases: gasSchema as unknown as z.ZodType<Record<string, unknown>>,
  fuels: fuelSchema as unknown as z.ZodType<Record<string, unknown>>,
  processes: processSchema as unknown as z.ZodType<Record<string, unknown>>,
  factors: factorSchema as unknown as z.ZodType<Record<string, unknown>>,
  leakages: leakageSchema as unknown as z.ZodType<Record<string, unknown>>,
  steels: steelSchema as unknown as z.ZodType<Record<string, unknown>>,
  green_trees: greenTreeSchema as unknown as z.ZodType<Record<string, unknown>>,
  annuals: annualSchema as unknown as z.ZodType<Record<string, unknown>>,
};

async function fetchTable<T>(
  table: string,
  schema: z.ZodType<T>,
  orderCol = "sort",
): Promise<T[]> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from(table)
    .select("*")
    .order(orderCol, { ascending: true });
  if (error) {
    throw new Error(`Failed to fetch cic_netzero.${table}: ${error.message}`);
  }
  return z.array(schema).parse(data ?? []);
}

export const dbMasterDataRepo: MasterDataRepository = {
  getAllScopes: () => fetchTable("scopes", scopeSchema),
  getAllEmissions: () => fetchTable("emissions", emissionSchema),
  getAllGases: () => fetchTable("gases", gasSchema),
  getAllFuels: () => fetchTable("fuels", fuelSchema),
  getAllProcesses: () => fetchTable("processes", processSchema),
  getAllFactors: () => fetchTable("factors", factorSchema),
  getAllLeakages: () => fetchTable("leakages", leakageSchema),
  getAllSteels: () => fetchTable("steels", steelSchema),
  getAllGreenTrees: () => fetchTable("green_trees", greenTreeSchema),
  getAllAnnuals: () => fetchTable("annuals", annualSchema, "year"),
  async getBundle() {
    const [
      scopes,
      emissions,
      gases,
      fuels,
      processes,
      factors,
      leakages,
      steels,
      greenTrees,
      annuals,
    ] = await Promise.all([
      this.getAllScopes(),
      this.getAllEmissions(),
      this.getAllGases(),
      this.getAllFuels(),
      this.getAllProcesses(),
      this.getAllFactors(),
      this.getAllLeakages(),
      this.getAllSteels(),
      this.getAllGreenTrees(),
      this.getAllAnnuals(),
    ]);
    return {
      scopes,
      emissions,
      gases,
      fuels,
      processes,
      factors,
      leakages,
      steels,
      greenTrees,
      annuals,
    };
  },

  async createItem(table, payload, actorId) {
    const supabase = createSupabaseActorClient(actorId ?? null);
    const { data, error } = await supabase
      .from(table)
      .insert({ id: ensureUuid(), ...payload })
      .select("*")
      .single();
    if (error) throw new Error(translatePgError(error));
    return schemasByTable[table].parse(data);
  },

  async updateItem(table, id, payload, actorId) {
    const supabase = createSupabaseActorClient(actorId ?? null);
    const { data, error } = await supabase
      .from(table)
      .update(payload)
      .eq("id", id)
      .select("*")
      .maybeSingle();
    if (error) throw new Error(translatePgError(error));
    return data ? schemasByTable[table].parse(data) : null;
  },

  async deleteItem(table, id, actorId) {
    const supabase = createSupabaseActorClient(actorId ?? null);
    const { data, error } = await supabase
      .from(table)
      .delete()
      .eq("id", id)
      .select("id")
      .maybeSingle();
    if (error) {
      if (error.code === "23503") {
        throw new Error(
          "Không thể xóa mục này vì đang được dữ liệu kiểm kê hoặc danh mục con tham chiếu.",
        );
      }
      throw new Error(translatePgError(error));
    }
    return Boolean(data);
  },
};
