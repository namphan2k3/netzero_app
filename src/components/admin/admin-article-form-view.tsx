"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ImageIcon, Save } from "lucide-react";
import { ToastBanner, type ToastMessage } from "@/components/ui/toast-banner";
import type { ArticleEntity, ArticleType } from "@/features/articles/schema";
import { resolvePublicAssetUrl } from "@/lib/format";
import { AdminRichTextEditor } from "./admin-rich-text-editor";
import { MediaPickerModal } from "./media-picker-modal";

const TYPE_META: Record<ArticleType, { path: string; label: string }> = {
  news: { path: "/admin/news", label: "tin tức" },
  guide: { path: "/admin/guides", label: "bài viết hướng dẫn" },
  term: { path: "/admin/terms", label: "bài viết chính sách" },
};

function toVietnameseSlug(raw: string): string {
  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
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

interface AdminArticleFormViewProps {
  articleType: ArticleType;
  mode: "create" | "edit";
  initialArticle?: ArticleEntity | null;
}

export function AdminArticleFormView({
  articleType,
  mode,
  initialArticle,
}: AdminArticleFormViewProps) {
  const router = useRouter();
  const meta = TYPE_META[articleType];

  const [title, setTitle] = useState(initialArticle?.title ?? "");
  const [externalLink, setExternalLink] = useState(
    initialArticle?.external_link ?? "",
  );
  const [imageUrl, setImageUrl] = useState(initialArticle?.image_url ?? "");
  const [alt, setAlt] = useState(initialArticle?.alt ?? "");
  const [imageMeta, setImageMeta] = useState("");
  const [content, setContent] = useState(initialArticle?.content ?? "");
  const [seoTitle, setSeoTitle] = useState(initialArticle?.seo_title ?? "");
  const [slug, setSlug] = useState(initialArticle?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(initialArticle?.slug));
  const [summary, setSummary] = useState(
    initialArticle?.summary ?? initialArticle?.seo_description ?? "",
  );
  const [viewCount, setViewCount] = useState(
    String(initialArticle?.view_count ?? 0),
  );
  const [sort, setSort] = useState(String(initialArticle?.sort ?? 0));
  const [isFeatured, setIsFeatured] = useState<"0" | "1">(
    initialArticle?.is_featured ? "1" : "0",
  );
  const [status, setStatus] = useState<"0" | "1">(
    initialArticle?.status === 0 ? "0" : "1",
  );
  const [mediaOpen, setMediaOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        article_type: articleType,
        title: title.trim(),
        slug: slug.trim() || undefined,
        external_link: externalLink.trim() || null,
        image_url: imageUrl.trim() || null,
        alt: alt.trim() || null,
        image_meta: imageMeta.trim() || null,
        content: content || null,
        seo_title: seoTitle.trim() || null,
        summary: summary.trim() || null,
        seo_description: summary.trim() || null,
        view_count: Number(viewCount) || 0,
        sort: Number(sort) || 0,
        is_featured: articleType === "news" ? isFeatured === "1" : false,
        status: status === "0" ? 0 : 1,
      };
      const url =
        mode === "edit" && initialArticle
          ? `/api/admin/articles/${initialArticle.id}`
          : "/api/admin/articles";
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
          message: json.error ?? "Lưu bài viết thất bại.",
        });
        return;
      }
      router.push(meta.path);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-center text-2xl font-medium text-slate-700">
        {mode === "edit" ? `Cập nhật ${meta.label}` : `Thêm ${meta.label}`}
      </h1>

      <section className="rounded border border-admin-divider bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center justify-between border-b border-admin-divider pb-3">
          <h2 className="text-base font-semibold text-slate-700">
            {mode === "edit" ? "Thông tin bài viết" : "Thêm bài viết mới"}
          </h2>
          <Link
            href={meta.path}
            className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-200"
          >
            <ArrowLeft className="h-4 w-4" />
            Quay lại
          </Link>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="mx-auto max-w-4xl space-y-4">
          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
            <label htmlFor="art-title" className="text-sm font-medium text-slate-700 sm:text-right">
              Tên bài viết <span className="text-rose-600">*</span>
            </label>
            <div className="sm:col-span-3">
              <input
                id="art-title"
                type="text"
                required
                value={title}
                onChange={(e) => {
                  const next = e.target.value;
                  setTitle(next);
                  if (mode === "create" && !slugTouched) {
                    setSlug(toVietnameseSlug(next));
                  }
                }}
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
            <label htmlFor="art-link" className="text-sm font-medium text-slate-700 sm:text-right">
              Link bài viết
            </label>
            <div className="sm:col-span-3">
              <input
                id="art-link"
                type="text"
                value={externalLink}
                onChange={(e) => setExternalLink(e.target.value)}
                placeholder="https://netzero2050.vn/..."
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 items-start gap-2 sm:grid-cols-4">
            <label htmlFor="art-img" className="pt-2 text-sm font-medium text-slate-700 sm:text-right">
              Hình ảnh đại diện <span className="text-rose-600">*</span>
            </label>
            <div className="space-y-2 sm:col-span-3">
              <div className="flex gap-2">
                <input
                  id="art-img"
                  type="text"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="/images/..."
                  className="flex-1 rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
                />
                <button
                  type="button"
                  onClick={() => setMediaOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-slate-100 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200"
                >
                  <ImageIcon className="h-4 w-4" />
                  Chọn ảnh
                </button>
              </div>
              {imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={resolvePublicAssetUrl(imageUrl)}
                  alt={alt || title}
                  className="h-24 w-40 rounded border border-slate-200 object-cover"
                />
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
            <label htmlFor="art-alt" className="text-sm font-medium text-slate-700 sm:text-right">
              Alt ảnh
            </label>
            <div className="sm:col-span-3">
              <input
                id="art-alt"
                type="text"
                value={alt}
                onChange={(e) => setAlt(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
            <label htmlFor="art-meta" className="text-sm font-medium text-slate-700 sm:text-right">
              Tiêu đề ảnh
            </label>
            <div className="sm:col-span-3">
              <input
                id="art-meta"
                type="text"
                value={imageMeta}
                onChange={(e) => setImageMeta(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 items-start gap-2 sm:grid-cols-4">
            <span className="pt-2 text-sm font-medium text-slate-700 sm:text-right">
              Nội dung bài viết <span className="text-rose-600">*</span>
            </span>
            <div className="sm:col-span-3">
              <AdminRichTextEditor
                value={content}
                onChange={setContent}
                minHeight={240}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 items-start gap-2 sm:grid-cols-4">
            <label htmlFor="art-seo" className="pt-2 text-sm font-medium text-slate-700 sm:text-right">
              Tiêu đề SEO <span className="text-rose-600">*</span>
            </label>
            <div className="sm:col-span-3">
              <input
                id="art-seo"
                type="text"
                required
                value={seoTitle}
                onChange={(e) => {
                  const next = e.target.value;
                  setSeoTitle(next);
                  if (mode === "create" && !slugTouched) {
                    setSlug(toVietnameseSlug(next));
                  }
                }}
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
              />
              <SeoBar count={seoTitle.length} max={60} />
            </div>
          </div>

          <div className="grid grid-cols-1 items-start gap-2 sm:grid-cols-4">
            <label htmlFor="art-slug" className="pt-2 text-sm font-medium text-slate-700 sm:text-right">
              URL bài viết <span className="text-rose-600">*</span>
            </label>
            <div className="sm:col-span-3">
              <input
                id="art-slug"
                type="text"
                required
                value={slug}
                onChange={(e) => {
                  setSlug(e.target.value);
                  setSlugTouched(true);
                }}
                placeholder="tu-dong-hoac-nhap-duong-dan"
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
              />
              <SeoBar count={slug.length} max={75} />
            </div>
          </div>

          <div className="grid grid-cols-1 items-start gap-2 sm:grid-cols-4">
            <label htmlFor="art-summary" className="pt-2 text-sm font-medium text-slate-700 sm:text-right">
              Meta description
            </label>
            <div className="sm:col-span-3">
              <textarea
                id="art-summary"
                rows={3}
                maxLength={300}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
              />
              <SeoBar count={summary.length} max={155} />
            </div>
          </div>

          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
            <label htmlFor="art-views" className="text-sm font-medium text-slate-700 sm:text-right">
              Lượt xem <span className="text-rose-600">*</span>
            </label>
            <div className="sm:col-span-3">
              <input
                id="art-views"
                type="number"
                required
                min={0}
                value={viewCount}
                onChange={(e) => setViewCount(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
            <label htmlFor="art-sort" className="text-sm font-medium text-slate-700 sm:text-right">
              Thứ tự <span className="text-rose-600">*</span>
            </label>
            <div className="sm:col-span-3">
              <input
                id="art-sort"
                type="number"
                required
                min={0}
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
              />
            </div>
          </div>

          {/* 1:1 legacy: ONLY news has "Hiển thị trên slide" (default 0: Không hiển thị) */}
          {articleType === "news" && (
            <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
              <label htmlFor="art-slide" className="text-sm font-medium text-slate-700 sm:text-right">
                Hiển thị trên slide <span className="text-rose-600">*</span>
              </label>
              <div className="sm:col-span-3">
                <select
                  id="art-slide"
                  required
                  value={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.value as "0" | "1")}
                  className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-admin-green"
                >
                  <option value="0">Không hiển thị</option>
                  <option value="1">Hiển thị</option>
                </select>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
            <label htmlFor="art-status" className="text-sm font-medium text-slate-700 sm:text-right">
              Trạng thái hiển thị <span className="text-rose-600">*</span>
            </label>
            <div className="sm:col-span-3">
              <select
                id="art-status"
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
              {saving ? "Đang lưu..." : mode === "edit" ? "Cập nhật" : "Thêm bài viết"}
            </button>
            <Link
              href={meta.path}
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
