import type { ResultsSummaryBundle } from "@/features/emissions/results";
import type { EmissionRecordEntity } from "@/features/emissions/schema";
import type { MasterDataBundle } from "@/features/master-data/schema";

export type ReportExportFormat = "pdf" | "docx" | "xlsx";

export interface ReportCompanyInfo {
  id: string;
  name: string;
  taxCode: string | null;
  phoneNumber: string | null;
  email: string | null;
  address: string | null;
  businessField: string | null;
  logoUrl: string | null;
}

export interface ResultsReportInput {
  company: ReportCompanyInfo;
  year: number | null;
  summary: ResultsSummaryBundle;
  records: EmissionRecordEntity[];
  bundle: MasterDataBundle;
  minStartDate: string | null;
  maxEndDate: string | null;
  legalDescription: string;
  footerNote: string;
  exportedAt: Date;
  companyNamesById: Record<string, string>;
  customerNamesById?: Record<string, string>;
}

export interface AdminCustomerExportRow {
  stt: number;
  customerName: string;
  phoneNumber: string;
  email: string;
  companyQuota: number;
  companiesList: string;
  accountsList: string;
  canCreateAccount: string;
  statusLabel: string;
}

export const DEFAULT_EXPORT_LEGAL_DESCRIPTION =
  "Báo cáo này được thực hiện tuân thủ theo phương pháp tính toán quy định tại Nghị định 06/2022/NĐ-CP, Nghị định 119/2025/NĐ-CP, các Thông tư hướng dẫn của Bộ Xây dựng, Bộ Công Thương, Bộ Nông nghiệp và Môi trường, cũng như Hướng dẫn của Ban liên chính phủ về Biến đổi khí hậu (IPCC).\nToàn bộ số liệu sử dụng trong báo cáo kiểm kê khí nhà kính đều được cơ sở cam kết là số liệu hoạt động thực tế, có tài liệu, hồ sơ minh chứng rõ ràng.";

export const DEFAULT_EXPORT_FOOTER_NOTE =
  "Báo cáo này được thực hiện bởi phần mềm “Netzero2050” thuộc sở hữu của Công ty Cổ phần Công nghệ và Tư vấn CIC";

export function formatReportVnNumber(value: number, fractionDigits = 2): string {
  if (!Number.isFinite(value)) return "0,00";
  return new Intl.NumberFormat("vi-VN", {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(value);
}

export function formatReportVnDate(isoDate: string | null | undefined): string {
  if (!isoDate) return "—";
  const m = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return isoDate;
  return `${m[3]}/${m[2]}/${m[1]}`;
}

export function slugifyAsciiFilename(input: string): string {
  return (
    input
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/Đ/g, "D")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "co-so"
  );
}
