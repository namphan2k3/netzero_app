"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, Image as ImageIcon, Trash2, Upload, X } from "lucide-react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { resolvePublicAssetUrl } from "@/lib/format";

export interface MediaAssetItem {
  id: string;
  bucket: string;
  object_path: string;
  public_url: string | null;
  mime_type: string | null;
  size_bytes: number | null;
  alt: string | null;
  created_at: string;
}

interface MediaPickerModalProps {
  open: boolean;
  onClose: () => void;
  onSelect: (url: string, alt?: string) => void;
}

function formatBytes(bytes: number | null): string {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function MediaPickerModal({
  open,
  onClose,
  onSelect,
}: MediaPickerModalProps) {
  const [items, setItems] = useState<MediaAssetItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<MediaAssetItem | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const loadMedia = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/admin/media");
      const json = (await res.json()) as {
        ok: boolean;
        items?: MediaAssetItem[];
        error?: string;
      };
      if (!res.ok || !json.ok) {
        setError(json.error ?? "Không thể tải thư viện hình ảnh.");
        return;
      }
      setItems(json.items ?? []);
    } catch {
      setError("Lỗi kết nối máy chủ khi tải thư viện ảnh.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) void loadMedia();
  }, [open, loadMedia]);

  if (!open) return null;

  async function handleFileChange(file: File | null) {
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("alt", file.name.replace(/\.[^.]+$/, ""));
      const res = await fetch("/api/admin/media", { method: "POST", body: fd });
      const json = (await res.json()) as {
        ok: boolean;
        item?: MediaAssetItem;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.item) {
        setError(json.error ?? "Tải ảnh lên thất bại.");
        return;
      }
      setItems((prev) => [json.item!, ...prev]);
    } catch {
      setError("Lỗi kết nối khi tải ảnh lên.");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  async function handleConfirmDelete() {
    if (!deleting) return;
    try {
      const res = await fetch(`/api/admin/media/${deleting.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setItems((prev) => prev.filter((x) => x.id !== deleting.id));
      }
    } finally {
      setDeleting(null);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="media-picker-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
    >
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div>
            <h2
              id="media-picker-title"
              className="text-base font-bold text-slate-900"
            >
              Thư viện hình ảnh (cic-netzero-public)
            </h2>
            <p className="text-xs text-slate-500">
              Hỗ trợ JPEG, PNG, WEBP, SVG an toàn (tối đa 5MB).
            </p>
          </div>
          <button
            type="button"
            aria-label="Đóng thư viện ảnh"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50 px-5 py-3">
          <div className="flex items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/svg+xml"
              className="hidden"
              onChange={(e) => void handleFileChange(e.target.files?.[0] ?? null)}
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
              className="nz-btn-green inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold shadow-sm disabled:opacity-60"
            >
              <Upload className="h-3.5 w-3.5" />
              {uploading ? "Đang tải lên..." : "Tải ảnh mới lên"}
            </button>
          </div>
          <span className="text-xs text-slate-500">{items.length} tệp ảnh</span>
        </div>

        {error && (
          <div className="mx-5 mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-5">
          {loading ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-32 animate-pulse rounded-xl bg-slate-100" />
              ))}
            </div>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 py-12 text-center">
              <ImageIcon className="mb-2 h-8 w-8 text-slate-300" />
              <p className="text-sm font-medium text-slate-600">
                Chưa có hình ảnh nào trong thư viện.
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Bấm &ldquo;Tải ảnh mới lên&rdquo; để lưu vào Storage và chèn ngay vào bài viết/banner.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="group flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
                >
                  <div className="relative flex h-28 items-center justify-center bg-slate-100">
                    {item.public_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={resolvePublicAssetUrl(item.public_url)}
                        alt={item.alt ?? item.object_path}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <ImageIcon className="h-6 w-6 text-slate-400" />
                    )}
                  </div>
                  <div className="flex flex-1 flex-col justify-between gap-2 p-2">
                    <div className="truncate text-xs font-medium text-slate-700">
                      {item.alt || item.object_path.split("/").pop()}
                    </div>
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs text-slate-400">
                        {formatBytes(item.size_bytes)}
                      </span>
                      <div className="flex items-center gap-1">
                        {item.public_url && (
                          <button
                            type="button"
                            onClick={() => {
                              onSelect(
                                resolvePublicAssetUrl(item.public_url),
                                item.alt ?? undefined,
                              );
                              onClose();
                            }}
                            className="inline-flex items-center gap-0.5 rounded-lg bg-emerald-600 px-2 py-1 text-xs font-semibold text-white hover:bg-emerald-700"
                          >
                            <Check className="h-3 w-3" />
                            Chọn
                          </button>
                        )}
                        <button
                          type="button"
                          aria-label="Xóa ảnh"
                          onClick={() => setDeleting(item)}
                          className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-rose-50 text-rose-600 hover:bg-rose-100"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Xóa hình ảnh khỏi thư viện?"
        description="Ảnh sẽ bị gỡ khỏi Storage và không còn hiển thị nếu đang được chèn trong bài viết."
        confirmLabel="Xóa ảnh"
        tone="danger"
        onCancel={() => setDeleting(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
