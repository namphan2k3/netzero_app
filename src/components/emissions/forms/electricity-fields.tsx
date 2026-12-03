"use client";

import { Plus, X } from "lucide-react";
import type { WorkspaceOptions } from "../types";

export interface ElectricityFormState {
  emissionId: string;
  gwpId: string;
  rows: Array<{ annualId: string; amountUseMwh: string }>;
}

interface ElectricityFieldsProps {
  options: WorkspaceOptions;
  state: ElectricityFormState;
  editMode: boolean;
  onChange: (next: ElectricityFormState) => void;
}

export function ElectricityFields({
  options,
  state,
  editMode,
  onChange,
}: ElectricityFieldsProps) {
  return (
    <div className="space-y-4">
      <div>
        <label className="mb-1.5 block text-sm font-semibold text-slate-700">
          Nguồn phát thải
        </label>
        <select
          value={state.emissionId}
          onChange={(e) => onChange({ ...state, emissionId: e.target.value })}
          required
          className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800"
        >
          {options.emissions.map((em) => (
            <option key={em.id} value={em.id}>
              {em.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="mb-1.5 block text-sm font-semibold text-slate-700">
          Hệ số GWP <span className="text-rose-600">*</span>
        </label>
        <select
          value={state.gwpId}
          onChange={(e) => onChange({ ...state, gwpId: e.target.value })}
          required
          className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800"
        >
          <option value="">Chọn nguồn hệ số GWP</option>
          {options.gwpEditions.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-3">
        {state.rows.map((row, idx) => (
          <div
            key={idx}
            className={`grid grid-cols-1 gap-3 sm:grid-cols-2 ${
              idx > 0 ? "relative border-t border-slate-200 pt-4" : ""
            }`}
          >
            {idx > 0 && !editMode ? (
              <button
                type="button"
                aria-label="Xóa dòng điện năng"
                onClick={() =>
                  onChange({
                    ...state,
                    rows: state.rows.filter((_, i) => i !== idx),
                  })
                }
                className="absolute right-0 top-3 inline-flex h-7 w-7 items-center justify-center rounded-full border border-rose-300 text-rose-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}

            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-700">
                Hệ số phát thải năm <span className="text-rose-600">*</span>
              </label>
              <select
                value={row.annualId}
                onChange={(e) => {
                  const rows = state.rows.map((r, i) =>
                    i === idx ? { ...r, annualId: e.target.value } : r,
                  );
                  onChange({ ...state, rows });
                }}
                required
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
              >
                <option value="">Chọn năm hệ số lưới điện</option>
                {options.annuals.map((a) => (
                  <option key={a.id} value={a.id}>
                    Năm {a.year} ({a.value} tCO₂/MWh)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-700">
                Lượng sử dụng (MWh) <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={row.amountUseMwh}
                onChange={(e) => {
                  const rows = state.rows.map((r, i) =>
                    i === idx ? { ...r, amountUseMwh: e.target.value } : r,
                  );
                  onChange({ ...state, rows });
                }}
                placeholder="Nhập sản lượng (MWh)"
                required
                className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
              />
            </div>
          </div>
        ))}
      </div>

      {!editMode ? (
        <button
          type="button"
          title="Thêm dòng tiêu thụ điện"
          onClick={() =>
            onChange({
              ...state,
              rows: [
                ...state.rows,
                { annualId: options.annuals[0]?.id ?? "", amountUseMwh: "" },
              ],
            })
          }
          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-brand-primary text-brand-primary hover:bg-brand-primary hover:text-white"
        >
          <Plus className="h-4 w-4" />
        </button>
      ) : null}
    </div>
  );
}
