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

function splitAdminDateTime(raw: string | undefined): { time: string; date: string } {
  if (!raw) return { time: "—", date: "" };
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return { time: raw, date: "" };
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  const mo = String(d.getMonth() + 1).padStart(2, "0");
  return { time: `${hh}:${mm}`, date: `${dd}/${mo}/${d.getFullYear()}` };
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
  const created = splitAdminDateTime(parent.created_at);
  const updated = splitAdminDateTime(parent.updated_at);

  return (
    <tr className="align-top hover:bg-admin-bg/60">
      <td className="px-1.5 py-2 text-center text-slate-600">{rowIndex}</td>
      <td className="px-1.5 py-2 text-center font-normal text-slate-700">{parent.name}</td>
      <td className="px-2 py-2">
        <div className="space-y-1">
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
                  className="admin-nested-item rounded-sm px-2 py-1"
                >
                  <div className="flex flex-nowrap items-center justify-between gap-1.5">
                    <span className="min-w-0 flex-1 font-medium text-slate-800">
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
                      <div className="flex shrink-0 items-center gap-1 border-l border-slate-200 pl-1.5">
                        {factorLink && (
                          <Link
                            href={factorLink.href}
                            className={`admin-btn-xs inline-flex items-center gap-1 font-semibold text-white whitespace-nowrap ${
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
                              className="admin-btn-xs inline-flex items-center gap-1 bg-admin-green font-semibold text-white whitespace-nowrap hover:bg-admin-green-dark"
                            >
                              + Loại NT
                            </button>
                          )}
                        <button
                          type="button"
                          onClick={() => onEditChild(child, parent)}
                          className="admin-btn-xs inline-flex items-center gap-1 bg-sky-600 font-semibold text-white whitespace-nowrap hover:bg-sky-700"
                        >
                          <Pencil className="h-2.5 w-2.5" />
                          Sửa
                        </button>
                        {canDeleteChild && (
                          <button
                            type="button"
                            onClick={() => onDelete(child)}
                            className="admin-btn-xs inline-flex items-center gap-1 bg-rose-600 font-semibold text-white whitespace-nowrap hover:bg-rose-700"
                          >
                            <Trash2 className="h-2.5 w-2.5" />
                            Xóa
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {grandchildren.length > 0 && (
                    <div className="mt-1 space-y-1 border-l-2 border-admin-green/40 pl-2">
                      {grandchildren.map((gc) => (
                        <div
                          key={gc.id}
                          className="flex flex-wrap items-center justify-between gap-1.5 text-xs text-slate-700"
                        >
                          <span>• {gc.name}</span>
                          <div className="flex flex-wrap items-center gap-1">
                            <Link
                              href={`/admin/leakages?emissionId=${gc.id}`}
                              className="admin-btn-xs inline-flex items-center gap-1 bg-rose-600 font-semibold text-white whitespace-nowrap hover:bg-rose-700"
                            >
                              Hệ số RR
                            </Link>
                            <button
                              type="button"
                              onClick={() => onEditWastewater(gc)}
                              className="admin-btn-xs inline-flex items-center gap-1 bg-sky-600 font-semibold text-white whitespace-nowrap hover:bg-sky-700"
                            >
                              <Pencil className="h-2.5 w-2.5" />
                              Sửa
                            </button>
                            {!gc.is_default && (
                              <button
                                type="button"
                                onClick={() => onDelete(gc)}
                                className="admin-btn-xs inline-flex items-center gap-1 bg-rose-600 font-semibold text-white whitespace-nowrap hover:bg-rose-700"
                              >
                                <Trash2 className="h-2.5 w-2.5" />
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
            className="mt-1 inline-flex items-center gap-1 rounded bg-admin-green px-2 py-0.5 text-xs font-semibold text-white hover:bg-admin-green-dark"
          >
            <Plus className="h-3 w-3" />
            {addChildLabel}
          </button>
        </div>
      </td>
      <td className="whitespace-nowrap px-1.5 py-2 text-center text-slate-600">{parent.sort}</td>
      <td className="whitespace-nowrap px-1.5 py-2 text-center text-xs leading-tight text-slate-600">
        <div>{created.time}</div>
        {created.date && <div>{created.date}</div>}
      </td>
      <td className="whitespace-nowrap px-1.5 py-2 text-center text-xs leading-tight text-slate-600">
        <div>{updated.time}</div>
        {updated.date && <div>{updated.date}</div>}
      </td>
      <td className="whitespace-nowrap px-1.5 py-2 text-center">
        <span
          className={`inline-flex rounded-full px-2 py-0.5 text-xs font-semibold whitespace-nowrap ${
            parent.status === 1
              ? "bg-admin-green text-white"
              : "bg-rose-600 text-white"
          }`}
        >
          {parent.status === 1 ? "Hiển thị" : "Không hiển thị"}
        </span>
      </td>
      <td className="whitespace-nowrap px-1.5 py-2 text-center">
        <Link
          href={`/admin/${resource}/${parent.id}/edit`}
          className="inline-flex items-center justify-center gap-1 whitespace-nowrap rounded bg-sky-600 px-2 py-1 text-xs font-semibold text-white"
        >
          <Pencil className="h-3 w-3" />
          Cập nhật
        </Link>
      </td>
    </tr>
  );
}
