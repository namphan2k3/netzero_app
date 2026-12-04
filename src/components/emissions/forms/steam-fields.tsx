"use client";

import { Plus, X } from "lucide-react";
import type { WorkspaceOptions } from "../types";

export interface SteamRowState {
  fuelId: string;
  pressure: string;
  amountUseTons: string;
  enthalpy: string;
  efficiency: string;
}

export interface SteamFormState {
  emissionId: string;
  gwpId: string;
  rows: SteamRowState[];
}

interface SteamFieldsProps {
  options: WorkspaceOptions;
  state: SteamFormState;
  editMode: boolean;
  onChange: (next: SteamFormState) => void;
}

export function SteamFields({
  options,
  state,
  editMode,
  onChange,
}: SteamFieldsProps) {
  const fuels =
    (state.emissionId ? options.fuelsByEmission[state.emissionId] : undefined) ??
    Object.values(options.fuelsByEmission)[0] ??
    [];

  // 1:1 steam.blade.php: 1 shared Loại nhiên liệu (fuel_id) OUTSIDE repeatable rows
  const sharedFuelId = state.rows[0]?.fuelId ?? fuels[0]?.id ?? "";

  function handleSharedFuelChange(fuelId: string) {
    onChange({
      ...state,
      rows: state.rows.map((r) => ({ ...r, fuelId })),
    });
  }

  function updateRow(idx: number, patch: Partial<SteamRowState>) {
    onChange({
      ...state,
      rows: state.rows.map((r, i) => (i === idx ? { ...r, ...patch } : r)),
    });
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="mb-1.5 block text-sm font-semibold text-slate-700">
          Hệ số GWP
        </label>
        <select
          value={state.gwpId}
          onChange={(e) => onChange({ ...state, gwpId: e.target.value })}
          required
          className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
        >
          {options.gwpEditions.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-sm font-semibold text-slate-700">
            Nguồn phát thải
          </label>
          <select
            value={state.emissionId}
            onChange={(e) => onChange({ ...state, emissionId: e.target.value })}
            required
            className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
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
            Loại nhiên liệu
          </label>
          <select
            value={sharedFuelId}
            onChange={(e) => handleSharedFuelChange(e.target.value)}
            required
            className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
          >
            <option value="">Chọn nhiên liệu</option>
            {fuels.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {state.rows.map((row, idx) => (
        <div
          key={idx}
          className={`space-y-3 ${
            idx > 0 ? "relative border-t border-slate-200 pt-4" : ""
          }`}
        >
          {idx > 0 && !editMode ? (
            <button
              type="button"
              aria-label="Xóa dòng hơi"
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

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-700">
                Áp suất p
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={row.pressure}
                onChange={(e) => updateRow(idx, { pressure: e.target.value })}
                placeholder="Nhập áp suất"
                className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-700">
                Lượng sử dụng (áp suất p) (tấn)
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={row.amountUseTons}
                onChange={(e) =>
                  updateRow(idx, { amountUseTons: e.target.value })
                }
                required
                placeholder="Nhập giá trị"
                className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-700">
                Enthalpy hơi (kJ/kg)
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={row.enthalpy}
                onChange={(e) => updateRow(idx, { enthalpy: e.target.value })}
                required
                placeholder="Nhập giá trị"
                className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-700">
                Hiệu suất nồi hơi (%) η/lò
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={row.efficiency}
                onChange={(e) => updateRow(idx, { efficiency: e.target.value })}
                required
                placeholder="Nhập giá trị"
                className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
              />
            </div>
          </div>
        </div>
      ))}

      {!editMode ? (
        <button
          type="button"
          title="Thêm dòng năng lượng hơi"
          onClick={() =>
            onChange({
              ...state,
              rows: [
                ...state.rows,
                {
                  fuelId: sharedFuelId,
                  pressure: "",
                  amountUseTons: "",
                  enthalpy: "",
                  efficiency: "",
                },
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
