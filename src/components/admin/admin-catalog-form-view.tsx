"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ImageIcon, Save } from "lucide-react";
import {
  CATALOG_CONFIGS,
  type AdminCatalogResource,
  type CatalogFieldDef,
} from "@/features/admin-catalogs/registry";
import type {
  ActiveEmissionContext,
  CatalogOptionsMap,
} from "@/features/admin-catalogs/service";
import { ToastBanner, type ToastMessage } from "@/components/ui/toast-banner";
import { resolvePublicAssetUrl } from "@/lib/format";
import { AdminRichTextEditor } from "./admin-rich-text-editor";
import { MediaPickerModal } from "./media-picker-modal";

interface AdminCatalogFormViewProps {
  resource: AdminCatalogResource;
  mode: "create" | "edit";
  initialRow?: Record<string, unknown> | null;
  options: CatalogOptionsMap;
  activeEmission?: ActiveEmissionContext | null;
  emissionName?: string | null;
  backHref: string;
}

function resolveFields(params: {
  resource: AdminCatalogResource;
  mode: "create" | "edit";
  activeEmission?: ActiveEmissionContext | null;
}): CatalogFieldDef[] {
  const { resource, mode, activeEmission } = params;
  const config = CATALOG_CONFIGS[resource];

  if (config.parentFields) {
    return config.parentFields;
  }

  if (resource === "factors") {
    const isProcess = Boolean(activeEmission?.isProcess);
    const processSource = activeEmission?.isSteelProcess
      ? "steelProcesses"
      : "otherProcesses";
    return [
      isProcess
        ? {
            name: "process_id",
            label: "Quá trình sản xuất",
            type: "select",
            required: true,
            optionSource: processSource,
          }
        : {
            name: "fuel_id",
            label: "Loại nhiên liệu",
            type: "select",
            required: true,
            optionSource: "activeFuels",
          },
      mode === "create"
        ? {
            name: "name",
            label: "Tên hệ số",
            type: "select",
            required: true,
            optionSource: "gasNames",
          }
        : {
            name: "name",
            label: "Tên hệ số",
            type: "text",
            required: true,
            placeholder: "Nhập tên hệ số",
          },
      { name: "value", label: "Giá trị", type: "number", required: true, step: "any", placeholder: "Nhập giá trị" },
      { name: "sort", label: "Thứ tự", type: "number", required: true, placeholder: "0" },
      { name: "status", label: "Trạng thái", type: "status", required: true },
    ];
  }

  if (resource === "leakages") {
    if (activeEmission?.isXlnt) {
      return [
        {
          name: "emission_name",
          label: "Hình thức xử lý nước thải",
          type: "text",
          required: true,
          placeholder: "Nhập hình thức xử lý nước thải",
        },
        { name: "bo", label: "Hệ số BO", type: "number", required: true, step: "any", placeholder: "Hệ số BO" },
        { name: "mcf", label: "MCF", type: "number", required: true, step: "any", placeholder: "Hệ số MCF" },
        ...(mode === "edit"
          ? [{ name: "sort", label: "Thứ tự", type: "number" as const, required: true, placeholder: "0" }]
          : []),
        { name: "status", label: "Trạng thái", type: "status", required: true },
      ];
    }
    return [
      { name: "new_rate", label: "Lượng lắp đặt mới", type: "number", required: true, step: "any", placeholder: "Nhập %" },
      { name: "available_rate", label: "Lượng có trong hệ thống", type: "number", required: true, step: "any", placeholder: "Nhập %" },
      { name: "disposal_rate", label: "Lượng thải bỏ", type: "number", required: true, step: "any", placeholder: "Nhập %" },
      { name: "sort", label: "Thứ tự", type: "number", required: true, placeholder: "0" },
      { name: "status", label: "Trạng thái", type: "status", required: true },
    ];
  }

  return config.fields;
}

function buildInitialState(
  fields: CatalogFieldDef[],
  initialRow: Record<string, unknown> | null | undefined,
  emissionName?: string | null,
): Record<string, string | boolean> {
  const init: Record<string, string | boolean> = {};
  for (const field of fields) {
    if (field.name === "emission_name") {
      init[field.name] = emissionName ?? "";
      continue;
    }
    const raw = initialRow ? initialRow[field.name] : undefined;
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

export function AdminCatalogFormView({
  resource,
  mode,
  initialRow,
  options,
  activeEmission,
  emissionName,
  backHref,
}: AdminCatalogFormViewProps) {
  const router = useRouter();
  const config = CATALOG_CONFIGS[resource];
  const fields = resolveFields({ resource, mode, activeEmission });
  const [values, setValues] = useState<Record<string, string | boolean>>(() =>
    buildInitialState(fields, initialRow, emissionName),
  );
  const [saving, setSaving] = useState(false);
  const [mediaField, setMediaField] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const pageTitle =
    resource === "scopes" && initialRow?.name
      ? `Cập nhật ${String(initialRow.name)}`
      : activeEmission
        ? `${mode === "edit" ? "Cập nhật" : "Thêm"} ${config.singular} ${activeEmission.name}`
        : mode === "edit"
          ? `Cập nhật ${config.singular}`
          : `Thêm ${config.singular}`;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: Record<string, unknown> = {};
      if (mode === "edit" && initialRow) {
        if (initialRow.parent_id !== undefined) payload.parent_id = initialRow.parent_id;
        if (initialRow.slug !== undefined) payload.slug = initialRow.slug;
        if (initialRow.emission_id !== undefined) payload.emission_id = initialRow.emission_id;
        if (initialRow.gas_id !== undefined) payload.gas_id = initialRow.gas_id;
        if (initialRow.scope_type !== undefined) payload.scope_type = initialRow.scope_type;
      }
      if (activeEmission && (resource === "factors" || resource === "leakages")) {
        if (!payload.emission_id) {
          payload.emission_id = activeEmission.id;
        }
      }

      for (const field of fields) {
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

      if (resource === "green_trees" && payload.age_label !== null && payload.age_label !== undefined) {
        payload.age_label = String(payload.age_label);
      }

      const url =
        mode === "edit" && initialRow?.id
          ? `/api/admin/catalogs/${resource}/${String(initialRow.id)}`
          : `/api/admin/catalogs/${resource}`;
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
          message: json.error ?? "Lưu dữ liệu thất bại.",
        });
        return;
      }
      router.push(backHref);
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-center text-2xl font-medium text-slate-700">
        {pageTitle}
      </h1>

      <section className="rounded border border-admin-divider bg-white p-5 shadow-sm">
        <div className="mb-5 flex items-center justify-between border-b border-admin-divider pb-3">
          <h2 className="text-base font-semibold text-slate-700">
            {mode === "edit"
              ? `Thông tin ${config.singular}`
              : `Thêm mới ${config.singular}`}
          </h2>
          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-200"
          >
            <ArrowLeft className="h-4 w-4" />
            Quay lại
          </Link>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="mx-auto max-w-3xl space-y-4">
          {fields.map((field) => {
            const id = `cat-page-field-${field.name}`;
            const isReadOnly = mode === "edit" && Boolean(field.readOnlyOnEdit);

            if (field.type === "status") {
              return (
                <div key={field.name} className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
                  <label htmlFor={id} className="text-sm font-medium text-slate-700 sm:text-right">
                    {field.label}
                    {field.required && <span className="text-rose-600"> *</span>}
                  </label>
                  <div className="sm:col-span-3">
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
                </div>
              );
            }

            if (field.type === "select") {
              const opts = field.optionSource ? options[field.optionSource] ?? [] : [];
              return (
                <div key={field.name} className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
                  <label htmlFor={id} className="text-sm font-medium text-slate-700 sm:text-right">
                    {field.label}
                    {field.required && <span className="text-rose-600"> *</span>}
                  </label>
                  <div className="sm:col-span-3">
                    <select
                      id={id}
                      required={field.required}
                      value={String(values[field.name] ?? "")}
                      onChange={(e) =>
                        setValues((prev) => ({ ...prev, [field.name]: e.target.value }))
                      }
                      className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-admin-green"
                    >
                      <option value="">-- Chọn {field.label.toLowerCase()} --</option>
                      {opts.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              );
            }

            if (field.type === "richtext") {
              return (
                <div key={field.name} className="grid grid-cols-1 items-start gap-2 sm:grid-cols-4">
                  <label htmlFor={id} className="pt-2 text-sm font-medium text-slate-700 sm:text-right">
                    {field.label}
                    {field.required && <span className="text-rose-600"> *</span>}
                  </label>
                  <div className="sm:col-span-3">
                    <AdminRichTextEditor
                      value={String(values[field.name] ?? "")}
                      onChange={(html) =>
                        setValues((prev) => ({ ...prev, [field.name]: html }))
                      }
                      placeholder={field.placeholder}
                      minHeight={180}
                    />
                  </div>
                </div>
              );
            }

            if (field.type === "image") {
              const imgVal = String(values[field.name] ?? "");
              return (
                <div key={field.name} className="grid grid-cols-1 items-start gap-2 sm:grid-cols-4">
                  <label htmlFor={id} className="pt-2 text-sm font-medium text-slate-700 sm:text-right">
                    {field.label}
                  </label>
                  <div className="space-y-2 sm:col-span-3">
                    <div className="flex gap-2">
                      <input
                        id={id}
                        type="text"
                        value={imgVal}
                        placeholder={field.placeholder}
                        onChange={(e) =>
                          setValues((prev) => ({ ...prev, [field.name]: e.target.value }))
                        }
                        className="flex-1 rounded border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-admin-green"
                      />
                      <button
                        type="button"
                        onClick={() => setMediaField(field.name)}
                        className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-slate-100 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-200"
                      >
                        <ImageIcon className="h-4 w-4" />
                        Chọn ảnh
                      </button>
                    </div>
                    {imgVal && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={resolvePublicAssetUrl(imgVal)}
                        alt="Xem trước ảnh nền"
                        className="h-24 w-44 rounded border border-slate-200 object-cover"
                      />
                    )}
                  </div>
                </div>
              );
            }

            if (field.type === "textarea") {
              return (
                <div key={field.name} className="grid grid-cols-1 items-start gap-2 sm:grid-cols-4">
                  <label htmlFor={id} className="pt-2 text-sm font-medium text-slate-700 sm:text-right">
                    {field.label}
                    {field.required && <span className="text-rose-600"> *</span>}
                  </label>
                  <div className="sm:col-span-3">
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
                </div>
              );
            }

            return (
              <div key={field.name} className="grid grid-cols-1 items-center gap-2 sm:grid-cols-4">
                <label htmlFor={id} className="text-sm font-medium text-slate-700 sm:text-right">
                  {field.label}
                  {field.required && <span className="text-rose-600"> *</span>}
                </label>
                <div className="sm:col-span-3">
                  <input
                    id={id}
                    type={field.type === "number" ? "number" : "text"}
                    step={field.step ?? (field.type === "number" ? "any" : undefined)}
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
              </div>
            );
          })}

          <div className="flex items-center justify-center gap-3 border-t border-admin-divider pt-4">
            <button
              type="submit"
              disabled={saving}
              className="nz-btn-green inline-flex items-center gap-1.5 px-5 py-2 text-sm font-semibold disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              {saving ? "Đang lưu..." : mode === "edit" ? "Cập nhật" : "Thêm mới"}
            </button>
            <Link
              href={backHref}
              className="rounded border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Quay lại
            </Link>
          </div>
        </form>
      </section>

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

      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
