"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, ExternalLink, Trash2, Upload } from "lucide-react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { ToastBanner, type ToastMessage } from "@/components/ui/toast-banner";

export function AdminSitemapsView() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [hasSitemap, setHasSitemap] = useState(false);
  const [sitemapUrl, setSitemapUrl] = useState("");
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = useCallback(
    (tone: "success" | "error", message: string) =>
      setToast({ id: String(Date.now()), tone, message }),
    [],
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/sitemaps");
      const json = (await res.json()) as {
        ok: boolean;
        hasSitemap?: boolean;
        sitemapUrl?: string;
        updatedAt?: string | null;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        notify("error", json.error ?? "Không thể tải thông tin sitemap.");
        return;
      }
      setHasSitemap(Boolean(json.hasSitemap));
      setSitemapUrl(json.sitemapUrl ?? "/sitemap.xml");
      setUpdatedAt(json.updatedAt ?? null);
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleUpload(e: FormEvent) {
    e.preventDefault();
    if (!selectedFile) {
      notify("error", "Vui lòng chọn tệp sitemap.xml để tải lên.");
      return;
    }
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("file", selectedFile);
      const res = await fetch("/api/admin/sitemaps", {
        method: "POST",
        body: fd,
      });
      const json = (await res.json()) as {
        ok: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        notify("error", json.error ?? "Cập nhật sitemap thất bại.");
        return;
      }
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      notify("success", json.message ?? "Cập nhật sitemap thành công!");
      await loadData();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setConfirmDelete(false);
    setSaving(true);
    try {
      const res = await fetch("/api/admin/sitemaps", { method: "DELETE" });
      const json = (await res.json()) as {
        ok: boolean;
        message?: string;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        notify("error", json.error ?? "Xóa sitemap thất bại.");
        return;
      }
      notify("success", json.message ?? "Xóa sitemap thành công!");
      await loadData();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-center text-2xl font-medium text-slate-700">
        Cập nhật sitemap
      </h1>

      <section className="rounded border border-admin-divider bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center justify-between border-b border-admin-divider pb-3">
          <h2 className="text-base font-semibold text-slate-700">Sitemap</h2>
          <div className="flex items-center gap-2">
            <a
              href="/sitemap.xml"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <ExternalLink className="h-4 w-4" />
              Xem /sitemap.xml
            </a>
            <Link
              href="/admin/banners"
              className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-200"
            >
              <ArrowLeft className="h-4 w-4" />
              Quay lại
            </Link>
          </div>
        </div>

        {loading ? (
          <div className="h-40 animate-pulse rounded bg-slate-100" />
        ) : (
          <form onSubmit={(e) => void handleUpload(e)} className="mx-auto max-w-2xl space-y-5">
            <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
              <label
                htmlFor="sitemap-fixed-path"
                className="text-sm font-medium text-slate-700 sm:text-right"
              >
                Đường dẫn file cố định <span className="text-rose-600">*</span>
              </label>
              <div className="sm:col-span-3">
                <input
                  id="sitemap-fixed-path"
                  type="text"
                  readOnly
                  value={hasSitemap ? sitemapUrl : "Chưa có sitemap"}
                  className="w-full rounded border border-slate-300 bg-slate-100 px-3 py-2 text-sm text-slate-700"
                />
                {updatedAt && (
                  <p className="mt-1 text-xs text-slate-500">
                    Cập nhật lần cuối: {new Date(updatedAt).toLocaleString("vi-VN")}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
              <label
                htmlFor="sitemap-file-input"
                className="text-sm font-medium text-slate-700 sm:text-right"
              >
                Tải lên sitemap.xml <span className="text-rose-600">*</span>
              </label>
              <div className="sm:col-span-3">
                <input
                  ref={fileInputRef}
                  id="sitemap-file-input"
                  type="file"
                  accept=".xml,application/xml,text/xml"
                  required
                  onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
                  className="block w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700"
                />
                <p className="mt-1 text-xs text-slate-500">
                  Định dạng .xml, dung lượng tối đa 2MB.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 border-t border-admin-divider pt-4">
              <button
                type="submit"
                disabled={saving}
                className="nz-btn-green inline-flex items-center gap-1.5 px-5 py-2 text-sm font-semibold disabled:opacity-60"
              >
                <Upload className="h-4 w-4" />
                {saving ? "Đang tải lên..." : "Cập nhật sitemap"}
              </button>
              <button
                type="button"
                disabled={saving || !hasSitemap}
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 rounded bg-rose-600 px-5 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4" />
                Xóa sitemap
              </button>
            </div>
          </form>
        )}
      </section>

      <ConfirmDialog
        open={confirmDelete}
        title="Xác nhận xóa sitemap"
        description="Bạn có thực sự muốn xóa file sitemap.xml đã tải lên?"
        confirmLabel="Xóa sitemap"
        tone="danger"
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => void handleDelete()}
      />

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
