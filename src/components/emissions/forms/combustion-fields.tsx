"use client";

import { Plus, X } from "lucide-react";
import type { WorkspaceOptions } from "../types";

export interface CombustionRowState {
  fuelId: string;
  unit: string;
  amountUse: string;
  useDefault: boolean;
  customHeatingValue: string;
  unitValue: string;
}

export interface CombustionFormState {
  emissionId: string;
  gwpId: string;
  rows: CombustionRowState[];
}

interface CombustionFieldsProps {
  options: WorkspaceOptions;
  state: CombustionFormState;
  editMode: boolean;
  onChange: (next: CombustionFormState) => void;
}

const UNITS = [
  { value: "Nghìn tấn", label: "1000 tấn" },
  { value: "Triệu lít", label: "1 triệu lít" },
];

const HEAT_UNITS = ["Kcal / kg", "TJ / 1000 tấn", "TJ / 1 triệu lít"];

export function createEmptyCombustionRow(defaultFuelId = ""): CombustionRowState {
  return {
    fuelId: defaultFuelId,
    unit: "Nghìn tấn",
    amountUse: "",
    useDefault: false,
    customHeatingValue: "",
    unitValue: "TJ / 1000 tấn",
  };
}

export function CombustionFields({
  options,
  state,
  editMode,
  onChange,
}: CombustionFieldsProps) {
  const fuels =
    (state.emissionId ? options.fuelsByEmission[state.emissionId] : undefined) ??
    [];

  function updateRow(idx: number, patch: Partial<CombustionRowState>) {
    const nextRows = state.rows.map((r, i) =>
      i === idx ? { ...r, ...patch } : r,
    );
    onChange({ ...state, rows: nextRows });
  }

  function handleEmissionChange(emissionId: string) {
    const nextFuels = options.fuelsByEmission[emissionId] ?? [];
    const firstFuel = nextFuels[0]?.id ?? "";
    onChange({
      ...state,
      emissionId,
      rows: state.rows.map((r) => ({
        ...r,
        fuelId: nextFuels.some((f) => f.id === r.fuelId) ? r.fuelId : firstFuel,
      })),
    });
  }

  return (
    <div className="space-y-4">
      <div>
        <label className="mb-1.5 block text-sm font-semibold text-slate-700">
          Nguồn phát thải <span className="text-rose-600">*</span>
        </label>
        <select
          value={state.emissionId}
          onChange={(e) => handleEmissionChange(e.target.value)}
          required
          className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20"
        >
          <option value="">Chọn nguồn phát thải</option>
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
          className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20"
        >
          <option value="">Chọn nguồn hệ số GWP</option>
          {options.gwpEditions.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-4">
        {state.rows.map((row, idx) => (
          <div
            key={idx}
            className={
              idx > 0
                ? "relative space-y-3 border-t border-slate-200 pt-4"
                : "space-y-3"
            }
          >
            {idx > 0 && !editMode ? (
              <button
                type="button"
                aria-label="Xóa dòng nhiên liệu"
                onClick={() =>
                  onChange({
                    ...state,
                    rows: state.rows.filter((_, i) => i !== idx),
                  })
                }
                className="absolute right-0 top-3 inline-flex h-7 w-7 items-center justify-center rounded-full border border-rose-300 text-rose-600 hover:bg-rose-50"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-700">
                  Loại nhiên liệu <span className="text-rose-600">*</span>
                </label>
                <select
                  value={row.fuelId}
                  onChange={(e) => updateRow(idx, { fuelId: e.target.value })}
                  required
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none focus:border-brand-primary"
                >
                  <option value="">Chọn nhiên liệu</option>
                  {fuels.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-700">
                  Đơn vị tính
                </label>
                <select
                  value={row.unit}
                  onChange={(e) => updateRow(idx, { unit: e.target.value })}
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none focus:border-brand-primary"
                >
                  {UNITS.map((u) => (
                    <option key={u.value} value={u.value}>
                      {u.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-semibold text-slate-700">
                  Số lượng sử dụng <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={row.amountUse}
                  onChange={(e) => updateRow(idx, { amountUse: e.target.value })}
                  placeholder="Vui lòng nhập số lượng"
                  required
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none focus:border-brand-primary"
                />
              </div>
            </div>

            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
              <input
                type="checkbox"
                checked={row.useDefault}
                onChange={(e) =>
                  updateRow(idx, { useDefault: e.target.checked })
                }
                className="h-4 w-4 rounded border-slate-300 text-brand-primary focus:ring-brand-primary"
              />
              Nhiệt trị mặc định
            </label>

            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-700">
                Nhiệt trị
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  inputMode="decimal"
                  readOnly={row.useDefault}
                  value={row.useDefault ? "" : row.customHeatingValue}
                  onChange={(e) =>
                    updateRow(idx, { customHeatingValue: e.target.value })
                  }
                  placeholder={row.useDefault ? "Sử dụng nhiệt trị mặc định theo IPCC" : "Nhập giá trị"}
                  required={!row.useDefault}
                  className={`h-10 flex-1 rounded-lg border border-slate-300 px-3 text-sm text-slate-800 outline-none focus:border-brand-primary ${
                    row.useDefault ? "cursor-not-allowed bg-slate-100 text-slate-500" : "bg-white"
                  }`}
                />
                {!row.useDefault ? (
                  <select
                    value={row.unitValue}
                    onChange={(e) =>
                      updateRow(idx, { unitValue: e.target.value })
                    }
                    className="h-10 rounded-lg border border-slate-300 bg-slate-50 px-3 text-sm text-slate-700 outline-none focus:border-brand-primary sm:w-44"
                  >
                    {HEAT_UNITS.map((u) => (
                      <option key={u} value={u}>
                        Đơn vị tính: {u}
                      </option>
                    ))}
                  </select>
                ) : null}
              </div>
            </div>
          </div>
        ))}
      </div>

      {!editMode ? (
        <button
          type="button"
          title="Thêm dòng nhiên liệu"
          onClick={() =>
            onChange({
              ...state,
              rows: [
                ...state.rows,
                createEmptyCombustionRow(fuels[0]?.id ?? ""),
              ],
            })
          }
          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-brand-primary text-brand-primary transition hover:bg-brand-primary hover:text-white"
        >
          <Plus className="h-4 w-4" />
        </button>
      ) : null}
    </div>
  );
}
