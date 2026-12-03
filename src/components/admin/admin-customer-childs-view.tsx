"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Pencil, Plus, Save, Search, Trash2, X } from "lucide-react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ToastBanner, type ToastMessage } from "@/components/ui/toast-banner";

interface PermItem {
  companyId: string;
  companyName: string;
  canView: boolean;
  canAdd: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canExport: boolean;
}

interface SubUserRow {
  id: string;
  parent_customer_id: string | null;
  parentName: string;
  full_name: string | null;
  email: string;
  phone_number: string | null;
  address: string | null;
  status: number;
  memberships: PermItem[];
}

interface ParentOption {
  id: string;
  name: string;
  email: string;
  companies: Array<{ id: string; name: string }>;
}

export function AdminCustomerChildsView() {
  const searchParams = useSearchParams();
  const initialParent = searchParams.get("parentId") ?? "";

  const [items, setItems] = useState<SubUserRow[]>([]);
  const [parents, setParents] = useState<ParentOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [parentFilter, setParentFilter] = useState(initialParent);

  useEffect(() => {
    setParentFilter(initialParent);
  }, [initialParent]);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SubUserRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<SubUserRow | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const [parentCustomerId, setParentCustomerId] = useState("");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [address, setAddress] = useState("");
  const [statusVal, setStatusVal] = useState<"0" | "1">("1");
  const [permRows, setPermRows] = useState<PermItem[]>([]);

  const notify = useCallback(
    (tone: "success" | "error", message: string) =>
      setToast({ id: String(Date.now()), tone, message }),
    [],
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const qs = parentFilter ? `?parentId=${encodeURIComponent(parentFilter)}` : "";
      const res = await fetch(`/api/admin/customer-childs${qs}`);
      const json = (await res.json()) as {
        ok: boolean;
        items?: SubUserRow[];
        parentOptions?: ParentOption[];
        error?: string;
      };
      if (!res.ok || !json.ok) {
        notify("error", json.error ?? "Không thể tải danh sách tài khoản con.");
        return;
      }
      setItems(json.items ?? []);
      setParents(json.parentOptions ?? []);
    } finally {
      setLoading(false);
    }
  }, [parentFilter, notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (s) =>
        (s.full_name ?? "").toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.parentName.toLowerCase().includes(q),
    );
  }, [items, search]);

  function buildPermsForParent(pid: string, existing: PermItem[] = []): PermItem[] {
    const parent = parents.find((p) => p.id === pid);
    if (!parent) return existing;
    const byId = new Map(existing.map((m) => [m.companyId, m]));
    return parent.companies.map((c) => {
      const prev = byId.get(c.id);
      return (
        prev ?? {
          companyId: c.id,
          companyName: c.name,
          canView: true,
          canAdd: true,
          canEdit: true,
          canDelete: false,
          canExport: true,
        }
      );
    });
  }

  function openCreate() {
    const pid = parentFilter || parents[0]?.id || "";
    setEditing(null); setParentCustomerId(pid); setFullName(""); setEmail("");
    setPassword(""); setPhoneNumber(""); setAddress(""); setStatusVal("1");
    setPermRows(buildPermsForParent(pid)); setModalOpen(true);
  }

  function openEdit(row: SubUserRow) {
    const pid = row.parent_customer_id ?? "";
    setEditing(row); setParentCustomerId(pid); setFullName(row.full_name ?? "");
    setEmail(row.email); setPassword(""); setPhoneNumber(row.phone_number ?? "");
    setAddress(row.address ?? ""); setStatusVal(row.status === 1 ? "1" : "0");
    setPermRows(buildPermsForParent(pid, row.memberships)); setModalOpen(true);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...(editing ? {} : { parentCustomerId, email }),
        fullName, phoneNumber: phoneNumber || null, address: address || null,
        ...(password.trim() ? { password: password.trim() } : {}),
        status: Number(statusVal) as 0 | 1,
        permissions: permRows.map(({ companyId, canView, canAdd, canEdit, canDelete, canExport }) => ({
          companyId, canView, canAdd, canEdit, canDelete, canExport,
        })),
      };
      const url = editing
        ? `/api/admin/customer-childs/${editing.id}`
        : "/api/admin/customer-childs";
      const res = await fetch(url, {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !json.ok) {
        notify("error", json.error ?? "Lưu tài khoản con thất bại.");
        return;
      }
      setModalOpen(false);
      notify(
        "success",
        editing ? "Đã cập nhật tài khoản con & phân quyền." : "Đã tạo tài khoản con mới.",
      );
      await loadData();
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleting) return;
    try {
      const res = await fetch(`/api/admin/customer-childs/${deleting.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        notify("success", "Đã xóa tài khoản con.");
        await loadData();
      }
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
            Quản lý Tài khoản con & Ma trận 5 Quyền
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Cấu hình tài khoản nhân sự của từng doanh nghiệp cùng 5 quyền chi tiết (Xem / Thêm / Sửa / Xóa / Export).
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="nz-btn-green inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold shadow-sm"
        >
          <Plus className="h-4 w-4" />
          Thêm tài khoản con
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
                placeholder="Tìm tên, email tài khoản con..."
                className="h-9 w-64 rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-xs outline-none focus:border-emerald-500"
              />
            </div>
            <select
              aria-label="Lọc theo khách hàng chính"
              value={parentFilter}
              onChange={(e) => setParentFilter(e.target.value)}
              className="h-9 max-w-[240px] rounded-xl border border-slate-300 bg-white px-3 text-xs text-slate-700"
            >
              <option value="">Tất cả khách hàng chính</option>
              {parents.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <span className="text-xs text-slate-500">
            Tổng <strong>{filtered.length}</strong> tài khoản con
          </span>
        </div>

        {loading ? (
          <div className="h-48 animate-pulse rounded-xl bg-slate-100" />
        ) : filtered.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-sm text-slate-500">
            Chưa có tài khoản con nào phù hợp bộ lọc.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full table-auto border-collapse text-left text-xs">
              <thead>
                <tr className="bg-emerald-600 text-white">
                  <th className="w-12 rounded-tl-xl px-3 py-3 text-center font-bold">STT</th>
                  <th className="px-3 py-3 font-bold">Tài khoản con</th>
                  <th className="px-3 py-3 font-bold">Thuộc khách hàng</th>
                  <th className="px-3 py-3 font-bold">Phân quyền theo cơ sở</th>
                  <th className="w-24 px-3 py-3 text-center font-bold">Trạng thái</th>
                  <th className="w-36 rounded-tr-xl px-3 py-3 text-center font-bold">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filtered.map((s, idx) => (
                  <tr key={s.id} className="align-top hover:bg-emerald-50/40">
                    <td className="px-3 py-2.5 text-center text-slate-500">{idx + 1}</td>
                    <td className="px-3 py-2.5">
                      <div className="font-bold text-slate-900">{s.full_name || "—"}</div>
                      <div className="text-slate-600">{s.email}</div>
                    </td>
                    <td className="px-3 py-2.5 font-medium text-slate-700">{s.parentName}</td>
                    <td className="px-3 py-2.5">
                      {s.memberships.length === 0 ? (
                        <span className="text-slate-400">Chưa gán cơ sở</span>
                      ) : (
                        <div className="space-y-1">
                          {s.memberships.map((m) => (
                            <div key={m.companyId} className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1">
                              <span className="font-semibold text-slate-800">{m.companyName}: </span>
                              <span className="text-slate-600">
                                {[
                                  m.canView && "Xem",
                                  m.canAdd && "Thêm",
                                  m.canEdit && "Sửa",
                                  m.canDelete && "Xóa",
                                  m.canExport && "Export",
                                ]
                                  .filter(Boolean)
                                  .join(", ") || "Không có quyền"}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 font-semibold ${
                          s.status === 1
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {s.status === 1 ? "Hoạt động" : "Tạm khóa"}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(s)}
                          className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-700"
                        >
                          <Pencil className="h-3 w-3" />
                          Sửa
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleting(s)}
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
          <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="text-base font-bold text-slate-900">
                {editing ? "Cập nhật tài khoản con & phân quyền" : "Thêm tài khoản con"}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={(e) => void handleSave(e)} className="flex-1 space-y-4 overflow-y-auto p-5 text-xs">
              {!editing && (
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Thuộc khách hàng chính *</label>
                  <select
                    required
                    value={parentCustomerId}
                    onChange={(e) => {
                      setParentCustomerId(e.target.value);
                      setPermRows(buildPermsForParent(e.target.value));
                    }}
                    className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm"
                  >
                    <option value="">— Chọn khách hàng —</option>
                    {parents.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.email})
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Họ tên *</label>
                  <input required value={fullName} onChange={(e) => setFullName(e.target.value)} className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Email *</label>
                  <input required type="email" disabled={Boolean(editing)} value={email} onChange={(e) => setEmail(e.target.value)} className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm disabled:bg-slate-100" />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Số điện thoại</label>
                  <input value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Trạng thái</label>
                  <select value={statusVal} onChange={(e) => setStatusVal(e.target.value as "0" | "1")} className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm">
                    <option value="1">Hoạt động</option>
                    <option value="0">Tạm khóa</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    {editing ? "Đổi mật khẩu (tùy chọn)" : "Mật khẩu *"}
                  </label>
                  <input type="password" required={!editing} minLength={6} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Tối thiểu 6 ký tự" className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Địa chỉ</label>
                  <input value={address} onChange={(e) => setAddress(e.target.value)} className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm" />
                </div>
              </div>

              {permRows.length > 0 && (
                <div className="space-y-2">
                  <div className="font-bold text-slate-800">Ma trận 5 quyền theo từng cơ sở</div>
                  <div className="space-y-2">
                    {permRows.map((row, idx) => (
                      <div key={row.companyId} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                        <div className="mb-2 font-semibold text-slate-900">{row.companyName}</div>
                        <div className="flex flex-wrap gap-4">
                          {(
                            [
                              ["canView", "Xem"],
                              ["canAdd", "Thêm"],
                              ["canEdit", "Sửa"],
                              ["canDelete", "Xóa"],
                              ["canExport", "Export"],
                            ] as const
                          ).map(([key, label]) => (
                            <label key={key} className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                              <input
                                type="checkbox"
                                checked={row[key]}
                                onChange={(e) =>
                                  setPermRows((prev) =>
                                    prev.map((item, i) =>
                                      i === idx ? { ...item, [key]: e.target.checked } : item,
                                    ),
                                  )
                                }
                                className="h-4 w-4 rounded border-slate-300 text-emerald-600"
                              />
                              {label}
                            </label>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2 border-t border-slate-200 pt-3">
                <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-slate-300 px-4 py-2 font-semibold text-slate-700">Hủy bỏ</button>
                <button type="submit" disabled={saving} className="nz-btn-green inline-flex items-center gap-1.5 rounded-xl px-4 py-2 font-semibold">
                  <Save className="h-3.5 w-3.5" />
                  {saving ? "Đang lưu..." : "Lưu tài khoản"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Xác nhận xóa tài khoản con"
        description="Tài khoản con sẽ bị khóa và thu hồi quyền truy cập."
        confirmLabel="Xóa tài khoản"
        tone="danger"
        onCancel={() => setDeleting(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
      <ToastBanner toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
