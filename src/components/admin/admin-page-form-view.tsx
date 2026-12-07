"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save } from "lucide-react";
import { ToastBanner, type ToastMessage } from "@/components/ui/toast-banner";
import type { PageEntity } from "@/features/cms/schema";

interface AdminPageFormViewProps {
  mode: "create" | "edit";
  initialPage?: PageEntity | null;
}

function SeoBar({
  count,
  max,
  maxPx = 580,
}: {
  count: number;
  max: number;
  maxPx?: number;
}) {
  const px = Math.round(count * (maxPx / max));
  const filledSegments =
    count === 0 ? 0 : Math.min(5, Math.max(1, Math.ceil((count / max) * 5)));
  const overLimit = count > max;
  return (
    <div className="mt-1.5 space-y-1">
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span>
          {count} / {max} ( {px} px / {maxPx}px )
        </span>
      </div>
      <div className="grid grid-cols-5 gap-1">
        {[1, 2, 3, 4, 5].map((seg) => (
          <div
            key={seg}
            className={`h-1.5 rounded-sm ${
              seg <= filledSegments
                ? overLimit
                  ? "bg-rose-500"
                  : "bg-admin-green"
                : "bg-slate-200"
            }`}
          />
        ))}
      </div>
    </div>
  );
}

export function AdminPageFormView({ mode, initialPage }: AdminPageFormViewProps) {
  const router = useRouter();
  const [title, setTitle] = useState(initialPage?.title ?? "");
  const [link, setLink] = useState(
    initialPage?.link ?? (initialPage?.slug ? `/${initialPage.slug}` : ""),
  );
  const [seoTitle, setSeoTitle] = useState(initialPage?.seo_title ?? "");
  const [summary, setSummary] = useState(initialPage?.summary ?? "");
  const [status, setStatus] = useState<"0" | "1">(
    initialPage?.status === 0 ? "0" : "1",
  );
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const cleanedLink = link.trim();
      const derivedSlug = cleanedLink
        .replace(/^https?:\/\/[^/]+/i, "")
        .replace(/^\/+|\/+$/g, "");
      const payload = {
        title: title.trim(),
        link: cleanedLink || null,
        slug: initialPage?.slug || derivedSlug || undefined,
        seo_title: seoTitle.trim() || null,
        summary: summary.trim() || null,
        status: status === "0" ? 0 : 1,
      };
      const url =
        mode === "edit" && initialPage
          ? `/api/admin/pages/${initialPage.id}`
          : "/api/admin/pages";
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
          message: json.error ?? "Lưu trang thất bại.",
        });
        return;
      }
      router.push("/admin/pages");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-center text-2xl font-medium text-slate-700">
        {mode === "edit" ? "Cập nhật trang" : "Thêm trang"}
      </h1>

      <section className="rounded border border-admin-divider bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center justify-between border-b border-admin-divider pb-3">
          <h2 className="text-base font-semibold text-slate-700">
            {mode === "edit" ? "Thông tin trang" : "Thêm trang mới"}
          </h2>
          <Link
            href="/admin/pages"
            className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-200"
          >
            <ArrowLeft className="h-4 w-4" />
            Quay lại
          </Link>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="mx-auto max-w-3xl space-y-4">
          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
            <label htmlFor="pg-title" className="text-sm font-medium text-slate-700 sm:text-right">
              Tên trang <span className="text-rose-600">*</span>
            </label>
            <div className="sm:col-span-3">
              <input
                id="pg-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
            <label htmlFor="pg-link" className="text-sm font-medium text-slate-700 sm:text-right">
              Link trang trùng với link trên website <span className="text-rose-600">*</span>
            </label>
            <div className="sm:col-span-3">
              <input
                id="pg-link"
                type="text"
                required
                value={link}
                onChange={(e) => setLink(e.target.value)}
                placeholder="VD: https://app.netzero2050.vn/tin-tuc hoặc /gioi-thieu"
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 items-start gap-2 sm:grid-cols-4">
            <label htmlFor="pg-seo" className="pt-2 text-sm font-medium text-slate-700 sm:text-right">
              Tiêu đề SEO <span className="text-rose-600">*</span>
            </label>
            <div className="sm:col-span-3">
              <input
                id="pg-seo"
                type="text"
                required
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
              />
              <SeoBar count={seoTitle.length} max={60} />
            </div>
          </div>

          <div className="grid grid-cols-1 items-start gap-2 sm:grid-cols-4">
            <label htmlFor="pg-desc" className="pt-2 text-sm font-medium text-slate-700 sm:text-right">
              Meta description
            </label>
            <div className="sm:col-span-3">
              <textarea
                id="pg-desc"
                rows={3}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
              />
              <SeoBar count={summary.length} max={155} />
            </div>
          </div>

          {/* Demo Google SERP Preview matching pages/create & edit.blade.php */}
          <div className="grid grid-cols-1 items-start gap-2 sm:grid-cols-4">
            <span className="pt-2 text-sm font-medium text-slate-700 sm:text-right">
              Demo
            </span>
            <div className="rounded border border-slate-200 bg-slate-50 p-4 sm:col-span-3">
              <p className="truncate text-xs text-emerald-700">
                {link.trim() || "https://app.netzero2050.vn/"}
              </p>
              <p className="mt-0.5 text-base font-medium text-blue-700">
                {seoTitle.trim() || title.trim() || "Tiêu đề hiển thị trên Google"}
              </p>
              <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                {summary.trim() ||
                  "Đoạn mô tả Meta description sẽ hiển thị tại đây trên kết quả tìm kiếm Google."}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
            <label htmlFor="pg-status" className="text-sm font-medium text-slate-700 sm:text-right">
              Trạng thái hiển thị <span className="text-rose-600">*</span>
            </label>
            <div className="sm:col-span-3">
              <select
                id="pg-status"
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
              {saving ? "Đang lưu..." : mode === "edit" ? "Cập nhật" : "Thêm trang"}
            </button>
            <Link
              href="/admin/pages"
              className="rounded border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Quay lại
            </Link>
          </div>
        </form>
      </section>

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
