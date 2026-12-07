"use client";

import type { CompanyWithPerms } from "./types";

interface ScopeSummaryBannerProps {
  titleUpper: string;
  metricLabel: string;
  description: string;
  note: string;
  totalTco2e: number;
  availableYears: number[];
  companies: CompanyWithPerms[];
  selectedYear: string;
  selectedCompanyId: string;
  onYearChange: (year: string) => void;
  onCompanyChange: (companyId: string) => void;
  editMode?: boolean;
}

export function ScopeSummaryBanner({
  titleUpper,
  metricLabel,
  description,
  note,
  totalTco2e,
  availableYears,
  companies,
  selectedYear,
  selectedCompanyId,
  onYearChange,
  onCompanyChange,
  editMode = false,
}: ScopeSummaryBannerProps) {
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
          {editMode ? `CẬP NHẬT — ${titleUpper}` : titleUpper}
        </h1>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left 4 cols: Compact centered Green Gradient Cloud Total Card matching app.netzero2050.vn */}
        <div className="nz-card-total relative overflow-hidden rounded-2xl px-5 py-5 text-center text-white shadow-sm lg:col-span-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/union.png"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute right-2 top-2 h-24 w-auto opacity-25"
          />

          <div className="relative z-10 flex flex-col items-center gap-3">
            <p className="text-base font-semibold text-white/95">{metricLabel}</p>
            <div className="flex flex-wrap items-baseline justify-center gap-1.5">
              <span className="break-words text-2xl font-extrabold leading-tight tabular-nums sm:text-3xl">
                {new Intl.NumberFormat("vi-VN", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                }).format(totalTco2e)}
              </span>
              <span className="text-sm font-semibold text-white/95">
                tấn CO₂e
              </span>
            </div>

            {!editMode ? (
              <div className="mt-1 flex w-full max-w-[220px] flex-col gap-2">
                <select
                  aria-label="Lọc theo năm"
                  value={selectedYear}
                  onChange={(e) => onYearChange(e.target.value)}
                  className="h-9 w-full rounded-full border border-white/30 bg-white px-3.5 text-center text-sm font-medium text-slate-700 shadow-sm outline-none focus:ring-2 focus:ring-white/60"
                >
                  <option value="">Các năm</option>
                  {availableYears.map((y) => (
                    <option key={y} value={String(y)}>
                      {y}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Lọc theo cơ sở"
                  value={selectedCompanyId}
                  onChange={(e) => onCompanyChange(e.target.value)}
                  className="h-9 w-full truncate rounded-full border border-white/30 bg-white px-3.5 text-center text-sm font-medium text-slate-700 shadow-sm outline-none focus:ring-2 focus:ring-white/60"
                >
                  <option value="">Các cơ sở</option>
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
          </div>
        </div>

        {/* Right 8 cols: Transparent directly on canvas — NO white card wrapper, NO pink alert box (1:1 legacy) */}
        <div className="flex flex-col justify-center gap-3 py-1 lg:col-span-8">
          <p className="text-sm leading-relaxed text-slate-700 sm:text-base">
            {description}
          </p>
          {note ? (
            <p className="text-sm leading-relaxed text-slate-700 sm:text-base">
              <strong className="font-semibold text-rose-600">Lưu ý: </strong>
              {note.replace(/^Lưu ý\s*:\s*/i, "")}
            </p>
          ) : null}
        </div>
      </div>
    </section>
  );
}
