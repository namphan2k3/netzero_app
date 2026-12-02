"use client";

import { useState, type FormEvent } from "react";
import { Building2, Loader2, Plus, X } from "lucide-react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ToastBanner, type ToastMessage } from "@/components/ui/toast-banner";
import type { CompanyWithMembership } from "@/features/companies/schema";
import { CompaniesList } from "./companies-list";

interface CompaniesManagerProps {
  initialItems: CompanyWithMembership[];
  companyQuota: number;
  isParent: boolean;
}

interface CompanyFormState {
  name: string;
  businessField: string;
  address: string;
  email: string;
  phoneNumber: string;
  fax: string;
}

const EMPTY_FORM: CompanyFormState = {
  name: "",
  businessField: "",
  address: "",
  email: "",
  phoneNumber: "",
  fax: "",
};

export function CompaniesManager({
  initialItems,
  companyQuota,
  isParent,
}: CompaniesManagerProps) {
  const [items, setItems] = useState(initialItems);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<CompanyFormState>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [deletingTarget, setDeletingTarget] =
    useState<CompanyWithMembership | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const usedCount = items.length;
  const quotaReached = usedCount >= companyQuota;

  function showToast(tone: ToastMessage["tone"], message: string) {
    setToast({ id: String(Date.now()), tone, message });
  }

  async function reloadList() {
    const res = await fetch("/api/account/companies", { cache: "no-store" });
    if (!res.ok) return;
    const data = (await res.json()) as {
      ok?: boolean;
      items?: CompanyWithMembership[];
    };
    if (data.ok && data.items) setItems(data.items);
  }

  function startEdit(entry: CompanyWithMembership) {
    setEditingId(entry.company.id);
    setForm({
      name: entry.company.name,
      businessField: entry.company.business_field ?? "",
      address: entry.company.address ?? "",
      email: entry.company.email ?? "",
      phoneNumber: entry.company.phone_number ?? "",
      fax: entry.company.fax ?? "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function resetForm() {
    setEditingId(null);
    setForm(EMPTY_FORM);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const endpoint = editingId
        ? `/api/account/companies/${editingId}`
        : "/api/account/companies";
      const res = await fetch(endpoint, {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        showToast("error", data.error ?? "Không thể lưu thông tin cơ sở.");
        return;
      }
      await reloadList();
      resetForm();
      showToast("success", data.message ?? "Đã lưu cơ sở thành công.");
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
      const res = await fetch(
        `/api/account/companies/${deletingTarget.company.id}`,
        { method: "DELETE" },
      );
      const data = (await res.json()) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        showToast("error", data.error ?? "Không thể xóa cơ sở này.");
        return;
      }
      if (editingId === deletingTarget.company.id) resetForm();
      await reloadList();
      showToast("success", data.message ?? "Đã xóa cơ sở thành công.");
    } catch {
      showToast("error", "Không thể kết nối tới máy chủ.");
    } finally {
      setDeleting(false);
      setDeletingTarget(null);
    }
  }

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-heading-section font-black tracking-tight text-slate-900">
            Danh sách cơ sở
          </h1>
          <p className="text-body-sub text-slate-600">
            Quản lý các công ty, nhà máy và chi nhánh tham gia kiểm kê phát thải
            khí nhà kính.
          </p>
        </div>
        <div className="inline-flex items-center gap-2.5 self-start rounded-full border border-emerald-200 bg-brand-primary-light px-4 py-2 text-caption-pill font-bold text-brand-primary sm:self-auto">
          <Building2 className="h-4 w-4" aria-hidden="true" />
          <span>
            Đang sử dụng {usedCount} / {companyQuota} cơ sở
          </span>
        </div>
      </div>

      {isParent && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-title-card font-bold text-slate-900">
              {editingId ? "Cập nhật thông tin cơ sở" : "Thêm cơ sở mới"}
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

          {!editingId && quotaReached ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-caption-pill font-medium text-amber-900">
              Bạn đã đạt hạn mức tối đa ({companyQuota} cơ sở) theo gói tài
              khoản hiện tại. Vui lòng liên hệ CIC để nâng hạn mức hoặc chỉnh
              sửa cơ sở hiện có.
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label
                    htmlFor="company-name"
                    className="mb-1.5 block text-caption-pill font-semibold text-slate-700"
                  >
                    Tên cơ sở / công ty <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="company-name"
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, name: e.target.value }))
                    }
                    placeholder="Ví dụ: Nhà máy Sản xuất Miền Bắc"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-body-sub text-slate-900 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
                  />
                </div>
                <div>
                  <label
                    htmlFor="company-field"
                    className="mb-1.5 block text-caption-pill font-semibold text-slate-700"
                  >
                    Lĩnh vực hoạt động
                  </label>
                  <input
                    id="company-field"
                    type="text"
                    value={form.businessField}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, businessField: e.target.value }))
                    }
                    placeholder="Sản xuất xi măng, thép, dệt may..."
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-body-sub text-slate-900 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
                  />
                </div>
                <div>
                  <label
                    htmlFor="company-email"
                    className="mb-1.5 block text-caption-pill font-semibold text-slate-700"
                  >
                    Email cơ sở <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="company-email"
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, email: e.target.value }))
                    }
                    placeholder="coso@doanhnghiep.vn"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-body-sub text-slate-900 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
                  />
                </div>
                <div>
                  <label
                    htmlFor="company-address"
                    className="mb-1.5 block text-caption-pill font-semibold text-slate-700"
                  >
                    Địa chỉ <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="company-address"
                    type="text"
                    required
                    value={form.address}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, address: e.target.value }))
                    }
                    placeholder="Khu công nghiệp, Tỉnh/Thành phố"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-body-sub text-slate-900 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
                  />
                </div>
                <div>
                  <label
                    htmlFor="company-phone"
                    className="mb-1.5 block text-caption-pill font-semibold text-slate-700"
                  >
                    Số điện thoại
                  </label>
                  <input
                    id="company-phone"
                    type="tel"
                    value={form.phoneNumber}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, phoneNumber: e.target.value }))
                    }
                    placeholder="024 xxxx xxxx"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-body-sub text-slate-900 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
                  />
                </div>
                <div>
                  <label
                    htmlFor="company-tax"
                    className="mb-1.5 block text-caption-pill font-semibold text-slate-700"
                  >
                    Mã số thuế
                  </label>
                  <input
                    id="company-tax"
                    type="text"
                    value={form.fax}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, fax: e.target.value }))
                    }
                    placeholder="010xxxxxxx"
                    className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-body-sub text-slate-900 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
                  />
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
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  )}
                  <span>
                    {submitting
                      ? "Đang lưu..."
                      : editingId
                        ? "Lưu cập nhật cơ sở"
                        : "Thêm cơ sở"}
                  </span>
                </button>
              </div>
            </form>
          )}
        </section>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-title-card font-bold text-slate-900">
          Bảng thống kê cơ sở ({items.length})
        </h2>
        <CompaniesList
          items={items}
          onEdit={startEdit}
          onDelete={setDeletingTarget}
        />
      </section>

      <ConfirmDialog
        open={Boolean(deletingTarget)}
        tone="danger"
        title="Xác nhận xóa cơ sở"
        description={
          deletingTarget
            ? `Bạn có chắc chắn muốn xóa cơ sở "${deletingTarget.company.name}"? Thao tác này sẽ ẩn cơ sở khỏi danh sách làm việc.`
            : ""
        }
        confirmLabel="Xóa cơ sở"
        isLoading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeletingTarget(null)}
      />
      <ToastBanner toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
