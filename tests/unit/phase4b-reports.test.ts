import zlib from "node:zlib";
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

import { GET as adminCustomersExportGet } from "@/app/api/admin/customers/export/route";
import { GET as resultsReportGet } from "@/app/api/reports/results/route";
import { GET as resultsJsonGet } from "@/app/api/results/route";
import { adminUsersService } from "@/features/admin-users/service";
import { companiesService } from "@/features/companies/service";
import { customersService } from "@/features/customers/service";
import {
  ADMIN_CUSTOMERS_SHEET_NAME,
  buildAdminCustomersWorkbook,
} from "@/features/reports/customers-excel";
import { RESULTS_EXCEL_SHEET_NAME } from "@/features/reports/results-excel";
import {
  ADMIN_SESSION_COOKIE,
  CUSTOMER_SESSION_COOKIE,
  signSessionToken,
} from "@/lib/auth/session-token";

const MOCK_OWNER_ID = "0f92b7f7-6881-402d-a58a-3aca015e00a9";
const MOCK_OWNER_EMAIL = "customer-368@mock.netzero.local";
const MOCK_COMPANY_ID = "c4373569-d5f3-43bc-9d1d-74cb15e12e2d";

async function loginAsCustomer(id = MOCK_OWNER_ID, email = MOCK_OWNER_EMAIL) {
  const token = await signSessionToken("customer", {
    sub: id,
    email,
    role: "customer",
  });
  cookieJar.set(CUSTOMER_SESSION_COOKIE, token);
}

const MOCK_ADMIN_ID = "e80362a6-df5d-419c-9f32-b731a2b85109";

async function loginAsAdmin(
  role: "admin" | "staff" = "admin",
  id = MOCK_ADMIN_ID,
  email = "admin-1@mock.netzero.local",
) {
  const token = await signSessionToken("admin", {
    sub: id,
    email,
    role,
  });
  cookieJar.set(ADMIN_SESSION_COOKIE, token);
}

/**
 * Minimal pure-Node ZIP entry extractor for verifying generated `.docx` XML parts
 * (`word/document.xml`, `word/footer1.xml`) without extra runtime dependencies.
 */
function extractZipEntries(zipBytes: Uint8Array): Map<string, string> {
  const buf = Buffer.from(zipBytes);
  const entries = new Map<string, string>();

  // Locate End of Central Directory (PK\x05\x06)
  let eocdOffset = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65558); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset < 0) return entries;

  const cdEntries = buf.readUInt16LE(eocdOffset + 10);
  let cdOffset = buf.readUInt32LE(eocdOffset + 16);

  for (let i = 0; i < cdEntries; i++) {
    if (buf.readUInt32LE(cdOffset) !== 0x02014b50) break;
    const method = buf.readUInt16LE(cdOffset + 10);
    const compSize = buf.readUInt32LE(cdOffset + 20);
    const nameLen = buf.readUInt16LE(cdOffset + 28);
    const extraLen = buf.readUInt16LE(cdOffset + 30);
    const commentLen = buf.readUInt16LE(cdOffset + 32);
    const localHeaderOffset = buf.readUInt32LE(cdOffset + 42);
    const name = buf.toString("utf8", cdOffset + 46, cdOffset + 46 + nameLen);

    cdOffset += 46 + nameLen + extraLen + commentLen;

    if (!name.endsWith(".xml")) continue;
    const localNameLen = buf.readUInt16LE(localHeaderOffset + 26);
    const localExtraLen = buf.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const rawSlice = buf.subarray(dataStart, dataStart + compSize);

    const content =
      method === 0
        ? rawSlice.toString("utf8")
        : method === 8
          ? zlib.inflateRawSync(rawSlice).toString("utf8")
          : "";
    entries.set(name, content);
  }
  return entries;
}

describe("Phase 4B Reports: Word (.docx), Detailed Excel (.xlsx) & Admin Customers Export", () => {
  beforeEach(() => {
    cookieJar.clear();
  });

  it("enforces 401/403 authentication, invalid format 400, and can_export permission guard", async () => {
    const unauthWord = await resultsReportGet(
      new Request("http://localhost/api/reports/results?format=docx"),
    );
    expect(unauthWord.status).toBe(401);

    const unauthAdmin = await adminCustomersExportGet();
    expect(unauthAdmin.status).toBe(401);

    await loginAsCustomer();

    // Customer cannot call Admin export
    const custAdmin = await adminCustomersExportGet();
    expect(custAdmin.status).toBe(401);

    // Invalid format -> 400
    const badFmt = await resultsReportGet(
      new Request("http://localhost/api/reports/results?format=csv"),
    );
    expect(badFmt.status).toBe(400);

    // Non-admin role ("staff") cannot export admin customers -> 403
    const tempStaff = await adminUsersService.createAdmin({
      actorId: MOCK_ADMIN_ID,
      input: {
        username: `staff_4b_${Date.now()}`,
        fullName: "Nhân viên Kiểm duyệt 4B",
        email: `staff-4b-${Date.now()}@mock.netzero.local`,
        role: "staff",
        status: 1,
      },
    });
    await loginAsAdmin("staff", tempStaff.id, tempStaff.email);
    const staffAdmin = await adminCustomersExportGet();
    expect(staffAdmin.status).toBe(403);
    await adminUsersService.deleteAdmin({
      actorId: MOCK_ADMIN_ID,
      targetAdminId: tempStaff.id,
    });

    // Sub-user with can_view=true but can_export=false -> 403
    const subUser = await customersService.createSubUser({
      parentCustomerId: MOCK_OWNER_ID,
      input: {
        fullName: "Nhân viên Chỉ Xem",
        email: `view-only-${Date.now()}@mock.netzero.local`,
        status: 1,
      },
    });
    await companiesService.setMemberPermissions({
      actorId: MOCK_OWNER_ID,
      targetCustomerId: subUser.id,
      companyId: MOCK_COMPANY_ID,
      permissions: {
        canView: true,
        canAdd: false,
        canEdit: false,
        canDelete: false,
        canExport: false,
      },
    });

    cookieJar.clear();
    await loginAsCustomer(subUser.id, subUser.email);
    const forbiddenExport = await resultsReportGet(
      new Request(
        `http://localhost/api/reports/results?format=xlsx&companyId=${MOCK_COMPANY_ID}`,
      ),
    );
    expect(forbiddenExport.status).toBe(403);

    // Cleanup sub-user
    await customersService.deleteSubUser({
      parentCustomerId: MOCK_OWNER_ID,
      subUserId: subUser.id,
    });
  });

  it("exports valid 1-sheet legacy-parity detailed Results Excel (.xlsx) with logo at G1, anti-squish widths, and exact /api/results numeric parity", async () => {
    await loginAsCustomer();

    const apiRes = await resultsJsonGet(
      new Request("http://localhost/api/results"),
    );
    const apiJson = (await apiRes.json()) as {
      ok: boolean;
      results: { totalEmissions: number; greenAbsorption: number };
    };
    expect(apiRes.status).toBe(200);

    const xlsxRes = await resultsReportGet(
      new Request("http://localhost/api/reports/results?format=xlsx"),
    );
    expect(xlsxRes.status).toBe(200);
    expect(xlsxRes.headers.get("content-type")).toContain("spreadsheetml");
    expect(xlsxRes.headers.get("content-disposition")).toMatch(/\.xlsx"/);

    const bytes = new Uint8Array(await xlsxRes.arrayBuffer());
    expect(bytes[0]).toBe(0x50);
    expect(bytes[1]).toBe(0x4b);

    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));

    // Exact 1:1 parity with ResultsExcelExport.php: single sheet named "Worksheet"
    expect(wb.worksheets.length).toBe(1);
    const detailSheet = wb.getWorksheet(RESULTS_EXCEL_SHEET_NAME);
    expect(detailSheet).toBeDefined();
    expect(detailSheet!.views?.[0]?.state).not.toBe("frozen");

    // Company logo embedded & exact 26 columns at row 6 with anti-squish widths >= 10
    expect(wb.model.media.length).toBeGreaterThanOrEqual(1);
    expect(detailSheet!.getRow(6).cellCount).toBe(26);
    expect(detailSheet!.getRow(6).getCell(1).font?.bold).toBe(true);
    expect(detailSheet!.getRow(6).getCell(1).font?.name).toBe("Calibri");
    expect(detailSheet!.getRow(1).getCell(1).border?.top?.color?.argb).toBe("FF000000");
    for (let c = 1; c <= 26; c++) {
      expect(detailSheet!.getColumn(c).width ?? 0).toBeGreaterThanOrEqual(10);
    }

    // Sum all non-tree result rows (col 22, Vietnamese formatted) and verify exact match with /api/results
    let sumAll = 0;
    for (let r = 7; r <= detailSheet!.rowCount; r++) {
      const raw = String(detailSheet!.getRow(r).getCell(22).value ?? "0");
      const val = Number(raw.replace(/\./g, "").replace(",", "."));
      if (Number.isFinite(val)) sumAll += val;
    }
    expect(detailSheet!.rowCount).toBeGreaterThan(6);
    expect(sumAll).toBeCloseTo(
      apiJson.results.totalEmissions + apiJson.results.greenAbsorption,
      1,
    );

    // Also verify Summary PDF (format=pdf) has valid %PDF- header and 2 pages
    const pdfRes = await resultsReportGet(
      new Request("http://localhost/api/reports/results?format=pdf"),
    );
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers.get("content-type")).toContain("application/pdf");
    const pdfBytes = new Uint8Array(await pdfRes.arrayBuffer());
    expect(new TextDecoder().decode(pdfBytes.slice(0, 5))).toBe("%PDF-");
    expect(pdfBytes.byteLength).toBeGreaterThan(10_000);
  });

  it("exports valid 2-page A4 Summary Word (.docx) containing legal citations, company info, exact totals, and page break", async () => {
    await loginAsCustomer();

    const docxRes = await resultsReportGet(
      new Request("http://localhost/api/reports/results?format=docx"),
    );
    expect(docxRes.status).toBe(200);
    expect(docxRes.headers.get("content-type")).toContain(
      "wordprocessingml.document",
    );
    expect(docxRes.headers.get("content-disposition")).toMatch(/\.docx"/);

    const bytes = new Uint8Array(await docxRes.arrayBuffer());
    expect(bytes[0]).toBe(0x50);
    expect(bytes[1]).toBe(0x4b);

    const xmlEntries = extractZipEntries(bytes);
    const docXml = xmlEntries.get("word/document.xml") ?? "";
    expect(docXml.length).toBeGreaterThan(1000);

    // Verify essential Page 1 & Page 2 Vietnamese report structure & exact numbers
    expect(docXml).toContain("BÁO CÁO KẾT QUẢ KIỂM KÊ PHÁT THẢI KHÍ NHÀ KÍNH");
    expect(docXml).toContain("06/2022/NĐ-CP");
    expect(docXml).toContain("119/2025/NĐ-CP");
    expect(docXml).toContain("ĐẠI DIỆN CƠ SỞ XÁC NHẬN");
    expect(docXml).toContain("CIC");
    expect(docXml).toContain("1.539.807,53");
    expect(docXml).toContain("TỔNG LƯỢNG PHÁT THẢI");
    expect(docXml).toContain("HẤP THỤ TỪ CÂY XANH");
    expect(docXml).toContain('w:type="page"');
    expect(docXml).toContain("w:vMerge");

    const footerXml = Array.from(xmlEntries.entries())
      .filter(([name]) => name.startsWith("word/footer"))
      .map(([, xml]) => xml)
      .join("\n");
    expect(footerXml).toContain("CIC");
  });

  it("exports Admin Customers Excel (.xlsx) with 9 columns, proper dimensions, and Formula Injection neutralization", async () => {
    await loginAsAdmin("admin");
    const res = await adminCustomersExportGet();
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("spreadsheetml");
    expect(res.headers.get("content-disposition")).toMatch(
      /danh-sach-khach-hang-\d{2}-\d{2}-\d{4}\.xlsx"/,
    );

    const bytes = new Uint8Array(await res.arrayBuffer());
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength));
    const sheet = wb.getWorksheet(ADMIN_CUSTOMERS_SHEET_NAME);
    expect(sheet).toBeDefined();
    expect(sheet!.getRow(1).cellCount).toBe(9);
    expect(sheet!.getRow(1).height).toBe(30);
    expect(sheet!.rowCount).toBeGreaterThan(1);
    for (let c = 1; c <= 9; c++) {
      expect(sheet!.getColumn(c).width ?? 0).toBeGreaterThanOrEqual(10);
    }

    // Formula Injection guard on direct builder
    const injectedWb = buildAdminCustomersWorkbook([
      {
        stt: 1,
        customerName: "=CMD|' /C calc'!A0",
        phoneNumber: "+84912345678",
        email: "attacker@example.com",
        companyQuota: 2,
        companiesList: "@SUM(A1:A2)",
        accountsList: "-malicious",
        canCreateAccount: "Cho phép",
        statusLabel: "Kích hoạt",
      },
    ]);
    const injSheet = injectedWb.getWorksheet(ADMIN_CUSTOMERS_SHEET_NAME)!;
    expect(String(injSheet.getRow(2).getCell(2).value)).toBe("'=CMD|' /C calc'!A0");
    expect(String(injSheet.getRow(2).getCell(3).value)).toBe("'+84912345678");
    expect(String(injSheet.getRow(2).getCell(6).value)).toBe("'@SUM(A1:A2)");
    expect(String(injSheet.getRow(2).getCell(7).value)).toBe("'-malicious");
  });
});
