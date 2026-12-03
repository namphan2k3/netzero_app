"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ToastBanner, type ToastMessage } from "@/components/ui/toast-banner";
import {
  CATALOG_CONFIGS,
  type AdminCatalogResource,
  type CatalogColumnDef,
} from "@/features/admin-catalogs/registry";
import {
  AdminCatalogModal,
  type ClientOptionsMap,
} from "./admin-catalog-modal";

const EMPTY_OPTIONS: ClientOptionsMap = {
  emissions: [],
  parentEmissions: [],
  fuels: [],
  gases: [],
  parentGases: [],
  processes: [],
  parentSteels: [],
  parentScopes: [],
};

function formatCellText(
  row: Record<string, unknown>,
  col: CatalogColumnDef,
  optionLabelMaps: Record<string, Map<string, string>>,
): string {
  const val = row[col.key];
  if (val === null || val === undefined || val === "") return "—";
  if (col.kind === "relation" && col.relationSource) {
    return optionLabelMaps[col.relationSource]?.get(String(val)) ?? "—";
  }
  if (col.kind === "boolean") return val ? "Có" : "Không";
  if (col.kind === "date") {
    const d = new Date(String(val));
    return Number.isNaN(d.getTime()) ? String(val) : d.toLocaleDateString("vi-VN");
  }
  if (col.kind === "number" && typeof val === "number") {
    return Number.isInteger(val)
      ? String(val)
      : new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 4 }).format(val);
  }
  return String(val);
}

export function AdminCatalogView({
  resource,
}: {
  resource: AdminCatalogResource;
}) {
  const config = CATALOG_CONFIGS[resource];
  const searchParams = useSearchParams();
  const legacyScopeId = searchParams.get("id") ?? "";
  const initialFilterParam = config.filterKey
    ? searchParams.get(config.filterKey.param) ?? ""
    : "";

  const [rows, setRows] = useState<Array<Record<string, unknown>>>([]);
  const [options, setOptions] = useState<ClientOptionsMap>(EMPTY_OPTIONS);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [filterVal, setFilterVal] = useState(initialFilterParam);
  const [pageSize, setPageSize] = useState(15);
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingRow, setEditingRow] = useState<Record<string, unknown> | null>(
    null,
  );
  const [saving, setSaving] = useState(false);
  const [deletingRow, setDeletingRow] = useState<Record<string, unknown> | null>(
    null,
  );
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = useCallback(
    (tone: "success" | "error", message: string) =>
      setToast({ id: String(Date.now()), tone, message }),
    [],
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (resource === "scopes" && legacyScopeId) {
        qs.set("id", legacyScopeId);
      } else if (config.filterKey && filterVal) {
        qs.set(config.filterKey.param, filterVal);
      }
      const res = await fetch(
        `/api/admin/catalogs/${resource}${qs.toString() ? `?${qs.toString()}` : ""}`,
      );
      const json = (await res.json()) as {
        ok: boolean;
        rows?: Array<Record<string, unknown>>;
        options?: ClientOptionsMap;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        notify("error", json.error ?? "Không thể tải danh sách danh mục.");
        return;
      }
      setRows(json.rows ?? []);
      setOptions(json.options ?? EMPTY_OPTIONS);
    } catch {
      notify("error", "Lỗi kết nối máy chủ khi tải dữ liệu.");
    } finally {
      setLoading(false);
    }
  }, [resource, legacyScopeId, config.filterKey, filterVal, notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    setPage(1);
  }, [search, filterVal, pageSize, resource, legacyScopeId]);

  const optionLabelMaps = useMemo(() => {
    const maps: Record<string, Map<string, string>> = {};
    for (const [k, list] of Object.entries(options)) {
      maps[k] = new Map(list.map((item) => [item.value, item.label]));
    }
    return maps;
  }, [options]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((row) =>
      config.columns.some((col) =>
        formatCellText(row, col, optionLabelMaps).toLowerCase().includes(q),
      ),
    );
  }, [rows, search, config.columns, optionLabelMaps]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visibleRows = filteredRows.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize,
  );

  async function handleSave(payload: Record<string, unknown>) {
    setSaving(true);
    try {
      const isEdit = Boolean(editingRow?.id);
      const url = isEdit
        ? `/api/admin/catalogs/${resource}/${String(editingRow!.id)}`
        : `/api/admin/catalogs/${resource}`;
      const res = await fetch(url, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !json.ok) {
        notify("error", json.error ?? "Lưu dữ liệu thất bại.");
        return;
      }
      setModalOpen(false);
      setEditingRow(null);
      notify(
        "success",
        isEdit
          ? `Đã cập nhật ${config.singular} thành công.`
          : `Đã thêm mới ${config.singular} thành công.`,
      );
      await loadData();
    } catch {
      notify("error", "Lỗi kết nối máy chủ khi lưu dữ liệu.");
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deletingRow?.id) return;
    try {
      const res = await fetch(
        `/api/admin/catalogs/${resource}/${String(deletingRow.id)}`,
        { method: "DELETE" },
      );
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !json.ok) {
        notify("error", json.error ?? "Không thể xóa mục này.");
        return;
      }
      notify("success", `Đã xóa ${config.singular}.`);
      await loadData();
    } catch {
      notify("error", "Lỗi kết nối máy chủ khi xóa.");
    } finally {
      setDeletingRow(null);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
            {config.title}
          </h1>
          <p className="mt-1 text-sm text-slate-500">{config.description}</p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingRow(null);
            setModalOpen(true);
          }}
          className="nz-btn-green inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold shadow-sm"
        >
          <Plus className="h-4 w-4" />
          Thêm {config.singular}
        </button>
      </div>

      {/* Quick cross-links for emissions */}
      {resource === "emissions" && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50/70 px-4 py-2.5 text-xs">
          <span className="font-semibold text-emerald-900">Bảng hệ số liên kết:</span>
          <Link href="/admin/factors" className="rounded-lg bg-white px-2.5 py-1 font-semibold text-emerald-700 shadow-sm hover:bg-emerald-100">
            Hệ số phát thải (EF)
          </Link>
          <Link href="/admin/leakages" className="rounded-lg bg-white px-2.5 py-1 font-semibold text-emerald-700 shadow-sm hover:bg-emerald-100">
            Hệ số rò rỉ (MCL/XLNT)
          </Link>
          <Link href="/admin/processes" className="rounded-lg bg-white px-2.5 py-1 font-semibold text-emerald-700 shadow-sm hover:bg-emerald-100">
            Hệ số Quá trình SX
          </Link>
        </div>
      )}

      {/* Main Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        {/* Vietnamese Filter Toolbar */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                aria-label="Tìm kiếm trong danh mục"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm kiếm nhanh..."
                className="h-9 w-56 rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-xs outline-none focus:border-emerald-500 sm:w-64"
              />
            </div>

            {config.filterKey && !(resource === "scopes" && legacyScopeId) && (
              <select
                aria-label={config.filterKey.label}
                value={filterVal}
                onChange={(e) => setFilterVal(e.target.value)}
                className="h-9 max-w-[240px] rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-700 outline-none focus:border-emerald-500"
              >
                <option value="">Tất cả {config.filterKey.label.toLowerCase()}</option>
                {(options[config.filterKey.optionSource] ?? []).map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-600">
            <span>Hiển thị</span>
            <select
              aria-label="Số dòng mỗi trang"
              value={String(pageSize)}
              onChange={(e) => setPageSize(Number(e.target.value))}
              className="h-8 rounded-lg border border-slate-300 bg-white px-2 text-xs outline-none"
            >
              <option value="10">10</option>
              <option value="15">15</option>
              <option value="25">25</option>
              <option value="50">50</option>
            </select>
            <span>/ tổng {filteredRows.length} mục</span>
          </div>
        </div>

        {loading ? (
          <div className="h-48 animate-pulse rounded-xl bg-slate-100" />
        ) : visibleRows.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-sm text-slate-500">
            Không tìm thấy dữ liệu phù hợp trong {config.title.toLowerCase()}.
          </div>
        ) : (
          <>
            {/* Desktop Table — Clean layout, zero horizontal scroll */}
            <div className="hidden md:block">
              <table className="w-full table-auto border-collapse text-left text-xs">
                <thead>
                  <tr className="bg-emerald-600 text-white">
                    <th className="w-12 rounded-tl-xl px-3 py-3 text-center font-bold">
                      STT
                    </th>
                    {config.columns.map((col) => (
                      <th
                        key={col.key}
                        className={`px-3 py-3 font-bold ${
                          col.align === "right"
                            ? "text-right"
                            : col.align === "center"
                              ? "text-center"
                              : "text-left"
                        }`}
                      >
                        {col.label}
                      </th>
                    ))}
                    <th className="w-28 rounded-tr-xl px-3 py-3 text-center font-bold">
                      Hành động
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {visibleRows.map((row, idx) => (
                    <tr
                      key={String(row.id)}
                      className="hover:bg-emerald-50/40"
                    >
                      <td className="px-3 py-2.5 text-center font-medium text-slate-500">
                        {(safePage - 1) * pageSize + idx + 1}
                      </td>
                      {config.columns.map((col) => (
                        <td
                          key={col.key}
                          className={`break-words px-3 py-2.5 text-slate-800 ${
                            col.align === "right"
                              ? "text-right tabular-nums"
                              : col.align === "center"
                                ? "text-center"
                                : "text-left"
                          }`}
                        >
                          {col.kind === "status" ? (
                            <span
                              className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                                row[col.key] === 1
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-slate-100 text-slate-500"
                              }`}
                            >
                              {row[col.key] === 1 ? "Hiển thị" : "Ẩn"}
                            </span>
                          ) : (
                            formatCellText(row, col, optionLabelMaps)
                          )}
                        </td>
                      ))}
                      <td className="px-3 py-2.5">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            aria-label="Cập nhật"
                            onClick={() => {
                              setEditingRow(row);
                              setModalOpen(true);
                            }}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label="Xóa"
                            onClick={() => setDeletingRow(row)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-600 hover:bg-rose-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Stacked Cards */}
            <div className="space-y-3 md:hidden">
              {visibleRows.map((row, idx) => (
                <div
                  key={String(row.id)}
                  className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 text-xs"
                >
                  <div className="mb-2 flex items-center justify-between border-b border-slate-200 pb-2">
                    <span className="font-bold text-slate-900">
                      #{(safePage - 1) * pageSize + idx + 1}{" "}
                      {formatCellText(row, config.columns[0]!, optionLabelMaps)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingRow(row);
                          setModalOpen(true);
                        }}
                        className="rounded-lg bg-sky-50 px-2.5 py-1 font-semibold text-sky-700"
                      >
                        Sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingRow(row)}
                        className="rounded-lg bg-rose-50 px-2.5 py-1 font-semibold text-rose-600"
                      >
                        Xóa
                      </button>
                    </div>
                  </div>
                  <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5">
                    {config.columns.slice(1).map((col) => (
                      <div key={col.key}>
                        <dt className="text-slate-500">{col.label}</dt>
                        <dd className="font-medium text-slate-800">
                          {col.kind === "status"
                            ? row[col.key] === 1
                              ? "Hiển thị"
                              : "Ẩn"
                            : formatCellText(row, col, optionLabelMaps)}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </div>
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                <span className="text-slate-500">
                  Trang {safePage} / {totalPages}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                  >
                    Trước
                  </button>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                  >
                    Sau
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </section>

      <AdminCatalogModal
        open={modalOpen}
        config={config}
        options={options}
        editingRow={editingRow}
        saving={saving}
        onClose={() => { setModalOpen(false); setEditingRow(null); }}
        onSubmit={handleSave}
      />
      <ConfirmDialog
        open={Boolean(deletingRow)}
        title={`Xác nhận xóa ${config.singular}`}
        description="Hành động này sẽ xóa vĩnh viễn bản ghi nếu không có dữ liệu kiểm kê nào đang tham chiếu."
        confirmLabel="Xóa bản ghi"
        tone="danger"
        onCancel={() => setDeletingRow(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
      <ToastBanner toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
