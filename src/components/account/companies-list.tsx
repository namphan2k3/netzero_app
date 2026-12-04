"use client";

import Link from "next/link";
import { Pencil, Trash2 } from "lucide-react";
import type { CompanyWithMembership } from "@/features/companies/schema";

interface CompaniesListProps {
  items: CompanyWithMembership[];
  onEdit?: (entry: CompanyWithMembership) => void;
  onDelete: (entry: CompanyWithMembership) => void;
}

export function CompaniesList({ items, onDelete }: CompaniesListProps) {
  if (items.length === 0) {
    return (
      <div className="py-10 text-center text-body-sub text-slate-500">
        Chưa có cơ sở nào được khởi tạo.
      </div>
    );
  }

  return (
    <>
      {/* Desktop Table matching company.blade.php (soft gray header with green column labels) */}
      <div className="hidden lg:block">
        <table className="w-full table-fixed border-collapse text-left">
          <thead>
            <tr className="bg-slate-50 text-caption-pill font-bold text-brand-primary">
              <th className="w-[18%] px-5 py-3.5">Tên cơ sở</th>
              <th className="w-[15%] px-4 py-3.5">Lĩnh vực</th>
              <th className="w-[22%] px-4 py-3.5 text-center">Địa chỉ</th>
              <th className="w-[13%] px-4 py-3.5 text-center">Số điện thoại</th>
              <th className="w-[22%] px-4 py-3.5 text-center">Email</th>
              <th className="w-[10%] px-5 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-caption-pill text-slate-800">
            {items.map((entry, idx) => (
              <tr
                key={entry.company.id}
                className={idx % 2 === 1 ? "bg-slate-50/50" : "bg-white"}
              >
                <td className="break-words px-5 py-4 font-medium">
                  {entry.company.name}
                </td>
                <td className="break-words px-4 py-4">
                  {entry.company.business_field ?? ""}
                </td>
                <td className="break-words px-4 py-4 text-center">
                  {entry.company.address ?? ""}
                </td>
                <td className="px-4 py-4 text-center">
                  {entry.company.phone_number ?? ""}
                </td>
                <td className="break-all px-4 py-4 text-center">
                  {entry.company.email ?? ""}
                </td>
                <td className="px-5 py-4 text-right">
                  <div className="inline-flex items-center justify-end gap-2">
                    {entry.membership.can_edit && (
                      <Link
                        href={`/tai-khoan/cap-nhat-cong-ty?id=${entry.company.id}`}
                        aria-label={`Sửa ${entry.company.name}`}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-brand-primary"
                      >
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                      </Link>
                    )}
                    {entry.membership.can_delete && (
                      <button
                        type="button"
                        onClick={() => onDelete(entry)}
                        aria-label={`Xóa ${entry.company.name}`}
                        className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 hover:text-rose-600"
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
      <div className="space-y-3 p-4 lg:hidden">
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
                  <Link
                    href={`/tai-khoan/cap-nhat-cong-ty?id=${entry.company.id}`}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-caption-min font-semibold text-slate-700"
                  >
                    Sửa
                  </Link>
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
                <dt className="inline font-semibold text-slate-700">Lĩnh vực: </dt>
                <dd className="inline">{entry.company.business_field ?? "—"}</dd>
              </div>
              <div>
                <dt className="inline font-semibold text-slate-700">Địa chỉ: </dt>
                <dd className="inline">{entry.company.address ?? "—"}</dd>
              </div>
              <div>
                <dt className="inline font-semibold text-slate-700">Số điện thoại: </dt>
                <dd className="inline">{entry.company.phone_number ?? "—"}</dd>
              </div>
              <div>
                <dt className="inline font-semibold text-slate-700">Email: </dt>
                <dd className="inline break-all">{entry.company.email ?? "—"}</dd>
              </div>
            </dl>
          </article>
        ))}
      </div>
    </>
  );
}
