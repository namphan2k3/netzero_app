"use client";

import Link from "next/link";
import { CheckCircle2, Lock, Pencil, Plus, Trash2 } from "lucide-react";

export interface AdminCustomerRow {
  id: string;
  username: string | null;
  full_name: string | null;
  email: string;
  phone_number: string | null;
  address: string | null;
  company_name: string | null;
  company_field?: string | null;
  company_quota: number;
  can_create_accounts?: boolean;
  status: 0 | 1 | 2;
  companies: Array<{ id: string; name: string; business_field: string | null }>;
  sub_users: Array<{
    id: string;
    username?: string | null;
    full_name: string | null;
    email: string;
    status: number;
  }>;
}

interface AdminCustomersTableProps {
  items: AdminCustomerRow[];
  startIdx: number;
  isFullAdmin: boolean;
  onStatusChange: (row: AdminCustomerRow, nextStatus: 0 | 1 | 2) => void;
  onToggleCanCreateAccount: (row: AdminCustomerRow) => void;
  onDeleteCustomer: (row: AdminCustomerRow) => void;
  onDeleteCompany: (company: { id: string; name: string }) => void;
  onDeleteSubUser: (sub: { id: string; name: string }) => void;
}

export function AdminCustomersTable({
  items,
  startIdx,
  isFullAdmin,
  onStatusChange,
  onToggleCanCreateAccount,
  onDeleteCustomer,
  onDeleteCompany,
  onDeleteSubUser,
}: AdminCustomersTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full table-auto border-collapse">
        <thead>
          <tr className="bg-emerald-600 text-white">
            <th className="w-9 px-1.5 py-2 text-center font-semibold">STT</th>
            <th className="px-2 py-2 text-center font-semibold">Tên khách hàng</th>
            <th className="px-1.5 py-2 text-center font-semibold">SĐT</th>
            <th className="px-2 py-2 text-center font-semibold">Email</th>
            <th className="w-16 px-1.5 py-2 text-center font-semibold">
              Số cơ sở
            </th>
            <th className="min-w-[155px] px-2 py-2 text-center font-semibold">
              Danh sách cơ sở
            </th>
            <th className="min-w-[155px] px-2 py-2 text-center font-semibold">
              Danh sách account
            </th>
            <th className="w-20 px-1.5 py-2 text-center font-semibold">
              Quyền tạo account
            </th>
            <th className="w-20 px-1.5 py-2 text-center font-semibold">Trạng thái</th>
            <th className="w-24 px-1.5 py-2 text-center font-semibold">Hành động</th>
          </tr>
        </thead>
        <tbody>
          {items.map((c, idx) => {
            const canCreateAcc = c.can_create_accounts === true;
            const canAddCompany = c.companies.length < c.company_quota;

            return (
              <tr key={c.id} className="align-top hover:bg-admin-bg/80">
                <td className="px-1.5 py-2 text-center text-slate-600">
                  {startIdx + idx + 1}
                </td>
                <td className="max-w-[130px] px-2 py-2 font-medium text-slate-800">
                  {c.full_name || c.username || "—"}
                </td>
                <td className="whitespace-nowrap px-1.5 py-2 text-center text-slate-700">
                  {c.phone_number || ""}
                </td>
                <td className="max-w-[140px] truncate px-2 py-2 text-slate-700" title={c.email}>
                  {c.email}
                </td>
                <td className="px-1.5 py-2 text-center font-semibold text-slate-700">
                  {c.company_quota}
                </td>
                <td className="px-2 py-2">
                  <div className="space-y-1">
                    {c.companies.length === 0 ? (
                      <p className="text-xs italic text-slate-400">
                        Không có cơ sở nào
                      </p>
                    ) : (
                      c.companies.map((comp) => (
                        <div
                          key={comp.id}
                          className="admin-nested-item flex flex-nowrap items-center justify-between gap-1.5 rounded-sm px-2 py-1"
                        >
                          <span className="truncate font-medium text-slate-700">
                            {comp.name}
                          </span>
                          {isFullAdmin && (
                            <div className="flex shrink-0 items-center gap-1 border-l border-slate-200 pl-1.5">
                              <Link
                                href={`/admin/companies/${comp.id}/edit`}
                                className="admin-btn-xs inline-flex items-center gap-1 bg-sky-600 font-semibold text-white whitespace-nowrap hover:bg-sky-700"
                              >
                                <Pencil className="h-2.5 w-2.5" />
                                Sửa
                              </Link>
                              <button
                                type="button"
                                onClick={() =>
                                  onDeleteCompany({ id: comp.id, name: comp.name })
                                }
                                className="admin-btn-xs inline-flex items-center gap-1 bg-rose-600 font-semibold text-white whitespace-nowrap hover:bg-rose-700"
                              >
                                <Trash2 className="h-2.5 w-2.5" />
                                Xóa
                              </button>
                            </div>
                          )}
                        </div>
                      ))
                    )}
                    {isFullAdmin && canAddCompany && (
                      <Link
                        href={`/admin/companies/create?customer=${c.id}`}
                        className="inline-flex items-center gap-1 rounded bg-admin-green px-2 py-0.5 text-xs font-semibold text-white hover:bg-admin-green-dark"
                      >
                        <Plus className="h-3 w-3" />
                        Thêm cơ sở
                      </Link>
                    )}
                  </div>
                </td>
                <td className="px-2 py-2">
                  <div className="space-y-1">
                    {c.sub_users.length === 0 ? (
                      <p className="text-xs italic text-slate-400">
                        Không có account nào
                      </p>
                    ) : (
                      c.sub_users.map((sub) => {
                        const subDisplayName =
                          sub.full_name || sub.username || sub.email;
                        return (
                        <div
                          key={sub.id}
                          className="admin-nested-item flex flex-nowrap items-center justify-between gap-1.5 rounded-sm px-2 py-1"
                        >
                          <span className="truncate font-medium text-slate-700">
                            {subDisplayName}
                          </span>
                          {isFullAdmin && (
                            <div className="flex shrink-0 items-center gap-1 border-l border-slate-200 pl-1.5">
                              <Link
                                href={`/admin/customer_childs/${sub.id}/edit`}
                                className="admin-btn-xs inline-flex items-center gap-1 bg-sky-600 font-semibold text-white whitespace-nowrap hover:bg-sky-700"
                              >
                                <Pencil className="h-2.5 w-2.5" />
                                Sửa
                              </Link>
                              <button
                                type="button"
                                onClick={() =>
                                  onDeleteSubUser({
                                    id: sub.id,
                                    name: subDisplayName,
                                  })
                                }
                                className="admin-btn-xs inline-flex items-center gap-1 bg-rose-600 font-semibold text-white whitespace-nowrap hover:bg-rose-700"
                              >
                                <Trash2 className="h-2.5 w-2.5" />
                                Xóa
                              </button>
                            </div>
                          )}
                        </div>
                        );
                      })
                    )}
                    {isFullAdmin && (
                      <Link
                        href={`/admin/customer_childs/create?customer=${c.id}`}
                        className="inline-flex items-center gap-1 rounded bg-admin-green px-2 py-0.5 text-xs font-semibold text-white hover:bg-admin-green-dark"
                      >
                        <Plus className="h-3 w-3" />
                        Thêm account
                      </Link>
                    )}
                  </div>
                </td>
                <td className="px-2.5 py-2.5 text-center">
                  {isFullAdmin ? (
                    <button
                      type="button"
                      onClick={() => onToggleCanCreateAccount(c)}
                      title="Nhấn để bật/tắt quyền tạo tài khoản con"
                      className={`inline-flex cursor-pointer whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold transition hover:opacity-90 ${
                        canCreateAcc
                          ? "bg-admin-green text-white"
                          : "bg-rose-600 text-white"
                      }`}
                    >
                      {canCreateAcc ? "Cho phép" : "Không cho phép"}
                    </button>
                  ) : (
                    <span
                      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        canCreateAcc
                          ? "bg-admin-green text-white"
                          : "bg-rose-600 text-white"
                      }`}
                    >
                      {canCreateAcc ? "Cho phép" : "Không cho phép"}
                    </span>
                  )}
                </td>
                <td className="px-2.5 py-2.5 text-center">
                  {isFullAdmin ? (
                    <button
                      type="button"
                      onClick={() => onStatusChange(c, c.status === 1 ? 0 : 1)}
                      title="Nhấn để chuyển đổi trạng thái kích hoạt"
                      className={`inline-flex cursor-pointer whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold transition hover:opacity-90 ${
                        c.status === 1
                          ? "bg-admin-green text-white"
                          : c.status === 2
                            ? "bg-rose-600 text-white"
                            : "bg-amber-500 text-white"
                      }`}
                    >
                      {c.status === 1
                        ? "Kích hoạt"
                        : c.status === 2
                          ? "Khóa tài khoản"
                          : "Chưa kích hoạt"}
                    </button>
                  ) : (
                    <span
                      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        c.status === 1
                          ? "bg-admin-green text-white"
                          : c.status === 2
                            ? "bg-rose-600 text-white"
                            : "bg-amber-500 text-white"
                      }`}
                    >
                      {c.status === 1
                        ? "Kích hoạt"
                        : c.status === 2
                          ? "Khóa tài khoản"
                          : "Chưa kích hoạt"}
                    </span>
                  )}
                </td>
                <td className="px-2.5 py-2.5">
                  <div className="flex flex-col items-center gap-1.5">
                    {(c.status === 0 || c.status === 2) && (
                      <button
                        type="button"
                        onClick={() => onStatusChange(c, 1)}
                        className="inline-flex w-32 items-center justify-center gap-1 bg-admin-green px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-admin-green-dark"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Kích hoạt
                      </button>
                    )}
                    {c.status === 1 && (
                      <button
                        type="button"
                        onClick={() => onStatusChange(c, 2)}
                        className="inline-flex w-32 items-center justify-center gap-1 bg-amber-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-700"
                      >
                        <Lock className="h-3.5 w-3.5" />
                        Khóa tài khoản
                      </button>
                    )}
                    {isFullAdmin && (
                      <>
                        <Link
                          href={`/admin/customers/${c.id}/edit`}
                          className="inline-flex w-32 items-center justify-center gap-1 bg-sky-600 px-2.5 py-1.5 text-xs font-semibold text-white"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Cập nhật
                        </Link>
                        <button
                          type="button"
                          onClick={() => onDeleteCustomer(c)}
                          className="inline-flex w-32 items-center justify-center gap-1 bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Xóa
                        </button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
