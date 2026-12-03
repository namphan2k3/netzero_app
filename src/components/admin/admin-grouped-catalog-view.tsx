"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Pencil, Plus, Search, Sliders, Trash2 } from "lucide-react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ToastBanner, type ToastMessage } from "@/components/ui/toast-banner";
import { CATALOG_CONFIGS } from "@/features/admin-catalogs/registry";
import {
  AdminCatalogModal,
  type ClientOptionsMap,
} from "./admin-catalog-modal";

export type GroupedCatalogResource = "gases" | "emissions" | "steels";

const EMPTY_OPTIONS: ClientOptionsMap = {
  emissions: [], parentEmissions: [], fuels: [], gases: [],
  parentGases: [], processes: [], parentSteels: [], parentScopes: [],
};

const GROUP_LABELS: Record<
  GroupedCatalogResource,
  { parentCol: string; childCol: string; addParentLabel: string; addChildLabel: string }
> = {
  gases: { parentCol: "Hệ số GWP", childCol: "Danh sách khí & hệ số GWP", addParentLabel: "Thêm hệ số GWP", addChildLabel: "Thêm khí" },
  emissions: { parentCol: "Nguồn phát thải", childCol: "Loại hình phát thải", addParentLabel: "Thêm nguồn phát thải", addChildLabel: "Thêm loại hình phát thải" },
  steels: { parentCol: "Tên giai đoạn", childCol: "Danh sách hệ số", addParentLabel: "Thêm giai đoạn", addChildLabel: "Thêm hệ số" },
};

function formatDateCell(val: unknown): string {
  if (!val) return "—";
  const d = new Date(String(val));
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString("vi-VN");
}

function resolveEmissionChildFactorHref(
  parentSlug: string,
  childSlug: string,
  childId: string,
): { href: string; label: string } | null {
  if (parentSlug === "nguon-ro-ri") {
    if (childSlug === "binh-chua-chay" || childSlug === "xu-ly-nuoc-thai") {
      return null;
    }
    return { href: `/admin/leakages?emissionId=${childId}`, label: "Hệ số rò rỉ" };
  }
  if (parentSlug === "phat-thai-tu-qua-trinh-san-xuat") {
    if (childSlug === "san-xuat-xi-mang") return null;
    return { href: `/admin/factors?emissionId=${childId}`, label: "Hệ số PT" };
  }
  return { href: `/admin/factors?emissionId=${childId}`, label: "Hệ số PT" };
}

export function AdminGroupedCatalogView({
  resource,
}: {
  resource: GroupedCatalogResource;
}) {
  const config = CATALOG_CONFIGS[resource];
  const labels = GROUP_LABELS[resource];

  const [rows, setRows] = useState<Array<Record<string, unknown>>>([]);
  const [options, setOptions] = useState<ClientOptionsMap>(EMPTY_OPTIONS);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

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
      const res = await fetch(`/api/admin/catalogs/${resource}`);
      const json = (await res.json()) as {
        ok: boolean;
        rows?: Array<Record<string, unknown>>;
        options?: ClientOptionsMap;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        notify("error", json.error ?? "Không thể tải dữ liệu danh mục.");
        return;
      }
      setRows(json.rows ?? []);
      setOptions(json.options ?? EMPTY_OPTIONS);
    } catch {
      notify("error", "Lỗi kết nối máy chủ.");
    } finally {
      setLoading(false);
    }
  }, [resource, notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const grouped = useMemo(() => {
    const parents = rows
      .filter((r) => r.parent_id === null || r.parent_id === undefined)
      .sort((a, b) => Number(a.sort ?? 0) - Number(b.sort ?? 0));
    const q = search.trim().toLowerCase();

    return parents
      .map((parent) => {
        const pid = String(parent.id);
        const allChildren = rows
          .filter((r) => r.parent_id === pid)
          .sort((a, b) => Number(a.sort ?? 0) - Number(b.sort ?? 0))
          .map((child) => {
            const cid = String(child.id);
            const grandChildren = rows
              .filter((r) => r.parent_id === cid)
              .sort((a, b) => Number(a.sort ?? 0) - Number(b.sort ?? 0));
            return { child, grandChildren };
          });
        const matchingChildren = q
          ? allChildren.filter(
              ({ child, grandChildren }) =>
                String(child.name ?? "").toLowerCase().includes(q) ||
                grandChildren.some((g) => String(g.name ?? "").toLowerCase().includes(q)),
            )
          : allChildren;
        const parentMatches = !q || String(parent.name ?? "").toLowerCase().includes(q);
        return {
          parent,
          children: parentMatches && matchingChildren.length === 0 ? allChildren : matchingChildren,
          visible: parentMatches || matchingChildren.length > 0,
        };
      })
      .filter((g) => g.visible);
  }, [rows, search]);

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
          ? `Đã cập nhật ${config.singular}.`
          : `Đã thêm mới ${config.singular}.`,
      );
      await loadData();
    } catch {
      notify("error", "Lỗi kết nối máy chủ.");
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
      notify("error", "Lỗi kết nối máy chủ.");
    } finally {
      setDeletingRow(null);
    }
  }

  return (
    <div className="space-y-5">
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
          {labels.addParentLabel}
        </button>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              aria-label="Tìm kiếm trong danh mục"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên nhóm hoặc mục con..."
              className="h-9 w-64 rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-xs outline-none focus:border-emerald-500"
            />
          </div>
          <span className="text-xs text-slate-500">
            {grouped.length} nhóm cha · {rows.length} bản ghi tổng cộng
          </span>
        </div>

        {loading ? (
          <div className="h-56 animate-pulse rounded-xl bg-slate-100" />
        ) : (
          <div className="space-y-4 md:space-y-0">
            {/* Desktop Grouped Table matching legacy app.netzero2050.vn 1:1 */}
            <div className="hidden md:block">
              <table className="w-full table-auto border-collapse text-left text-xs">
                <thead>
                  <tr className="bg-emerald-600 text-white">
                    <th className="w-12 rounded-tl-xl px-3 py-3 text-center font-bold">
                      STT
                    </th>
                    <th className="w-44 px-3 py-3 font-bold">{labels.parentCol}</th>
                    <th className="px-3 py-3 font-bold">{labels.childCol}</th>
                    <th className="w-16 px-3 py-3 text-center font-bold">Thứ tự</th>
                    <th className="w-24 px-3 py-3 text-center font-bold">Cập nhật</th>
                    <th className="w-24 px-3 py-3 text-center font-bold">Trạng thái</th>
                    <th className="w-32 rounded-tr-xl px-3 py-3 text-center font-bold">
                      Hành động
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {grouped.map(({ parent, children }, idx) => (
                    <tr key={String(parent.id)} className="align-top">
                      <td className="px-3 py-3 text-center font-semibold text-slate-500">
                        {idx + 1}
                      </td>
                      <td className="px-3 py-3 font-bold text-slate-900">
                        {String(parent.name ?? "")}
                      </td>
                      <td className="px-3 py-3">
                        <div className="max-h-96 space-y-1.5 overflow-y-auto pr-1">
                          {children.map(({ child, grandChildren }) => {
                            const childName = String(child.name ?? "");
                            const childSlug = String(child.slug ?? "");
                            const isXlnt = resource === "emissions" && (childSlug === "xu-ly-nuoc-thai" || grandChildren.length > 0);
                            const factorLink = resource === "emissions"
                              ? resolveEmissionChildFactorHref(String(parent.slug ?? ""), childSlug, String(child.id))
                              : null;

                            return (
                              <div key={String(child.id)} className="rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-1.5">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <span className="font-medium text-slate-800">
                                    {resource === "gases"
                                      ? `${childName} = ${child.value ?? 0}`
                                      : resource === "steels"
                                        ? `${childName} (CO₂: ${child.co2_factor ?? 0} · CH₄: ${child.ch4_factor ?? 0})`
                                        : childName}
                                  </span>
                                  <div className="flex items-center gap-1.5">
                                    {isXlnt && (
                                      <button
                                        type="button"
                                        onClick={() => { setEditingRow({ parent_id: String(child.id), status: 1, sort: grandChildren.length + 1 }); setModalOpen(true); }}
                                        className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                                      >
                                        <Plus className="h-3 w-3" />Loại NT
                                      </button>
                                    )}
                                    {factorLink && (
                                      <Link href={factorLink.href} className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-700">
                                        <Sliders className="h-3 w-3" />{factorLink.label}
                                      </Link>
                                    )}
                                    <button type="button" onClick={() => { setEditingRow(child); setModalOpen(true); }} className="inline-flex items-center gap-1 rounded-md bg-sky-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-sky-700">
                                      <Pencil className="h-3 w-3" />Sửa
                                    </button>
                                    <button type="button" onClick={() => setDeletingRow(child)} className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700">
                                      <Trash2 className="h-3 w-3" />Xóa
                                    </button>
                                  </div>
                                </div>
                                {grandChildren.length > 0 && (
                                  <div className="mt-2 space-y-1 border-l-2 border-emerald-300 pl-3">
                                    {grandChildren.map((gc) => (
                                      <div key={String(gc.id)} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-slate-200 bg-white px-2.5 py-1">
                                        <span className="text-slate-700">{String(gc.name ?? "")}</span>
                                        <div className="flex items-center gap-1">
                                          <Link href={`/admin/leakages?emissionId=${String(gc.id)}`} className="rounded bg-emerald-600 px-2 py-0.5 font-semibold text-white hover:bg-emerald-700">Hệ số RR</Link>
                                          <button type="button" onClick={() => { setEditingRow(gc); setModalOpen(true); }} className="rounded bg-sky-600 px-2 py-0.5 font-semibold text-white">Sửa</button>
                                          <button type="button" onClick={() => setDeletingRow(gc)} className="rounded bg-rose-600 px-2 py-0.5 font-semibold text-white">Xóa</button>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingRow({ parent_id: String(parent.id), status: 1, sort: children.length + 1 });
                            setModalOpen(true);
                          }}
                          className="mt-2 inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          {labels.addChildLabel}
                        </button>
                      </td>
                      <td className="px-3 py-3 text-center text-slate-700">
                        {String(parent.sort ?? 0)}
                      </td>
                      <td className="px-3 py-3 text-center text-slate-600">
                        {formatDateCell(parent.updated_at)}
                      </td>
                      <td className="px-3 py-3 text-center">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            parent.status === 1
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {parent.status === 1 ? "Hiển thị" : "Ẩn"}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-center">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingRow(parent);
                            setModalOpen(true);
                          }}
                          className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-sky-700"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Cập nhật
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Stacked Cards */}
            <div className="space-y-3 md:hidden">
              {grouped.map(({ parent, children }) => (
                <div
                  key={String(parent.id)}
                  className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 text-xs"
                >
                  <div className="mb-2 flex items-center justify-between border-b border-slate-200 pb-2">
                    <span className="font-bold text-slate-900">
                      {String(parent.name ?? "")} ({children.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingRow(parent);
                        setModalOpen(true);
                      }}
                      className="rounded-lg bg-sky-600 px-2.5 py-1 font-semibold text-white"
                    >
                      Cập nhật
                    </button>
                  </div>
                  <div className="max-h-72 space-y-1.5 overflow-y-auto">
                    {children.map(({ child, grandChildren }) => {
                      const childSlug = String(child.slug ?? "");
                      const isXlnt =
                        resource === "emissions" &&
                        (childSlug === "xu-ly-nuoc-thai" || grandChildren.length > 0);
                      const drillLink =
                        resource === "emissions"
                          ? resolveEmissionChildFactorHref(
                              String(parent.slug ?? ""),
                              childSlug,
                              String(child.id),
                            )
                          : null;
                      return (
                        <div key={String(child.id)} className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="min-w-0 flex-1 truncate font-medium text-slate-800">
                              {resource === "gases" ? `${String(child.name ?? "")} = ${child.value ?? 0}` : String(child.name ?? "")}
                            </span>
                            <div className="flex shrink-0 items-center gap-1">
                              {isXlnt && (
                                <button
                                  type="button"
                                  onClick={() => { setEditingRow({ parent_id: String(child.id), status: 1, sort: grandChildren.length + 1 }); setModalOpen(true); }}
                                  className="inline-flex items-center gap-0.5 rounded bg-emerald-600 px-1.5 py-0.5 font-semibold text-white"
                                >
                                  <Plus className="h-3 w-3" />Loại NT
                                </button>
                              )}
                              {drillLink && (
                                <Link href={drillLink.href} className="rounded bg-emerald-600 px-2 py-0.5 font-semibold text-white">
                                  {drillLink.label}
                                </Link>
                              )}
                              <button type="button" onClick={() => { setEditingRow(child); setModalOpen(true); }} className="rounded bg-sky-600 px-2 py-0.5 font-semibold text-white">Sửa</button>
                              <button type="button" onClick={() => setDeletingRow(child)} className="rounded bg-rose-600 px-2 py-0.5 font-semibold text-white">Xóa</button>
                            </div>
                          </div>
                          {grandChildren.length > 0 && (
                            <div className="mt-1.5 space-y-1 border-l-2 border-emerald-300 pl-2">
                              {grandChildren.map((gc) => (
                                <div key={String(gc.id)} className="flex items-center justify-between gap-1 text-slate-700">
                                  <span className="truncate">{String(gc.name ?? "")}</span>
                                  <Link href={`/admin/leakages?emissionId=${String(gc.id)}`} className="shrink-0 rounded bg-emerald-600 px-1.5 py-0.5 font-semibold text-white">Hệ số RR</Link>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <button
                    type="button"
                    onClick={() => { setEditingRow({ parent_id: String(parent.id), status: 1, sort: children.length + 1 }); setModalOpen(true); }}
                    className="mt-2 inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 font-semibold text-white"
                  >
                    <Plus className="h-3 w-3" />
                    {labels.addChildLabel}
                  </button>
                </div>
              ))}
            </div>
          </div>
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
