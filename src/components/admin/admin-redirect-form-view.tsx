"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save } from "lucide-react";
import { ToastBanner, type ToastMessage } from "@/components/ui/toast-banner";
import type { SeoRedirectEntity } from "@/features/cms/schema";

interface AdminRedirectFormViewProps {
  mode: "create" | "edit";
  initialRedirect?: SeoRedirectEntity | null;
}

export function AdminRedirectFormView({
  mode,
  initialRedirect,
}: AdminRedirectFormViewProps) {
  const router = useRouter();
  const [sourcePath, setSourcePath] = useState(
    initialRedirect?.source_path ?? "",
  );
  const [targetPath, setTargetPath] = useState(
    initialRedirect?.target_path ?? "",
  );
  const [sort, setSort] = useState(String(initialRedirect?.sort ?? 0));
  const [status, setStatus] = useState<"0" | "1">(
    initialRedirect?.status === 0 ? "0" : "1",
  );
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        source_path: sourcePath.trim(),
        target_path: targetPath.trim(),
        sort: Number(sort) || 0,
        status: status === "0" ? 0 : 1,
      };
      const url =
        mode === "edit" && initialRedirect
          ? `/api/admin/redirects/${initialRedirect.id}`
          : "/api/admin/redirects";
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
          message: json.error ?? "Lưu chuyển hướng thất bại.",
        });
        return;
      }
      router.push("/admin/redirects");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-center text-2xl font-medium text-slate-700">
        {mode === "edit" ? "Cập nhật chuyển hướng" : "Thêm chuyển hướng"}
      </h1>

      <section className="rounded border border-admin-divider bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center justify-between border-b border-admin-divider pb-3">
          <h2 className="text-base font-semibold text-slate-700">
            {mode === "edit" ? "Thông tin chuyển hướng" : "Thêm mới chuyển hướng"}
          </h2>
          <Link
            href="/admin/redirects"
            className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-200"
          >
            <ArrowLeft className="h-4 w-4" />
            Quay lại
          </Link>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="mx-auto max-w-3xl space-y-4">
          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
            <label htmlFor="rd-src" className="text-sm font-medium text-slate-700 sm:text-right">
              Link gốc <span className="text-rose-600">*</span>
            </label>
            <div className="sm:col-span-3">
              <input
                id="rd-src"
                type="text"
                required
                value={sourcePath}
                onChange={(e) => setSourcePath(e.target.value)}
                placeholder="https://app.netzero2050.vn/duong-dan-cu hoặc /duong-dan-cu"
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
            <label htmlFor="rd-dst" className="text-sm font-medium text-slate-700 sm:text-right">
              Link chuyển hướng <span className="text-rose-600">*</span>
            </label>
            <div className="sm:col-span-3">
              <input
                id="rd-dst"
                type="text"
                required
                value={targetPath}
                onChange={(e) => setTargetPath(e.target.value)}
                placeholder="https://app.netzero2050.vn/tin-tuc hoặc /tin-tuc"
                className="w-full rounded border border-slate-300 px-3 py-2 text-sm outline-none focus:border-admin-green"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
            <label htmlFor="rd-sort" className="text-sm font-medium text-slate-700 sm:text-right">
              Sắp xếp <span className="text-rose-600">*</span>
            </label>
            <div className="sm:col-span-3">
              <input
                id="rd-sort"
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
            <label htmlFor="rd-status" className="text-sm font-medium text-slate-700 sm:text-right">
              Trạng thái hiển thị <span className="text-rose-600">*</span>
            </label>
            <div className="sm:col-span-3">
              <select
                id="rd-status"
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
              {saving ? "Đang lưu..." : mode === "edit" ? "Cập nhật" : "Thêm chuyển hướng"}
            </button>
            <Link
              href="/admin/redirects"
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
