"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Download,
  FileSpreadsheet,
  UploadCloud,
  X,
} from "lucide-react";
import {
  SPREADSHEET_META,
  type ImportRowError,
  type SpreadsheetType,
} from "@/features/spreadsheets/types";

interface ExcelImportDialogProps {
  open: boolean;
  spreadsheetType: SpreadsheetType;
  onClose: () => void;
  onImported: (importedCount: number) => void;
}

export function ExcelImportDialog({
  open,
  spreadsheetType,
  onClose,
  onImported,
}: ExcelImportDialogProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [rowErrors, setRowErrors] = useState<ImportRowError[]>([]);

  const onCloseRef = useRef(onClose);
  const uploadingRef = useRef(uploading);
  onCloseRef.current = onClose;
  uploadingRef.current = uploading;

  useEffect(() => {
    if (!open) return;
    setSelectedFile(null);
    setErrorMessage(null);
    setRowErrors([]);
  }, [open, spreadsheetType]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !uploadingRef.current) onCloseRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!open) return null;

  const meta = SPREADSHEET_META[spreadsheetType];

  function handlePickFile(file: File | undefined) {
    if (!file) return;
    setErrorMessage(null);
    setRowErrors([]);
    if (!file.name.toLowerCase().endsWith(".xlsx")) {
      setErrorMessage("Chỉ chấp nhận tệp Excel chuẩn .xlsx.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setErrorMessage("Tệp Excel vượt quá dung lượng tối đa 5MB.");
      return;
    }
    setSelectedFile(file);
  }

  async function handleSubmit() {
    if (!selectedFile) {
      setErrorMessage("Vui lòng chọn tệp Excel (.xlsx) trước khi nhập.");
      return;
    }
    setUploading(true);
    setErrorMessage(null);
    setRowErrors([]);

    try {
      const fd = new FormData();
      fd.append("file", selectedFile);
      const res = await fetch(
        `/api/spreadsheets/import/${encodeURIComponent(spreadsheetType)}`,
        {
          method: "POST",
          body: fd,
        },
      );
      const json = (await res.json()) as {
        ok: boolean;
        importedCount?: number;
        error?: string;
        rowErrors?: ImportRowError[];
      };

      if (!res.ok || !json.ok) {
        setErrorMessage(json.error ?? "Import Excel thất bại.");
        setRowErrors(json.rowErrors ?? []);
        return;
      }

      onImported(json.importedCount ?? 1);
      onClose();
    } catch {
      setErrorMessage("Lỗi kết nối máy chủ khi nhập dữ liệu Excel.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="excel-import-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]"
      onClick={() => !uploading && onClose()}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-brand-primary">
              <FileSpreadsheet className="h-5 w-5" />
            </span>
            <div>
              <h3
                id="excel-import-title"
                className="text-base font-bold text-slate-900"
              >
                Import dữ liệu từ Excel
              </h3>
              <p className="text-xs font-medium text-brand-primary">
                {meta.label}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={uploading}
            onClick={onClose}
            aria-label="Đóng hộp thoại"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-50/70 px-4 py-3 text-xs text-slate-700">
            <span>
              Sử dụng đúng mẫu có sẵn danh sách thả xuống (sheet{" "}
              <strong>ThamChiếu</strong>) để tránh lỗi định dạng.
            </span>
            <a
              href={`/api/spreadsheets/templates/${encodeURIComponent(spreadsheetType)}`}
              className="inline-flex items-center gap-1.5 font-bold text-brand-primary hover:underline"
            >
              <Download className="h-3.5 w-3.5" />
              Tải file mẫu (.xlsx)
            </a>
          </div>

          <div
            role="button"
            tabIndex={0}
            onClick={() => !uploading && inputRef.current?.click()}
            onKeyDown={(e) => {
              if ((e.key === "Enter" || e.key === " ") && !uploading) {
                e.preventDefault();
                inputRef.current?.click();
              }
            }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (!uploading) handlePickFile(e.dataTransfer.files?.[0]);
            }}
            className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 px-4 py-7 text-center transition hover:border-brand-primary"
          >
            <input
              ref={inputRef}
              type="file"
              accept=".xlsx"
              className="hidden"
              onChange={(e) => {
                handlePickFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
            <UploadCloud className="h-8 w-8 text-brand-primary" />
            {selectedFile ? (
              <div className="mt-2 space-y-1">
                <p className="text-sm font-bold text-slate-900">
                  {selectedFile.name}
                </p>
                <p className="text-xs text-slate-500">
                  {(selectedFile.size / 1024).toFixed(1)} KB — Nhấp để đổi tệp
                  khác
                </p>
              </div>
            ) : (
              <>
                <p className="mt-2 text-sm text-slate-700">
                  <strong className="text-brand-primary">Nhấp để chọn tệp</strong>{" "}
                  hoặc kéo thả file <code>.xlsx</code> vào đây
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Tối đa 5MB và 2.000 dòng dữ liệu mỗi lần nhập
                </p>
              </>
            )}
          </div>

          {errorMessage ? (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800">
              <div className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                <p className="font-medium">{errorMessage}</p>
              </div>

              {rowErrors.length > 0 ? (
                <div className="mt-3 max-h-44 overflow-y-auto rounded-lg border border-rose-200 bg-white">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-rose-100 bg-rose-50/60 font-bold text-rose-900">
                        <th className="w-16 px-2.5 py-2">Dòng</th>
                        <th className="w-36 px-2.5 py-2">Cột</th>
                        <th className="px-2.5 py-2">Chi tiết lỗi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-rose-100 text-slate-700">
                      {rowErrors.slice(0, 50).map((err, i) => (
                        <tr key={i}>
                          <td className="px-2.5 py-1.5 font-semibold">
                            {err.rowNumber}
                          </td>
                          <td className="px-2.5 py-1.5 font-medium">
                            {err.column}
                          </td>
                          <td className="px-2.5 py-1.5">{err.message}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
          <button
            type="button"
            disabled={uploading}
            onClick={onClose}
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Hủy bỏ
          </button>
          <button
            type="button"
            disabled={uploading || !selectedFile}
            onClick={() => void handleSubmit()}
            className="nz-btn-green rounded-xl px-5 py-2 text-sm shadow-sm disabled:cursor-not-allowed disabled:opacity-50"
          >
            {uploading ? "Đang kiểm tra & tính toán..." : "Xác nhận Import"}
          </button>
        </div>
      </div>
    </div>
  );
}
