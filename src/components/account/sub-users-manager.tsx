"use client";

import { useState, type FormEvent } from "react";
import { Loader2, ShieldAlert, UserPlus, X } from "lucide-react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ToastBanner, type ToastMessage } from "@/components/ui/toast-banner";
import {
  SubUsersList,
  type SubUserItemView,
} from "./sub-users-list";

export type { SubUserItemView };

interface SubUsersManagerProps {
  isParent: boolean;
  companies: Array<{ id: string; name: string }>;
  initialItems: SubUserItemView[];
}

interface SubUserFormState {
  fullName: string;
  phoneNumber: string;
  email: string;
  password: string;
  companyId: string;
  status: 0 | 1;
  canAdd: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canExport: boolean;
}

export function SubUsersManager({
  isParent,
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
    status: 1,
    canAdd: true,
    canEdit: false,
    canDelete: false,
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
      status: 1,
      canAdd: true,
      canEdit: false,
      canDelete: false,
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
            status: form.status,
            ...(form.companyId ? { companyId: form.companyId, permissions } : {}),
          }
        : {
            fullName: form.fullName,
            email: form.email,
            phoneNumber: form.phoneNumber,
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
        showToast("error", data.error ?? "Không thể lưu tài khoản con.");
        return;
      }
      await reloadList();
      resetForm();
      showToast("success", data.message ?? "Đã lưu tài khoản con thành công.");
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
        showToast("error", data.error ?? "Không thể xóa tài khoản con.");
        return;
      }
      if (editingId === deletingTarget.id) resetForm();
      await reloadList();
      showToast("success", data.message ?? "Đã xóa tài khoản con.");
    } catch {
      showToast("error", "Không thể kết nối tới máy chủ.");
    } finally {
      setDeleting(false);
      setDeletingTarget(null);
    }
  }

  if (!isParent) {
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
              Chỉ tài khoản quản trị chính của doanh nghiệp mới có quyền khởi
              tạo và phân quyền tài khoản con.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h1 className="text-heading-section font-black tracking-tight text-slate-900">
          Quản lý tài khoản con
        </h1>
        <p className="text-body-sub text-slate-600">
          Cấp tài khoản cho nhân sự nhập liệu và phân quyền chi tiết theo từng
          cơ sở (Xem, Thêm, Sửa, Xoá, Export).
        </p>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-title-card font-bold text-slate-900">
            {editingId ? "Cập nhật tài khoản con" : "Thêm tài khoản con mới"}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="btn-sm inline-flex items-center gap-1 border border-slate-300 bg-white text-slate-600 hover:bg-slate-50"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              <span>Hủy sửa</span>
            </button>
          )}
        </div>

        {companies.length === 0 ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-caption-pill text-amber-900">
            Vui lòng tạo ít nhất 1 cơ sở trong mục &quot;Danh sách cơ sở&quot;
            trước khi thêm tài khoản con.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              <div>
                <label
                  htmlFor="sub-fullname"
                  className="mb-1.5 block text-caption-pill font-semibold text-slate-700"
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
                  placeholder="Nguyễn Văn A"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-body-sub text-slate-900 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
                />
              </div>
              <div>
                <label
                  htmlFor="sub-phone"
                  className="mb-1.5 block text-caption-pill font-semibold text-slate-700"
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
                  placeholder="09xx xxx xxx"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-body-sub text-slate-900 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
                />
              </div>
              <div>
                <label
                  htmlFor="sub-email"
                  className="mb-1.5 block text-caption-pill font-semibold text-slate-700"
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
                  placeholder="nhanvien@doanhnghiep.vn"
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-body-sub text-slate-900 disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-500 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
                />
              </div>

              {!editingId && (
                <div>
                  <label
                    htmlFor="sub-password"
                    className="mb-1.5 block text-caption-pill font-semibold text-slate-700"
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
                    placeholder="Tối thiểu 6 ký tự"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-body-sub text-slate-900 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="sub-company"
                  className="mb-1.5 block text-caption-pill font-semibold text-slate-700"
                >
                  Chọn cơ sở <span className="text-rose-600">*</span>
                </label>
                <select
                  id="sub-company"
                  required
                  value={form.companyId}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, companyId: e.target.value }))
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-body-sub text-slate-900 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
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
                  htmlFor="sub-status"
                  className="mb-1.5 block text-caption-pill font-semibold text-slate-700"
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
                  className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-body-sub text-slate-900 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
                >
                  <option value={1}>Kích hoạt</option>
                  <option value={0}>Không kích hoạt</option>
                </select>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
              <p className="mb-2.5 text-caption-pill font-bold text-slate-800">
                Phân quyền thao tác trên cơ sở
              </p>
              <div className="flex flex-wrap gap-x-6 gap-y-2.5 text-caption-pill text-slate-700">
                <label className="inline-flex items-center gap-2 text-slate-500">
                  <input
                    type="checkbox"
                    checked
                    disabled
                    className="h-4 w-4 rounded border-slate-300 text-brand-primary"
                  />
                  <span>Xem (mặc định)</span>
                </label>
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
                      className="h-4 w-4 rounded border-slate-300 text-brand-primary focus:ring-brand-primary"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting}
                className="btn-md inline-flex items-center gap-2 bg-brand-primary text-white shadow-sm transition hover:bg-brand-primary-hover disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                )}
                <span>
                  {submitting
                    ? "Đang lưu..."
                    : editingId
                      ? "Cập nhật tài khoản"
                      : "Tạo tài khoản con"}
                </span>
              </button>
            </div>
          </form>
        )}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-title-card font-bold text-slate-900">
          Danh sách tài khoản con ({items.length})
        </h2>
        <SubUsersList
          items={items}
          onEdit={startEdit}
          onDelete={setDeletingTarget}
        />
      </section>

      <ConfirmDialog
        open={Boolean(deletingTarget)}
        tone="danger"
        title="Xác nhận xóa tài khoản con"
        description={
          deletingTarget
            ? `Bạn có chắc chắn muốn xóa tài khoản "${deletingTarget.fullName}" (${deletingTarget.email})? Toàn bộ phiên đăng nhập của tài khoản này sẽ bị thu hồi ngay lập tức.`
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
