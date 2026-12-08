"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  FolderOpen,
  Pencil,
  Trash2,
  X,
} from "lucide-react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { InventoryMobileCards } from "./inventory-mobile-cards";
import type { CompanyWithPerms, InventoryRow } from "./types";
import { formatVnDate, formatVnNumber } from "./types";

interface InventoryTableProps {
  isGreenTree: boolean;
  rows: InventoryRow[];
  companies: CompanyWithPerms[];
  pagination: {
    page: number;
    pageSize: number;
    total: number;
    totalPages: number;
  };
  hasActiveFilters: boolean;
  onResetFilters: () => void;
  onPageChange: (page: number) => void;
  onDeleted: () => void;
  onNotify: (type: "success" | "error" | "info", message: string) => void;
}

const TREE_TYPE_LABEL: Record<string, string> = {
  hard_wood: "Gỗ cứng",
  coniferous: "Lá kim",
};

const TREE_GROWTH_LABEL: Record<string, string> = {
  S: "Thấp",
  M: "Trung bình",
  F: "Cao",
};

function formatDotDate(iso: string | null | undefined): string {
  return formatVnDate(iso).replace(/\//g, ".");
}

function formatFixed2(val: number): string {
  return new Intl.NumberFormat("vi-VN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(val) ? val : 0);
}

export function InventoryTable({
  isGreenTree,
  rows,
  companies,
  pagination,
  hasActiveFilters,
  onResetFilters,
  onPageChange,
  onDeleted,
  onNotify,
}: InventoryTableProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
  const [confirmTarget, setConfirmTarget] = useState<{
    mode: "single" | "bulk";
    ids: string[];
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  function toggleSort(key: string) {
    if (sortKey === key) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir("asc");
    }
  }

  const sortedRows = useMemo(() => {
    if (!sortKey) return rows;
    const mult = sortDir === "asc" ? 1 : -1;
    return rows.slice().sort((a, b) => {
      const av = (a as unknown as Record<string, unknown>)[sortKey];
      const bv = (b as unknown as Record<string, unknown>)[sortKey];
      if (typeof av === "number" && typeof bv === "number") {
        return (av - bv) * mult;
      }
      return String(av ?? "").localeCompare(String(bv ?? ""), "vi") * mult;
    });
  }, [rows, sortKey, sortDir]);

  const permByCompany = new Map(companies.map((c) => [c.id, c.permissions]));
  const canBulkDelete = !isGreenTree && companies.some((c) => c.permissions.canDelete);
  const deletableIds = sortedRows
    .filter((r) => permByCompany.get(r.companyId)?.canDelete)
    .map((r) => r.id);

  useEffect(() => {
    setSelectedIds([]);
  }, [rows]);

  const allChecked =
    deletableIds.length > 0 &&
    deletableIds.every((id) => selectedIds.includes(id));

  function toggleAll() {
    if (allChecked) {
      setSelectedIds([]);
    } else {
      setSelectedIds(deletableIds);
    }
  }

  function toggleOne(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  async function handleDownloadDoc(recordId: string) {
    try {
      const res = await fetch(
        `/api/private-docs?recordId=${encodeURIComponent(recordId)}`,
      );
      const json = (await res.json()) as {
        ok: boolean;
        signedUrl?: string;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.signedUrl) {
        onNotify("error", json.error ?? "Không thể tải tệp minh chứng.");
        return;
      }
      window.open(json.signedUrl, "_blank", "noopener,noreferrer");
    } catch {
      onNotify("error", "Lỗi kết nối khi tải tệp minh chứng.");
    }
  }

  async function executeDelete() {
    if (!confirmTarget) return;
    setDeleting(true);
    try {
      const res =
        confirmTarget.mode === "single"
          ? await fetch(`/api/emissions/records/${confirmTarget.ids[0]}`, {
              method: "DELETE",
            })
          : await fetch("/api/emissions/bulk-delete", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ recordIds: confirmTarget.ids }),
            });

      const json = (await res.json()) as {
        ok: boolean;
        deletedCount?: number;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        onNotify("error", json.error ?? "Không thể xóa bản ghi kiểm kê.");
        return;
      }
      setSelectedIds([]);
      setConfirmTarget(null);
      onNotify(
        "success",
        `Đã xóa ${json.deletedCount ?? confirmTarget.ids.length} bản ghi kiểm kê.`,
      );
      onDeleted();
    } catch {
      onNotify("error", "Lỗi kết nối khi xóa dữ liệu.");
    } finally {
      setDeleting(false);
    }
  }

  const startIdx =
    pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.pageSize + 1;
  const endIdx = Math.min(
    pagination.page * pagination.pageSize,
    pagination.total,
  );

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="nz-text-gradient text-base font-bold">Bảng kiểm kê</h2>
          {canBulkDelete && selectedIds.length > 0 ? (
            <button
              type="button"
              onClick={() =>
                setConfirmTarget({ mode: "bulk", ids: selectedIds })
              }
              className="nz-btn-danger inline-flex items-center gap-1.5 px-4 py-2 text-xs"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Xóa đã chọn ({selectedIds.length})
            </button>
          ) : null}
        </div>

        {hasActiveFilters ? (
          <button
            type="button"
            onClick={onResetFilters}
            className="nz-btn-danger inline-flex items-center gap-1.5 px-4 py-2 text-xs"
          >
            <span>Xóa tất cả bộ lọc</span>
            <X className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>

      {/* Desktop Table (zero overlapping columns - Bug #1 & #4 fixed) */}
      <div className="hidden overflow-x-auto md:block">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-100 text-sm font-semibold text-brand-lime">
              {!isGreenTree && (
                <th className="w-10 px-3 py-3 text-center">
                  <input
                    type="checkbox"
                    aria-label="Chọn tất cả"
                    checked={allChecked}
                    disabled={!canBulkDelete || rows.length === 0}
                    onChange={toggleAll}
                    className="h-4 w-4 rounded border-slate-300 text-brand-primary focus:ring-brand-primary"
                  />
                </th>
              )}
              {isGreenTree ? (
                <>
                  <th className="px-3 py-3"><button type="button" onClick={() => toggleSort("treeName")} className="inline-flex items-center gap-1 hover:underline">Tên cây <ArrowUpDown className="h-3 w-3 opacity-60" /></button></th>
                  <th className="px-3 py-3 text-right"><button type="button" onClick={() => toggleSort("treeAge")} className="inline-flex items-center gap-1 hover:underline">Tuổi <ArrowUpDown className="h-3 w-3 opacity-60" /></button></th>
                  <th className="px-3 py-3 text-right"><button type="button" onClick={() => toggleSort("amount")} className="inline-flex items-center gap-1 hover:underline">Số lượng <ArrowUpDown className="h-3 w-3 opacity-60" /></button></th>
                  <th className="px-3 py-3"><button type="button" onClick={() => toggleSort("treeType")} className="inline-flex items-center gap-1 hover:underline">Loại cây <ArrowUpDown className="h-3 w-3 opacity-60" /></button></th>
                  <th className="px-3 py-3"><button type="button" onClick={() => toggleSort("treeGrowth")} className="inline-flex items-center gap-1 hover:underline">Tốc độ TT <ArrowUpDown className="h-3 w-3 opacity-60" /></button></th>
                </>
              ) : (
                <>
                  <th className="px-3 py-3"><button type="button" onClick={() => toggleSort("emissionName")} className="inline-flex items-center gap-1 hover:underline">Nguồn phát thải <ArrowUpDown className="h-3 w-3 opacity-60" /></button></th>
                  <th className="px-3 py-3 text-right"><button type="button" onClick={() => toggleSort("amount")} className="inline-flex items-center gap-1 hover:underline">Số lượng <ArrowUpDown className="h-3 w-3 opacity-60" /></button></th>
                  <th className="px-3 py-3"><button type="button" onClick={() => toggleSort("unit")} className="inline-flex items-center gap-1 hover:underline">Đơn vị <ArrowUpDown className="h-3 w-3 opacity-60" /></button></th>
                  <th className="px-3 py-3"><button type="button" onClick={() => toggleSort("fuelOrEfLabel")} className="inline-flex items-center gap-1 hover:underline">EF <ArrowUpDown className="h-3 w-3 opacity-60" /></button></th>
                  <th className="px-3 py-3"><button type="button" onClick={() => toggleSort("efSourceLabel")} className="inline-flex items-center gap-1 hover:underline">Nguồn EF <ArrowUpDown className="h-3 w-3 opacity-60" /></button></th>
                </>
              )}
              <th className="px-3 py-3"><button type="button" onClick={() => toggleSort("startDate")} className="inline-flex items-center gap-1 hover:underline">Từ ngày <ArrowUpDown className="h-3 w-3 opacity-60" /></button></th>
              <th className="px-3 py-3"><button type="button" onClick={() => toggleSort("endDate")} className="inline-flex items-center gap-1 hover:underline">Đến ngày <ArrowUpDown className="h-3 w-3 opacity-60" /></button></th>
              <th className="px-3 py-3"><button type="button" onClick={() => toggleSort("companyName")} className="inline-flex items-center gap-1 hover:underline">Facility <ArrowUpDown className="h-3 w-3 opacity-60" /></button></th>
              <th className="px-3 py-3 text-right"><button type="button" onClick={() => toggleSort("result")} className="inline-flex items-center gap-1 whitespace-nowrap hover:underline">Phát thải (t CO₂e) <ArrowUpDown className="h-3 w-3 opacity-60" /></button></th>
              <th className="px-3 py-3 text-center"><button type="button" onClick={() => toggleSort("status")} className="inline-flex items-center gap-1 hover:underline">Trạng thái <ArrowUpDown className="h-3 w-3 opacity-60" /></button></th>
              <th className="px-3 py-3 text-center">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {sortedRows.length === 0 ? (
              <tr>
                <td
                  colSpan={isGreenTree ? 11 : 12}
                  className="px-4 py-8 text-center text-sm text-slate-500"
                >
                  Chưa có bản ghi nào!
                </td>
              </tr>
            ) : (
              sortedRows.map((row) => {
                const perms = permByCompany.get(row.companyId);
                return (
                  <tr
                    key={row.id}
                    className="transition-colors hover:bg-slate-50/80"
                  >
                    {!isGreenTree && (
                      <td className="px-3 py-3 text-center">
                        <input
                          type="checkbox"
                          aria-label={`Chọn bản ghi ${row.emissionName}`}
                          checked={selectedIds.includes(row.id)}
                          disabled={!perms?.canDelete}
                          onChange={() => toggleOne(row.id)}
                          className="h-4 w-4 rounded border-slate-300 text-brand-primary focus:ring-brand-primary"
                        />
                      </td>
                    )}
                    {isGreenTree ? (
                      <>
                        <td className="px-3 py-3 font-medium text-slate-900">
                          {row.treeName ?? row.fuelOrEfLabel}
                        </td>
                        <td className="px-3 py-3 text-right tabular-nums text-slate-700">
                          {row.treeAge ?? "—"}
                        </td>
                        <td className="px-3 py-3 text-right tabular-nums text-slate-700">
                          {formatVnNumber(row.amount, 2)}
                        </td>
                        <td className="px-3 py-3 text-slate-700">
                          {row.treeType
                            ? (TREE_TYPE_LABEL[row.treeType] ?? row.treeType)
                            : "—"}
                        </td>
                        <td className="px-3 py-3 text-slate-700">
                          {row.treeGrowth
                            ? (TREE_GROWTH_LABEL[row.treeGrowth] ??
                              row.treeGrowth)
                            : "—"}
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="max-w-[180px] px-3 py-3 font-medium text-slate-900">
                          <span className="line-clamp-2">{row.emissionName}</span>
                        </td>
                        <td className="px-3 py-3 text-right tabular-nums text-slate-700">
                          {formatVnNumber(row.amount, 5)}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 text-slate-700">
                          {row.unit ?? "—"}
                        </td>
                        <td className="max-w-[160px] px-3 py-3 text-slate-700">
                          <span className="line-clamp-2">
                            {row.fuelOrEfLabel}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-3 py-3 font-medium text-slate-700">
                          {row.efSourceLabel}
                        </td>
                      </>
                    )}
                    <td className="whitespace-nowrap px-3 py-3 text-slate-600">
                      {formatDotDate(row.startDate)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-slate-600">
                      {formatDotDate(row.endDate)}
                    </td>
                    <td className="max-w-[160px] px-3 py-3 text-slate-700">
                      <span className="line-clamp-2">{row.companyName}</span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right font-bold tabular-nums text-brand-primary">
                      {formatFixed2(row.result)}
                    </td>
                    <td className="px-3 py-3 text-center">
                      <span
                        title={row.status === 1 ? "Hoàn thiện" : "Bản nháp"}
                        className={`inline-block h-3 w-3 rounded-full ${
                          row.status === 1 ? "bg-blue-600" : "bg-rose-500"
                        }`}
                      />
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex items-center justify-center gap-1.5">
                        {perms?.canEdit ? (
                          <Link
                            href={row.editHref}
                            title="Chỉnh sửa"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:border-brand-primary hover:text-brand-primary"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Link>
                        ) : null}
                        <button
                          type="button"
                          title={
                            row.hasDocument
                              ? "Tải tệp đính kèm / minh chứng"
                              : "Chưa có tệp đính kèm"
                          }
                          disabled={!row.hasDocument}
                          onClick={() => void handleDownloadDoc(row.id)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:border-brand-primary hover:text-brand-primary disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <FolderOpen className="h-3.5 w-3.5" />
                        </button>
                        {perms?.canDelete ? (
                          <button
                            type="button"
                            title="Xóa bản ghi"
                            onClick={() =>
                              setConfirmTarget({
                                mode: "single",
                                ids: [row.id],
                              })
                            }
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-rose-600 hover:border-rose-300 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        ) : null}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile Stacked Cards (< 1024px, zero horizontal overflow) */}
      <InventoryMobileCards
        isGreenTree={isGreenTree}
        rows={rows}
        permByCompany={permByCompany}
        onDownloadDoc={(id) => void handleDownloadDoc(id)}
        onRequestDelete={(id) =>
          setConfirmTarget({ mode: "single", ids: [id] })
        }
      />

      {/* Pagination Footer */}
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4 text-sm text-slate-600">
        <p className="text-xs sm:text-sm">
          Hiển thị <strong>{startIdx}</strong> đến <strong>{endIdx}</strong>{" "}
          trong tổng số <strong>{pagination.total}</strong> kết quả
        </p>

        {pagination.totalPages > 1 ? (
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={pagination.page <= 1}
              onClick={() => onPageChange(pagination.page - 1)}
              aria-label="Trang trước"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            {(() => {
              const maxPageButtons = 7;
              const startPage = Math.max(
                1,
                Math.min(
                  pagination.page - Math.floor(maxPageButtons / 2),
                  Math.max(1, pagination.totalPages - maxPageButtons + 1),
                ),
              );
              const endPage = Math.min(
                pagination.totalPages,
                startPage + maxPageButtons - 1,
              );
              return Array.from(
                { length: Math.max(0, endPage - startPage + 1) },
                (_, i) => startPage + i,
              ).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => onPageChange(p)}
                  className={`inline-flex h-8 min-w-[2rem] items-center justify-center rounded-lg px-2 text-xs font-semibold ${
                    p === pagination.page
                      ? "bg-brand-primary text-white"
                      : "border border-slate-200 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {p}
                </button>
              ));
            })()}
            <button
              type="button"
              disabled={pagination.page >= pagination.totalPages}
              onClick={() => onPageChange(pagination.page + 1)}
              aria-label="Trang sau"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        ) : null}
      </div>

      <ConfirmDialog
        open={confirmTarget !== null}
        title="Xác nhận xóa dữ liệu kiểm kê"
        description={
          confirmTarget?.mode === "bulk"
            ? `Bạn có chắc muốn xóa ${confirmTarget.ids.length} bản ghi kiểm kê đã chọn? Dữ liệu sẽ được ẩn khỏi báo cáo tổng hợp.`
            : "Bạn có chắc muốn xóa bản ghi kiểm kê này khỏi cơ sở dữ liệu?"
        }
        confirmLabel="Xóa dữ liệu"
        tone="danger"
        isLoading={deleting}
        onCancel={() => !deleting && setConfirmTarget(null)}
        onConfirm={() => void executeDelete()}
      />
    </section>
  );
}
