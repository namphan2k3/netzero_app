"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Save, X } from "lucide-react";
import type { ArticleType } from "@/features/articles/schema";
import { AdminRichTextEditor } from "./admin-rich-text-editor";
import { MediaPickerModal } from "./media-picker-modal";

export interface AdminArticleRow {
  id: string;
  article_type: ArticleType;
  title: string;
  slug: string;
  image_url: string | null;
  alt: string | null;
  summary: string | null;
  content: string | null;
  seo_title: string | null;
  seo_description: string | null;
  external_link?: string | null;
  is_featured: boolean;
  sort: number;
  status: 0 | 1;
  created_at: string;
  updated_at: string;
}

interface AdminArticleModalProps {
  open: boolean;
  articleType: ArticleType;
  singularLabel: string;
  editing: AdminArticleRow | null;
  saving: boolean;
  onClose: () => void;
  onSubmit: (payload: Record<string, unknown>) => Promise<void>;
}

export function AdminArticleModal({
  open,
  articleType,
  singularLabel,
  editing,
  saving,
  onClose,
  onSubmit,
}: AdminArticleModalProps) {
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [imageAlt, setImageAlt] = useState("");
  const [summary, setSummary] = useState("");
  const [content, setContent] = useState("");
  const [seoTitle, setSeoTitle] = useState("");
  const [seoDescription, setSeoDescription] = useState("");
  const [externalLink, setExternalLink] = useState("");
  const [isFeatured, setIsFeatured] = useState(false);
  const [sort, setSort] = useState("0");
  const [statusVal, setStatusVal] = useState<"0" | "1">("1");
  const [coverPickerOpen, setCoverPickerOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editing) {
      setTitle(editing.title);
      setSlug(editing.slug);
      setImageUrl(editing.image_url ?? "");
      setImageAlt(editing.alt ?? "");
      setSummary(editing.summary ?? "");
      setContent(editing.content ?? "");
      setSeoTitle(editing.seo_title ?? "");
      setSeoDescription(editing.seo_description ?? "");
      setExternalLink(editing.external_link ?? "");
      setIsFeatured(editing.is_featured);
      setSort(String(editing.sort));
      setStatusVal(String(editing.status) as "0" | "1");
    } else {
      setTitle("");
      setSlug("");
      setImageUrl("");
      setImageAlt("");
      setSummary("");
      setContent("");
      setSeoTitle("");
      setSeoDescription("");
      setExternalLink("");
      setIsFeatured(articleType === "news");
      setSort("0");
      setStatusVal("1");
    }
  }, [open, editing, articleType]);

  if (!open) return null;

  async function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    await onSubmit({
      article_type: articleType,
      title,
      slug: slug.trim() || undefined,
      image_url: imageUrl.trim() || null,
      alt: imageAlt.trim() || null,
      summary: summary.trim() || null,
      content: content || null,
      seo_title: seoTitle.trim() || null,
      seo_description: seoDescription.trim() || null,
      external_link: externalLink.trim() || null,
      is_featured: isFeatured,
      sort: Number(sort) || 0,
      status: Number(statusVal) as 0 | 1,
    });
  }

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      >
        <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <h2 className="text-base font-bold text-slate-900">
              {editing
                ? `Cập nhật ${singularLabel}`
                : `Thêm mới ${singularLabel}`}
            </h2>
            <button
              type="button"
              aria-label="Đóng hộp thoại"
              onClick={onClose}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <form
            onSubmit={(e) => void handleFormSubmit(e)}
            className="flex-1 space-y-4 overflow-y-auto p-5 text-xs"
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block font-semibold text-slate-700">
                  Tiêu đề *
                </label>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">
                  Đường dẫn (Slug — tự tạo nếu để trống)
                </label>
                <input
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="tu-dong-tao-theo-tieu-de"
                  className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">
                  Ảnh bìa
                </label>
                <div className="flex gap-2">
                  <input
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="URL ảnh hoặc chọn từ thư viện..."
                    className="h-10 flex-1 rounded-xl border border-slate-300 px-3 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setCoverPickerOpen(true)}
                    className="rounded-xl bg-emerald-50 px-3 font-semibold text-emerald-700 hover:bg-emerald-100"
                  >
                    Chọn ảnh
                  </button>
                </div>
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block font-semibold text-slate-700">
                  Mô tả ảnh đại diện (Alt SEO)
                </label>
                <input
                  value={imageAlt}
                  onChange={(e) => setImageAlt(e.target.value)}
                  placeholder="Mô tả ngắn cho ảnh bìa..."
                  className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block font-semibold text-slate-700">
                  Mô tả ngắn (Summary)
                </label>
                <textarea
                  rows={2}
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block font-semibold text-slate-700">
                  Nội dung chi tiết
                </label>
                <AdminRichTextEditor value={content} onChange={setContent} />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">
                  SEO Title
                </label>
                <input
                  value={seoTitle}
                  onChange={(e) => setSeoTitle(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block font-semibold text-slate-700">
                  SEO Description
                </label>
                <input
                  value={seoDescription}
                  onChange={(e) => setSeoDescription(e.target.value)}
                  className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block font-semibold text-slate-700">
                  Liên kết ngoài (External Link — nếu trỏ thẳng sang bài viết netzero2050.vn)
                </label>
                <input
                  type="url"
                  value={externalLink}
                  onChange={(e) => setExternalLink(e.target.value)}
                  placeholder="https://netzero2050.vn/..."
                  className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm"
                />
              </div>
              <div className="flex items-center gap-4">
                <div>
                  <label className="mb-1 block font-semibold text-slate-700">
                    Thứ tự
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={sort}
                    onChange={(e) => setSort(e.target.value)}
                    className="h-10 w-24 rounded-xl border border-slate-300 px-3 text-sm"
                  />
                </div>
                <div className="flex-1">
                  <label className="mb-1 block font-semibold text-slate-700">
                    Trạng thái
                  </label>
                  <select
                    value={statusVal}
                    onChange={(e) => setStatusVal(e.target.value as "0" | "1")}
                    className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm"
                  >
                    <option value="1">Hiển thị</option>
                    <option value="0">Ẩn</option>
                  </select>
                </div>
              </div>
              <label className="flex items-center gap-2 self-end rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-emerald-600"
                />
                Hiển thị trên thanh Tin nhanh (Slide Topbar)
              </label>
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-200 pt-3">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-300 px-4 py-2 font-semibold text-slate-700"
              >
                Hủy bỏ
              </button>
              <button
                type="submit"
                disabled={saving}
                className="nz-btn-green inline-flex items-center gap-1.5 rounded-xl px-4 py-2 font-semibold"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? "Đang lưu..." : "Lưu bài viết"}
              </button>
            </div>
          </form>
        </div>
      </div>

      <MediaPickerModal
        open={coverPickerOpen}
        onClose={() => setCoverPickerOpen(false)}
        onSelect={(url) => setImageUrl(url)}
      />
    </>
  );
}
