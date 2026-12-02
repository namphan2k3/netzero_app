import "server-only";
import { z } from "zod";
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

const parsedScopes = z.array(scopeSchema).parse(scopesRaw);
const parsedEmissions = z.array(emissionSchema).parse(emissionsRaw);
const parsedGases = z.array(gasSchema).parse(gasesRaw);
const parsedFuels = z.array(fuelSchema).parse(fuelsRaw);
const parsedProcesses = z.array(processSchema).parse(processesRaw);
const parsedFactors = z.array(factorSchema).parse(factorsRaw);
const parsedLeakages = z.array(leakageSchema).parse(leakagesRaw);
const parsedSteels = z.array(steelSchema).parse(steelsRaw);
const parsedGreenTrees = z.array(greenTreeSchema).parse(greenTreesRaw);
const parsedAnnuals = z.array(annualSchema).parse(annualsRaw);

export const mockMasterDataRepo: MasterDataRepository = {
  async getAllScopes() {
    return [...parsedScopes];
  },
  async getAllEmissions() {
    return [...parsedEmissions];
  },
  async getAllGases() {
    return [...parsedGases];
  },
  async getAllFuels() {
    return [...parsedFuels];
  },
  async getAllProcesses() {
    return [...parsedProcesses];
  },
  async getAllFactors() {
    return [...parsedFactors];
  },
  async getAllLeakages() {
    return [...parsedLeakages];
  },
  async getAllSteels() {
    return [...parsedSteels];
  },
  async getAllGreenTrees() {
    return [...parsedGreenTrees];
  },
  async getAllAnnuals() {
    return [...parsedAnnuals];
  },
  async getBundle() {
    return {
      scopes: [...parsedScopes],
      emissions: [...parsedEmissions],
      gases: [...parsedGases],
      fuels: [...parsedFuels],
      processes: [...parsedProcesses],
      factors: [...parsedFactors],
      leakages: [...parsedLeakages],
      steels: [...parsedSteels],
      greenTrees: [...parsedGreenTrees],
      annuals: [...parsedAnnuals],
    };
  },
};
