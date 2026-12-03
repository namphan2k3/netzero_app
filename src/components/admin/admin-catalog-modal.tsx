"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ImageIcon, Save, X } from "lucide-react";
import type {
  CatalogOptionSource,
  CatalogResourceConfig,
} from "@/features/admin-catalogs/registry";
import { AdminRichTextEditor } from "./admin-rich-text-editor";
import { MediaPickerModal } from "./media-picker-modal";

export type ClientOptionsMap = Record<
  CatalogOptionSource,
  Array<{ value: string; label: string }>
>;

interface AdminCatalogModalProps {
  open: boolean;
  config: CatalogResourceConfig;
  options: ClientOptionsMap;
  editingRow: Record<string, unknown> | null;
  saving: boolean;
  onClose: () => void;
  onSubmit: (payload: Record<string, unknown>) => Promise<void>;
}

function buildInitialValues(
  config: CatalogResourceConfig,
  editingRow: Record<string, unknown> | null,
): Record<string, string | boolean> {
  const init: Record<string, string | boolean> = {};
  for (const field of config.fields) {
    const raw = editingRow ? editingRow[field.name] : undefined;
    if (field.type === "boolean") {
      init[field.name] = Boolean(raw);
    } else if (field.type === "status") {
      init[field.name] = raw === 0 ? "0" : "1";
    } else if (raw === null || raw === undefined) {
      init[field.name] = field.name === "sort" ? "0" : "";
    } else {
      init[field.name] = String(raw);
    }
  }
  return init;
}

export function AdminCatalogModal({
  open,
  config,
  options,
  editingRow,
  saving,
  onClose,
  onSubmit,
}: AdminCatalogModalProps) {
  const [values, setValues] = useState<Record<string, string | boolean>>({});
  const [mediaField, setMediaField] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setValues(buildInitialValues(config, editingRow));
    }
  }, [open, config, editingRow]);

  if (!open) return null;
  const isEdit = Boolean(editingRow?.id);

  async function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    const payload: Record<string, unknown> = {};
    for (const field of config.fields) {
      const val = values[field.name];
      if (field.type === "boolean") {
        payload[field.name] = Boolean(val);
      } else if (field.type === "status") {
        payload[field.name] = val === "0" ? 0 : 1;
      } else if (field.type === "number") {
        const s = String(val ?? "").trim();
        payload[field.name] = s === "" ? null : Number(s);
      } else {
        const s = String(val ?? "").trim();
        payload[field.name] = s === "" ? null : s;
      }
    }
    await onSubmit(payload);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="catalog-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h2
            id="catalog-modal-title"
            className="text-base font-bold text-slate-900"
          >
            {isEdit
              ? `Cập nhật ${config.singular}`
              : `Thêm mới ${config.singular}`}
          </h2>
          <button
            type="button"
            aria-label="Đóng hộp thoại"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={(e) => void handleFormSubmit(e)}
          className="flex flex-1 flex-col overflow-hidden"
        >
          <div className="grid flex-1 grid-cols-1 gap-4 overflow-y-auto p-5 sm:grid-cols-2">
            {config.fields.map((field) => {
              const id = `cat-field-${field.name}`;
              const fullWidth =
                field.type === "textarea" ||
                field.type === "richtext" ||
                field.type === "image" ||
                field.name === "name";

              if (field.type === "boolean") {
                return (
                  <label
                    key={field.name}
                    className="flex items-center gap-2.5 self-end rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-semibold text-slate-700"
                  >
                    <input
                      id={id}
                      type="checkbox"
                      checked={Boolean(values[field.name])}
                      onChange={(e) =>
                        setValues((prev) => ({
                          ...prev,
                          [field.name]: e.target.checked,
                        }))
                      }
                      className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
                    />
                    {field.label}
                  </label>
                );
              }

              if (field.type === "status") {
                return (
                  <div key={field.name}>
                    <label
                      htmlFor={id}
                      className="mb-1 block text-xs font-semibold text-slate-700"
                    >
                      {field.label}
                    </label>
                    <select
                      id={id}
                      value={String(values[field.name] ?? "1")}
                      onChange={(e) =>
                        setValues((prev) => ({
                          ...prev,
                          [field.name]: e.target.value,
                        }))
                      }
                      className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm outline-none focus:border-emerald-500"
                    >
                      <option value="1">Hiển thị (Hoạt động)</option>
                      <option value="0">Ẩn (Tạm ngưng)</option>
                    </select>
                  </div>
                );
              }

              if (field.type === "select" && field.optionSource) {
                const opts = options[field.optionSource] ?? [];
                return (
                  <div key={field.name} className={fullWidth ? "sm:col-span-2" : ""}>
                    <label
                      htmlFor={id}
                      className="mb-1 block text-xs font-semibold text-slate-700"
                    >
                      {field.label}
                    </label>
                    <select
                      id={id}
                      required={field.required}
                      value={String(values[field.name] ?? "")}
                      onChange={(e) =>
                        setValues((prev) => ({
                          ...prev,
                          [field.name]: e.target.value,
                        }))
                      }
                      className="h-10 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm outline-none focus:border-emerald-500"
                    >
                      <option value="">— Không chọn / Danh mục gốc —</option>
                      {opts.map((o) => (
                        <option key={o.value} value={o.value}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </div>
                );
              }

              if (field.type === "richtext") {
                return (
                  <div key={field.name} className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      {field.label}
                    </label>
                    <AdminRichTextEditor
                      value={String(values[field.name] ?? "")}
                      onChange={(html) =>
                        setValues((prev) => ({ ...prev, [field.name]: html }))
                      }
                    />
                  </div>
                );
              }

              if (field.type === "image") {
                const imgVal = String(values[field.name] ?? "");
                return (
                  <div key={field.name} className="sm:col-span-2">
                    <label htmlFor={id} className="mb-1 block text-xs font-semibold text-slate-700">
                      {field.label}
                    </label>
                    <div className="flex gap-2">
                      <input
                        id={id}
                        type="text"
                        value={imgVal}
                        onChange={(e) =>
                          setValues((prev) => ({ ...prev, [field.name]: e.target.value }))
                        }
                        placeholder="https://... hoặc chọn từ thư viện ảnh"
                        className="h-10 flex-1 rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-emerald-500"
                      />
                      <button
                        type="button"
                        onClick={() => setMediaField(field.name)}
                        className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                      >
                        <ImageIcon className="h-3.5 w-3.5" />
                        Chọn ảnh
                      </button>
                    </div>
                  </div>
                );
              }

              if (field.type === "textarea") {
                return (
                  <div key={field.name} className="sm:col-span-2">
                    <label
                      htmlFor={id}
                      className="mb-1 block text-xs font-semibold text-slate-700"
                    >
                      {field.label}
                    </label>
                    <textarea
                      id={id}
                      rows={3}
                      required={field.required}
                      value={String(values[field.name] ?? "")}
                      onChange={(e) =>
                        setValues((prev) => ({
                          ...prev,
                          [field.name]: e.target.value,
                        }))
                      }
                      placeholder={field.placeholder}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-500"
                    />
                  </div>
                );
              }

              return (
                <div key={field.name} className={fullWidth ? "sm:col-span-2" : ""}>
                  <label
                    htmlFor={id}
                    className="mb-1 block text-xs font-semibold text-slate-700"
                  >
                    {field.label}
                    {field.required && <span className="text-rose-500"> *</span>}
                  </label>
                  <input
                    id={id}
                    type={field.type === "number" ? "number" : "text"}
                    step={field.step}
                    required={field.required}
                    value={String(values[field.name] ?? "")}
                    onChange={(e) =>
                      setValues((prev) => ({
                        ...prev,
                        [field.name]: e.target.value,
                      }))
                    }
                    placeholder={field.placeholder}
                    className="h-10 w-full rounded-xl border border-slate-300 px-3 text-sm outline-none focus:border-emerald-500"
                  />
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 bg-slate-50 px-5 py-3.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              disabled={saving}
              className="nz-btn-green inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold shadow-sm disabled:opacity-60"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? "Đang lưu..." : isEdit ? "Lưu cập nhật" : "Thêm mới"}
            </button>
          </div>
        </form>
      </div>
      <MediaPickerModal
        open={Boolean(mediaField)}
        onClose={() => setMediaField(null)}
        onSelect={(url) => {
          if (mediaField) {
            setValues((prev) => ({ ...prev, [mediaField]: url }));
          }
          setMediaField(null);
        }}
      />
    </div>
  );
}
