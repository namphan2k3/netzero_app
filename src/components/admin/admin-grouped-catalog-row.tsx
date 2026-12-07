"use client";

import Link from "next/link";
import { Pencil, Plus, Trash2 } from "lucide-react";

export type GroupedCatalogResource = "gases" | "emissions" | "steels";

export interface GroupRow {
  id: string;
  legacy_id?: number | null;
  name: string;
  slug?: string;
  parent_id: string | null;
  value?: number | null;
  co2_factor?: number | null;
  ch4_factor?: number | null;
  unit?: string | null;
  step?: string | null;
  is_default?: boolean;
  sort: number;
  status: number;
  created_at?: string;
  updated_at?: string;
}

function formatAdminDateTime(raw: string | undefined): string {
  if (!raw) return "—";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const mo = String(d.getMonth() + 1).padStart(2, "0");
  return `${hh}:${mm} ${dd}/${mo}/${d.getFullYear()}`;
}

function getEmissionFactorLink(
  child: GroupRow,
  parent: GroupRow,
): { href: string; label: string; tone: "red" | "green" } | null {
  const slug = child.slug ?? "";
  const parentSlug = parent.slug ?? "";
  if (slug === "binh-chua-chay" || slug === "san-xuat-xi-mang") return null;
  if (slug === "xu-ly-nuoc-thai") return null;
  if (parentSlug === "nguon-ro-ri" || slug === "moi-chat-lanh") {
    return {
      href: `/admin/leakages?emissionId=${child.id}`,
      label: "Hệ số RR",
      tone: "red",
    };
  }
  return {
    href: `/admin/factors?emissionId=${child.id}`,
    label: "Hệ số PT",
    tone: "green",
  };
}

interface AdminGroupedCatalogRowProps {
  resource: GroupedCatalogResource;
  rowIndex: number;
  parent: GroupRow;
  items: Array<{ child: GroupRow; grandchildren: GroupRow[] }>;
  addChildLabel: string;
  onAddChild: (parent: GroupRow) => void;
  onEditChild: (child: GroupRow, parent: GroupRow) => void;
  onAddWastewater: (xlntChild: GroupRow) => void;
  onEditWastewater: (gc: GroupRow) => void;
  onDelete: (row: GroupRow) => void;
}

export function AdminGroupedCatalogRow({
  resource,
  rowIndex,
  parent,
  items,
  addChildLabel,
  onAddChild,
  onEditChild,
  onAddWastewater,
  onEditWastewater,
  onDelete,
}: AdminGroupedCatalogRowProps) {
  return (
    <tr className="align-top hover:bg-admin-bg/60">
      <td className="px-3 py-3 text-center text-slate-600">{rowIndex}</td>
      <td className="px-3 py-3 font-semibold text-slate-800">{parent.name}</td>
      <td className="px-3 py-3">
        <div className="space-y-1.5">
          {items.length === 0 ? (
            <p className="text-xs italic text-slate-400">Chưa có mục con nào.</p>
          ) : (
            items.map(({ child, grandchildren }) => {
              const isPccc =
                resource === "emissions" && child.slug === "binh-chua-chay";
              const canDeleteChild = resource !== "steels" && !child.is_default;
              const factorLink =
                resource === "emissions"
                  ? getEmissionFactorLink(child, parent)
                  : null;

              return (
                <div
                  key={child.id}
                  className="rounded-sm border border-slate-200 bg-white px-2.5 py-1.5"
                >
                  <div className="flex flex-nowrap items-center justify-between gap-2">
                    <span className="min-w-0 flex-1 text-sm font-medium text-slate-800">
                      {child.name}
                      {resource === "gases" &&
                        child.value !== null &&
                        child.value !== undefined && (
                          <span className="ml-1 font-normal text-slate-600">
                            = {child.value}
                          </span>
                        )}
                    </span>

                    {!isPccc && (
                      <div className="flex shrink-0 items-center gap-1 border-l border-slate-200 pl-2">
                        {factorLink && (
                          <Link
                            href={factorLink.href}
                            className={`inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-semibold text-white whitespace-nowrap ${
                              factorLink.tone === "red"
                                ? "bg-rose-600 hover:bg-rose-700"
                                : "bg-admin-green hover:bg-admin-green-dark"
                            }`}
                          >
                            {factorLink.label}
                          </Link>
                        )}
                        {resource === "emissions" &&
                          child.slug === "xu-ly-nuoc-thai" && (
                            <button
                              type="button"
                              onClick={() => onAddWastewater(child)}
                              className="inline-flex items-center gap-1 rounded bg-admin-green px-2 py-0.5 text-xs font-semibold text-white whitespace-nowrap hover:bg-admin-green-dark"
                            >
                              + Loại NT
                            </button>
                          )}
                        <button
                          type="button"
                          onClick={() => onEditChild(child, parent)}
                          className="inline-flex items-center gap-1 rounded bg-sky-600 px-2 py-0.5 text-xs font-semibold text-white whitespace-nowrap hover:bg-sky-700"
                        >
                          <Pencil className="h-3 w-3" />
                          Sửa
                        </button>
                        {canDeleteChild && (
                          <button
                            type="button"
                            onClick={() => onDelete(child)}
                            className="inline-flex items-center gap-1 rounded bg-rose-600 px-2 py-0.5 text-xs font-semibold text-white whitespace-nowrap hover:bg-rose-700"
                          >
                            <Trash2 className="h-3 w-3" />
                            Xóa
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {grandchildren.length > 0 && (
                    <div className="mt-1.5 space-y-1 border-l-2 border-admin-green/40 pl-2.5">
                      {grandchildren.map((gc) => (
                        <div
                          key={gc.id}
                          className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700"
                        >
                          <span>• {gc.name}</span>
                          <div className="flex flex-wrap items-center gap-1">
                            <Link
                              href={`/admin/leakages?emissionId=${gc.id}`}
                              className="inline-flex items-center gap-1 rounded bg-rose-600 px-2 py-0.5 text-xs font-semibold text-white whitespace-nowrap hover:bg-rose-700"
                            >
                              Hệ số RR
                            </Link>
                            <button
                              type="button"
                              onClick={() => onEditWastewater(gc)}
                              className="inline-flex items-center gap-1 rounded bg-sky-600 px-2 py-0.5 text-xs font-semibold text-white whitespace-nowrap hover:bg-sky-700"
                            >
                              <Pencil className="h-3 w-3" />
                              Sửa
                            </button>
                            {!gc.is_default && (
                              <button
                                type="button"
                                onClick={() => onDelete(gc)}
                                className="inline-flex items-center gap-1 rounded bg-rose-600 px-2 py-0.5 text-xs font-semibold text-white whitespace-nowrap hover:bg-rose-700"
                              >
                                <Trash2 className="h-3 w-3" />
                                Xóa
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
          <button
            type="button"
            onClick={() => onAddChild(parent)}
            className="mt-1 inline-flex items-center gap-1 rounded bg-admin-green px-2.5 py-1 text-xs font-semibold text-white hover:bg-admin-green-dark"
          >
            <Plus className="h-3.5 w-3.5" />
            {addChildLabel}
          </button>
        </div>
      </td>
      <td className="whitespace-nowrap px-3 py-3 text-center text-slate-600">{parent.sort}</td>
      <td className="whitespace-nowrap px-3 py-3 text-center text-xs text-slate-600">
        {formatAdminDateTime(parent.created_at)}
      </td>
      <td className="whitespace-nowrap px-3 py-3 text-center text-xs text-slate-600">
        {formatAdminDateTime(parent.updated_at)}
      </td>
      <td className="whitespace-nowrap px-3 py-3 text-center">
        <span
          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${
            parent.status === 1
              ? "bg-admin-green text-white"
              : "bg-rose-600 text-white"
          }`}
        >
          {parent.status === 1 ? "Hiển thị" : "Không hiển thị"}
        </span>
      </td>
      <td className="whitespace-nowrap px-3 py-3 text-center">
        <Link
          href={`/admin/${resource}/${parent.id}/edit`}
          className="inline-flex items-center justify-center gap-1.5 whitespace-nowrap bg-sky-600 px-3 py-1.5 text-xs font-semibold text-white"
        >
          <Pencil className="h-3.5 w-3.5" />
          Cập nhật
        </Link>
      </td>
    </tr>
  );
}
