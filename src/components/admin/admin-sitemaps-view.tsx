"use client";

import { useCallback, useEffect, useState } from "react";
import { ExternalLink, RefreshCw } from "lucide-react";
import { ToastBanner, type ToastMessage } from "@/components/ui/toast-banner";

interface SitemapEntryItem {
  url: string;
  label: string;
  group: "core" | "news" | "guide" | "term" | "page";
  lastModified: string;
  priority: string;
}

const GROUP_BADGE: Record<SitemapEntryItem["group"], { label: string; cls: string }> = {
  core: { label: "Trang chính", cls: "bg-emerald-100 text-emerald-800" },
  page: { label: "Trang tĩnh", cls: "bg-sky-100 text-sky-800" },
  news: { label: "Tin tức", cls: "bg-amber-100 text-amber-800" },
  guide: { label: "Hướng dẫn", cls: "bg-indigo-100 text-indigo-800" },
  term: { label: "Chính sách", cls: "bg-slate-100 text-slate-700" },
};

export function AdminSitemapsView() {
  const [entries, setEntries] = useState<SitemapEntryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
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
        entries?: SitemapEntryItem[];
        error?: string;
      };
      if (!res.ok || !json.ok) {
        notify("error", json.error ?? "Không thể tải dữ liệu Sitemap.");
        return;
      }
      setEntries(json.entries ?? []);
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleRefresh() {
    setRefreshing(true);
    try {
      const res = await fetch("/api/admin/sitemaps", { method: "POST" });
      const json = (await res.json()) as { ok: boolean; message?: string; error?: string };
      if (!res.ok || !json.ok) {
        notify("error", json.error ?? "Làm mới Sitemap thất bại.");
        return;
      }
      notify("success", json.message ?? "Đã làm mới Sitemap XML.");
      await loadData();
    } finally {
      setRefreshing(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
            Quản lý Sitemap XML
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Danh sách URL tự động lập chỉ mục cho công cụ tìm kiếm (đã khắc phục hoàn toàn lỗi HTTP 500 bản cũ).
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <a
            href="/sitemap.xml"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ExternalLink className="h-4 w-4" />
            Xem /sitemap.xml
          </a>
          <button
            type="button"
            disabled={refreshing}
            onClick={() => void handleRefresh()}
            className="nz-btn-green inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold shadow-sm disabled:opacity-60"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
            {refreshing ? "Đang làm mới..." : "Làm mới Sitemap"}
          </button>
        </div>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-3 text-xs text-slate-500">
          Tổng <strong>{entries.length}</strong> đường dẫn công khai đang xuất trong{" "}
          <code className="rounded bg-slate-100 px-1.5 py-0.5 text-emerald-700">
            /sitemap.xml
          </code>
        </div>
        {loading ? (
          <div className="h-48 animate-pulse rounded-xl bg-slate-100" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full table-auto border-collapse text-left text-xs">
              <thead>
                <tr className="bg-emerald-600 text-white">
                  <th className="w-11 rounded-tl-xl px-3 py-3 text-center font-bold">STT</th>
                  <th className="px-3 py-3 font-bold">Tiêu đề & URL</th>
                  <th className="w-28 px-3 py-3 text-center font-bold">Phân nhóm</th>
                  <th className="w-20 px-3 py-3 text-center font-bold">Priority</th>
                  <th className="w-32 rounded-tr-xl px-3 py-3 text-center font-bold">Cập nhật</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {entries.map((entry, idx) => (
                  <tr key={entry.url} className="hover:bg-emerald-50/40">
                    <td className="px-3 py-2.5 text-center text-slate-500">{idx + 1}</td>
                    <td className="px-3 py-2.5">
                      <div className="font-semibold text-slate-900">{entry.label}</div>
                      <div className="break-all font-mono text-emerald-700">{entry.url}</div>
                    </td>
                    <td className="px-3 py-2.5 text-center">
                      <span className={`inline-flex rounded-full px-2.5 py-0.5 font-semibold ${GROUP_BADGE[entry.group].cls}`}>
                        {GROUP_BADGE[entry.group].label}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-center font-semibold text-slate-700">
                      {entry.priority}
                    </td>
                    <td className="px-3 py-2.5 text-center text-slate-600">
                      {new Date(entry.lastModified).toLocaleDateString("vi-VN")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <ToastBanner toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
