"use client";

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
  status: number;
  createdAt: string;
  memberships: SubUserMembershipView[];
}

interface SubUsersListProps {
  items: SubUserItemView[];
  onEdit: (item: SubUserItemView) => void;
  onDelete: (item: SubUserItemView) => void;
}

function PermissionBadges({ m }: { m: SubUserMembershipView }) {
  return (
    <div className="mt-1 flex flex-wrap gap-1">
      {m.canView && (
        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-caption-min font-medium text-slate-700">
          Xem
        </span>
      )}
      {m.canAdd && (
        <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-caption-min font-medium text-emerald-700">
          Thêm
        </span>
      )}
      {m.canEdit && (
        <span className="rounded bg-sky-50 px-1.5 py-0.5 text-caption-min font-medium text-sky-700">
          Sửa
        </span>
      )}
      {m.canDelete && (
        <span className="rounded bg-rose-50 px-1.5 py-0.5 text-caption-min font-medium text-rose-700">
          Xoá
        </span>
      )}
      {m.canExport && (
        <span className="rounded bg-amber-50 px-1.5 py-0.5 text-caption-min font-medium text-amber-700">
          Export
        </span>
      )}
    </div>
  );
}

export function SubUsersList({ items, onEdit, onDelete }: SubUsersListProps) {
  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-body-sub text-slate-500">
        Chưa có tài khoản con nào được khởi tạo.
      </div>
    );
  }

  return (
    <>
      <div className="hidden lg:block">
        <table className="w-full table-fixed border-collapse text-left">
          <thead>
            <tr className="border-b border-slate-200 text-caption-min font-bold uppercase tracking-wider text-slate-500">
              <th className="w-[20%] py-3 pr-3">Họ và tên</th>
              <th className="w-[22%] py-3 pr-3">Email &amp; SĐT</th>
              <th className="w-[36%] py-3 pr-3">Cơ sở &amp; Phân quyền</th>
              <th className="w-[12%] py-3 pr-3">Trạng thái</th>
              <th className="w-[10%] py-3 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-caption-pill">
            {items.map((item) => (
              <tr key={item.id} className="hover:bg-slate-50">
                <td className="break-words py-3.5 pr-3 font-bold text-slate-900">
                  {item.fullName}
                </td>
                <td className="break-all py-3.5 pr-3 text-slate-600">
                  <p>{item.email}</p>
                  <p className="text-caption-min text-slate-500">
                    {item.phoneNumber ?? "—"}
                  </p>
                </td>
                <td className="py-3.5 pr-3">
                  <div className="space-y-1.5">
                    {item.memberships.map((m) => (
                      <div key={m.companyId}>
                        <p className="text-caption-min font-semibold text-slate-800">
                          {m.companyName}
                        </p>
                        <PermissionBadges m={m} />
                      </div>
                    ))}
                  </div>
                </td>
                <td className="py-3.5 pr-3">
                  <span
                    className={`inline-flex rounded-full px-2.5 py-0.5 text-caption-min font-bold ${
                      item.status === 1
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {item.status === 1 ? "Kích hoạt" : "Tạm khóa"}
                  </span>
                </td>
                <td className="py-3.5 text-right">
                  <div className="inline-flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onEdit(item)}
                      aria-label={`Sửa ${item.fullName}`}
                      className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 hover:text-brand-primary"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(item)}
                      aria-label={`Xóa ${item.fullName}`}
                      className="rounded-lg p-1.5 text-slate-600 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="space-y-3 lg:hidden">
        {items.map((item) => (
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
                {item.status === 1 ? "Kích hoạt" : "Tạm khóa"}
              </span>
            </div>

            {item.memberships.map((m) => (
              <div
                key={m.companyId}
                className="rounded-lg bg-white p-2.5 text-caption-min"
              >
                <p className="font-semibold text-slate-800">{m.companyName}</p>
                <PermissionBadges m={m} />
              </div>
            ))}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => onEdit(item)}
                className="rounded-lg border border-slate-200 bg-white px-3 py-1 text-caption-min font-semibold text-slate-700"
              >
                Sửa
              </button>
              <button
                type="button"
                onClick={() => onDelete(item)}
                className="rounded-lg border border-rose-200 bg-white px-3 py-1 text-caption-min font-semibold text-rose-600"
              >
                Xóa
              </button>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
