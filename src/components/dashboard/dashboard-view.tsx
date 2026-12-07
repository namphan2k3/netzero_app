"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Loader2,
} from "lucide-react";
import type { DashboardBundle } from "@/features/emissions/schema";
import {
  calcPercentDelta,
  formatViDateTime,
  formatViNumber,
} from "@/lib/format";
import { EmissionCharts } from "./emission-charts";

interface CompanyOption {
  id: string;
  name: string;
  businessField: string | null;
}

interface DashboardViewProps {
  initialCompanies: CompanyOption[];
  initialDashboard: DashboardBundle;
}

function MiniSparkline({ colorClass }: { colorClass: string }) {
  const heights = ["h-4", "h-11", "h-6", "h-4", "h-9"];
  return (
    <div className="flex items-end gap-1" aria-hidden="true">
      {heights.map((h, i) => (
        <span
          key={i}
          className={`w-1.5 rounded-t-sm ${h} ${colorClass} ${
            i === 1 || i === 4 ? "opacity-100" : "opacity-50"
          }`}
        />
      ))}
    </div>
  );
}

function ScopeDeltaRow({
  current,
  previous,
}: {
  current: number;
  previous: number;
}) {
  const delta = calcPercentDelta(current, previous);
  const isUp = delta.direction === "up";
  return (
    <p className="mt-3 inline-flex items-center gap-1 text-caption-min text-slate-600">
      {isUp ? (
        <ArrowUpRight className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
      ) : (
        <ArrowDownRight className="h-3.5 w-3.5 text-rose-500" aria-hidden="true" />
      )}
      <span>{delta.label}</span>
    </p>
  );
}

export function DashboardView({
  initialCompanies,
  initialDashboard,
}: DashboardViewProps) {
  const [companies, setCompanies] = useState(initialCompanies);
  const [dashboard, setDashboard] = useState(initialDashboard);
  const [year, setYear] = useState(initialDashboard.year);
  const [chartCompanyId, setChartCompanyId] = useState("");
  const [activityCompanyId, setActivityCompanyId] = useState("");
  const [loading, setLoading] = useState(false);

  async function refreshDashboard(next: {
    year?: number;
    chartCompanyId?: string;
    activityCompanyId?: string;
    page?: number;
  }) {
    const targetYear = next.year ?? year;
    const targetChartCompany = next.chartCompanyId ?? chartCompanyId;
    const targetActCompany = next.activityCompanyId ?? activityCompanyId;
    const targetPage = next.page ?? dashboard.activities.page;

    setLoading(true);
    try {
      const qs = new URLSearchParams({
        year: String(targetYear),
        page: String(targetPage),
      });
      if (targetChartCompany) qs.set("chartCompanyId", targetChartCompany);
      if (targetActCompany) qs.set("activityCompanyId", targetActCompany);

      const res = await fetch(`/api/dashboard?${qs.toString()}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = (await res.json()) as {
        ok?: boolean;
        companies?: CompanyOption[];
        dashboard?: DashboardBundle;
      };
      if (data.ok && data.dashboard) {
        setDashboard(data.dashboard);
        if (data.companies) setCompanies(data.companies);
      }
    } finally {
      setLoading(false);
    }
  }

  const { kpi, activities } = dashboard;
  const pageNumbers = Array.from(
    { length: Math.min(activities.totalPages, 9) },
    (_, i) => i + 1,
  );

  return (
    <div className="space-y-6">
      {/* Header Row matching app.netzero2050.vn */}
      <div className="flex flex-wrap items-center gap-4">
        <h1 className="text-heading-card font-black uppercase tracking-tight text-slate-900">
          BẢNG TÓM TẮT
        </h1>

        <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-1.5 shadow-sm">
          <select
            id="dashboard-year-select"
            aria-label="Chọn năm kiểm kê"
            value={year}
            onChange={(e) => {
              const nextYear = Number(e.target.value);
              setYear(nextYear);
              void refreshDashboard({ year: nextYear, page: 1 });
            }}
            className="bg-transparent text-caption-pill font-semibold text-slate-800 focus:outline-none"
          >
            {dashboard.availableYears.map((y) => (
              <option key={y} value={y}>
                Năm {y}
              </option>
            ))}
          </select>
          <Calendar className="h-4 w-4 text-slate-700" aria-hidden="true" />
        </div>

        {loading && (
          <Loader2
            className="h-4 w-4 animate-spin text-brand-primary"
            aria-label="Đang tải dữ liệu"
          />
        )}
      </div>

      {/* 4 KPI Cards matching app.netzero2050.vn (all 4 fit cleanly without clipping) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* Card 1: Total Gradient Card with union.png watermark */}
        <article className="nz-card-total relative flex flex-col justify-between overflow-hidden rounded-2xl p-5 text-center text-white shadow-md">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/union.png"
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute right-2 top-2 h-24 w-auto opacity-25"
          />
          <div className="relative z-10">
            <p className="text-body-std font-bold text-white/95">
              Tổng lượng khí thải
            </p>
            <p className="mt-2 text-heading-section font-black tracking-tight text-white">
              {formatViNumber(kpi.total, 2)}
            </p>
            <p className="text-body-sub font-medium text-white/95">
              tấn CO2e
            </p>
          </div>

          <div className="relative z-10 mt-4 grid grid-cols-3 gap-2 pt-2 text-caption-pill">
            <div>
              <p className="font-semibold text-white">Phạm vi 1</p>
              <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white">
                <div className="h-full w-1/4 rounded-full bg-brand-navy" />
              </div>
            </div>
            <div>
              <p className="font-semibold text-white">Phạm vi 2</p>
              <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white">
                <div className="h-full w-1/4 rounded-full bg-brand-navy" />
              </div>
            </div>
            <div>
              <p className="font-semibold text-white">Phạm vi 3</p>
              <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white">
                <div className="h-full w-1/4 rounded-full bg-brand-navy" />
              </div>
            </div>
          </div>
        </article>

        {/* Card 2: Scope 1 */}
        <article className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white/95 p-5 shadow-sm">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-body-sub font-semibold text-sky-600">
                Phạm vi 1
              </p>
              <div className="mt-2 flex flex-wrap items-baseline gap-1.5">
                <span className="text-2xl font-black text-slate-900 sm:text-3xl">
                  {formatViNumber(kpi.scope1, 2)}
                </span>
                <span className="text-body-sub text-slate-600">tấn CO2e</span>
              </div>
            </div>
            <MiniSparkline colorClass="bg-sky-500" />
          </div>
          <ScopeDeltaRow current={kpi.scope1} previous={kpi.prevScope1} />
        </article>

        {/* Card 3: Scope 2 */}
        <article className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white/95 p-5 shadow-sm">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-body-sub font-semibold text-emerald-600">
                Phạm vi 2
              </p>
              <div className="mt-2 flex flex-wrap items-baseline gap-1.5">
                <span className="text-2xl font-black text-slate-900 sm:text-3xl">
                  {formatViNumber(kpi.scope2, 2)}
                </span>
                <span className="text-body-sub text-slate-600">tấn CO2e</span>
              </div>
            </div>
            <MiniSparkline colorClass="bg-emerald-500" />
          </div>
          <ScopeDeltaRow current={kpi.scope2} previous={kpi.prevScope2} />
        </article>

        {/* Card 4: Scope 3 (Legacy red #FF2222 accent) */}
        <article className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white/95 p-5 shadow-sm">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-body-sub font-semibold text-scope-three">
                Phạm vi 3
              </p>
              <div className="mt-2 flex flex-wrap items-baseline gap-1.5">
                <span className="text-2xl font-black text-slate-900 sm:text-3xl">
                  {formatViNumber(kpi.scope3, 2)}
                </span>
                <span className="text-body-sub text-slate-600">tấn CO2e</span>
              </div>
            </div>
            <MiniSparkline colorClass="bg-scope-three" />
          </div>
          <ScopeDeltaRow current={kpi.scope3} previous={kpi.prevScope3} />
        </article>
      </div>

      {/* 3 Full-width Stacked Recharts Charts */}
      <EmissionCharts
        year={year}
        companies={companies}
        chartCompanyId={chartCompanyId}
        onChangeChartCompany={(cid) => {
          setChartCompanyId(cid);
          void refreshDashboard({ chartCompanyId: cid });
        }}
        monthlySeries={dashboard.monthlySeries}
        yearlyByCompany={dashboard.yearlyByCompany}
      />

      {/* Recent Activities matching app.netzero2050.vn (boxed cards + numbered pagination) */}
      <section className="rounded-2xl border border-slate-200/90 bg-white/95 p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-title-card font-bold text-brand-primary">
            Hoạt động mới nhất
          </h2>

          <select
            id="activity-company-filter"
            aria-label="Lọc hoạt động theo cơ sở"
            value={activityCompanyId}
            onChange={(e) => {
              const cid = e.target.value;
              setActivityCompanyId(cid);
              void refreshDashboard({ activityCompanyId: cid, page: 1 });
            }}
            className="rounded-full border border-slate-300 bg-white px-4 py-1.5 text-caption-pill font-medium text-slate-700 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
          >
            <option value="">Các cơ sở</option>
            {companies.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {activities.items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-body-sub text-slate-500">
            Chưa có hoạt động kiểm kê nào được ghi nhận.
          </div>
        ) : (
          <div className="space-y-3">
            {activities.items.map((item) => (
              <Link
                key={item.id}
                href={item.scopeHref}
                prefetch={false}
                className="block rounded-xl border border-slate-200 bg-white px-5 py-4 transition hover:border-emerald-300 hover:shadow-sm"
              >
                <p className="text-caption-pill font-bold text-emerald-600">
                  {item.title}
                </p>
                <p className="mt-1.5 text-caption-min text-slate-600">
                  {formatViDateTime(item.createdAt)}
                </p>
              </Link>
            ))}
          </div>
        )}

        {/* Numbered Pagination matching app.netzero2050.vn */}
        {activities.totalPages > 1 && (
          <div className="mt-5 flex items-center justify-end gap-1.5">
            <button
              type="button"
              disabled={activities.page <= 1 || loading}
              onClick={() => void refreshDashboard({ page: activities.page - 1 })}
              aria-label="Trang trước"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-35"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            {pageNumbers.map((num) => (
              <button
                key={num}
                type="button"
                disabled={loading}
                onClick={() => void refreshDashboard({ page: num })}
                className={`flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-caption-min font-semibold transition ${
                  num === activities.page
                    ? "bg-slate-200 text-slate-900"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {num}
              </button>
            ))}
            <button
              type="button"
              disabled={activities.page >= activities.totalPages || loading}
              onClick={() => void refreshDashboard({ page: activities.page + 1 })}
              aria-label="Trang sau"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 disabled:opacity-35"
            >
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
