import { z } from "zod";
import {
  annualRowSchema,
  emissionRowSchema,
  factorRowSchema,
  fuelRowSchema,
  gasRowSchema,
  greenTreeRowSchema,
  leakageRowSchema,
  processRowSchema,
  scopeRowSchema,
  steelRowSchema,
} from "@/lib/db-schemas";

export const scopeSchema = scopeRowSchema;
export const emissionSchema = emissionRowSchema;
export const gasSchema = gasRowSchema;
export const fuelSchema = fuelRowSchema;
export const processSchema = processRowSchema;
export const factorSchema = factorRowSchema;
export const leakageSchema = leakageRowSchema;
export const steelSchema = steelRowSchema;
export const greenTreeSchema = greenTreeRowSchema;
export const annualSchema = annualRowSchema;

export type ScopeEntity = z.infer<typeof scopeSchema>;
export type EmissionEntity = z.infer<typeof emissionSchema>;
export type GasEntity = z.infer<typeof gasSchema>;
export type FuelEntity = z.infer<typeof fuelSchema>;
export type ProcessEntity = z.infer<typeof processSchema>;
export type FactorEntity = z.infer<typeof factorSchema>;
export type LeakageEntity = z.infer<typeof leakageSchema>;
export type SteelEntity = z.infer<typeof steelSchema>;
export type GreenTreeEntity = z.infer<typeof greenTreeSchema>;
export type AnnualEntity = z.infer<typeof annualSchema>;

export interface MasterDataBundle {
  scopes: ScopeEntity[];
  emissions: EmissionEntity[];
  gases: GasEntity[];
  fuels: FuelEntity[];
  processes: ProcessEntity[];
  factors: FactorEntity[];
  leakages: LeakageEntity[];
  steels: SteelEntity[];
  greenTrees: GreenTreeEntity[];
  annuals: AnnualEntity[];
}

export interface ScopeTreeNode extends ScopeEntity {
  children: ScopeEntity[];
}
