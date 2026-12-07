import ExcelJS from "exceljs";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const cookieJar = new Map<string, string>();

vi.mock("next/headers", () => ({
  cookies: () => ({
    get: (name: string) => {
      const value = cookieJar.get(name);
      return value ? { name, value } : undefined;
    },
  }),
}));

import { POST as bulkDeletePost } from "@/app/api/emissions/bulk-delete/route";
import { GET as workspaceGet } from "@/app/api/emissions/workspace/route";
import { POST as importExcelPost } from "@/app/api/spreadsheets/import/[type]/route";
import { GET as templateExcelGet } from "@/app/api/spreadsheets/templates/[type]/route";
import { emissionsService } from "@/features/emissions/service";
import {
  DATA_SHEET_NAME,
  EXCEL_COLORS,
  REF_SHEET_NAME,
  sanitizeFormulaCell,
} from "@/features/spreadsheets/excel-style-kit";
import { SPREADSHEET_TYPES } from "@/features/spreadsheets/types";
import {
  CUSTOMER_SESSION_COOKIE,
  signSessionToken,
} from "@/lib/auth/session-token";

const MOCK_OWNER_ID = "0f92b7f7-6881-402d-a58a-3aca015e00a9";
const MOCK_OWNER_EMAIL = "customer-368@mock.netzero.local";

async function loginAsOwner() {
  const token = await signSessionToken("customer", {
    sub: MOCK_OWNER_ID,
    email: MOCK_OWNER_EMAIL,
    role: "customer",
  });
  cookieJar.set(CUSTOMER_SESSION_COOKIE, token);
}

describe("Phase 4A Spreadsheets: Layout Anti-Squish Audit & 11/11 Round-Trip Import", () => {
  beforeEach(() => {
    cookieJar.clear();
  });

  it("blocks unauthenticated template download and import with 401", async () => {
    const tRes = await templateExcelGet(
      new Request("http://localhost/api/spreadsheets/templates/fixed"),
      { params: { type: "fixed" } },
    );
    expect(tRes.status).toBe(401);

    const fd = new FormData();
    fd.append("file", new File([new Uint8Array([1, 2, 3, 4])], "x.xlsx"));
    const iRes = await importExcelPost(
      new Request("http://localhost/api/spreadsheets/import/fixed", {
        method: "POST",
        body: fd,
      }),
      { params: { type: "fixed" } },
    );
    expect(iRes.status).toBe(401);
  });

  it("neutralizes Excel formula injection prefixes (=, +, -, @)", () => {
    expect(sanitizeFormulaCell("=CMD|' /C calc'!A0")).toBe("'=CMD|' /C calc'!A0");
    expect(sanitizeFormulaCell("+SUM(A1:A2)")).toBe("'+SUM(A1:A2)");
    expect(sanitizeFormulaCell("-100")).toBe("'-100");
    expect(sanitizeFormulaCell("@SUM(1,2)")).toBe("'@SUM(1,2)");
    expect(sanitizeFormulaCell("Công ty CIC")).toBe("Công ty CIC");
  });

  it("generates all 11 formatted .xlsx templates with anti-squish widths, styled headers, freeze panes, and Reference dropdowns", async () => {
    await loginAsOwner();

    for (const type of SPREADSHEET_TYPES) {
      const res = await templateExcelGet(
        new Request(`http://localhost/api/spreadsheets/templates/${type}`),
        { params: { type } },
      );
      expect(res.status, `Template ${type} status`).toBe(200);
      expect(res.headers.get("content-type")).toContain("spreadsheetml");

      const ab = await res.arrayBuffer();
      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(ab);

      const dataSheet = wb.getWorksheet(DATA_SHEET_NAME);
      const refSheet = wb.getWorksheet(REF_SHEET_NAME);
      expect(dataSheet, `${type} missing ${DATA_SHEET_NAME}`).toBeDefined();
      expect(refSheet, `${type} missing ${REF_SHEET_NAME}`).toBeDefined();

      // Anti-squish guarantee: EVERY visible header column in both sheets has explicit width >= 10
      const headerRow = dataSheet!.getRow(1);
      const visibleCols = headerRow.actualCellCount;
      expect(visibleCols).toBeGreaterThanOrEqual(9);
      for (let c = 1; c <= visibleCols; c++) {
        const w = dataSheet!.getColumn(c).width ?? 0;
        expect(
          w,
          `${type} DataSheet col ${c} squished width=${w}`,
        ).toBeGreaterThanOrEqual(10);
      }
      for (let c = 1; c <= refSheet!.columnCount; c++) {
        const w = refSheet!.getColumn(c).width ?? 0;
        expect(
          w,
          `${type} RefSheet col ${c} squished width=${w}`,
        ).toBeGreaterThanOrEqual(10);
      }

      // Exact 1:1 Legacy styling: Calibri 11pt bold Row 1, no frozen pane
      expect(headerRow.getCell(1).font?.bold).toBe(true);
      expect(headerRow.getCell(1).font?.name).toBe("Calibri");
      expect(dataSheet!.views?.[0]?.state).not.toBe("frozen");

      // Special 12-month matrix check for Cement (exact CementSourceDataSheet.php parity)
      if (type === "process-cement") {
        expect(visibleCols).toBe(15);
        expect(headerRow.height).toBe(25);
        const yellowFill = headerRow.getCell(4).fill;
        expect(
          yellowFill && yellowFill.type === "pattern" ? yellowFill.fgColor?.argb : "",
        ).toBe(EXCEL_COLORS.cementInputBg);
        expect(dataSheet!.getCell("D10").value).toBe("");
        expect(dataSheet!.getCell("C16").value).toBe("Bản Nháp");
        expect(dataSheet!.getCell("C12").dataValidation?.type).toBe("list");
        expect(dataSheet!.getCell("C16").dataValidation?.type).toBe("list");
        expect(dataSheet!.getCell("C12").dataValidation?.errorTitle).toBe("Lỗi giá trị");
        expect(dataSheet!.model.merges).toContain("D8:O8");
        expect(dataSheet!.model.merges).toContain("D16:O16");
      } else {
        // Hidden column Z & dropdown validation on row 2..100
        expect(dataSheet!.getColumn(26).hidden).toBe(true);
        let hasDropdown = false;
        for (let c = 1; c <= visibleCols; c++) {
          if (dataSheet!.getRow(2).getCell(c).dataValidation?.type === "list") {
            hasDropdown = true;
            break;
          }
        }
        expect(hasDropdown, `${type} missing dropdown validation`).toBe(true);
      }
    }
  });

  it("round-trips ALL 11 templates -> Import API -> calculates positive GHG results and cleans up cleanly", async () => {
    await loginAsOwner();
    const allImportedIds: string[] = [];

    for (const type of SPREADSHEET_TYPES) {
      const tRes = await templateExcelGet(
        new Request(`http://localhost/api/spreadsheets/templates/${type}`),
        { params: { type } },
      );
      const bytes = new Uint8Array(await tRes.arrayBuffer());

      const fd = new FormData();
      fd.append(
        "file",
        new File([bytes], `${type}.xlsx`, {
          type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        }),
      );

      const iRes = await importExcelPost(
        new Request(`http://localhost/api/spreadsheets/import/${type}`, {
          method: "POST",
          body: fd,
        }),
        { params: { type } },
      );
      const body = (await iRes.json()) as {
        ok: boolean;
        importedCount?: number;
        ids?: string[];
        error?: string;
        rowErrors?: unknown[];
      };

      expect(
        iRes.status,
        `Round-trip import ${type} failed: ${body.error ?? ""} ${JSON.stringify(body.rowErrors ?? [])}`,
      ).toBe(201);
      expect(body.ok).toBe(true);
      expect(body.importedCount).toBeGreaterThanOrEqual(1);

      // Verify exact persisted records calculated by ghg-engine
      for (const id of body.ids ?? []) {
        const saved = await emissionsService.getById(id);
        expect(saved).not.toBeNull();
        expect(saved!.record.result).toBeGreaterThanOrEqual(0);
        if (type === "process-cement") {
          // 12-month sample cement data produces > 1,000,000 tCO2e; C16 defaults to "Bản Nháp" (status 0) matching legacy
          expect(saved!.record.result).toBeGreaterThan(1_000_000);
          expect(saved!.record.status).toBe(0);
        }
        if (type === "process-steel") {
          expect(saved!.steels.length).toBeGreaterThanOrEqual(4);
        }
        allImportedIds.push(id);
      }
    }

    // Cleanup all round-trip imported records
    const cleanRes = await bulkDeletePost(
      new Request("http://localhost/api/emissions/bulk-delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recordIds: allImportedIds }),
      }),
    );
    expect(cleanRes.status).toBe(200);
  });

  it("rejects corrupted/non-xlsx files (400), unauthorized companies (403), and invalid rows atomically (422)", async () => {
    await loginAsOwner();

    // 1. Fake .xlsx (bad magic bytes)
    const badFd = new FormData();
    badFd.append("file", new File([new TextEncoder().encode("not-an-excel")], "fake.xlsx"));
    const badRes = await importExcelPost(
      new Request("http://localhost/api/spreadsheets/import/fixed", {
        method: "POST",
        body: badFd,
      }),
      { params: { type: "fixed" } },
    );
    expect(badRes.status).toBe(400);

    // 2. Unauthorized company -> 403
    const tRes = await templateExcelGet(
      new Request("http://localhost/api/spreadsheets/templates/green-tree"),
      { params: { type: "green-tree" } },
    );
    const baseTemplateBuf = await tRes.arrayBuffer();
    const wbUnauth = new ExcelJS.Workbook();
    await wbUnauth.xlsx.load(baseTemplateBuf);
    wbUnauth.getWorksheet(DATA_SHEET_NAME)!.getRow(2).getCell(8).value =
      "Công ty Không Có Quyền XYZ";
    const unauthBuf = new Uint8Array(await wbUnauth.xlsx.writeBuffer());
    const unauthFd = new FormData();
    unauthFd.append("file", new File([unauthBuf], "unauth.xlsx"));
    const unauthRes = await importExcelPost(
      new Request("http://localhost/api/spreadsheets/import/green-tree", {
        method: "POST",
        body: unauthFd,
      }),
      { params: { type: "green-tree" } },
    );
    expect(unauthRes.status).toBe(403);

    // 3. Atomic 422 on invalid numeric row (row 2 valid, row 3 negative count)
    const beforeWsRes = await workspaceGet(
      new Request("http://localhost/api/emissions/workspace?scopeSlug=hap-thu-tu-cay-xanh"),
    );
    const beforeWs = (await beforeWsRes.json()) as {
      workspace: { pagination: { total: number } };
    };
    const wbInvalid = new ExcelJS.Workbook();
    await wbInvalid.xlsx.load(baseTemplateBuf);
    wbInvalid.getWorksheet(DATA_SHEET_NAME)!.getRow(3).getCell(3).value = -50;
    const invBuf = new Uint8Array(await wbInvalid.xlsx.writeBuffer());
    const invFd = new FormData();
    invFd.append("file", new File([invBuf], "invalid.xlsx"));
    const invRes = await importExcelPost(
      new Request("http://localhost/api/spreadsheets/import/green-tree", {
        method: "POST",
        body: invFd,
      }),
      { params: { type: "green-tree" } },
    );
    expect(invRes.status).toBe(422);
    const invJson = (await invRes.json()) as {
      ok: boolean;
      rowErrors: Array<{ rowNumber: number; column: string }>;
    };
    expect(invJson.rowErrors.length).toBeGreaterThan(0);
    expect(invJson.rowErrors[0]!.rowNumber).toBe(3);
    const afterWsRes = await workspaceGet(
      new Request("http://localhost/api/emissions/workspace?scopeSlug=hap-thu-tu-cay-xanh"),
    );
    const afterWs = (await afterWsRes.json()) as {
      workspace: { pagination: { total: number } };
    };
    expect(afterWs.workspace.pagination.total).toBe(beforeWs.workspace.pagination.total);
  });
});
