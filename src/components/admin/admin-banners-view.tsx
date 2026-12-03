"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Image as ImageIcon, Pencil, Plus, Save, Trash2, X } from "lucide-react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ToastBanner, type ToastMessage } from "@/components/ui/toast-banner";
import { MediaPickerModal } from "./media-picker-modal";

interface BannerItem {
  id: string;
  name: string;
  link: string | null;
  image_url: string | null;
  alt: string | null;
  meta?: string | null;
  banner_type: number;
  sort: number;
  status: 0 | 1;
  updated_at: string;
}

const BANNER_TYPE_LABELS: Record<number, { label: string; cls: string }> = {
  1: { label: "Banner chính", cls: "bg-sky-100 text-sky-800" },
  2: { label: "Banner dịch vụ", cls: "bg-emerald-100 text-emerald-800" },
  3: { label: "Banner khuyến mãi", cls: "bg-amber-100 text-amber-800" },
  4: { label: "Banner form", cls: "bg-rose-100 text-rose-800" },
};

function resolveBannerPreview(raw: string | null): string | null {
  if (!raw) return null;
  const s = raw.trim();
  if (/^(?:https?:\/\/|data:image\/|\/)/i.test(s)) return s;
  if (s.includes("banner_1751862532.png")) return "/images/banner_1751862532.png";
  return null;
}

export function AdminBannersView() {
  const [items, setItems] = useState<BannerItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [editing, setEditing] = useState<BannerItem | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState<BannerItem | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const [name, setName] = useState("");
  const [link, setLink] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [alt, setAlt] = useState("");
  const [meta, setMeta] = useState("");
  const [bannerType, setBannerType] = useState("1");
  const [sort, setSort] = useState("1");
  const [statusVal, setStatusVal] = useState<"0" | "1">("1");

  const notify = useCallback(
    (tone: "success" | "error", message: string) =>
      setToast({ id: String(Date.now()), tone, message }),
    [],
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/banners");
      const json = (await res.json()) as {
        ok: boolean;
        items?: BannerItem[];
        error?: string;
      };
      if (!res.ok || !json.ok) {
        notify("error", json.error ?? "Không thể tải danh sách banner.");
        return;
      }
      setItems(json.items ?? []);
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  function openCreate() {
    setEditing(null);
    setName("");
    setLink("https://netzero2050.vn/");
    setImageUrl("");
    setAlt("");
    setMeta("");
    setBannerType("1");
    setSort(String(items.length + 1));
    setStatusVal("1");
    setModalOpen(true);
  }

  function openEdit(b: BannerItem) {
    setEditing(b);
    setName(b.name);
    setLink(b.link ?? "");
    setImageUrl(b.image_url ?? "");
    setAlt(b.alt ?? "");
    setMeta(b.meta ?? "");
    setBannerType(String(b.banner_type));
    setSort(String(b.sort));
    setStatusVal(String(b.status) as "0" | "1");
    setModalOpen(true);
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name,
        link: link.trim() || null,
        image_url: imageUrl.trim() || null,
        alt: alt.trim() || null,
        meta: meta.trim() || null,
        banner_type: Number(bannerType) || 1,
        sort: Number(sort) || 0,
        status: Number(statusVal) as 0 | 1,
      };
      const url = editing
        ? `/api/admin/banners/${editing.id}`
        : "/api/admin/banners";
      const res = await fetch(url, {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !json.ok) {
        notify("error", json.error ?? "Lưu banner thất bại.");
        return;
      }
      setModalOpen(false);
      notify("success", editing ? "Đã cập nhật banner." : "Đã thêm banner mới.");
      await loadData();
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleting) return;
    try {
      const res = await fetch(`/api/admin/banners/${deleting.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        notify("success", "Đã xóa banner.");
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
          <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
            Quản lý banner
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Cấu hình banner trang đăng nhập, trang chủ và các khối quảng bá của CIC NetZero.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="nz-btn-green inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold shadow-sm"
        >
          <Plus className="h-4 w-4" />
          Thêm banner
        </button>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        {loading ? (
          <div className="h-48 animate-pulse rounded-xl bg-slate-100" />
        ) : items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-sm text-slate-500">
            Chưa có banner nào.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full table-auto border-collapse text-left text-xs">
              <thead>
                <tr className="bg-emerald-600 text-white">
                  <th className="w-11 rounded-tl-xl px-3 py-3 text-center font-bold">STT</th>
                  <th className="min-w-[220px] px-3 py-3 font-bold">Tên banner & Liên kết</th>
                  <th className="w-36 px-3 py-3 text-center font-bold">Hình ảnh</th>
                  <th className="w-32 px-3 py-3 text-center font-bold">Loại banner</th>
                  <th className="w-16 px-2 py-3 text-center font-bold">Thứ tự</th>
                  <th className="w-28 px-3 py-3 text-center font-bold">Trạng thái</th>
                  <th className="w-36 rounded-tr-xl px-3 py-3 text-center font-bold">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {items.map((b, idx) => {
                  const preview = resolveBannerPreview(b.image_url);
                  const typeMeta =
                    BANNER_TYPE_LABELS[b.banner_type] ?? BANNER_TYPE_LABELS[1]!;
                  return (
                    <tr key={b.id} className="hover:bg-emerald-50/40">
                      <td className="px-3 py-3 text-center text-slate-500">{idx + 1}</td>
                      <td className="px-3 py-3">
                        <div className="font-bold text-slate-900">{b.name}</div>
                        {b.link && (
                          <a
                            href={b.link}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-0.5 block break-all text-emerald-700 hover:underline"
                          >
                            {b.link}
                          </a>
                        )}
                      </td>
                      <td className="px-3 py-3 text-center">
                        {preview ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={preview}
                            alt={b.alt || b.name}
                            className="mx-auto h-14 w-28 rounded-lg border border-slate-200 object-cover"
                          />
                        ) : (
                          <span className="inline-flex h-12 w-24 items-center justify-center rounded-lg bg-slate-100 text-slate-400">
                            <ImageIcon className="h-4 w-4" />
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3 text-center">
                        <span className={`inline-flex rounded-full px-2.5 py-0.5 font-semibold ${typeMeta.cls}`}>
                          {typeMeta.label}
                        </span>
                      </td>
                      <td className="px-2 py-3 text-center font-semibold text-slate-700">
                        {b.sort}
                      </td>
                      <td className="px-3 py-3 text-center">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 font-semibold ${
                            b.status === 1
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-slate-100 text-slate-500"
                          }`}
                        >
                          {b.status === 1 ? "Hiển thị" : "Ẩn"}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center justify-center gap-1.5">
                          <button type="button" onClick={() => openEdit(b)} className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-sky-700">
                            <Pencil className="h-3 w-3" />
                            Sửa
                          </button>
                          <button type="button" onClick={() => setDeleting(b)} className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700">
                            <Trash2 className="h-3 w-3" />
                            Xóa
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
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
                {editing ? "Cập nhật banner" : "Thêm banner mới"}
              </h2>
              <button type="button" onClick={() => setModalOpen(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={(e) => void handleSave(e)} className="space-y-3 p-5 text-xs">
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Tên banner *</label>
                <input required value={name} onChange={(e) => setName(e.target.value)} className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm" />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">Hình ảnh</label>
                <div className="flex gap-2">
                  <input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="URL ảnh hoặc chọn từ thư viện..." className="h-10 flex-1 rounded-xl border border-slate-300 px-3 text-sm" />
                  <button type="button" onClick={() => setPickerOpen(true)} className="rounded-xl bg-emerald-50 px-3 font-semibold text-emerald-700 hover:bg-emerald-100">
                    Thư viện
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Đường dẫn đích (Link)</label>
                  <input value={link} onChange={(e) => setLink(e.target.value)} className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Mô tả ảnh (Alt)</label>
                  <input value={alt} onChange={(e) => setAlt(e.target.value)} className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Tiêu đề ảnh (Meta)</label>
                  <input value={meta} onChange={(e) => setMeta(e.target.value)} className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm" />
                </div>
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">Loại banner</label>
                  <select value={bannerType} onChange={(e) => setBannerType(e.target.value)} className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm">
                    <option value="1">Banner chính</option>
                    <option value="2">Banner dịch vụ</option>
                    <option value="3">Banner khuyến mãi</option>
                    <option value="4">Banner form</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Thứ tự</label>
                    <input type="number" min={0} value={sort} onChange={(e) => setSort(e.target.value)} className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm" />
                  </div>
                  <div>
                    <label className="mb-1 block font-semibold text-slate-700">Trạng thái</label>
                    <select value={statusVal} onChange={(e) => setStatusVal(e.target.value as "0" | "1")} className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm">
                      <option value="1">Hiển thị</option>
                      <option value="0">Ẩn</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="flex justify-end gap-2 border-t border-slate-200 pt-3">
                <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-slate-300 px-4 py-2 font-semibold text-slate-700">Hủy bỏ</button>
                <button type="submit" disabled={saving} className="nz-btn-green inline-flex items-center gap-1.5 rounded-xl px-4 py-2 font-semibold">
                  <Save className="h-3.5 w-3.5" />
                  {saving ? "Đang lưu..." : "Lưu banner"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <MediaPickerModal open={pickerOpen} onClose={() => setPickerOpen(false)} onSelect={(url) => setImageUrl(url)} />
      <ConfirmDialog
        open={Boolean(deleting)}
        title="Xác nhận xóa banner"
        description="Banner sẽ bị xóa vĩnh viễn khỏi danh sách hiển thị."
        confirmLabel="Xóa banner"
        tone="danger"
        onCancel={() => setDeleting(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
      <ToastBanner toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
