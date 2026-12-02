import "server-only";
import { z } from "zod";
import { getSupabaseClient } from "@/lib/supabase";
import type { MasterDataRepository } from "./repository";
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

async function fetchTable<T>(table: string, schema: z.ZodType<T>, orderCol = "sort"): Promise<T[]> {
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
};
