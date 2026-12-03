"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Pencil, Plus, Save, Search, Trash2, X } from "lucide-react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ToastBanner, type ToastMessage } from "@/components/ui/toast-banner";

interface AdminCompanyRow {
  id: string;
  name: string;
  business_field: string | null;
  address: string | null;
  email: string | null;
  phone_number: string | null;
  fax: string | null;
  owner: { id: string; name: string; email: string } | null;
  memberCount: number;
}

interface ParentCustomerOpt {
  id: string;
  name: string;
  email: string;
}

export function AdminCompaniesView() {
  const searchParams = useSearchParams();
  const initialCustomerId = searchParams.get("customerId") ?? "";

  const [items, setItems] = useState<AdminCompanyRow[]>([]);
  const [owners, setOwners] = useState<ParentCustomerOpt[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [ownerFilter, setOwnerFilter] = useState(initialCustomerId);

  useEffect(() => {
    setOwnerFilter(initialCustomerId);
  }, [initialCustomerId]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminCompanyRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<AdminCompanyRow | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const [customerId, setCustomerId] = useState("");
  const [name, setName] = useState("");
  const [businessField, setBusinessField] = useState("");
  const [address, setAddress] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [fax, setFax] = useState("");

  const notify = useCallback(
    (tone: "success" | "error", message: string) =>
      setToast({ id: String(Date.now()), tone, message }),
    [],
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const qs = ownerFilter ? `?customerId=${encodeURIComponent(ownerFilter)}` : "";
      const res = await fetch(`/api/admin/companies${qs}`);
      const json = (await res.json()) as {
        ok: boolean;
        items?: AdminCompanyRow[];
        parentCustomers?: ParentCustomerOpt[];
        error?: string;
      };
      if (!res.ok || !json.ok) {
        notify("error", json.error ?? "Không thể tải danh sách cơ sở.");
        return;
      }
      setItems(json.items ?? []);
      setOwners(json.parentCustomers ?? []);
    } catch {
      notify("error", "Lỗi kết nối máy chủ.");
    } finally {
      setLoading(false);
    }
  }, [ownerFilter, notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.business_field ?? "").toLowerCase().includes(q) ||
        (c.owner?.name ?? "").toLowerCase().includes(q) ||
        (c.address ?? "").toLowerCase().includes(q),
    );
  }, [items, search]);

  function openCreate() {
    setEditing(null);
    setCustomerId(ownerFilter || owners[0]?.id || "");
    setName("");
    setBusinessField("");
    setAddress("");
    setEmail("");
    setPhoneNumber("");
    setFax("");
    setModalOpen(true);
  }

  function openEdit(c: AdminCompanyRow) {
    setEditing(c);
    setCustomerId(c.owner?.id ?? "");
    setName(c.name);
    setBusinessField(c.business_field ?? "");
    setAddress(c.address ?? "");
    setEmail(c.email ?? "");
    setPhoneNumber(c.phone_number ?? "");
    setFax(c.fax ?? "");
    setModalOpen(true);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...(editing ? {} : { customerId }),
        name,
        businessField: businessField || null,
        address: address || null,
        email: email || null,
        phoneNumber: phoneNumber || null,
        fax: fax || null,
      };
      const url = editing
        ? `/api/admin/companies/${editing.id}`
        : "/api/admin/companies";
      const res = await fetch(url, {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !json.ok) {
        notify("error", json.error ?? "Lưu cơ sở thất bại.");
        return;
      }
      setModalOpen(false);
      notify("success", editing ? "Đã cập nhật cơ sở." : "Đã tạo cơ sở mới.");
      await loadData();
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleting) return;
    try {
      const res = await fetch(`/api/admin/companies/${deleting.id}`, {
        method: "DELETE",
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !json.ok) {
        notify("error", json.error ?? "Xóa cơ sở thất bại.");
        return;
      }
      notify("success", "Đã xóa cơ sở.");
      await loadData();
    } finally {
      setDeleting(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link
            href="/admin/customers"
            className="mb-1 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Quay lại Quản lý khách hàng
          </Link>
          <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
            Quản lý Cơ sở / Nhà máy
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Danh mục tập trung toàn bộ công ty, nhà máy kiểm kê của các doanh nghiệp trên hệ thống.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="nz-btn-green inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold shadow-sm"
        >
          <Plus className="h-4 w-4" />
          Thêm cơ sở
        </button>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm tên cơ sở, lĩnh vực, chủ sở hữu..."
                className="h-9 w-64 rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-xs outline-none focus:border-emerald-500"
              />
            </div>
            <select
              aria-label="Lọc theo khách hàng"
              value={ownerFilter}
              onChange={(e) => setOwnerFilter(e.target.value)}
              className="h-9 max-w-[240px] rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-700 outline-none focus:border-emerald-500"
            >
              <option value="">Tất cả khách hàng</option>
              {owners.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
          </div>
          <span className="text-xs text-slate-500">
            Tổng <strong>{filtered.length}</strong> cơ sở
          </span>
        </div>

        {loading ? (
          <div className="h-48 animate-pulse rounded-xl bg-slate-100" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full table-auto border-collapse text-left text-xs">
              <thead>
                <tr className="bg-emerald-600 text-white">
                  <th className="w-12 rounded-tl-xl px-3 py-3 text-center font-bold">STT</th>
                  <th className="px-3 py-3 font-bold">Tên cơ sở / Nhà máy</th>
                  <th className="px-3 py-3 font-bold">Khách hàng sở hữu</th>
                  <th className="px-3 py-3 font-bold">Lĩnh vực & MST</th>
                  <th className="px-3 py-3 text-center font-bold">Thành viên</th>
                  <th className="w-36 rounded-tr-xl px-3 py-3 text-center font-bold">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filtered.map((c, idx) => (
                  <tr key={c.id} className="hover:bg-emerald-50/40">
                    <td className="px-3 py-2.5 text-center text-slate-500">{idx + 1}</td>
                    <td className="px-3 py-2.5">
                      <div className="font-bold text-slate-900">{c.name}</div>
                      {c.address && <div className="text-slate-500">{c.address}</div>}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="font-semibold text-slate-800">{c.owner?.name ?? "—"}</div>
                      <div className="text-slate-500">{c.owner?.email ?? ""}</div>
                    </td>
                    <td className="px-3 py-2.5">
                      <div>{c.business_field || "—"}</div>
                      {c.fax && <div className="text-slate-500">MST: {c.fax}</div>}
                    </td>
                    <td className="px-3 py-2.5 text-center font-semibold text-slate-700">
                      {c.memberCount}
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(c)}
                          className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-700"
                        >
                          <Pencil className="h-3 w-3" />
                          Sửa
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleting(c)}
                          className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                        >
                          <Trash2 className="h-3 w-3" />
                          Xóa
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {modalOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="text-base font-bold text-slate-900">
                {editing ? "Cập nhật cơ sở" : "Thêm cơ sở mới"}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={(e) => void handleSave(e)} className="space-y-3 p-5 text-xs">
              {!editing && (
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Khách hàng sở hữu *</label>
                  <select
                    required
                    value={customerId}
                    onChange={(e) => setCustomerId(e.target.value)}
                    className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm outline-none focus:border-emerald-500"
                  >
                    <option value="">— Chọn khách hàng —</option>
                    {owners.map((o) => (
                      <option key={o.id} value={o.id}>
                        {o.name} ({o.email})
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="sm:col-span-2">
                  <label className="mb-1 block font-semibold text-slate-700">Tên cơ sở / Công ty *</label>
                  <input required value={name} onChange={(e) => setName(e.target.value)} className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Lĩnh vực sản xuất</label>
                  <input value={businessField} onChange={(e) => setBusinessField(e.target.value)} className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Mã số thuế</label>
                  <input value={fax} onChange={(e) => setFax(e.target.value)} className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Email cơ sở</label>
                  <input value={email} onChange={(e) => setEmail(e.target.value)} className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Số điện thoại</label>
                  <input value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm" />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block font-semibold text-slate-700">Địa chỉ</label>
                  <input value={address} onChange={(e) => setAddress(e.target.value)} className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm" />
                </div>
              </div>
              <div className="flex justify-end gap-2 border-t border-slate-200 pt-3">
                <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-slate-300 px-4 py-2 font-semibold text-slate-700">Hủy bỏ</button>
                <button type="submit" disabled={saving} className="nz-btn-green inline-flex items-center gap-1.5 rounded-xl px-4 py-2 font-semibold">
                  <Save className="h-3.5 w-3.5" />
                  {saving ? "Đang lưu..." : "Lưu cơ sở"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Xác nhận xóa cơ sở"
        description="Hành động này sẽ gỡ cơ sở khỏi hệ thống nếu không còn dữ liệu kiểm kê ràng buộc."
        confirmLabel="Xóa cơ sở"
        tone="danger"
        onCancel={() => setDeleting(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
      <ToastBanner toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
