"use client";

import { Plus, X } from "lucide-react";
import type { WorkspaceOptions } from "../types";
import { LeakXlntFields } from "./leak-xlnt-fields";

export interface LeakFormState {
  emissionId: string;
  gwpId: string;
  mclOption: "option1" | "option2";
  mclRows: Array<{
    gasId: string;
    value: string;
    newKg: string;
    availableKg: string;
    disposalKg: string;
  }>;
  pcccRateOption: "default" | "custom";
  pcccCustomRate: string;
  pcccRows: Array<{
    amountPerCylinderKg: string;
    totalCylinders: string;
    dischargedCylinders: string;
  }>;
  xlntParentId: string;
  xlntChildId: string;
  xlntOption: "option1" | "option2";
  bodIn: string;
  bodOut: string;
  amoniIn: string;
  amoniOut: string;
  totalWaterM3: string;
  totalStaff: string;
  workDay: string;
  workHour: string;
  emissionBod: string;
}

export function resolveLeakBranch(
  slug: string | undefined,
): "mcl" | "pccc" | "xlnt" {
  if (slug === "binh-chua-chay") return "pccc";
  if (slug === "xu-ly-nuoc-thai") return "xlnt";
  return "mcl";
}

interface LeakFieldsProps {
  options: WorkspaceOptions;
  state: LeakFormState;
  editMode: boolean;
  onChange: (next: LeakFormState) => void;
}

export function LeakFields({
  options,
  state,
  editMode,
  onChange,
}: LeakFieldsProps) {
  const currentEm = options.emissions.find((e) => e.id === state.emissionId);
  const branch = resolveLeakBranch(currentEm?.slug);
  const refrigerants =
    (state.gwpId ? options.refrigerantsByGwp[state.gwpId] : undefined) ?? [];

  function handleGwpChange(gwpId: string) {
    const nextGases = options.refrigerantsByGwp[gwpId] ?? [];
    const firstGas = nextGases[0]?.id ?? "";
    onChange({
      ...state,
      gwpId,
      mclRows: state.mclRows.map((r) => ({
        ...r,
        gasId: nextGases.some((g) => g.id === r.gasId) ? r.gasId : firstGas,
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
          disabled={editMode}
          onChange={(e) => onChange({ ...state, emissionId: e.target.value })}
          required
          className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none focus:border-brand-primary disabled:bg-slate-100"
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
          onChange={(e) => handleGwpChange(e.target.value)}
          required
          className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none focus:border-brand-primary"
        >
          <option value="">Chọn nguồn hệ số GWP</option>
          {options.gwpEditions.map((g) => (
            <option key={g.id} value={g.id}>
              {g.name}
            </option>
          ))}
        </select>
      </div>

      {/* BRANCH 1: MÔI CHẤT LẠNH (MCL) */}
      {branch === "mcl" ? (
        <div className="space-y-4">
          <div className="space-y-2">
            <span className="block text-sm font-bold text-slate-800">
              Chọn hình thức thống kê môi chất lạnh
            </span>
            <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
              <input
                type="radio"
                name="mclOption"
                checked={state.mclOption === "option1"}
                onChange={() => onChange({ ...state, mclOption: "option1" })}
                className="text-brand-primary focus:ring-brand-primary"
              />
              <span className={state.mclOption === "option1" ? "font-semibold text-slate-900" : ""}>
                Thống kê theo lượng nạp
              </span>
            </label>
            <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
              <input
                type="radio"
                name="mclOption"
                checked={state.mclOption === "option2"}
                onChange={() => onChange({ ...state, mclOption: "option2" })}
                className="text-brand-primary focus:ring-brand-primary"
              />
              <span className={state.mclOption === "option2" ? "font-semibold text-slate-900" : ""}>
                Thống kê theo lượng MCL của thiết bị
              </span>
            </label>
          </div>

          {state.mclRows.map((row, idx) => (
            <div
              key={idx}
              className={
                idx > 0
                  ? "relative border-t border-slate-200 pt-4"
                  : ""
              }
            >
              {idx > 0 && !editMode ? (
                <button
                  type="button"
                  aria-label="Xóa dòng MCL"
                  onClick={() =>
                    onChange({
                      ...state,
                      mclRows: state.mclRows.filter((_, i) => i !== idx),
                    })
                  }
                  className="absolute right-0 top-3 inline-flex h-7 w-7 items-center justify-center rounded-full border border-rose-300 text-rose-600 hover:bg-rose-50"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}

              {state.mclOption === "option1" ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-sm font-semibold text-slate-700">
                      Loại môi chất lạnh
                    </label>
                    <select
                      value={row.gasId}
                      onChange={(e) => {
                        const rows = state.mclRows.map((r, i) =>
                          i === idx ? { ...r, gasId: e.target.value } : r,
                        );
                        onChange({ ...state, mclRows: rows });
                      }}
                      required
                      className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                    >
                      <option value="">Chọn loại môi chất lạnh</option>
                      {refrigerants.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-semibold text-slate-700">
                      Khối lượng nạp (Kg)
                    </label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={row.value}
                      onChange={(e) => {
                        const rows = state.mclRows.map((r, i) =>
                          i === idx ? { ...r, value: e.target.value } : r,
                        );
                        onChange({ ...state, mclRows: rows });
                      }}
                      placeholder="Nhập khối lượng (Kg)"
                      required
                      className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                    />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Loại MCL
                    </label>
                    <select
                      value={row.gasId}
                      onChange={(e) => {
                        const rows = state.mclRows.map((r, i) =>
                          i === idx ? { ...r, gasId: e.target.value } : r,
                        );
                        onChange({ ...state, mclRows: rows });
                      }}
                      required
                      className="h-10 w-full rounded-lg border border-slate-300 bg-white px-2.5 text-sm"
                    >
                      <option value="">Chọn loại</option>
                      {refrigerants.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  {(
                    [
                      ["newKg", "Lượng nạp vào (Kg)"],
                      ["availableKg", "Lượng có sẵn (Kg)"],
                      ["disposalKg", "Lượng thải bỏ (Kg)"],
                    ] as const
                  ).map(([field, label]) => (
                    <div key={field}>
                      <label className="mb-1 block text-xs font-semibold text-slate-700">
                        {label}
                      </label>
                      <input
                        type="text"
                        inputMode="decimal"
                        value={row[field]}
                        onChange={(e) => {
                          const rows = state.mclRows.map((r, i) =>
                            i === idx ? { ...r, [field]: e.target.value } : r,
                          );
                          onChange({ ...state, mclRows: rows });
                        }}
                        placeholder="0"
                        className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}

          {!editMode ? (
            <button
              type="button"
              title="Thêm dòng môi chất lạnh"
              onClick={() =>
                onChange({
                  ...state,
                  mclRows: [
                    ...state.mclRows,
                    {
                      gasId: refrigerants[0]?.id ?? "",
                      value: "",
                      newKg: "",
                      availableKg: "",
                      disposalKg: "",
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
      ) : null}

      {/* BRANCH 2: BÌNH CHỮA CHÁY CO2 (PCCC) */}
      {branch === "pccc" ? (
        <div className="space-y-4">
          <div className="space-y-2">
            <p className="text-sm font-semibold text-slate-700">Loại bình</p>
            <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700">
              <input
                type="radio"
                name="pcccRateOption"
                checked={state.pcccRateOption === "default"}
                onChange={() =>
                  onChange({ ...state, pcccRateOption: "default" })
                }
              />
              Tỷ lệ rò rỉ mặc định 5%
            </label>
            <div className="flex flex-wrap items-center gap-2 text-sm text-slate-700">
              <label className="flex cursor-pointer items-center gap-2">
                <input
                  type="radio"
                  name="pcccRateOption"
                  checked={state.pcccRateOption === "custom"}
                  onChange={() =>
                    onChange({ ...state, pcccRateOption: "custom" })
                  }
                />
                Tự nhập tỷ lệ rò rỉ
              </label>
              {state.pcccRateOption === "custom" ? (
                <>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={state.pcccCustomRate}
                    onChange={(e) =>
                      onChange({ ...state, pcccCustomRate: e.target.value })
                    }
                    placeholder="Nhập giá trị"
                    className="h-9 w-24 rounded-lg border border-slate-300 px-2.5 text-sm"
                  />
                  <span>%</span>
                </>
              ) : null}
            </div>
          </div>

          {state.pcccRows.map((row, idx) => (
            <div
              key={idx}
              className={`grid grid-cols-1 gap-3 sm:grid-cols-3 ${
                idx > 0 ? "relative border-t border-slate-200 pt-4" : ""
              }`}
            >
              {idx > 0 && !editMode ? (
                <button
                  type="button"
                  aria-label="Xóa dòng bình PCCC"
                  onClick={() =>
                    onChange({
                      ...state,
                      pcccRows: state.pcccRows.filter((_, i) => i !== idx),
                    })
                  }
                  className="absolute right-0 top-3 inline-flex h-7 w-7 items-center justify-center rounded-full border border-rose-300 text-rose-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : null}
              {(
                [
                  ["amountPerCylinderKg", "Loại bình (Kg)"],
                  ["totalCylinders", "Tổng số lượng bình"],
                  ["dischargedCylinders", "Số bình đã dùng"],
                ] as const
              ).map(([field, label]) => (
                <div key={field}>
                  <label className="mb-1 block text-sm font-semibold text-slate-700">
                    {label}
                  </label>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={row[field]}
                    onChange={(e) => {
                      const rows = state.pcccRows.map((r, i) =>
                        i === idx ? { ...r, [field]: e.target.value } : r,
                      );
                      onChange({ ...state, pcccRows: rows });
                    }}
                    required
                    placeholder="0"
                    className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
                  />
                </div>
              ))}
            </div>
          ))}

          {!editMode ? (
            <button
              type="button"
              title="Thêm dòng bình PCCC"
              onClick={() =>
                onChange({
                  ...state,
                  pcccRows: [
                    ...state.pcccRows,
                    {
                      amountPerCylinderKg: "",
                      totalCylinders: "",
                      dischargedCylinders: "0",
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
      ) : null}

      {/* BRANCH 3: XỬ LÝ NƯỚC THẢI (XLNT) */}
      {branch === "xlnt" ? (
        <LeakXlntFields options={options} state={state} onChange={onChange} />
      ) : null}
    </div>
  );
}
