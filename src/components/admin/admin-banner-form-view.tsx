"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ImageIcon, Save } from "lucide-react";
import { ToastBanner, type ToastMessage } from "@/components/ui/toast-banner";
import type { BannerEntity } from "@/features/cms/schema";
import { resolvePublicAssetUrl } from "@/lib/format";
import { MediaPickerModal } from "./media-picker-modal";

interface AdminBannerFormViewProps {
  mode: "create" | "edit";
  initialBanner?: BannerEntity | null;
}

export function AdminBannerFormView({
  mode,
  initialBanner,
}: AdminBannerFormViewProps) {
  const router = useRouter();
  const [name, setName] = useState(initialBanner?.name ?? "");
  const [imageUrl, setImageUrl] = useState(initialBanner?.image_url ?? "");
  const [alt, setAlt] = useState(initialBanner?.alt ?? "");
  const [meta, setMeta] = useState(initialBanner?.meta ?? "");
  const [link, setLink] = useState(initialBanner?.link ?? "");
  const [bannerType, setBannerType] = useState(
    String(initialBanner?.banner_type ?? 1),
  );
  const [sort, setSort] = useState(String(initialBanner?.sort ?? 0));
  const [status, setStatus] = useState<"0" | "1">(
    initialBanner?.status === 0 ? "0" : "1",
  );
  const [mediaOpen, setMediaOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        name: name.trim(),
        image_url: imageUrl.trim() || null,
        alt: alt.trim() || null,
        meta: meta.trim() || null,
        link: link.trim() || null,
        banner_type: Number(bannerType) || 1,
        sort: Number(sort) || 0,
        status: status === "0" ? 0 : 1,
      };
      const url =
        mode === "edit" && initialBanner
          ? `/api/admin/banners/${initialBanner.id}`
          : "/api/admin/banners";
      const res = await fetch(url, {
        method: mode === "edit" ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { ok: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setToast({
          id: String(Date.now()),
          tone: "error",
          message: json.error ?? "Lưu banner thất bại.",
        });
        return;
      }
      router.push("/admin/banners");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-center text-2xl font-medium text-slate-700">
        {mode === "edit" ? "Cập nhật banner" : "Thêm banner"}
      </h1>

      <section className="rounded border border-admin-divider bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center justify-between border-b border-admin-divider pb-3">
          <h2 className="text-base font-semibold text-slate-700">
            {mode === "edit" ? "Thông tin banner" : "Thêm banner mới"}
          </h2>
          <Link
            href="/admin/banners"
            className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-200"
          >
            <ArrowLeft className="h-4 w-4" />
            Quay lại
          </Link>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="mx-auto max-w-3xl space-y-4">
          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
            <label htmlFor="bn-name" className="text-sm font-medium text-slate-700 sm:text-right">
              Tên banner <span className="text-rose-600">*</span>
            </label>
            <div className="sm:col-span-3">
              <input
                id="bn-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 items-start gap-2 sm:grid-cols-4">
            <label htmlFor="bn-img" className="pt-2 text-sm font-medium text-slate-700 sm:text-right">
              Hình ảnh <span className="text-rose-600">*</span>
            </label>
            <div className="space-y-2 sm:col-span-3">
              <div className="flex gap-2">
                <input
                  id="bn-img"
                  type="text"
                  required
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="/images/banner_1751862532.png"
                  className="flex-1 rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
                />
                <button
                  type="button"
                  onClick={() => setMediaOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-slate-100 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200"
                >
                  <ImageIcon className="h-4 w-4" />
                  Thư viện
                </button>
              </div>
              {imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={resolvePublicAssetUrl(imageUrl)}
                  alt={alt || name}
                  className="h-24 w-44 rounded border border-slate-200 object-cover"
                />
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
            <label htmlFor="bn-alt" className="text-sm font-medium text-slate-700 sm:text-right">
              Alt ảnh <span className="text-rose-600">*</span>
            </label>
            <div className="sm:col-span-3">
              <input
                id="bn-alt"
                type="text"
                value={alt}
                onChange={(e) => setAlt(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
            <label htmlFor="bn-meta" className="text-sm font-medium text-slate-700 sm:text-right">
              Tiêu đề ảnh <span className="text-rose-600">*</span>
            </label>
            <div className="sm:col-span-3">
              <input
                id="bn-meta"
                type="text"
                value={meta}
                onChange={(e) => setMeta(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
            <label htmlFor="bn-link" className="text-sm font-medium text-slate-700 sm:text-right">
              Link
            </label>
            <div className="sm:col-span-3">
              <input
                id="bn-link"
                type="url"
                value={link}
                onChange={(e) => setLink(e.target.value)}
                placeholder="https://netzero2050.vn/"
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
            <label htmlFor="bn-type" className="text-sm font-medium text-slate-700 sm:text-right">
              Loại banner <span className="text-rose-600">*</span>
            </label>
            <div className="sm:col-span-3">
              <select
                id="bn-type"
                required
                value={bannerType}
                onChange={(e) => setBannerType(e.target.value)}
                className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-admin-green"
              >
                <option value="1">Banner chính</option>
                <option value="2">Banner dịch vụ</option>
                <option value="3">Banner khuyến mãi</option>
                <option value="4">Banner form login</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
            <label htmlFor="bn-sort" className="text-sm font-medium text-slate-700 sm:text-right">
              Sắp xếp <span className="text-rose-600">*</span>
            </label>
            <div className="sm:col-span-3">
              <input
                id="bn-sort"
                type="number"
                required
                min={0}
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
            <label htmlFor="bn-status" className="text-sm font-medium text-slate-700 sm:text-right">
              Trạng thái hiển thị <span className="text-rose-600">*</span>
            </label>
            <div className="sm:col-span-3">
              <select
                id="bn-status"
                required
                value={status}
                onChange={(e) => setStatus(e.target.value as "0" | "1")}
                className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-admin-green"
              >
                <option value="1">Hiển thị</option>
                <option value="0">Không hiển thị</option>
              </select>
            </div>
          </div>

          <div className="flex items-center justify-center gap-3 border-t border-admin-divider pt-4">
            <button
              type="submit"
              disabled={saving}
              className="nz-btn-green inline-flex items-center gap-1.5 px-5 py-2 text-sm font-semibold disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {saving ? "Đang lưu..." : mode === "edit" ? "Cập nhật" : "Thêm banner"}
            </button>
            <Link
              href="/admin/banners"
              className="rounded border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Quay lại
            </Link>
          </div>
        </form>
      </section>

      <MediaPickerModal
        open={mediaOpen}
        onClose={() => setMediaOpen(false)}
        onSelect={(url) => {
          setImageUrl(url);
          setMediaOpen(false);
        }}
      />

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
