"use client";

import { AlertCircle, Calendar, ChevronDown } from "lucide-react";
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
  const formattedTotal = new Intl.NumberFormat("vi-VN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(totalTco2e);

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-bold uppercase tracking-tight text-brand-navy">
          {editMode ? `CẬP NHẬT — ${titleUpper}` : titleUpper}
        </h1>
      </div>

      <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
        {/* Left 5 cols: 1:1 Legacy Green Gradient Cloud Card (2 horizontal columns inside) */}
        <div className="nz-card-total rounded-2xl px-6 py-7 text-white shadow-sm lg:col-span-5">
          <div className="flex flex-col items-center justify-between gap-5 sm:flex-row">
            <div className="flex flex-1 flex-col items-center">
              <p className="mb-1.5 text-center text-base font-bold text-white">
                {metricLabel}
              </p>
              <div className="nz-cloud-badge flex flex-col items-center justify-end pb-4 pt-12">
                <div className="text-center text-2xl font-bold leading-none tracking-[0.04em] text-white tabular-nums">
                  {formattedTotal}
                </div>
                <p className="mt-1.5 text-center text-[15px] font-medium leading-none text-brand-navy">
                  tấn CO<sub className="bottom-0">2</sub>e
                </p>
              </div>
            </div>

            {!editMode ? (
              <div className="flex w-full shrink-0 flex-col gap-3 sm:w-[158px]">
                <div className="relative">
                  <select
                    aria-label="Lọc theo năm"
                    value={selectedYear}
                    onChange={(e) => onYearChange(e.target.value)}
                    className="nz-select-pill w-full appearance-none pl-4 pr-9 text-center text-sm font-medium shadow-sm outline-none [text-align-last:center] focus:ring-2 focus:ring-white/60"
                  >
                    <option value="">Các năm</option>
                    {availableYears.map((y) => (
                      <option key={y} value={String(y)}>
                        {y}
                      </option>
                    ))}
                  </select>
                  <Calendar
                    className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-navy"
                    aria-hidden="true"
                  />
                </div>

                <div className="relative">
                  <select
                    aria-label="Lọc theo cơ sở"
                    value={selectedCompanyId}
                    onChange={(e) => onCompanyChange(e.target.value)}
                    className="nz-select-pill w-full appearance-none truncate pl-4 pr-9 text-center text-sm font-medium shadow-sm outline-none [text-align-last:center] focus:ring-2 focus:ring-white/60"
                  >
                    <option value="">Các cơ sở</option>
                    {companies.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-navy"
                    aria-hidden="true"
                  />
                </div>
              </div>
            ) : null}
          </div>
        </div>

        {/* Right 7 cols: Description + Red circle exclamation Note directly on canvas (1:1 legacy) */}
        <div className="flex flex-col justify-center gap-4 lg:col-span-7">
          <p className="text-justify text-[15px] leading-6 text-slate-700 sm:text-base sm:leading-6">
            {description}
          </p>
          {note ? (
            <div className="flex items-start gap-2.5 text-justify text-[15px] font-semibold leading-6 text-brand-navy">
              <AlertCircle
                className="mt-0.5 h-5 w-5 shrink-0 text-rose-600"
                aria-hidden="true"
              />
              <p>{note}</p>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  );
}
