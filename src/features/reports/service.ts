import "server-only";
import { cmsService } from "@/features/cms/service";
import { companiesService } from "@/features/companies/service";
import { customersService } from "@/features/customers/service";
import { emissionsService } from "@/features/emissions/service";
import { AuthGuardError } from "@/lib/auth/tenant-guard";
import { decodeHtmlToText } from "@/lib/format";
import { logger } from "@/lib/logger";
import { buildAdminCustomersExcelBuffer } from "./customers-excel";
import { buildResultsExcelBuffer } from "./results-excel";
import { buildResultsPdfBuffer } from "./results-pdf";
import { buildResultsWordBuffer } from "./results-word";
import {
  DEFAULT_EXPORT_FOOTER_NOTE,
  DEFAULT_EXPORT_LEGAL_DESCRIPTION,
  slugifyAsciiFilename,
  type AdminCustomerExportRow,
  type ReportCompanyInfo,
  type ReportExportFormat,
} from "./types";

const XLSX_MIME =
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
const DOCX_MIME =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const PDF_MIME = "application/pdf";

function stripHtmlTags(raw: string): string {
  return decodeHtmlToText(raw, { preserveLineBreaks: true });
}

function ucfirst(value: string): string {
  if (!value) return value;
  return value.charAt(0).toUpperCase() + value.slice(1);
}

async function resolveExportSiteSettings(): Promise<{
  exportEnabled: boolean;
  legalDescription: string;
  footerNote: string;
}> {
  try {
    const data = await cmsService.getSiteSettingsRaw();
    const exportEnabled = data?.export_enabled !== false;
    const desc =
      typeof data?.export_description === "string" &&
      data.export_description.trim().length > 0
        ? stripHtmlTags(data.export_description)
        : DEFAULT_EXPORT_LEGAL_DESCRIPTION;
    const footer =
      typeof data?.export_footer === "string" &&
      data.export_footer.trim().length > 0
        ? stripHtmlTags(data.export_footer)
        : DEFAULT_EXPORT_FOOTER_NOTE;
    return { exportEnabled, legalDescription: desc, footerNote: footer };
  } catch {
    return {
      exportEnabled: true,
      legalDescription: DEFAULT_EXPORT_LEGAL_DESCRIPTION,
      footerNote: DEFAULT_EXPORT_FOOTER_NOTE,
    };
  }
}

export const reportsService = {
  async generateResultsReport(params: {
    customerId: string;
    format: ReportExportFormat;
    year?: number | null;
    companyId?: string | null;
    scopeId?: string | null;
    requestId?: string;
  }): Promise<{ buffer: Uint8Array; filename: string; contentType: string }> {
    const myCompanies = await companiesService.listForCustomer(params.customerId);
    const viewable = myCompanies.filter((c) => c.membership.can_view);

    if (viewable.length === 0) {
      throw new AuthGuardError(
        403,
        "NO_VIEWABLE_COMPANIES",
        "Tài khoản chưa được gắn vào công ty/cơ sở nào để xuất báo cáo.",
      );
    }

    let targetCompanyEntries = viewable;
    let headerCompanyEntry = viewable[0]!;

    if (params.companyId) {
      const matched = myCompanies.find((c) => c.company.id === params.companyId);
      if (!matched || !matched.membership.can_export) {
        throw new AuthGuardError(
          403,
          "FORBIDDEN_EXPORT",
          "Bạn không có quyền xuất báo cáo cho cơ sở này.",
        );
      }
      targetCompanyEntries = [matched];
      headerCompanyEntry = matched;
    } else {
      const exportable = viewable.filter((c) => c.membership.can_export);
      if (exportable.length === 0) {
        throw new AuthGuardError(
          403,
          "FORBIDDEN_EXPORT",
          "Bạn chưa được cấp quyền xuất báo cáo cho bất kỳ cơ sở nào.",
        );
      }
      targetCompanyEntries = exportable;
      headerCompanyEntry = exportable[0]!;
    }

    const companyIds = targetCompanyEntries.map((c) => c.company.id);
    const companyNamesById: Record<string, string> = {};
    for (const entry of targetCompanyEntries) {
      companyNamesById[entry.company.id] = entry.company.name;
    }

    const [reportData, siteCopy, allCustomers] = await Promise.all([
      emissionsService.getResultsReportData({
        companyIds,
        year: params.year ?? null,
        companyId: params.companyId ?? null,
        scopeId: params.scopeId ?? null,
      }),
      resolveExportSiteSettings(),
      customersService.listAll(),
    ]);

    const customerNamesById: Record<string, string> = {};
    for (const cust of allCustomers) {
      customerNamesById[cust.id] =
        cust.username || cust.full_name || cust.email;
    }

    if (!siteCopy.exportEnabled) {
      throw new AuthGuardError(
        403,
        "EXPORT_DISABLED",
        "Quản trị viên hệ thống hiện đang tạm tắt chức năng xuất báo cáo.",
      );
    }

    const c = headerCompanyEntry.company;
    const companyInfo: ReportCompanyInfo = {
      id: c.id,
      name:
        targetCompanyEntries.length > 1 && !params.companyId
          ? `${c.name} (+${targetCompanyEntries.length - 1} cơ sở khác)`
          : c.name,
      taxCode: c.fax,
      phoneNumber: c.phone_number,
      email: c.email,
      address: c.address,
      businessField: c.business_field,
      logoUrl: c.logo_url,
    };

    const exportedAt = new Date();
    const reportInput = {
      company: companyInfo,
      year: params.year ?? null,
      summary: reportData.summary,
      records: reportData.records,
      bundle: reportData.bundle,
      minStartDate: reportData.minStartDate,
      maxEndDate: reportData.maxEndDate,
      legalDescription: siteCopy.legalDescription,
      footerNote: siteCopy.footerNote,
      exportedAt,
      companyNamesById,
      customerNamesById,
    };

    const slug = slugifyAsciiFilename(c.name);
    const yearSuffix = params.year ? `-${params.year}` : "";

    if (params.format === "pdf") {
      const buffer = await buildResultsPdfBuffer(reportInput);
      logger.info("Exported GHG results PDF report", {
        module: "reports",
        action: "exportResultsPdf",
        requestId: params.requestId,
        actorId: params.customerId,
        companyId: c.id,
        meta: {
          year: params.year ?? null,
          recordCount: reportData.records.length,
          bytes: buffer.byteLength,
        },
      });
      return {
        buffer,
        filename: `${slug}${yearSuffix}.pdf`,
        contentType: PDF_MIME,
      };
    }

    if (params.format === "docx") {
      const buffer = await buildResultsWordBuffer(reportInput);
      logger.info("Exported GHG results Word report", {
        module: "reports",
        action: "exportResultsWord",
        requestId: params.requestId,
        actorId: params.customerId,
        companyId: c.id,
        meta: {
          year: params.year ?? null,
          recordCount: reportData.records.length,
          bytes: buffer.byteLength,
        },
      });
      return {
        buffer,
        filename: `bao-cao-tong-${slug}${yearSuffix}.docx`,
        contentType: DOCX_MIME,
      };
    }

    const buffer = await buildResultsExcelBuffer(reportInput);
    logger.info("Exported GHG results detailed Excel report", {
      module: "reports",
      action: "exportResultsExcel",
      requestId: params.requestId,
      actorId: params.customerId,
      companyId: c.id,
      meta: {
        year: params.year ?? null,
        recordCount: reportData.records.length,
        bytes: buffer.byteLength,
      },
    });
    return {
      buffer,
      filename: `${slug}${yearSuffix}.xlsx`,
      contentType: XLSX_MIME,
    };
  },

  async generateAdminCustomersExport(params?: {
    adminId?: string;
    requestId?: string;
  }): Promise<{ buffer: Uint8Array; filename: string; contentType: string }> {
    const allCustomers = await customersService.listAll();
    const parentCustomers = allCustomers
      .filter((c) => c.parent_customer_id === null)
      .sort((a, b) => (b.created_at ?? "").localeCompare(a.created_at ?? ""));
    const childrenByParent = new Map<string, string[]>();
    for (const c of allCustomers) {
      if (!c.parent_customer_id) continue;
      const list = childrenByParent.get(c.parent_customer_id) ?? [];
      list.push(ucfirst(c.username || c.full_name || c.email));
      childrenByParent.set(c.parent_customer_id, list);
    }

    const rows: AdminCustomerExportRow[] = await Promise.all(
      parentCustomers.map(async (cust, idx) => {
        const myCompanies = await companiesService.listForCustomer(cust.id);
        const companiesList = myCompanies
          .map((item) => ucfirst(item.company.name))
          .filter(Boolean)
          .join(", ");
        const accountsList = (childrenByParent.get(cust.id) ?? []).join(", ");

        let statusLabel = "Chưa kích hoạt";
        if (cust.status === 1) statusLabel = "Kích hoạt";
        else if (cust.status === 2) statusLabel = "Khóa tài khoản";

        return {
          stt: idx + 1,
          customerName: cust.username || cust.full_name || cust.email,
          phoneNumber: cust.phone_number ?? "",
          email: cust.email,
          companyQuota: cust.company_quota,
          companiesList: companiesList || "Không có cơ sở nào",
          accountsList: accountsList || "Không có account nào",
          canCreateAccount:
            (cust.can_create_accounts ?? cust.company_quota > 0)
              ? "Cho phép"
              : "Không cho phép",
          statusLabel,
        };
      }),
    );

    const buffer = await buildAdminCustomersExcelBuffer(rows);
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, "0");
    const mm = String(now.getMonth() + 1).padStart(2, "0");
    const yyyy = now.getFullYear();
    logger.info("Exported admin customers directory Excel", {
      module: "reports",
      action: "exportAdminCustomers",
      requestId: params?.requestId,
      actorId: params?.adminId,
      meta: { count: rows.length, bytes: buffer.byteLength },
    });

    return {
      buffer,
      filename: `danh-sach-khach-hang-${dd}-${mm}-${yyyy}.xlsx`,
      contentType: XLSX_MIME,
    };
  },
};
