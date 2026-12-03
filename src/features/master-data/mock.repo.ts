import "server-only";
import { z } from "zod";
import { ensureUuid } from "@/lib/types";
import annualsRaw from "@/mocks/data/annuals.json";
import emissionsRaw from "@/mocks/data/emissions.json";
import factorsRaw from "@/mocks/data/factors.json";
import fuelsRaw from "@/mocks/data/fuels.json";
import gasesRaw from "@/mocks/data/gases.json";
import greenTreesRaw from "@/mocks/data/green_trees.json";
import leakagesRaw from "@/mocks/data/leakages.json";
import processesRaw from "@/mocks/data/processes.json";
import scopesRaw from "@/mocks/data/scopes.json";
import steelsRaw from "@/mocks/data/steels.json";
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

const stores = {
  scopes: z.array(scopeSchema).parse(scopesRaw),
  emissions: z.array(emissionSchema).parse(emissionsRaw),
  gases: z.array(gasSchema).parse(gasesRaw),
  fuels: z.array(fuelSchema).parse(fuelsRaw),
  processes: z.array(processSchema).parse(processesRaw),
  factors: z.array(factorSchema).parse(factorsRaw),
  leakages: z.array(leakageSchema).parse(leakagesRaw),
  steels: z.array(steelSchema).parse(steelsRaw),
  green_trees: z.array(greenTreeSchema).parse(greenTreesRaw),
  annuals: z.array(annualSchema).parse(annualsRaw),
};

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

export const mockMasterDataRepo: MasterDataRepository = {
  async getAllScopes() {
    return [...stores.scopes];
  },
  async getAllEmissions() {
    return [...stores.emissions];
  },
  async getAllGases() {
    return [...stores.gases];
  },
  async getAllFuels() {
    return [...stores.fuels];
  },
  async getAllProcesses() {
    return [...stores.processes];
  },
  async getAllFactors() {
    return [...stores.factors];
  },
  async getAllLeakages() {
    return [...stores.leakages];
  },
  async getAllSteels() {
    return [...stores.steels];
  },
  async getAllGreenTrees() {
    return [...stores.green_trees];
  },
  async getAllAnnuals() {
    return [...stores.annuals];
  },
  async getBundle() {
    return {
      scopes: [...stores.scopes],
      emissions: [...stores.emissions],
      gases: [...stores.gases],
      fuels: [...stores.fuels],
      processes: [...stores.processes],
      factors: [...stores.factors],
      leakages: [...stores.leakages],
      steels: [...stores.steels],
      greenTrees: [...stores.green_trees],
      annuals: [...stores.annuals],
    };
  },

  async createItem(table, payload) {
    const now = new Date().toISOString();
    const candidate = {
      legacy_id: null,
      ...payload,
      id: ensureUuid(),
      created_at: now,
      updated_at: now,
    };
    const parsed = schemasByTable[table].parse(candidate);
    (stores[table] as unknown as Array<Record<string, unknown>>).push(parsed);
    return parsed;
  },

  async updateItem(table, id, payload) {
    const arr = stores[table] as unknown as Array<Record<string, unknown>>;
    const idx = arr.findIndex((row) => row.id === id);
    if (idx === -1) return null;
    const merged = {
      ...arr[idx],
      ...payload,
      id,
      updated_at: new Date().toISOString(),
    };
    const parsed = schemasByTable[table].parse(merged);
    arr[idx] = parsed;
    return parsed;
  },

  async deleteItem(table, id) {
    const arr = stores[table] as unknown as Array<Record<string, unknown>>;
    const idx = arr.findIndex((row) => row.id === id);
    if (idx === -1) return false;
    arr.splice(idx, 1);
    return true;
  },
};
