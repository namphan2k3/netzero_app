import type { NewEmissionRecordPayload } from "../schema";
import { buildCombustionPayloads } from "./combustion";
import type { BuilderContext } from "./common";
import { buildGreenTreePayloads } from "./green-tree";
import { buildLeakPayloads } from "./leak";
import { buildProcessPayloads } from "./process";
import { buildElectricityPayloads, buildSteamPayloads } from "./scope2";

export const SUPPORTED_SCOPE_SLUGS = [
  "nguon-co-dinh",
  "nguon-di-dong",
  "nguon-ro-ri",
  "phat-thai-tu-qua-trinh-san-xuat",
  "phat-thai-gian-tiep-dien",
  "phat-thai-gian-tiep-hoi",
  "hap-thu-tu-cay-xanh",
] as const;

export type SupportedScopeSlug = (typeof SUPPORTED_SCOPE_SLUGS)[number];

export function isSupportedScopeSlug(slug: string): slug is SupportedScopeSlug {
  return (SUPPORTED_SCOPE_SLUGS as readonly string[]).includes(slug);
}

export function buildScopePayloads(
  scopeSlug: SupportedScopeSlug,
  rawInput: unknown,
  ctx: BuilderContext,
): NewEmissionRecordPayload[] {
  switch (scopeSlug) {
    case "nguon-co-dinh":
      return buildCombustionPayloads("fixed", rawInput, ctx);
    case "nguon-di-dong":
      return buildCombustionPayloads("mobile", rawInput, ctx);
    case "nguon-ro-ri":
      return buildLeakPayloads(rawInput, ctx);
    case "phat-thai-tu-qua-trinh-san-xuat":
      return buildProcessPayloads(rawInput, ctx);
    case "phat-thai-gian-tiep-dien":
      return buildElectricityPayloads(rawInput, ctx);
    case "phat-thai-gian-tiep-hoi":
      return buildSteamPayloads(rawInput, ctx);
    case "hap-thu-tu-cay-xanh":
      return buildGreenTreePayloads(rawInput, ctx);
  }
}
