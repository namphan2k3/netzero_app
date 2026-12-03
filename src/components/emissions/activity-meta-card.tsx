"use client";

import { useRef, useState } from "react";
import { Download, FileText, Trash2, UploadCloud } from "lucide-react";
import type { CompanyWithPerms } from "./types";

interface ActivityMetaCardProps {
  companies: CompanyWithPerms[];
  companyId: string;
  startDate: string;
  endDate: string;
  documentPath: string | null;
  documentFileName: string | null;
  editRecordId?: string;
  disabled?: boolean;
  onCompanyChange: (id: string) => void;
  onStartDateChange: (val: string) => void;
  onEndDateChange: (val: string) => void;
  onDocumentUploaded: (objectPath: string | null, fileName: string | null) => void;
  onNotify: (type: "success" | "error" | "info", message: string) => void;
}

export function ActivityMetaCard({
  companies,
  companyId,
  startDate,
  endDate,
  documentPath,
  documentFileName,
  editRecordId,
  disabled = false,
  onCompanyChange,
  onStartDateChange,
  onEndDateChange,
  onDocumentUploaded,
  onNotify,
}: ActivityMetaCardProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  async function handleFile(file: File | undefined) {
    if (!file) return;
    if (!companyId) {
      onNotify("error", "Vui lòng chọn cơ sở trước khi tải tệp minh chứng.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      onNotify("error", `Tệp "${file.name}" vượt quá giới hạn 5MB.`);
      return;
    }

    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("companyId", companyId);
      const res = await fetch("/api/private-docs/upload", {
        method: "POST",
        body: fd,
      });
      const json = (await res.json()) as {
        ok: boolean;
        objectPath?: string;
        fileName?: string;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.objectPath) {
        onNotify("error", json.error ?? "Không thể tải tệp minh chứng.");
        return;
      }
      onDocumentUploaded(json.objectPath, json.fileName ?? file.name);
      onNotify("success", `Đã tải lên minh chứng "${file.name}".`);
    } catch {
      onNotify("error", "Lỗi kết nối khi tải tệp minh chứng.");
    } finally {
      setUploading(false);
    }
  }

  async function handleDownloadExisting() {
    if (!editRecordId) return;
    try {
      const res = await fetch(
        `/api/private-docs?recordId=${encodeURIComponent(editRecordId)}`,
      );
      const json = (await res.json()) as {
        ok: boolean;
        signedUrl?: string;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.signedUrl) {
        onNotify("error", json.error ?? "Không thể cấp liên kết tải minh chứng.");
        return;
      }
      window.open(json.signedUrl, "_blank", "noopener,noreferrer");
    } catch {
      onNotify("error", "Lỗi kết nối khi tải tệp minh chứng.");
    }
  }

  const displayName =
    documentFileName ??
    (documentPath ? documentPath.split("/").pop() ?? "Tài liệu đính kèm" : null);

  return (
    <div className="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="border-b border-slate-100 pb-3">
        <h2 className="text-base font-bold text-brand-primary">
          Thông tin dữ liệu hoạt động
        </h2>
      </div>

      <div className="mt-4 flex flex-1 flex-col gap-4">
        <div>
          <label className="mb-1.5 block text-sm font-semibold text-slate-700">
            Cơ sở <span className="text-rose-600">*</span>
          </label>
          <select
            value={companyId}
            disabled={disabled}
            onChange={(e) => onCompanyChange(e.target.value)}
            required
            className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20 disabled:bg-slate-100"
          >
            <option value="">Chọn cơ sở</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <span className="mb-1.5 block text-sm font-semibold text-slate-700">
            Ngày từ — Đến ngày <span className="text-rose-600">*</span>
          </span>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="date"
              aria-label="Từ ngày"
              value={startDate}
              disabled={disabled}
              onChange={(e) => onStartDateChange(e.target.value)}
              required
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20 disabled:bg-slate-100"
            />
            <input
              type="date"
              aria-label="Đến ngày"
              value={endDate}
              disabled={disabled}
              onChange={(e) => onEndDateChange(e.target.value)}
              required
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20 disabled:bg-slate-100"
            />
          </div>
        </div>

        <div className="flex flex-1 flex-col">
          <span className="mb-1.5 block text-sm font-semibold text-slate-700">
            Bằng chứng về tài liệu nếu có (Hóa đơn, đầu ra SAP, ảnh chụp màn hình, v.v.)
          </span>
          <div
            role="button"
            tabIndex={0}
            onClick={() => !disabled && !uploading && inputRef.current?.click()}
            onKeyDown={(e) => {
              if ((e.key === "Enter" || e.key === " ") && !disabled && !uploading) {
                e.preventDefault();
                inputRef.current?.click();
              }
            }}
            onDragOver={(e) => {
              e.preventDefault();
              if (!disabled) setDragOver(true);
            }}
            onDragLeave={() => setDragOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragOver(false);
              if (!disabled) void handleFile(e.dataTransfer.files?.[0]);
            }}
            className={`flex flex-1 flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-6 text-center transition ${
              dragOver
                ? "border-brand-primary bg-emerald-50/70"
                : "border-slate-300 bg-slate-50/70 hover:border-brand-primary/70"
            } ${disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}
          >
            <input
              ref={inputRef}
              type="file"
              className="hidden"
              accept=".jpeg,.jpg,.png,.webp,.xlsx,.xls,.pdf"
              onChange={(e) => {
                void handleFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />

            {displayName ? (
              <div
                className="flex w-full flex-col items-center gap-2"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-white px-3 py-2 text-sm text-slate-800 shadow-sm">
                  <FileText className="h-4 w-4 shrink-0 text-brand-primary" />
                  <span className="max-w-[200px] truncate font-medium">
                    {displayName}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {editRecordId ? (
                    <button
                      type="button"
                      onClick={() => void handleDownloadExisting()}
                      className="inline-flex items-center gap-1 rounded-lg border border-brand-primary px-2.5 py-1 text-xs font-semibold text-brand-primary hover:bg-emerald-50"
                    >
                      <Download className="h-3.5 w-3.5" />
                      Tải xuống
                    </button>
                  ) : null}
                  {!disabled ? (
                    <button
                      type="button"
                      onClick={() => onDocumentUploaded(null, null)}
                      className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Gỡ tệp
                    </button>
                  ) : null}
                </div>
              </div>
            ) : (
              <>
                <UploadCloud className="h-7 w-7 text-brand-primary" />
                <p className="mt-2 text-sm text-slate-700">
                  <strong className="text-brand-primary">
                    {uploading ? "Đang tải lên..." : "Nhấp để tải lên"}
                  </strong>{" "}
                  hoặc kéo và thả
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Định dạng: JPEG, PNG, XLSX, PDF (tối đa 5MB)
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
