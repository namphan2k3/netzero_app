import "server-only";
import ExcelJS from "exceljs";
import { emissionsService } from "@/features/emissions/service";
import { masterDataService } from "@/features/master-data/service";
import {
  isXlsxMagicBytes,
  MAX_IMPORT_BYTES,
} from "./excel-style-kit";
import { parseSpreadsheetWorkbook } from "./imports";
import { buildTemplateWorkbook } from "./templates";
import {
  SPREADSHEET_META,
  type ImportRowError,
  type SpreadsheetType,
} from "./types";

export type SpreadsheetImportServiceResult =
  | { ok: true; importedCount: number; ids: string[] }
  | {
      ok: false;
      status: 400 | 403 | 422;
      error: string;
      rowErrors?: ImportRowError[];
    };

export const spreadsheetsService = {
  async generateTemplateBuffer(params: {
    type: SpreadsheetType;
    companies: Array<{ id: string; name: string }>;
  }): Promise<{ buffer: Uint8Array; fileName: string }> {
    const bundle = await masterDataService.getMasterBundle();
    const wb = buildTemplateWorkbook(params.type, {
      bundle,
      companies: params.companies,
    });
    const arrayBuffer = await wb.xlsx.writeBuffer();
    const fileSlug = SPREADSHEET_META[params.type].fileSlug;
    return {
      buffer: new Uint8Array(arrayBuffer),
      fileName: `${fileSlug}.xlsx`,
    };
  },

  async importSpreadsheetBuffer(params: {
    type: SpreadsheetType;
    bytes: Uint8Array;
    customerId: string;
    writableCompanies: Array<{ id: string; name: string }>;
    requestId?: string;
  }): Promise<SpreadsheetImportServiceResult> {
    if (params.bytes.byteLength === 0) {
      return { ok: false, status: 400, error: "Tệp Excel tải lên rỗng." };
    }
    if (params.bytes.byteLength > MAX_IMPORT_BYTES) {
      return {
        ok: false,
        status: 400,
        error: "Tệp Excel vượt quá dung lượng tối đa 5MB.",
      };
    }
    if (!isXlsxMagicBytes(params.bytes)) {
      return {
        ok: false,
        status: 400,
        error:
          "Tệp không đúng định dạng Excel (.xlsx). Vui lòng tải file mẫu chuẩn từ hệ thống.",
      };
    }

    const wb = new ExcelJS.Workbook();
    try {
      await wb.xlsx.load(
        params.bytes.buffer.slice(
          params.bytes.byteOffset,
          params.bytes.byteOffset + params.bytes.byteLength,
        ) as ArrayBuffer,
      );
    } catch {
      return {
        ok: false,
        status: 400,
        error: "Không thể đọc nội dung tệp Excel (.xlsx). Tệp có thể bị hỏng.",
      };
    }

    const bundle = await masterDataService.getMasterBundle();
    const parsed = parseSpreadsheetWorkbook(params.type, wb, {
      customerId: params.customerId,
      bundle,
      writableCompanies: params.writableCompanies,
    });

    if (parsed.forbiddenCompanyNames.length > 0) {
      const uniqueNames = Array.from(new Set(parsed.forbiddenCompanyNames)).join(", ");
      return {
        ok: false,
        status: 403,
        error: `Bạn không có quyền thêm dữ liệu cho cơ sở: ${uniqueNames}.`,
        rowErrors: parsed.errors,
      };
    }

    if (parsed.errors.length > 0) {
      return {
        ok: false,
        status: 422,
        error: `Phát hiện ${parsed.errors.length} lỗi dữ liệu trong tệp Excel. Không có bản ghi nào được lưu (toàn vẹn giao dịch).`,
        rowErrors: parsed.errors,
      };
    }

    if (parsed.payloads.length === 0) {
      return {
        ok: false,
        status: 422,
        error: "Không tìm thấy dòng dữ liệu hợp lệ nào trong tệp Excel.",
      };
    }

    const saved = await emissionsService.createBatchPayloads({
      payloads: parsed.payloads,
      actorId: params.customerId,
      source: `excel_import:${params.type}`,
      requestId: params.requestId,
    });

    return {
      ok: true,
      importedCount: saved.count,
      ids: saved.ids,
    };
  },
};
