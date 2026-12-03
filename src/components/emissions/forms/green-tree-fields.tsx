"use client";

import { Plus, X } from "lucide-react";
import type { WorkspaceOptions } from "../types";

export interface GreenTreeRowState {
  treeName: string;
  treeAge: string;
  treeCount: string;
  treeType: "hard_wood" | "coniferous";
  growthRate: "S" | "M" | "F";
}

export interface GreenTreeFormState {
  rows: GreenTreeRowState[];
}

interface GreenTreeFieldsProps {
  options: WorkspaceOptions;
  state: GreenTreeFormState;
  editMode: boolean;
  onChange: (next: GreenTreeFormState) => void;
}

export function GreenTreeFields({
  options,
  state,
  editMode,
  onChange,
}: GreenTreeFieldsProps) {
  function updateRow(idx: number, patch: Partial<GreenTreeRowState>) {
    onChange({
      rows: state.rows.map((r, i) => (i === idx ? { ...r, ...patch } : r)),
    });
  }

  return (
    <div className="space-y-4">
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
              aria-label="Xóa dòng cây xanh"
              onClick={() =>
                onChange({
                  rows: state.rows.filter((_, i) => i !== idx),
                })
              }
              className="absolute right-0 top-3 inline-flex h-7 w-7 items-center justify-center rounded-full border border-rose-300 text-rose-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-700">
                Tên cây <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                value={row.treeName}
                onChange={(e) => updateRow(idx, { treeName: e.target.value })}
                placeholder="VD: Cây xà cừ, keo lai..."
                required
                className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-700">
                Tuổi cây (năm) <span className="text-rose-600">*</span>
              </label>
              <select
                value={row.treeAge}
                onChange={(e) => updateRow(idx, { treeAge: e.target.value })}
                required
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
              >
                {(options.treeAges.length > 0
                  ? options.treeAges
                  : ["1", "2", "3", "5", "10", "15", "20"]
                ).map((age) => (
                  <option key={age} value={age}>
                    {age} năm
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-700">
                Số lượng <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={row.treeCount}
                onChange={(e) => updateRow(idx, { treeCount: e.target.value })}
                placeholder="Nhập số lượng cây"
                required
                className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-700">
                Chọn loại cây
              </label>
              <select
                value={row.treeType}
                onChange={(e) =>
                  updateRow(idx, {
                    treeType: e.target.value as "hard_wood" | "coniferous",
                  })
                }
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
              >
                <option value="hard_wood">Gỗ cứng</option>
                <option value="coniferous">Gỗ mềm</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-semibold text-slate-700">
                Tốc độ tăng trưởng
              </label>
              <select
                value={row.growthRate}
                onChange={(e) =>
                  updateRow(idx, {
                    growthRate: e.target.value as "S" | "M" | "F",
                  })
                }
                className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
              >
                <option value="S">Thấp</option>
                <option value="M">Trung bình</option>
                <option value="F">Cao</option>
              </select>
            </div>
          </div>
        </div>
      ))}

      {!editMode ? (
        <button
          type="button"
          title="Thêm dòng cây xanh"
          onClick={() =>
            onChange({
              rows: [
                ...state.rows,
                {
                  treeName: "",
                  treeAge: options.treeAges[0] ?? "1",
                  treeCount: "",
                  treeType: "hard_wood",
                  growthRate: "M",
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
