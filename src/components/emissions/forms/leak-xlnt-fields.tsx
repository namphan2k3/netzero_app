"use client";

import type { WorkspaceOptions } from "../types";
import type { LeakFormState } from "./leak-fields";

interface LeakXlntFieldsProps {
  options: WorkspaceOptions;
  state: LeakFormState;
  onChange: (next: LeakFormState) => void;
}

export function LeakXlntFields({
  options,
  state,
  onChange,
}: LeakXlntFieldsProps) {
  const selectedXlntParent = options.leakageParents.find(
    (p) => p.id === state.xlntParentId,
  );

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-semibold text-slate-700">
            Loại nước thải
          </label>
          <select
            value={state.xlntParentId}
            onChange={(e) => {
              const p = options.leakageParents.find(
                (item) => item.id === e.target.value,
              );
              onChange({
                ...state,
                xlntParentId: e.target.value,
                xlntChildId: p?.children[0]?.id ?? "",
              });
            }}
            required
            className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
          >
            <option value="">Chọn loại nước thải</option>
            {options.leakageParents.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-1 block text-sm font-semibold text-slate-700">
            Hình thức xử lý nước thải
          </label>
          <select
            value={state.xlntChildId}
            onChange={(e) =>
              onChange({ ...state, xlntChildId: e.target.value })
            }
            required
            className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
          >
            <option value="">Chọn hình thức xử lý</option>
            {(selectedXlntParent?.children ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-sm font-semibold text-slate-700">
          Số lượng sử dụng (Chọn 1 trong 2 phép tính)
        </p>
        <div className="flex flex-wrap gap-5">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-800">
            <input
              type="radio"
              name="xlntOption"
              checked={state.xlntOption === "option1"}
              onChange={() => onChange({ ...state, xlntOption: "option1" })}
            />
            Có quan trắc BOD | N
          </label>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-800">
            <input
              type="radio"
              name="xlntOption"
              checked={state.xlntOption === "option2"}
              onChange={() => onChange({ ...state, xlntOption: "option2" })}
            />
            Không quan trắc BOD | N
          </label>
        </div>
      </div>

      {state.xlntOption === "option1" ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {(
            [
              ["bodIn", "BOD đầu vào (mg/l)"],
              ["bodOut", "BOD đầu ra (mg/l)"],
              ["amoniIn", "N (amoni) đầu vào (mg/l)"],
              ["amoniOut", "N (amoni) đầu ra (mg/l)"],
              ["totalWaterM3", "Tổng lượng nước thải xử lý trong kỳ (m³)"],
            ] as const
          ).map(([field, label]) => (
            <div
              key={field}
              className={field === "totalWaterM3" ? "sm:col-span-2" : ""}
            >
              <label className="mb-1 block text-sm font-semibold text-slate-700">
                {label}
              </label>
              <input
                type="text"
                inputMode="decimal"
                value={state[field]}
                onChange={(e) =>
                  onChange({ ...state, [field]: e.target.value })
                }
                placeholder="0"
                className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm"
              />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {(
            [
              ["totalStaff", "Tổng số nhân viên nhà máy"],
              ["workDay", "Ngày công làm việc trong năm"],
              ["workHour", "Số giờ làm việc trong ngày"],
              ["emissionBod", "Hệ số (BOD bình quân đầu người)"],
            ] as const
          ).map(([field, label]) => (
            <div key={field}>
              <label className="mb-1 block text-sm font-semibold text-slate-700">
                {label}
              </label>
              <input
                type="text"
                inputMode="decimal"
                readOnly={field === "emissionBod"}
                value={state[field]}
                onChange={(e) =>
                  onChange({ ...state, [field]: e.target.value })
                }
                className="h-10 w-full rounded-lg border border-slate-300 px-3 text-sm read-only:bg-slate-100"
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
