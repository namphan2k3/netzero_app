"use client";

import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import Image from "next/image";
import { Loader2, Pencil, X } from "lucide-react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ToastBanner, type ToastMessage } from "@/components/ui/toast-banner";
import { resolvePublicAssetUrl } from "@/lib/format";
import type { CompanyWithMembership } from "@/features/companies/schema";
import { CompaniesList } from "./companies-list";

interface CompaniesManagerProps {
  initialItems: CompanyWithMembership[];
  companyQuota: number;
  isParent: boolean;
  canCreateAccounts?: boolean;
}

interface CompanyFormState {
  name: string;
  businessField: string;
  address: string;
  email: string;
  phoneNumber: string;
  fax: string;
  logoUrl: string | null;
}

const EMPTY_FORM: CompanyFormState = {
  name: "",
  businessField: "",
  address: "",
  email: "",
  phoneNumber: "",
  fax: "",
  logoUrl: null,
};

export function CompaniesManager({
  initialItems,
  companyQuota,
  isParent,
  canCreateAccounts = true,
}: CompaniesManagerProps) {
  const logoInputRef = useRef<HTMLInputElement>(null);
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

  function handleLogoChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 180_000) {
      showToast("warning", "Logo cơ sở nên nhỏ hơn 180KB.");
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        setForm((prev) => ({ ...prev, logoUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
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
      logoUrl: entry.company.logo_url ?? null,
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
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-heading-card font-black uppercase tracking-tight text-slate-900">
          DANH SÁCH CƠ SỞ
        </h1>
        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1 text-caption-min font-bold text-brand-primary">
          Đang sử dụng {usedCount} / {companyQuota} cơ sở
        </span>
      </div>

      {/* Form Card matching company.blade.php: requires check == 1 && count < quota */}
      {isParent && (editingId || (canCreateAccounts && !quotaReached)) && (
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <h2 className="text-body-std font-bold text-brand-primary">
              {editingId ? "Cập nhật thông tin cơ sở" : "Thông tin cơ sở"}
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
            {/* Centered Company Logo Upload Circle matching company.blade.php */}
            <div className="flex justify-center pb-2">
              <input
                ref={logoInputRef}
                type="file"
                accept="image/*"
                onChange={handleLogoChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => logoInputRef.current?.click()}
                aria-label="Tải logo cơ sở"
                className="relative h-20 w-20 rounded-full border border-slate-200 bg-slate-50 shadow-sm"
              >
                <Image
                  src={resolvePublicAssetUrl(form.logoUrl) || "/images/avatar.png"}
                  alt="Logo cơ sở"
                  width={80}
                  height={80}
                  unoptimized
                  className="h-20 w-20 rounded-full object-cover"
                />
                <span className="absolute bottom-0 right-0 flex h-6 w-6 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 shadow-sm">
                  <Pencil className="h-3 w-3" aria-hidden="true" />
                </span>
              </button>
            </div>

            {/* Vertically stacked full-width inputs matching company.blade.php */}
            <div>
              <label
                htmlFor="company-name"
                className="mb-1.5 block text-caption-pill font-semibold text-slate-800"
              >
                Tên cơ sở <span className="text-rose-600">*</span>
              </label>
              <input
                id="company-name"
                type="text"
                required
                value={form.name}
                onChange={(e) =>
                  setForm((f) => ({ ...f, name: e.target.value }))
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-body-sub text-slate-800 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
              />
            </div>

            <div>
              <label
                htmlFor="company-field"
                className="mb-1.5 block text-caption-pill font-semibold text-slate-800"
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
                className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-body-sub text-slate-800 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
              />
            </div>

            <div>
              <label
                htmlFor="company-address"
                className="mb-1.5 block text-caption-pill font-semibold text-slate-800"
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
                className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-body-sub text-slate-800 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
              />
            </div>

            <div>
              <label
                htmlFor="company-email"
                className="mb-1.5 block text-caption-pill font-semibold text-slate-800"
              >
                Email <span className="text-rose-600">*</span>
              </label>
              <input
                id="company-email"
                type="email"
                required
                value={form.email}
                onChange={(e) =>
                  setForm((f) => ({ ...f, email: e.target.value }))
                }
                className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-body-sub text-slate-800 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
              />
            </div>

            <div>
              <label
                htmlFor="company-phone"
                className="mb-1.5 block text-caption-pill font-semibold text-slate-800"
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
                className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-body-sub text-slate-800 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
              />
            </div>

            <div>
              <label
                htmlFor="company-tax"
                className="mb-1.5 block text-caption-pill font-semibold text-slate-800"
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
                className="w-full rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-body-sub text-slate-800 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
              />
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
      )}

      {/* Table Card matching company.blade.php */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="px-6 py-4">
          <h2 className="text-body-std font-bold text-brand-primary">
            Bảng thống kê
          </h2>
        </div>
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
            ? `Bạn có chắc chắn muốn xoá cơ sở "${deletingTarget.company.name}"?`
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
