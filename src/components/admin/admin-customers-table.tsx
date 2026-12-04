"use client";

import Link from "next/link";
import { Pencil, Trash2 } from "lucide-react";
import type { AdminCustomerItem } from "./admin-customer-modal";

export const CUSTOMER_STATUS_META: Record<
  0 | 1 | 2,
  { label: string; badge: string }
> = {
  1: { label: "Kích hoạt", badge: "bg-emerald-100 text-emerald-800" },
  0: { label: "Chưa kích hoạt", badge: "bg-amber-100 text-amber-800" },
  2: { label: "Khóa tài khoản", badge: "bg-rose-100 text-rose-800" },
};

interface AdminCustomersTableProps {
  visible: AdminCustomerItem[];
  startIndex: number;
  isFullAdmin: boolean;
  onStatusChange: (c: AdminCustomerItem, status: 0 | 1 | 2) => void;
  onEdit: (c: AdminCustomerItem) => void;
  onDelete: (c: AdminCustomerItem) => void;
}

export function AdminCustomersTable({
  visible,
  startIndex,
  isFullAdmin,
  onStatusChange,
  onEdit,
  onDelete,
}: AdminCustomersTableProps) {
  return (
    <>
      <div className="hidden md:block">
        <table className="w-full table-auto border-collapse text-left text-xs">
          <thead>
            <tr className="bg-emerald-600 text-white">
              <th className="w-11 rounded-tl-xl px-2.5 py-3 text-center font-bold">STT</th>
              <th className="px-3 py-3 font-bold">Khách hàng & Liên hệ</th>
              <th className="w-24 px-2.5 py-3 text-center font-bold">Hạn mức CS</th>
              <th className="px-3 py-3 font-bold">Danh sách cơ sở</th>
              <th className="px-3 py-3 font-bold">Tài khoản con</th>
              <th className="w-36 px-2.5 py-3 text-center font-bold">Trạng thái</th>
              {isFullAdmin && (
                <th className="w-36 rounded-tr-xl px-2.5 py-3 text-center font-bold">
                  Hành động
                </th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {visible.map((c, idx) => (
              <tr key={c.id} className="align-top hover:bg-emerald-50/40">
                <td className="px-2.5 py-3 text-center font-medium text-slate-500">
                  {startIndex + idx + 1}
                </td>
                <td className="px-3 py-3">
                  <div className="font-bold text-slate-900">
                    {c.full_name || c.username || "Chưa đặt tên"}
                  </div>
                  <div
                    title={c.email}
                    className="mt-0.5 max-w-[220px] truncate text-slate-600"
                  >
                    {c.email}
                  </div>
                  {c.phone_number && (
                    <div className="mt-0.5 text-slate-500">{c.phone_number}</div>
                  )}
                </td>
                <td className="px-2.5 py-3 text-center">
                  <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 font-bold text-slate-700">
                    {c.companies.length} / {c.company_quota}
                  </span>
                </td>
                <td className="px-3 py-3">
                  {c.companies.length === 0 ? (
                    <span className="text-slate-400">Chưa có cơ sở</span>
                  ) : (
                    <div className="space-y-1">
                      {c.companies.slice(0, 3).map((co) => (
                        <div
                          key={co.id}
                          className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-slate-800"
                        >
                          {co.name}
                        </div>
                      ))}
                      {c.companies.length > 3 && (
                        <Link
                          href={`/admin/companies?customerId=${c.id}`}
                          className="inline-block font-semibold text-emerald-700 hover:underline"
                        >
                          +{c.companies.length - 3} cơ sở khác...
                        </Link>
                      )}
                    </div>
                  )}
                </td>
                <td className="px-3 py-3">
                  {c.sub_users.length === 0 ? (
                    <span className="text-slate-400">0 tài khoản</span>
                  ) : (
                    <div className="space-y-1">
                      {c.sub_users.slice(0, 2).map((sub) => (
                        <div
                          key={sub.id}
                          className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-slate-700"
                        >
                          {sub.full_name || sub.email}
                        </div>
                      ))}
                      {c.sub_users.length > 2 && (
                        <Link
                          href={`/admin/customer_childs?parentId=${c.id}`}
                          className="inline-block font-semibold text-emerald-700 hover:underline"
                        >
                          +{c.sub_users.length - 2} tài khoản con...
                        </Link>
                      )}
                    </div>
                  )}
                </td>
                <td className="px-2.5 py-3 text-center">
                  <select
                    aria-label={`Trạng thái ${c.email}`}
                    value={String(c.status)}
                    onChange={(e) =>
                      onStatusChange(c, Number(e.target.value) as 0 | 1 | 2)
                    }
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold outline-none ${CUSTOMER_STATUS_META[c.status].badge}`}
                  >
                    <option value="1">Kích hoạt</option>
                    <option value="0">Chưa kích hoạt</option>
                    <option value="2">Khóa tài khoản</option>
                  </select>
                </td>
                {isFullAdmin && (
                  <td className="px-2.5 py-3">
                    <div className="flex items-center justify-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onEdit(c)}
                        className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-700"
                      >
                        <Pencil className="h-3 w-3" />
                        Sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(c)}
                        className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                      >
                        <Trash2 className="h-3 w-3" />
                        Xóa
                      </button>
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="space-y-3 md:hidden">
        {visible.map((c) => (
          <div
            key={c.id}
            className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 text-xs"
          >
            <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-2">
              <div className="min-w-0">
                <div className="font-bold text-slate-900">
                  {c.full_name || c.username}
                </div>
                <div className="truncate text-slate-600">{c.email}</div>
              </div>
              <select
                aria-label={`Trạng thái ${c.email}`}
                value={String(c.status)}
                onChange={(e) =>
                  onStatusChange(c, Number(e.target.value) as 0 | 1 | 2)
                }
                className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold outline-none ${CUSTOMER_STATUS_META[c.status].badge}`}
              >
                <option value="1">Kích hoạt</option>
                <option value="0">Chưa kích hoạt</option>
                <option value="2">Khóa tài khoản</option>
              </select>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2 text-slate-600">
              <div>SĐT: {c.phone_number || "—"}</div>
              <div>
                Cơ sở: {c.companies.length}/{c.company_quota}
              </div>
            </div>
            {isFullAdmin && (
              <div className="mt-2.5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onEdit(c)}
                  className="rounded-lg bg-sky-600 px-3 py-1 font-semibold text-white"
                >
                  Sửa
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(c)}
                  className="rounded-lg bg-rose-600 px-3 py-1 font-semibold text-white"
                >
                  Xóa
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
