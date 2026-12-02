"use client";

import { Pencil, Trash2 } from "lucide-react";
import type { CompanyWithMembership } from "@/features/companies/schema";

interface CompaniesListProps {
  items: CompanyWithMembership[];
  onEdit: (entry: CompanyWithMembership) => void;
  onDelete: (entry: CompanyWithMembership) => void;
}

export function CompaniesList({ items, onEdit, onDelete }: CompaniesListProps) {
  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-body-sub text-slate-500">
        Chưa có cơ sở nào được khởi tạo.
      </div>
    );
  }

  return (
    <>
      {/* Desktop Table */}
      <div className="hidden lg:block">
        <table className="w-full table-fixed border-collapse text-left">
          <thead>
            <tr className="border-b border-slate-200 text-caption-min font-bold uppercase tracking-wider text-slate-500">
              <th className="w-[24%] py-3 pr-3">Tên cơ sở</th>
              <th className="w-[15%] py-3 pr-3">Lĩnh vực</th>
              <th className="w-[24%] py-3 pr-3">Địa chỉ</th>
              <th className="w-[12%] py-3 pr-3">Điện thoại</th>
              <th className="w-[15%] py-3 pr-3">Email</th>
              <th className="w-[10%] py-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-caption-pill">
            {items.map((entry) => (
              <tr
                key={entry.company.id}
                className="transition hover:bg-slate-50"
              >
                <td className="break-words py-3.5 pr-3 font-bold text-slate-900">
                  {entry.company.name}
                </td>
                <td className="break-words py-3.5 pr-3 text-slate-600">
                  {entry.company.business_field ?? "—"}
                </td>
                <td className="break-words py-3.5 pr-3 text-slate-600">
                  {entry.company.address ?? "—"}
                </td>
                <td className="py-3.5 pr-3 text-slate-600">
                  {entry.company.phone_number ?? "—"}
                </td>
                <td className="break-all py-3.5 pr-3 text-slate-600">
                  {entry.company.email ?? "—"}
                </td>
                <td className="py-3.5 text-right">
                  <div className="inline-flex items-center justify-end gap-1.5">
                    {entry.membership.can_edit && (
                      <button
                        type="button"
                        onClick={() => onEdit(entry)}
                        aria-label={`Sửa ${entry.company.name}`}
                        className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 hover:text-brand-primary"
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                    {entry.membership.can_delete && (
                      <button
                        type="button"
                        onClick={() => onDelete(entry)}
                        aria-label={`Xóa ${entry.company.name}`}
                        className="rounded-lg p-1.5 text-slate-600 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Stacked Cards */}
      <div className="space-y-3 lg:hidden">
        {items.map((entry) => (
          <article
            key={entry.company.id}
            className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-4"
          >
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-body-sub font-bold text-slate-900">
                {entry.company.name}
              </h3>
              <div className="flex shrink-0 items-center gap-1">
                {entry.membership.can_edit && (
                  <button
                    type="button"
                    onClick={() => onEdit(entry)}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-caption-min font-semibold text-slate-700"
                  >
                    Sửa
                  </button>
                )}
                {entry.membership.can_delete && (
                  <button
                    type="button"
                    onClick={() => onDelete(entry)}
                    className="rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-caption-min font-semibold text-rose-600"
                  >
                    Xóa
                  </button>
                )}
              </div>
            </div>
            <dl className="grid grid-cols-1 gap-1 text-caption-min text-slate-600">
              <div>
                <dt className="inline font-semibold text-slate-700">
                  Lĩnh vực:{" "}
                </dt>
                <dd className="inline">
                  {entry.company.business_field ?? "—"}
                </dd>
              </div>
              <div>
                <dt className="inline font-semibold text-slate-700">
                  Địa chỉ:{" "}
                </dt>
                <dd className="inline">{entry.company.address ?? "—"}</dd>
              </div>
              <div>
                <dt className="inline font-semibold text-slate-700">Email: </dt>
                <dd className="inline break-all">
                  {entry.company.email ?? "—"}
                </dd>
              </div>
              <div>
                <dt className="inline font-semibold text-slate-700">SĐT: </dt>
                <dd className="inline">{entry.company.phone_number ?? "—"}</dd>
              </div>
            </dl>
          </article>
        ))}
      </div>
    </>
  );
}
