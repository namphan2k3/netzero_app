"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Save, X } from "lucide-react";
import type {
  CatalogFieldDef,
  CatalogOptionSource,
  CatalogResourceConfig,
} from "@/features/admin-catalogs/registry";

export type ClientOptionsMap = Record<
  CatalogOptionSource,
  Array<{ value: string; label: string }>
>;

interface AdminCatalogModalProps {
  open: boolean;
  config: CatalogResourceConfig;
  fields?: CatalogFieldDef[];
  modalTitle?: string;
  readOnlyFields?: string[];
  hiddenFields?: Record<string, unknown>;
  options: ClientOptionsMap;
  editingRow: Record<string, unknown> | null;
  saving: boolean;
  onClose: () => void;
  onSubmit: (payload: Record<string, unknown>) => Promise<void>;
}

function buildInitialValues(
  fields: CatalogFieldDef[],
  editingRow: Record<string, unknown> | null,
): Record<string, string | boolean> {
  const init: Record<string, string | boolean> = {};
  for (const field of fields) {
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
  fields,
  modalTitle,
  readOnlyFields = [],
  hiddenFields,
  options,
  editingRow,
  saving,
  onClose,
  onSubmit,
}: AdminCatalogModalProps) {
  const activeFields = fields ?? config.fields;
  const [values, setValues] = useState<Record<string, string | boolean>>({});

  useEffect(() => {
    if (open) {
      setValues(buildInitialValues(activeFields, editingRow));
    }
  }, [open, activeFields, editingRow]);

  if (!open) return null;
  const isEdit = Boolean(editingRow?.id);
  const titleText =
    modalTitle ??
    (isEdit ? `Cập nhật ${config.singular}` : `Thêm mới ${config.singular}`);

  async function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    const payload: Record<string, unknown> = { ...(hiddenFields ?? {}) };
    if (isEdit && editingRow) {
      if (editingRow.parent_id !== undefined && payload.parent_id === undefined) {
        payload.parent_id = editingRow.parent_id;
      }
      if (editingRow.slug !== undefined) payload.slug = editingRow.slug;
      if (editingRow.is_default !== undefined) payload.is_default = editingRow.is_default;
    }
    for (const field of activeFields) {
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
      <div className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-lg bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <h2 id="catalog-modal-title" className="text-base font-bold text-slate-800">
            {titleText}
          </h2>
          <button
            type="button"
            aria-label="Đóng hộp thoại"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={(e) => void handleFormSubmit(e)}
          className="flex flex-1 flex-col overflow-hidden"
        >
          <div className="flex-1 space-y-3.5 overflow-y-auto p-5">
            {activeFields.map((field) => {
              const id = `cat-field-${field.name}`;
              const isReadOnly =
                readOnlyFields.includes(field.name) ||
                (isEdit && Boolean(field.readOnlyOnEdit));

              if (field.type === "status") {
                return (
                  <div key={field.name}>
                    <label htmlFor={id} className="mb-1 block text-sm font-medium text-slate-700">
                      {field.label}
                      {field.required && <span className="text-rose-600"> *</span>}
                    </label>
                    <select
                      id={id}
                      required={field.required}
                      value={String(values[field.name] ?? "1")}
                      onChange={(e) =>
                        setValues((prev) => ({ ...prev, [field.name]: e.target.value }))
                      }
                      className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-admin-green"
                    >
                      <option value="1">Hiển thị</option>
                      <option value="0">Không hiển thị</option>
                    </select>
                  </div>
                );
              }

              if (field.type === "select") {
                const opts = field.optionSource ? options[field.optionSource] ?? [] : [];
                return (
                  <div key={field.name}>
                    <label htmlFor={id} className="mb-1 block text-sm font-medium text-slate-700">
                      {field.label}
                      {field.required && <span className="text-rose-600"> *</span>}
                    </label>
                    <select
                      id={id}
                      required={field.required}
                      value={String(values[field.name] ?? "")}
                      onChange={(e) =>
                        setValues((prev) => ({ ...prev, [field.name]: e.target.value }))
                      }
                      className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-admin-green"
                    >
                      {!field.required && (
                        <option value="">— Không chọn —</option>
                      )}
                      {opts.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                );
              }

              if (field.type === "textarea") {
                return (
                  <div key={field.name}>
                    <label htmlFor={id} className="mb-1 block text-sm font-medium text-slate-700">
                      {field.label}
                      {field.required && <span className="text-rose-600"> *</span>}
                    </label>
                    <textarea
                      id={id}
                      rows={3}
                      required={field.required}
                      placeholder={field.placeholder}
                      value={String(values[field.name] ?? "")}
                      onChange={(e) =>
                        setValues((prev) => ({ ...prev, [field.name]: e.target.value }))
                      }
                      className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-admin-green"
                    />
                  </div>
                );
              }

              return (
                <div key={field.name}>
                  <label htmlFor={id} className="mb-1 block text-sm font-medium text-slate-700">
                    {field.label}
                    {field.required && <span className="text-rose-600"> *</span>}
                  </label>
                  <input
                    id={id}
                    type={field.type === "number" ? "number" : "text"}
                    step={field.step ?? (field.type === "number" ? "any" : undefined)}
                    min={field.name === "sort" ? 0 : undefined}
                    required={field.required}
                    readOnly={isReadOnly}
                    placeholder={field.placeholder}
                    value={String(values[field.name] ?? "")}
                    onChange={(e) =>
                      setValues((prev) => ({ ...prev, [field.name]: e.target.value }))
                    }
                    className={`w-full rounded border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-admin-green ${
                      isReadOnly ? "cursor-not-allowed bg-slate-100 text-slate-500" : "bg-white"
                    }`}
                  />
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
            <button
              type="button"
              onClick={onClose}
              className="rounded border border-slate-300 bg-white px-4 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Đóng
            </button>
            <button
              type="submit"
              disabled={saving}
              className="nz-btn-green inline-flex items-center gap-1.5 px-4 py-1.5 text-sm font-semibold disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {saving ? "Đang lưu..." : isEdit ? "Cập nhật" : "Thêm mới"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
