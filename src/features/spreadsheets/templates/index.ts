import type ExcelJS from "exceljs";
import type { SpreadsheetType, TemplateBuildContext } from "../types";
import { buildCombustionTemplateWorkbook } from "./combustion";
import {
  buildLeakMclTemplateWorkbook,
  buildLeakPcccTemplateWorkbook,
  buildLeakXlntTemplateWorkbook,
} from "./leak";
import {
  buildProcessCementTemplateWorkbook,
  buildProcessCoalTemplateWorkbook,
  buildProcessSteelTemplateWorkbook,
} from "./process";
import {
  buildElectricityTemplateWorkbook,
  buildGreenTreeTemplateWorkbook,
  buildSteamTemplateWorkbook,
} from "./scope2-tree";

export function buildTemplateWorkbook(
  type: SpreadsheetType,
  ctx: TemplateBuildContext,
): ExcelJS.Workbook {
  switch (type) {
    case "fixed":
      return buildCombustionTemplateWorkbook("fixed", ctx);
    case "mobile":
      return buildCombustionTemplateWorkbook("mobile", ctx);
    case "leak-mcl":
      return buildLeakMclTemplateWorkbook(ctx);
    case "leak-pccc":
      return buildLeakPcccTemplateWorkbook(ctx);
    case "leak-xlnt":
      return buildLeakXlntTemplateWorkbook(ctx);
    case "process-cement":
      return buildProcessCementTemplateWorkbook(ctx);
    case "process-steel":
      return buildProcessSteelTemplateWorkbook(ctx);
    case "process-coal":
      return buildProcessCoalTemplateWorkbook(ctx);
    case "electricity":
      return buildElectricityTemplateWorkbook(ctx);
    case "steam":
      return buildSteamTemplateWorkbook(ctx);
    case "green-tree":
      return buildGreenTreeTemplateWorkbook(ctx);
  }
}
