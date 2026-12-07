"use client";

import { useState, type FormEvent } from "react";
import { Loader2, ShieldAlert, X } from "lucide-react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ToastBanner, type ToastMessage } from "@/components/ui/toast-banner";
import { SubUsersList, type SubUserItemView } from "./sub-users-list";

export type { SubUserItemView };

interface SubUsersManagerProps {
  isParent: boolean;
  canCreateAccounts?: boolean;
  companies: Array<{ id: string; name: string }>;
  initialItems: SubUserItemView[];
}

interface SubUserFormState {
  fullName: string;
  phoneNumber: string;
  email: string;
  password: string;
  companyId: string;
  address: string;
  status: 0 | 1;
  canAdd: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canExport: boolean;
}

export function SubUsersManager({
  isParent,
  canCreateAccounts = true,
  companies,
  initialItems,
}: SubUsersManagerProps) {
  const defaultCompanyId = companies[0]?.id ?? "";
  const [items, setItems] = useState<SubUserItemView[]>(initialItems);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<SubUserFormState>({
    fullName: "",
    phoneNumber: "",
    email: "",
    password: "",
    companyId: defaultCompanyId,
    address: "",
    status: 1,
    canAdd: true,
    canEdit: true,
    canDelete: true,
    canExport: true,
  });
  const [submitting, setSubmitting] = useState(false);
  const [deletingTarget, setDeletingTarget] = useState<SubUserItemView | null>(
    null,
  );
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  function showToast(tone: ToastMessage["tone"], message: string) {
    setToast({ id: String(Date.now()), tone, message });
  }

  async function reloadList() {
    const res = await fetch("/api/account/sub-users", { cache: "no-store" });
    if (!res.ok) return;
    const data = (await res.json()) as {
      ok?: boolean;
      items?: SubUserItemView[];
    };
    if (data.ok && data.items) setItems(data.items);
  }

  function resetForm() {
    setEditingId(null);
    setForm({
      fullName: "",
      phoneNumber: "",
      email: "",
      password: "",
      companyId: defaultCompanyId,
      address: "",
      status: 1,
      canAdd: true,
      canEdit: true,
      canDelete: true,
      canExport: true,
    });
  }

  function startEdit(item: SubUserItemView) {
    const firstMem = item.memberships[0];
    setEditingId(item.id);
    setForm({
      fullName: item.fullName,
      phoneNumber: item.phoneNumber ?? "",
      email: item.email,
      password: "",
      companyId: firstMem?.companyId ?? defaultCompanyId,
      address: item.address ?? "",
      status: item.status === 1 ? 1 : 0,
      canAdd: firstMem?.canAdd ?? false,
      canEdit: firstMem?.canEdit ?? false,
      canDelete: firstMem?.canDelete ?? false,
      canExport: firstMem?.canExport ?? false,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const permissions = {
        canView: true,
        canAdd: form.canAdd,
        canEdit: form.canEdit,
        canDelete: form.canDelete,
        canExport: form.canExport,
      };
      const endpoint = editingId
        ? `/api/account/sub-users/${editingId}`
        : "/api/account/sub-users";
      const payload = editingId
        ? {
            fullName: form.fullName,
            phoneNumber: form.phoneNumber,
            address: form.address,
            status: form.status,
            ...(form.companyId ? { companyId: form.companyId, permissions } : {}),
          }
        : {
            fullName: form.fullName,
            email: form.email,
            phoneNumber: form.phoneNumber,
            address: form.address,
            password: form.password,
            status: form.status,
            companyId: form.companyId,
            permissions,
          };

      const res = await fetch(endpoint, {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        showToast("error", data.error ?? "Không thể lưu tài khoản.");
        return;
      }
      await reloadList();
      resetForm();
      showToast("success", data.message ?? "Đã lưu tài khoản thành công.");
    } catch {
      showToast("error", "Không thể kết nối tới máy chủ.");
    } finally {
      setSubmitting(false);
    }
  }

  async function confirmDelete() {
    if (!deletingTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/account/sub-users/${deletingTarget.id}`, {
        method: "DELETE",
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        showToast("error", data.error ?? "Không thể xóa tài khoản.");
        return;
      }
      if (editingId === deletingTarget.id) resetForm();
      await reloadList();
      showToast("success", data.message ?? "Đã xóa tài khoản.");
    } catch {
      showToast("error", "Không thể kết nối tới máy chủ.");
    } finally {
      setDeleting(false);
      setDeletingTarget(null);
    }
  }

  if (!isParent || !canCreateAccounts) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-amber-950">
        <div className="flex items-start gap-3">
          <ShieldAlert
            className="mt-0.5 h-6 w-6 shrink-0 text-amber-600"
            aria-hidden="true"
          />
          <div>
            <h1 className="text-title-card font-bold">
              Không đủ quyền truy cập
            </h1>
            <p className="mt-1 text-body-sub">
              Chỉ tài khoản quản trị chính của doanh nghiệp mới có quyền quản lý
              tài khoản khách hàng con.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      <h1 className="text-heading-card font-black uppercase tracking-tight text-slate-900">
        THÊM KHÁCH HÀNG
      </h1>

      {/* Form Card matching users.blade.php */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="text-body-std font-bold text-brand-primary">
            {editingId ? "Cập nhật thông tin khách hàng" : "Thông tin khách hàng"}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1 text-caption-min font-semibold text-slate-600 hover:bg-slate-50"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Hủy sửa</span>
            </button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          {/* Top 3-column row matching users.blade.php */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label
                htmlFor="sub-fullname"
                className="mb-1.5 block text-caption-pill font-semibold text-slate-800"
              >
                Họ và tên <span className="text-rose-600">*</span>
              </label>
              <input
                id="sub-fullname"
                type="text"
                required
                value={form.fullName}
                onChange={(e) =>
                  setForm((f) => ({ ...f, fullName: e.target.value }))
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-body-sub text-slate-800 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
              />
            </div>

            <div>
              <label
                htmlFor="sub-phone"
                className="mb-1.5 block text-caption-pill font-semibold text-slate-800"
              >
                Số điện thoại <span className="text-rose-600">*</span>
              </label>
              <input
                id="sub-phone"
                type="tel"
                required
                value={form.phoneNumber}
                onChange={(e) =>
                  setForm((f) => ({ ...f, phoneNumber: e.target.value }))
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-body-sub text-slate-800 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
              />
            </div>

            <div>
              <label
                htmlFor="sub-email"
                className="mb-1.5 block text-caption-pill font-semibold text-slate-800"
              >
                Email <span className="text-rose-600">*</span>
              </label>
              <input
                id="sub-email"
                type="email"
                required
                disabled={Boolean(editingId)}
                value={form.email}
                onChange={(e) =>
                  setForm((f) => ({ ...f, email: e.target.value }))
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-body-sub text-slate-800 disabled:bg-slate-50 disabled:text-slate-500 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
              />
            </div>
          </div>

          {!editingId && (
            <div>
              <label
                htmlFor="sub-password"
                className="mb-1.5 block text-caption-pill font-semibold text-slate-800"
              >
                Mật khẩu <span className="text-rose-600">*</span>
              </label>
              <input
                id="sub-password"
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) =>
                  setForm((f) => ({ ...f, password: e.target.value }))
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-body-sub text-slate-800 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="sub-company"
              className="mb-1.5 block text-caption-pill font-semibold text-slate-800"
            >
              Chọn công ty <span className="text-rose-600">*</span>
            </label>
            <select
              id="sub-company"
              required
              value={form.companyId}
              onChange={(e) =>
                setForm((f) => ({ ...f, companyId: e.target.value }))
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-body-sub text-slate-800 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
            >
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="sub-address"
              className="mb-1.5 block text-caption-pill font-semibold text-slate-800"
            >
              Địa chỉ
            </label>
            <input
              id="sub-address"
              type="text"
              value={form.address}
              onChange={(e) =>
                setForm((f) => ({ ...f, address: e.target.value }))
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-body-sub text-slate-800 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
            />
          </div>

          <div>
            <p className="mb-2 text-caption-pill font-semibold text-slate-800">
              Phân quyền
            </p>
            <div className="flex flex-wrap gap-x-6 gap-y-2 text-caption-pill text-slate-800">
              {(
                [
                  ["canAdd", "Thêm"],
                  ["canEdit", "Sửa"],
                  ["canDelete", "Xoá"],
                  ["canExport", "Export"],
                ] as const
              ).map(([key, label]) => (
                <label
                  key={key}
                  className="inline-flex cursor-pointer items-center gap-2"
                >
                  <input
                    type="checkbox"
                    checked={form[key]}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, [key]: e.target.checked }))
                    }
                    className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="sub-status"
              className="mb-1.5 block text-caption-pill font-semibold text-slate-800"
            >
              Trạng thái
            </label>
            <select
              id="sub-status"
              value={form.status}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  status: Number(e.target.value) === 1 ? 1 : 0,
                }))
              }
              className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-body-sub text-slate-800 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
            >
              <option value={1}>Kích hoạt</option>
              <option value={0}>Không kích hoạt</option>
            </select>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={submitting}
              className="nz-btn-green inline-flex items-center gap-2 rounded-lg px-6 py-2.5 text-caption-pill shadow-sm"
            >
              {submitting && (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              <span>
                {submitting
                  ? "Đang lưu..."
                  : editingId
                    ? "Cập nhật"
                    : "Thêm mới"}
              </span>
            </button>
          </div>
        </form>
      </section>

      {/* Table Card matching users.blade.php */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="px-6 py-4">
          <h2 className="text-body-std font-bold text-brand-primary">
            Bảng thống kê
          </h2>
        </div>
        <SubUsersList
          items={items}
          onEdit={startEdit}
          onDelete={setDeletingTarget}
        />
      </section>

      <ConfirmDialog
        open={Boolean(deletingTarget)}
        tone="danger"
        title="Xác nhận xóa tài khoản"
        description={
          deletingTarget
            ? `Bạn có chắc chắn muốn xoá user "${deletingTarget.fullName}" (${deletingTarget.email})?`
            : ""
        }
        confirmLabel="Xóa tài khoản"
        isLoading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeletingTarget(null)}
      />
      <ToastBanner toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
