import { z } from "zod";
import { resolveGwpTriplet, type GwpTriplet } from "@/features/ghg-engine";
import type { MasterDataBundle } from "@/features/master-data/schema";

export const baseActivityMetaSchema = z.object({
  companyId: z.string().uuid("Vui lòng chọn cơ sở hợp lệ."),
  startDate: z.string().min(10, "Vui lòng chọn ngày bắt đầu."),
  endDate: z.string().min(10, "Vui lòng chọn ngày kết thúc."),
  note: z.string().max(1000).nullable().optional(),
  documentPath: z.string().max(500).nullable().optional(),
  status: z.union([z.literal(0), z.literal(1)]).default(1),
});

export type BaseActivityMeta = z.infer<typeof baseActivityMetaSchema>;

export interface BuilderContext {
  customerId: string;
  companyName: string;
  scopeId: string;
  scopeName: string;
  bundle: MasterDataBundle;
}

export function buildActivityTitle(companyName: string, scopeName: string): string {
  return `Đã thêm tính toán của ${companyName} vào hoạt động ${scopeName}`;
}

export function resolveGwpOrThrow(
  bundle: MasterDataBundle,
  gwpId: string,
): GwpTriplet {
  const edition = bundle.gases.find((g) => g.id === gwpId && g.parent_id === null);
  if (!edition) {
    throw new Error("Không tìm thấy hệ số GWP đã chọn.");
  }
  return resolveGwpTriplet(bundle.gases, gwpId);
}
