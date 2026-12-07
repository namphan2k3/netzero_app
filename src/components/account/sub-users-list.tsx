"use client";

import Link from "next/link";
import { Pencil, Trash2 } from "lucide-react";

export interface SubUserMembershipView {
  companyId: string;
  companyName: string;
  canView: boolean;
  canAdd: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canExport: boolean;
}

export interface SubUserItemView {
  id: string;
  fullName: string;
  email: string;
  phoneNumber: string | null;
  address: string | null;
  status: number;
  createdAt: string;
  memberships: SubUserMembershipView[];
}

interface SubUsersListProps {
  items: SubUserItemView[];
  onEdit?: (item: SubUserItemView) => void;
  onDelete: (item: SubUserItemView) => void;
}

export function SubUsersList({ items, onDelete }: SubUsersListProps) {
  return (
    <>
      {/* Desktop Table matching users.blade.php exact columns */}
      <div className="hidden lg:block">
        <table className="w-full table-fixed border-collapse text-left">
          <thead>
            <tr className="bg-slate-50 text-caption-pill font-bold text-brand-primary">
              <th className="w-[22%] px-5 py-3.5">Tên user</th>
              <th className="w-[26%] px-4 py-3.5 text-center">Địa chỉ</th>
              <th className="w-[16%] px-4 py-3.5 text-center">Số điện thoại</th>
              <th className="w-[24%] px-4 py-3.5 text-center">Email</th>
              <th className="w-[12%] px-5 py-3.5 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-caption-pill text-slate-800">
            {items.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-5 py-8 text-center text-body-sub text-slate-500">
                  Chưa có bản ghi nào!
                </td>
              </tr>
            ) : (
              items.map((item, idx) => (
              <tr
                key={item.id}
                className={idx % 2 === 1 ? "bg-slate-50/50" : "bg-white"}
              >
                <td className="break-words px-5 py-4 font-medium">
                  <p>{item.fullName}</p>
                  {item.memberships[0] && (
                    <div className="mt-1 flex flex-wrap gap-1">
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-caption-min text-slate-600">
                        {item.memberships[0].companyName}
                      </span>
                      {item.memberships[0].canAdd && (
                        <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-caption-min text-emerald-700">
                          Thêm
                        </span>
                      )}
                      {item.memberships[0].canEdit && (
                        <span className="rounded bg-sky-50 px-1.5 py-0.5 text-caption-min text-sky-700">
                          Sửa
                        </span>
                      )}
                      {item.memberships[0].canDelete && (
                        <span className="rounded bg-rose-50 px-1.5 py-0.5 text-caption-min text-rose-700">
                          Xoá
                        </span>
                      )}
                      {item.memberships[0].canExport && (
                        <span className="rounded bg-amber-50 px-1.5 py-0.5 text-caption-min text-amber-700">
                          Export
                        </span>
                      )}
                    </div>
                  )}
                </td>
                <td className="break-words px-4 py-4 text-center">
                  {item.address ?? "—"}
                </td>
                <td className="px-4 py-4 text-center">
                  {item.phoneNumber ?? "—"}
                </td>
                <td className="break-all px-4 py-4 text-center">
                  {item.email}
                </td>
                <td className="px-5 py-4 text-right">
                  <div className="inline-flex items-center gap-2">
                    <Link
                      href={`/tai-khoan/cap-nhat-user?id=${item.id}`}
                      aria-label={`Sửa ${item.fullName}`}
                      className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-brand-primary"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => onDelete(item)}
                      aria-label={`Xóa ${item.fullName}`}
                      className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </td>
              </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile Stacked Cards */}
      <div className="space-y-3 p-4 lg:hidden">
        {items.length === 0 ? (
          <p className="py-6 text-center text-body-sub text-slate-500">
            Chưa có bản ghi nào!
          </p>
        ) : (
          items.map((item) => (
          <article
            key={item.id}
            className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-4"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-body-sub font-bold text-slate-900">
                  {item.fullName}
                </h3>
                <p className="break-all text-caption-min text-slate-600">
                  {item.email}
                </p>
              </div>
              <span
                className={`shrink-0 rounded-full px-2.5 py-0.5 text-caption-min font-bold ${
                  item.status === 1
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-slate-200 text-slate-700"
                }`}
              >
                {item.status === 1 ? "Kích hoạt" : "Không kích hoạt"}
              </span>
            </div>
            <p className="text-caption-min text-slate-600">
              Địa chỉ: {item.address ?? "—"} · SĐT: {item.phoneNumber ?? "—"}
            </p>
            <div className="flex justify-end gap-2 pt-1">
              <Link
                href={`/tai-khoan/cap-nhat-user?id=${item.id}`}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1 text-caption-min font-semibold text-slate-700"
              >
                Sửa
              </Link>
              <button
                type="button"
                onClick={() => onDelete(item)}
                className="rounded-lg border border-rose-200 bg-white px-3 py-1 text-caption-min font-semibold text-rose-600"
              >
                Xóa
              </button>
            </div>
          </article>
          ))
        )}
      </div>
    </>
  );
}
