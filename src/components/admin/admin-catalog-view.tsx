"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowUpDown, Pencil, Plus, Trash2 } from "lucide-react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ToastBanner, type ToastMessage } from "@/components/ui/toast-banner";
import {
  CATALOG_CONFIGS,
  type AdminCatalogResource,
  type CatalogColumnDef,
} from "@/features/admin-catalogs/registry";
import type { ActiveEmissionContext } from "@/features/admin-catalogs/service";
import { resolvePublicAssetUrl } from "@/lib/format";
import {
  EMPTY_CATALOG_OPTIONS,
  formatCatalogCellValue,
  XLNT_LEAKAGE_COLUMNS,
} from "./admin-catalog-helpers";
import type { ClientOptionsMap } from "./admin-catalog-modal";

export function AdminCatalogView({
  resource,
}: {
  resource: AdminCatalogResource;
}) {
  const config = CATALOG_CONFIGS[resource];
  const searchParams = useSearchParams();
  const legacyScopeId =
    resource === "scopes" ? searchParams.get("id") : null;
  const filterParam = config.filterKey
    ? searchParams.get(config.filterKey.param)
    : null;

  const [rows, setRows] = useState<Array<Record<string, unknown>>>([]);
  const [options, setOptions] = useState<ClientOptionsMap>(EMPTY_CATALOG_OPTIONS);
  const [activeScopeName, setActiveScopeName] = useState<string | null>(null);
  const [activeEmission, setActiveEmission] =
    useState<ActiveEmissionContext | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [pageSize, setPageSize] = useState(15);
  const [page, setPage] = useState(1);
  const [sortCol, setSortCol] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("asc");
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
      if (legacyScopeId) qs.set("id", legacyScopeId);
      if (config.filterKey && filterParam) {
        qs.set(config.filterKey.param, filterParam);
      }
      const url = `/api/admin/catalogs/${resource}${qs.toString() ? `?${qs.toString()}` : ""}`;
      const res = await fetch(url);
      const json = (await res.json()) as {
        ok: boolean;
        rows?: Array<Record<string, unknown>>;
        options?: ClientOptionsMap;
        activeScopeName?: string | null;
        activeEmission?: ActiveEmissionContext | null;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        notify("error", json.error ?? "Không thể tải dữ liệu danh mục.");
        return;
      }
      setRows(json.rows ?? []);
      setOptions(json.options ?? EMPTY_CATALOG_OPTIONS);
      setActiveScopeName(json.activeScopeName ?? null);
      setActiveEmission(json.activeEmission ?? null);
    } finally {
      setLoading(false);
    }
  }, [resource, legacyScopeId, config.filterKey, filterParam, notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const activeColumns = useMemo<CatalogColumnDef[]>(() => {
    if (resource === "leakages" && activeEmission?.isXlnt) {
      return XLNT_LEAKAGE_COLUMNS;
    }
    if (resource === "factors" && activeEmission?.isProcess) {
      return config.columns.map((c) =>
        c.key === "fuel_id"
          ? {
              key: "process_id",
              label: "Quá trình sản xuất",
              align: "left",
              kind: "relation",
              relationSource: "processes",
            }
          : c,
      );
    }
    return config.columns;
  }, [resource, activeEmission, config.columns]);

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const base = !q
      ? rows
      : rows.filter((row) =>
          activeColumns.some((col) =>
            formatCatalogCellValue(row, col, options).toLowerCase().includes(q),
          ),
        );
    if (!sortCol) return base;
    const mult = sortDir === "asc" ? 1 : -1;
    const colDef = activeColumns.find((c) => c.key === sortCol);
    return base.slice().sort((a, b) => {
      const av = a[sortCol];
      const bv = b[sortCol];
      if (colDef?.kind === "number" || (typeof av === "number" && typeof bv === "number")) {
        return ((Number(av) || 0) - (Number(bv) || 0)) * mult;
      }
      const sa = colDef ? formatCatalogCellValue(a, colDef, options) : String(av ?? "");
      const sb = colDef ? formatCatalogCellValue(b, colDef, options) : String(bv ?? "");
      return sa.localeCompare(sb, "vi") * mult;
    });
  }, [rows, search, activeColumns, options, sortCol, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const pagedRows = filteredRows.slice(startIdx, startIdx + pageSize);

  async function handleToggleStatus(row: Record<string, unknown>) {
    if (!row.id) return;
    const nextStatus = row.status === 1 ? 0 : 1;
    const res = await fetch(
      `/api/admin/catalogs/${resource}/${String(row.id)}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...row, status: nextStatus }),
      },
    );
    const json = (await res.json()) as { ok: boolean; error?: string };
    if (!res.ok || !json.ok) {
      notify("error", json.error ?? "Cập nhật trạng thái thất bại.");
      return;
    }
    notify("success", nextStatus === 1 ? "Đã bật hiển thị." : "Đã ẩn mục này.");
    await loadData();
  }

  async function handleConfirmDelete() {
    if (!deletingRow?.id) return;
    const res = await fetch(
      `/api/admin/catalogs/${resource}/${String(deletingRow.id)}`,
      { method: "DELETE" },
    );
    const json = (await res.json()) as { ok: boolean; error?: string };
    setDeletingRow(null);
    if (!res.ok || !json.ok) {
      notify("error", json.error ?? "Xóa bản ghi thất bại.");
      return;
    }
    notify("success", `Đã xóa ${config.singular}.`);
    await loadData();
  }

  const pageTitle =
    resource === "scopes" && activeScopeName
      ? `Quản lý ${activeScopeName}`
      : activeEmission
        ? `${config.title} ${activeEmission.name}`
        : config.title;

  const createHref =
    config.filterKey && filterParam
      ? `/admin/${resource}/create?${config.filterKey.param}=${encodeURIComponent(filterParam)}`
      : `/admin/${resource}/create`;

  function buildEditHref(id: string): string {
    if (config.filterKey && filterParam) {
      return `/admin/${resource}/${id}/edit?${config.filterKey.param}=${encodeURIComponent(filterParam)}`;
    }
    if (resource === "scopes" && legacyScopeId) {
      return `/admin/${resource}/${id}/edit?scopeId=${encodeURIComponent(legacyScopeId)}`;
    }
    return `/admin/${resource}/${id}/edit`;
  }

  const showCreateButton =
    config.allowCreate &&
    !(resource === "leakages" && activeEmission?.isMcl);

  return (
    <div className="space-y-3">
      <h1 className="text-center text-xl font-medium text-slate-700">
        {pageTitle}
      </h1>

      {showCreateButton && (
        <div>
          <Link
            href={createHref}
            className="nz-btn-green inline-flex items-center gap-1.5 px-3 py-1.5 text-caption-pill font-semibold"
          >
            <Plus className="h-3.5 w-3.5" />
            {config.createButtonLabel}
          </Link>
        </div>
      )}

      <section className="rounded border border-admin-divider bg-white p-4 shadow-sm">
        <div className="mb-3 border-b border-admin-divider pb-2">
          <h2 className="text-sm font-semibold text-slate-700">
            {resource === "scopes" && activeScopeName
              ? `Danh sách ${activeScopeName}`
              : config.panelTitle}
          </h2>
        </div>

        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-3 text-caption-pill text-slate-600">
          <div className="flex items-center gap-1.5">
            <span>Show</span>
            <select
              aria-label="Số dòng mỗi trang"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="h-7 rounded border border-slate-300 bg-white px-2 text-caption-pill"
            >
              <option value={15}>15</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
            <span>entries</span>
          </div>
          <div className="flex items-center gap-1.5">
            <label htmlFor="catalog-search">Search:</label>
            <input
              id="catalog-search"
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="h-7 w-48 rounded border border-slate-300 bg-white px-2 text-caption-pill outline-none focus:border-admin-green"
            />
          </div>
        </div>

        {loading ? (
          <div className="h-48 animate-pulse rounded bg-slate-100" />
        ) : pagedRows.length === 0 ? (
          <div className="py-10 text-center text-caption-pill text-slate-500">
            Không có dữ liệu nào.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full table-auto border-collapse">
              <thead>
                <tr className="bg-emerald-600 text-white">
                  <th className="w-12 px-2.5 py-2 text-center font-semibold">STT</th>
                  {activeColumns.map((col) => (
                    <th
                      key={col.key}
                      className="px-2.5 py-2 text-center font-semibold"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (sortCol === col.key) {
                            setSortDir((d) => (d === "asc" ? "desc" : "asc"));
                          } else {
                            setSortCol(col.key);
                            setSortDir("asc");
                          }
                        }}
                        className="inline-flex items-center justify-center gap-1 hover:underline"
                      >
                        <span>{col.label}</span>
                        <ArrowUpDown className="h-3 w-3 opacity-75" />
                      </button>
                    </th>
                  ))}
                  <th className="w-28 px-2.5 py-2 text-center font-semibold">
                    Hành động
                  </th>
                </tr>
              </thead>
              <tbody>
                {pagedRows.map((row, idx) => {
                  const rowId = String(row.id ?? idx);
                  return (
                    <tr key={rowId} className="hover:bg-admin-bg/80">
                      <td className="px-2.5 py-2 text-center text-slate-600">
                        {startIdx + idx + 1}
                      </td>
                      {activeColumns.map((col) => (
                        <td
                          key={col.key}
                          className={`px-2.5 py-2 ${
                            col.align === "right"
                              ? "text-right"
                              : col.align === "center"
                                ? "text-center"
                                : "text-left"
                          } text-slate-700`}
                        >
                          {col.kind === "status" ? (
                            <button
                              type="button"
                              onClick={() => void handleToggleStatus(row)}
                              title="Nhấn để bật/tắt trạng thái hiển thị"
                              className={`inline-flex cursor-pointer whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold transition hover:opacity-90 ${
                                row[col.key] === 1
                                  ? "bg-admin-green text-white"
                                  : "bg-rose-600 text-white"
                              }`}
                            >
                              {row[col.key] === 1
                                ? "Hiển thị"
                                : "Không hiển thị"}
                            </button>
                          ) : col.kind === "image" ? (
                            typeof row[col.key] === "string" &&
                            String(row[col.key]).trim() ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={resolvePublicAssetUrl(String(row[col.key]))}
                                alt={String(row.name ?? "")}
                                className="mx-auto h-14 w-28 min-w-[112px] shrink-0 rounded border border-slate-200 bg-slate-100 object-cover object-bottom"
                              />
                            ) : (
                              <span className="text-slate-400">—</span>
                            )
                          ) : col.kind === "html" ? (
                            <div className="min-w-[200px] max-w-md whitespace-normal text-caption-pill leading-relaxed text-slate-700">
                              {formatCatalogCellValue(row, col, options)}
                            </div>
                          ) : (
                            <span>{formatCatalogCellValue(row, col, options)}</span>
                          )}
                        </td>
                      ))}
                      <td className="px-2.5 py-2">
                        <div className="flex flex-col items-center gap-1">
                          <Link
                            href={buildEditHref(rowId)}
                            className="inline-flex w-24 items-center justify-center gap-1 whitespace-nowrap rounded bg-sky-600 px-2.5 py-1 text-xs font-semibold text-white"
                          >
                            <Pencil className="h-3 w-3" />
                            Cập nhật
                          </Link>
                          {config.allowDelete && row.is_default !== true && (
                            <button
                              type="button"
                              onClick={() => setDeletingRow(row)}
                              className="inline-flex w-24 items-center justify-center gap-1 whitespace-nowrap rounded bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white"
                            >
                              <Trash2 className="h-3 w-3" />
                              Xóa
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-caption-pill text-slate-600">
          <span>
            Showing {filteredRows.length === 0 ? 0 : startIdx + 1} to{" "}
            {Math.min(startIdx + pagedRows.length, filteredRows.length)} of{" "}
            {filteredRows.length} entries
          </span>
          <div className="inline-flex items-center overflow-hidden rounded border border-slate-300 text-xs">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="bg-slate-100 px-3 py-1.5 text-slate-600 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Previous
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((pg) => (
              <button
                key={pg}
                type="button"
                onClick={() => setPage(pg)}
                className={`border-l border-slate-300 px-3 py-1.5 ${
                  pg === safePage
                    ? "bg-slate-200 font-semibold text-slate-800"
                    : "bg-white text-slate-600 hover:bg-slate-100"
                }`}
              >
                {pg}
              </button>
            ))}
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="border-l border-slate-300 bg-slate-100 px-3 py-1.5 text-slate-600 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Next
            </button>
          </div>
        </div>
      </section>

      <ConfirmDialog
        open={Boolean(deletingRow)}
        title={`Xác nhận xóa ${config.singular}`}
        description={`Bạn có muốn xóa ${config.singular} "${String(
          deletingRow?.name ??
            deletingRow?.year ??
            deletingRow?.age_label ??
            (deletingRow?.emission_id
              ? formatCatalogCellValue(
                  deletingRow,
                  {
                    key: "emission_id",
                    label: "",
                    align: "left",
                    kind: "relation",
                    relationSource: "emissions",
                  },
                  options,
                )
              : ""),
        )}" này?`}
        confirmLabel="Xóa"
        tone="danger"
        onCancel={() => setDeletingRow(null)}
        onConfirm={() => void handleConfirmDelete()}
      />

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
