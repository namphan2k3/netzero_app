"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Building2, Download, Plus, Search, Users } from "lucide-react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ToastBanner, type ToastMessage } from "@/components/ui/toast-banner";
import {
  AdminCustomerModal,
  type AdminCustomerItem,
} from "./admin-customer-modal";
import {
  AdminCustomersTable,
  CUSTOMER_STATUS_META,
} from "./admin-customers-table";

export function AdminCustomersView() {
  const [items, setItems] = useState<AdminCustomerItem[]>([]);
  const [role, setRole] = useState<string>("admin");
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [page, setPage] = useState(1);
  const pageSize = 15;

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminCustomerItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<AdminCustomerItem | null>(null);
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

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
        role?: string;
        items?: AdminCustomerItem[];
        error?: string;
      };
      if (!res.ok || !json.ok) {
        notify("error", json.error ?? "Không thể tải danh sách khách hàng.");
        return;
      }
      setRole(json.role ?? "admin");
      setItems(json.items ?? []);
    } catch {
      notify("error", "Lỗi kết nối máy chủ.");
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((c) => {
      if (statusFilter !== "all" && String(c.status) !== statusFilter) return false;
      if (!q) return true;
      return (
        (c.full_name ?? "").toLowerCase().includes(q) ||
        (c.username ?? "").toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        (c.phone_number ?? "").toLowerCase().includes(q) ||
        c.companies.some((co) => co.name.toLowerCase().includes(q))
      );
    });
  }, [items, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const visible = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);
  const isFullAdmin = role === "admin";

  async function handleSave(payload: {
    fullName: string;
    email: string;
    password?: string;
    phoneNumber: string | null;
    address: string | null;
    companyName: string | null;
    companyField: string | null;
    companyQuota: number;
    status: 0 | 1 | 2;
  }) {
    setSaving(true);
    try {
      const url = editing
        ? `/api/admin/customers/${editing.id}`
        : "/api/admin/customers";
      const res = await fetch(url, {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !json.ok) {
        notify("error", json.error ?? "Lưu khách hàng thất bại.");
        return;
      }
      setModalOpen(false);
      setEditing(null);
      notify(
        "success",
        editing ? "Đã cập nhật thông tin khách hàng." : "Đã thêm khách hàng mới.",
      );
      await loadData();
    } catch {
      notify("error", "Lỗi kết nối máy chủ.");
    } finally {
      setSaving(false);
    }
  }

  async function handleStatusChange(c: AdminCustomerItem, nextStatus: 0 | 1 | 2) {
    try {
      const res = await fetch(`/api/admin/customers/${c.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !json.ok) {
        notify("error", json.error ?? "Cập nhật trạng thái thất bại.");
        return;
      }
      setItems((prev) =>
        prev.map((x) => (x.id === c.id ? { ...x, status: nextStatus } : x)),
      );
      notify(
        "success",
        `Đã đổi trạng thái sang "${CUSTOMER_STATUS_META[nextStatus].label}".`,
      );
    } catch {
      notify("error", "Lỗi kết nối máy chủ.");
    }
  }

  async function handleConfirmDelete() {
    if (!deleting) return;
    try {
      const res = await fetch(`/api/admin/customers/${deleting.id}`, {
        method: "DELETE",
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !json.ok) {
        notify("error", json.error ?? "Xóa khách hàng thất bại.");
        return;
      }
      notify("success", "Đã xóa tài khoản khách hàng.");
      await loadData();
    } finally {
      setDeleting(null);
    }
  }

  async function handleExportExcel() {
    setExporting(true);
    try {
      const res = await fetch("/api/admin/customers/export");
      if (!res.ok) {
        notify("error", "Không thể xuất danh sách khách hàng Excel.");
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "danh-sach-khach-hang-netzero.xlsx";
      a.click();
      URL.revokeObjectURL(url);
      notify("success", "Đã tải file Excel danh sách khách hàng (9 cột chuẩn).");
    } catch {
      notify("error", "Lỗi khi tải file Excel.");
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
            Quản lý khách hàng
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Quản lý doanh nghiệp đăng ký, hạn mức cơ sở, tài khoản con, duyệt kích hoạt và xuất danh sách Excel.
          </p>
        </div>

        {isFullAdmin && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setModalOpen(true);
              }}
              className="nz-btn-green inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold shadow-sm"
            >
              <Plus className="h-4 w-4" />
              Thêm khách hàng
            </button>
            <button
              type="button"
              disabled={exporting}
              onClick={() => void handleExportExcel()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-sky-700 disabled:opacity-60"
            >
              <Download className="h-4 w-4" />
              {exporting ? "Đang xuất..." : "Tải danh sách"}
            </button>
          </div>
        )}
      </div>

      {isFullAdmin && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-emerald-100 bg-emerald-50/70 px-4 py-2.5 text-xs">
          <span className="font-semibold text-emerald-900">Phân hệ liên kết:</span>
          <Link
            href="/admin/companies"
            className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 font-semibold text-emerald-700 shadow-sm hover:bg-emerald-100"
          >
            <Building2 className="h-3.5 w-3.5" />
            Quản lý toàn bộ Cơ sở / Nhà máy
          </Link>
          <Link
            href="/admin/customer_childs"
            className="inline-flex items-center gap-1 rounded-lg bg-white px-3 py-1.5 font-semibold text-emerald-700 shadow-sm hover:bg-emerald-100"
          >
            <Users className="h-3.5 w-3.5" />
            Quản lý Tài khoản con & 5 Quyền
          </Link>
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                aria-label="Tìm kiếm khách hàng"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Tìm tên, email, SĐT, tên cơ sở..."
                className="h-9 w-64 rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-xs outline-none focus:border-emerald-500"
              />
            </div>

            <select
              aria-label="Lọc trạng thái khách hàng"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="h-9 rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-700 outline-none focus:border-emerald-500"
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="1">Kích hoạt</option>
              <option value="0">Chưa kích hoạt</option>
              <option value="2">Khóa tài khoản</option>
            </select>
          </div>

          <span className="text-xs text-slate-500">
            Tổng <strong>{filtered.length}</strong> khách hàng doanh nghiệp
          </span>
        </div>

        {loading ? (
          <div className="h-48 animate-pulse rounded-xl bg-slate-100" />
        ) : visible.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-sm text-slate-500">
            Không tìm thấy khách hàng phù hợp.
          </div>
        ) : (
          <>
            <AdminCustomersTable
              visible={visible}
              startIndex={(safePage - 1) * pageSize}
              isFullAdmin={isFullAdmin}
              onStatusChange={(c, st) => void handleStatusChange(c, st)}
              onEdit={(c) => {
                setEditing(c);
                setModalOpen(true);
              }}
              onDelete={(c) => setDeleting(c)}
            />

            {totalPages > 1 && (
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                <span className="text-slate-500">
                  Trang {safePage} / {totalPages}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 disabled:opacity-40"
                  >
                    Trước
                  </button>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 disabled:opacity-40"
                  >
                    Sau
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </section>

      <AdminCustomerModal
        open={modalOpen}
        editing={editing}
        saving={saving}
        onClose={() => {
          setModalOpen(false);
          setEditing(null);
        }}
        onSubmit={handleSave}
      />
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Xác nhận xóa tài khoản khách hàng"
        description="Tài khoản khách hàng sẽ bị khóa, thu hồi mọi phiên đăng nhập và xóa mềm khỏi hệ thống."
        confirmLabel="Xóa khách hàng"
        tone="danger"
        onCancel={() => setDeleting(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
      <ToastBanner toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
