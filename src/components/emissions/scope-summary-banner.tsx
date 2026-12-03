"use client";

import { AlertCircle } from "lucide-react";
import type { CompanyWithPerms } from "./types";
import { formatVnNumber } from "./types";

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

      <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
        {/* Left: Green Gradient Cloud Total Card (1:1 legacy visual + Bug #2 fixed) */}
        <div className="nz-card-total relative overflow-hidden rounded-2xl p-5 text-white shadow-sm lg:col-span-5">
          {/* Decorative soft cloud silhouette */}
          <svg
            aria-hidden="true"
            viewBox="0 0 220 120"
            className="pointer-events-none absolute -right-4 -top-2 h-32 w-48 opacity-15"
            fill="currentColor"
          >
            <path d="M58 106h118a32 32 0 0 0 5-63.6A46 46 0 0 0 92 28a38 38 0 0 0-34 22.8A28 28 0 0 0 58 106Z" />
          </svg>

          <div className="relative z-10 flex h-full flex-col justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-white/90">{metricLabel}</p>
              <div className="mt-1.5 flex flex-wrap items-baseline gap-2">
                <span className="break-words text-2xl font-extrabold leading-tight tabular-nums sm:text-3xl">
                  {formatVnNumber(totalTco2e, 2)}
                </span>
                <span className="text-sm font-semibold text-white/95">
                  tấn CO₂e
                </span>
              </div>
            </div>

            {!editMode ? (
              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  aria-label="Lọc theo năm"
                  value={selectedYear}
                  onChange={(e) => onYearChange(e.target.value)}
                  className="h-9 rounded-full border border-white/30 bg-white px-3.5 text-sm font-medium text-slate-700 shadow-sm outline-none focus:ring-2 focus:ring-white/60"
                >
                  <option value="">Các năm</option>
                  {availableYears.map((y) => (
                    <option key={y} value={String(y)}>
                      Năm {y}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Lọc theo cơ sở"
                  value={selectedCompanyId}
                  onChange={(e) => onCompanyChange(e.target.value)}
                  className="h-9 max-w-[210px] truncate rounded-full border border-white/30 bg-white px-3.5 text-sm font-medium text-slate-700 shadow-sm outline-none focus:ring-2 focus:ring-white/60"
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

        {/* Right: Accurate per-scope description + Red alert note (Bug #3 fixed) */}
        <div className="flex flex-col justify-center gap-3 rounded-2xl border border-slate-200 bg-white/90 p-5 shadow-sm lg:col-span-7">
          <p className="text-sm leading-relaxed text-slate-700">{description}</p>
          <div className="flex items-start gap-2.5 rounded-xl bg-rose-50/70 px-3.5 py-2.5 text-sm text-slate-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <p className="leading-relaxed">{note}</p>
          </div>
        </div>
      </div>
    </section>
  );
}
