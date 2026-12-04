"use client";

import { Plus, X } from "lucide-react";
import type { WorkspaceOptions } from "../types";

export interface ProcessFormState {
  emissionId: string;
  gwpId: string;
  // Cement
  month: number;
  limestone: string;
  caoLimestone: string;
  mgoLimestone: string;
  clay: string;
  caoClay: string;
  mgoClay: string;
  totalClinker: string;
  cementAmount: string;
  clinkerUsed: string;
  // Steel
  cokeAmount: string;
  cokeOption: "yes" | "no";
  sinterAmount: string;
  ironProductAmount: string;
  ironToSteelAmount: string;
  furnaceRows: Array<{ steelId: string; amount: string }>;
  // Coal
  amountUndergroundDuring: string;
  amountSurfaceDuring: string;
  amountUndergroundPost: string;
  amountSurfacePost: string;
}

export function resolveProcessBranch(
  slug: string | undefined,
): "cement" | "steel" | "coal" {
  if (slug === "san-xuat-thep") return "steel";
  if (slug === "khai-thac-than") return "coal";
  return "cement";
}

interface ProcessFieldsProps {
  options: WorkspaceOptions;
  state: ProcessFormState;
  editMode: boolean;
  onChange: (next: ProcessFormState) => void;
}

export function ProcessFields({
  options,
  state,
  editMode,
  onChange,
}: ProcessFieldsProps) {
  const currentEm = options.emissions.find((e) => e.id === state.emissionId);
  const branch = resolveProcessBranch(currentEm?.slug);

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

      {/* 1:1 production_process.blade.php: Hệ số GWP ẩn ở Xi măng, HIỆN & BẮT BUỘC ở Thép & Khai thác than */}
      {branch === "steel" || branch === "coal" ? (
        <div>
          <label className="mb-1.5 block text-sm font-semibold text-slate-700">
            Hệ số GWP <span className="text-rose-600">*</span>
          </label>
          <select
            value={state.gwpId}
            onChange={(e) => onChange({ ...state, gwpId: e.target.value })}
            required
            className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none focus:border-brand-primary"
          >
            {options.gwpEditions.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      {/* BRANCH 1: SẢN XUẤT XI MĂNG */}
      {branch === "cement" ? (
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-sm font-semibold text-slate-700">
              Chọn tháng
            </label>
            <select
              value={state.month}
              onChange={(e) =>
                onChange({ ...state, month: Number(e.target.value) })
              }
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
            >
              {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                <option key={m} value={m}>
                  Tháng {m}
                </option>
              ))}
            </select>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <p className="mb-2.5 text-sm font-bold text-slate-800">Đá vôi</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {(
                [
                  ["limestone", "Lượng sử dụng (tấn)"],
                  ["caoLimestone", "Hàm lượng CaO (%)"],
                  ["mgoLimestone", "Hàm lượng MgO (%)"],
                ] as const
              ).map(([field, label]) => (
                <div key={field}>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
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
                    className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <p className="mb-2.5 text-sm font-bold text-slate-800">Đá sét</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              {(
                [
                  ["clay", "Lượng sử dụng (tấn)"],
                  ["caoClay", "Hàm lượng CaO (%)"],
                  ["mgoClay", "Hàm lượng MgO (%)"],
                ] as const
              ).map(([field, label]) => (
                <div key={field}>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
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
                    className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {(
              [
                ["totalClinker", "Tổng sản lượng Clinker (tấn)"],
                ["cementAmount", "Sản lượng xi măng (tấn)"],
                ["clinkerUsed", "Lượng Clinker sử dụng (tấn)"],
              ] as const
            ).map(([field, label]) => (
              <div key={field}>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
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
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                />
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* BRANCH 2: SẢN XUẤT THÉP (4 GIAI ĐOẠN) */}
      {branch === "steel" ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2.5">
            <p className="text-sm font-bold text-slate-800">
              Giai đoạn 1: Luyện cốc
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs italic font-medium text-slate-600">
                  Sản lượng (tấn)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={state.cokeAmount}
                  onChange={(e) =>
                    onChange({ ...state, cokeAmount: e.target.value })
                  }
                  placeholder="Nhập giá trị"
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                />
              </div>
              <div>
                <span className="mb-1 block text-xs italic font-medium text-slate-600">
                  Loại hình sản xuất
                </span>
                <div className="flex flex-wrap gap-4 pt-2 text-sm text-slate-700">
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="radio"
                      name="cokeOption"
                      checked={state.cokeOption === "yes"}
                      onChange={() => onChange({ ...state, cokeOption: "yes" })}
                    />
                    Thu hồi sản phẩm phụ
                  </label>
                  <label className="flex cursor-pointer items-center gap-2">
                    <input
                      type="radio"
                      name="cokeOption"
                      checked={state.cokeOption === "no"}
                      onChange={() => onChange({ ...state, cokeOption: "no" })}
                    />
                    Không thu hồi sản phẩm phụ
                  </label>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <p className="mb-1 text-sm font-bold text-slate-800">
              Giai đoạn 2: Thiêu kết
            </p>
            <label className="mb-1 block text-xs italic font-medium text-slate-600">
              Sản lượng (tấn)
            </label>
            <input
              type="text"
              inputMode="decimal"
              value={state.sinterAmount}
              onChange={(e) =>
                onChange({ ...state, sinterAmount: e.target.value })
              }
              placeholder="Nhập giá trị"
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
            />
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <p className="mb-2 text-sm font-bold text-slate-800">
              Giai đoạn 3: Luyện gang
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Sản lượng sản phẩm gang (tấn)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={state.ironProductAmount}
                  onChange={(e) =>
                    onChange({ ...state, ironProductAmount: e.target.value })
                  }
                  placeholder="0"
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Sản lượng gang chuyển sang luyện thép (tấn)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={state.ironToSteelAmount}
                  onChange={(e) =>
                    onChange({ ...state, ironToSteelAmount: e.target.value })
                  }
                  placeholder="0"
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
            <p className="text-sm font-bold text-slate-800">
              Giai đoạn 4: Luyện thép
            </p>
            {state.furnaceRows.map((row, idx) => (
              <div key={idx} className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <select
                  value={row.steelId}
                  onChange={(e) => {
                    const next = state.furnaceRows.map((r, i) =>
                      i === idx ? { ...r, steelId: e.target.value } : r,
                    );
                    onChange({ ...state, furnaceRows: next });
                  }}
                  className="h-10 flex-1 rounded-lg border border-slate-300 bg-white px-3 text-sm"
                >
                  <option value="">Chọn công nghệ lò luyện</option>
                  {options.steelFurnaces.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  inputMode="decimal"
                  value={row.amount}
                  onChange={(e) => {
                    const next = state.furnaceRows.map((r, i) =>
                      i === idx ? { ...r, amount: e.target.value } : r,
                    );
                    onChange({ ...state, furnaceRows: next });
                  }}
                  placeholder="Sản lượng (tấn)"
                  className="h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm sm:w-44"
                />
                {idx > 0 ? (
                  <button
                    type="button"
                    aria-label="Xóa dòng lò luyện"
                    onClick={() =>
                      onChange({
                        ...state,
                        furnaceRows: state.furnaceRows.filter(
                          (_, i) => i !== idx,
                        ),
                      })
                    }
                    className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-rose-300 text-rose-600"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                ) : null}
              </div>
            ))}
            <button
              type="button"
              title="Thêm công nghệ lò luyện thép"
              onClick={() =>
                onChange({
                  ...state,
                  furnaceRows: [
                    ...state.furnaceRows,
                    { steelId: options.steelFurnaces[0]?.id ?? "", amount: "" },
                  ],
                })
              }
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-brand-primary text-brand-primary hover:bg-brand-primary hover:text-white"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : null}

      {/* BRANCH 3: KHAI THÁC THAN */}
      {branch === "coal" ? (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <p className="mb-2 text-sm font-bold text-slate-800">
              Trong quá trình khai thác
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Khai thác than hầm lò (tấn)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={state.amountUndergroundDuring}
                  onChange={(e) =>
                    onChange({
                      ...state,
                      amountUndergroundDuring: e.target.value,
                    })
                  }
                  placeholder="0"
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Khai thác lộ thiên (tấn)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={state.amountSurfaceDuring}
                  onChange={(e) =>
                    onChange({ ...state, amountSurfaceDuring: e.target.value })
                  }
                  placeholder="0"
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                />
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <p className="mb-2 text-sm font-bold text-slate-800">
              Sau quá trình khai thác
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Khai thác than hầm lò (tấn)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={state.amountUndergroundPost}
                  onChange={(e) =>
                    onChange({ ...state, amountUndergroundPost: e.target.value })
                  }
                  placeholder="0"
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Khai thác lộ thiên (tấn)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={state.amountSurfacePost}
                  onChange={(e) =>
                    onChange({ ...state, amountSurfacePost: e.target.value })
                  }
                  placeholder="0"
                  className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm"
                />
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
