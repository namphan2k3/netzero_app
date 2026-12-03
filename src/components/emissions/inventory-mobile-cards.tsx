"use client";

import Link from "next/link";
import { Download, Pencil, Trash2 } from "lucide-react";
import type { CompanyWithPerms, InventoryRow } from "./types";
import { formatVnDate, formatVnNumber } from "./types";

const TREE_TYPE_LABEL: Record<string, string> = {
  hard_wood: "Gỗ cứng",
  coniferous: "Gỗ mềm",
};

interface InventoryMobileCardsProps {
  isGreenTree: boolean;
  rows: InventoryRow[];
  permByCompany: Map<string, CompanyWithPerms["permissions"]>;
  onDownloadDoc: (recordId: string) => void;
  onRequestDelete: (recordId: string) => void;
}

export function InventoryMobileCards({
  isGreenTree,
  rows,
  permByCompany,
  onDownloadDoc,
  onRequestDelete,
}: InventoryMobileCardsProps) {
  return (
    <div className="space-y-3 lg:hidden">
      {rows.length === 0 ? (
        <p className="py-6 text-center text-sm text-slate-500">
          Chưa có dữ liệu kiểm kê phù hợp với bộ lọc hiện tại.
        </p>
      ) : (
        rows.map((row) => {
          const perms = permByCompany.get(row.companyId);
          return (
            <div
              key={row.id}
              className="rounded-xl border border-slate-200 bg-slate-50/60 p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-slate-900">
                    {isGreenTree
                      ? (row.treeName ?? row.fuelOrEfLabel)
                      : row.emissionName}
                  </p>
                  <p className="text-xs text-slate-600">{row.companyName}</p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    row.status === 1
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-rose-100 text-rose-800"
                  }`}
                >
                  {row.status === 1 ? "Hoàn thiện" : "Bản nháp"}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-slate-700">
                <div>
                  <span className="text-slate-500">Số lượng: </span>
                  <strong>
                    {formatVnNumber(row.amount, 2)} {row.unit ?? ""}
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500">
                    {isGreenTree ? "Hấp thụ: " : "Phát thải: "}
                  </span>
                  <strong className="text-brand-primary">
                    {formatVnNumber(row.result, 3)} t CO₂e
                  </strong>
                </div>
                <div>
                  <span className="text-slate-500">
                    {isGreenTree ? "Loại cây: " : "Nhiên liệu/EF: "}
                  </span>
                  <span>
                    {isGreenTree
                      ? (TREE_TYPE_LABEL[row.treeType ?? ""] ?? "—")
                      : row.fuelOrEfLabel}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">Kỳ: </span>
                  <span>
                    {formatVnDate(row.startDate)} – {formatVnDate(row.endDate)}
                  </span>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 pt-2.5">
                {perms?.canEdit ? (
                  <Link
                    href={row.editHref}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Sửa
                  </Link>
                ) : null}
                {row.hasDocument ? (
                  <button
                    type="button"
                    onClick={() => onDownloadDoc(row.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-brand-primary bg-white px-2.5 py-1 text-xs font-semibold text-brand-primary"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Minh chứng
                  </button>
                ) : null}
                {perms?.canDelete ? (
                  <button
                    type="button"
                    onClick={() => onRequestDelete(row.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-xs font-semibold text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Xóa
                  </button>
                ) : null}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
