import type ExcelJS from "exceljs";
import type { ImportParseContext, SpreadsheetType } from "../types";
import { parseCombustionWorkbook } from "./combustion";
import type { ParsedImportOutcome } from "./helpers";
import {
  parseLeakMclWorkbook,
  parseLeakPcccWorkbook,
  parseLeakXlntWorkbook,
} from "./leak";
import {
  parseProcessCementWorkbook,
  parseProcessCoalWorkbook,
  parseProcessSteelWorkbook,
} from "./process";
import {
  parseElectricityWorkbook,
  parseGreenTreeWorkbook,
  parseSteamWorkbook,
} from "./scope2-tree";

export function parseSpreadsheetWorkbook(
  type: SpreadsheetType,
  wb: ExcelJS.Workbook,
  ctx: ImportParseContext,
): ParsedImportOutcome {
  switch (type) {
    case "fixed":
      return parseCombustionWorkbook("fixed", wb, ctx);
    case "mobile":
      return parseCombustionWorkbook("mobile", wb, ctx);
    case "leak-mcl":
      return parseLeakMclWorkbook(wb, ctx);
    case "leak-pccc":
      return parseLeakPcccWorkbook(wb, ctx);
    case "leak-xlnt":
      return parseLeakXlntWorkbook(wb, ctx);
    case "process-cement":
      return parseProcessCementWorkbook(wb, ctx);
    case "process-steel":
      return parseProcessSteelWorkbook(wb, ctx);
    case "process-coal":
      return parseProcessCoalWorkbook(wb, ctx);
    case "electricity":
      return parseElectricityWorkbook(wb, ctx);
    case "steam":
      return parseSteamWorkbook(wb, ctx);
    case "green-tree":
      return parseGreenTreeWorkbook(wb, ctx);
  }
}
