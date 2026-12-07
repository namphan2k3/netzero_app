"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Download, Plus } from "lucide-react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ToastBanner, type ToastMessage } from "@/components/ui/toast-banner";
import type { AdminRole } from "@/features/admin-users/schema";
import {
  AdminCustomersTable,
  type AdminCustomerRow,
} from "./admin-customers-table";

export function AdminCustomersView() {
  const [items, setItems] = useState<AdminCustomerRow[]>([]);
  const [role, setRole] = useState<AdminRole>("admin");
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [pageSize, setPageSize] = useState(10);
  const [page, setPage] = useState(1);

  const [deletingCustomer, setDeletingCustomer] =
    useState<AdminCustomerRow | null>(null);
  const [deletingCompany, setDeletingCompany] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [deletingSubUser, setDeletingSubUser] = useState<{
    id: string;
    name: string;
  } | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const isFullAdmin = role === "admin";
  const notify = useCallback(
    (tone: "success" | "error", message: string) =>
      setToast({ id: String(Date.now()), tone, message }),
    [],
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/customers");
      const json = (await res.json()) as {
        ok: boolean;
        role?: AdminRole;
        items?: AdminCustomerRow[];
        error?: string;
      };
      if (!res.ok || !json.ok) {
        notify("error", json.error ?? "Không thể tải danh sách khách hàng.");
        return;
      }
      if (json.role) setRole(json.role);
      setItems(json.items ?? []);
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (c) =>
        (c.full_name ?? "").toLowerCase().includes(q) ||
        (c.username ?? "").toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        (c.phone_number ?? "").toLowerCase().includes(q) ||
        c.companies.some((comp) => comp.name.toLowerCase().includes(q)) ||
        c.sub_users.some(
          (sub) =>
            (sub.full_name ?? "").toLowerCase().includes(q) ||
            (sub.username ?? "").toLowerCase().includes(q) ||
            sub.email.toLowerCase().includes(q),
        ),
    );
  }, [items, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const pagedItems = filtered.slice(startIdx, startIdx + pageSize);

  async function handleToggleCanCreateAccount(row: AdminCustomerRow) {
    const nextPerm = !(row.can_create_accounts === true);
    const res = await fetch(`/api/admin/customers/${row.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        fullName: row.full_name || row.username || row.email,
        username: row.username ?? null,
        email: row.email,
        phoneNumber: row.phone_number ?? null,
        address: row.address ?? null,
        companyName: row.company_name ?? null,
        companyField: row.company_field ?? null,
        companyQuota: row.company_quota,
        canCreateAccounts: nextPerm,
        status: row.status,
      }),
    });
    const json = (await res.json()) as { ok: boolean; error?: string };
    if (!res.ok || !json.ok) {
      notify("error", json.error ?? "Cập nhật quyền tạo tài khoản thất bại.");
      return;
    }
    notify(
      "success",
      nextPerm
        ? `Đã cho phép "${row.full_name || row.email}" tạo tài khoản con.`
        : `Đã tắt quyền tạo tài khoản con của "${row.full_name || row.email}".`,
    );
    await loadData();
  }

  async function handleStatusChange(
    row: AdminCustomerRow,
    nextStatus: 0 | 1 | 2,
  ) {
    const res = await fetch(`/api/admin/customers/${row.id}/status`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    const json = (await res.json()) as { ok: boolean; error?: string };
    if (!res.ok || !json.ok) {
      notify("error", json.error ?? "Cập nhật trạng thái thất bại.");
      return;
    }
    notify(
      "success",
      nextStatus === 1
        ? `Đã kích hoạt tài khoản "${row.full_name || row.email}".`
        : nextStatus === 0
          ? `Đã chuyển "${row.full_name || row.email}" sang Chưa kích hoạt.`
          : `Đã khóa tài khoản "${row.full_name || row.email}".`,
    );
    await loadData();
  }

  async function confirmDeleteCustomer() {
    if (!deletingCustomer) return;
    const res = await fetch(`/api/admin/customers/${deletingCustomer.id}`, {
      method: "DELETE",
    });
    const json = (await res.json()) as { ok: boolean; error?: string };
    setDeletingCustomer(null);
    if (!res.ok || !json.ok) {
      notify("error", json.error ?? "Xóa khách hàng thất bại.");
      return;
    }
    notify("success", "Đã xóa khách hàng.");
    await loadData();
  }

  async function confirmDeleteCompany() {
    if (!deletingCompany) return;
    const res = await fetch(`/api/admin/companies/${deletingCompany.id}`, {
      method: "DELETE",
    });
    const json = (await res.json()) as { ok: boolean; error?: string };
    setDeletingCompany(null);
    if (!res.ok || !json.ok) {
      notify("error", json.error ?? "Xóa cơ sở thất bại.");
      return;
    }
    notify("success", "Đã xóa cơ sở.");
    await loadData();
  }

  async function confirmDeleteSubUser() {
    if (!deletingSubUser) return;
    const res = await fetch(`/api/admin/customer-childs/${deletingSubUser.id}`, {
      method: "DELETE",
    });
    const json = (await res.json()) as { ok: boolean; error?: string };
    setDeletingSubUser(null);
    if (!res.ok || !json.ok) {
      notify("error", json.error ?? "Xóa tài khoản con thất bại.");
      return;
    }
    notify("success", "Đã xóa tài khoản con.");
    await loadData();
  }

  return (
    <div className="space-y-4">
      <h1 className="text-center text-2xl font-medium text-slate-700">
        Quản lý khách hàng
      </h1>

      {isFullAdmin && (
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/admin/customers/create"
            className="nz-btn-green inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold"
          >
            <Plus className="h-4 w-4" />
            Thêm khách hàng
          </Link>
          <a
            href="/api/admin/customers/export"
            download
            className="inline-flex items-center gap-1.5 rounded bg-sky-600 px-4 py-2 text-sm font-semibold text-white hover:bg-sky-700"
          >
            <Download className="h-4 w-4" />
            Tải danh sách
          </a>
        </div>
      )}

      <section className="rounded border border-admin-divider bg-white p-5 shadow-sm">
        <div className="mb-4 border-b border-admin-divider pb-3">
          <h2 className="text-base font-semibold text-slate-700">
            Danh sách khách hàng
          </h2>
        </div>

        <div className="mb-3 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <span>Show</span>
            <select
              aria-label="Số dòng mỗi trang"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="h-8 rounded border border-slate-300 bg-white px-2 text-sm"
            >
              <option value={10}>10</option>
              <option value={25}>25</option>
              <option value={50}>50</option>
              <option value={100}>100</option>
            </select>
            <span>entries</span>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="customers-search">Search:</label>
            <input
              id="customers-search"
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="h-8 w-56 rounded border border-slate-300 bg-white px-2.5 text-sm outline-none focus:border-admin-green"
            />
          </div>
        </div>

        {loading ? (
          <div className="h-48 animate-pulse rounded bg-slate-100" />
        ) : (
          <AdminCustomersTable
            items={pagedItems}
            startIdx={startIdx}
            isFullAdmin={isFullAdmin}
            onStatusChange={(row, next) => void handleStatusChange(row, next)}
            onToggleCanCreateAccount={(row) =>
              void handleToggleCanCreateAccount(row)
            }
            onDeleteCustomer={setDeletingCustomer}
            onDeleteCompany={setDeletingCompany}
            onDeleteSubUser={setDeletingSubUser}
          />
        )}

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-sm text-slate-600">
          <span>
            Showing {filtered.length === 0 ? 0 : startIdx + 1} to{" "}
            {Math.min(startIdx + pagedItems.length, filtered.length)} of{" "}
            {filtered.length} entries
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
        open={Boolean(deletingCustomer)}
        title="Xác nhận xóa khách hàng"
        description={`Bạn có muốn xóa khách hàng "${deletingCustomer?.full_name || deletingCustomer?.email || ""}"?`}
        confirmLabel="Xóa"
        tone="danger"
        onCancel={() => setDeletingCustomer(null)}
        onConfirm={() => void confirmDeleteCustomer()}
      />
      <ConfirmDialog
        open={Boolean(deletingCompany)}
        title="Xác nhận xóa cơ sở"
        description={`Bạn có muốn xóa cơ sở "${deletingCompany?.name ?? ""}"?`}
        confirmLabel="Xóa"
        tone="danger"
        onCancel={() => setDeletingCompany(null)}
        onConfirm={() => void confirmDeleteCompany()}
      />
      <ConfirmDialog
        open={Boolean(deletingSubUser)}
        title="Xác nhận xóa account"
        description={`Bạn có muốn xóa account "${deletingSubUser?.name ?? ""}"?`}
        confirmLabel="Xóa"
        tone="danger"
        onCancel={() => setDeletingSubUser(null)}
        onConfirm={() => void confirmDeleteSubUser()}
      />

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
