"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  ChevronDown,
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

function ScopeBarsSparkline({
  mainColor,
  mutedColor,
}: {
  mainColor: string;
  mutedColor: string;
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="56"
      height="56"
      viewBox="0 0 60 60"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <path
        d="M10.8433 1.08434C10.8433 0.485476 11.3287 0 11.9276 0H15.5464C16.1452 0 16.6307 0.485474 16.6307 1.08434V59.8034H10.8433V1.08434Z"
        fill={mainColor}
      />
      <path
        d="M21.6865 35.1664C21.6865 34.5675 22.172 34.082 22.7709 34.082H26.3896C26.9885 34.082 27.4739 34.5675 27.4739 35.1664V59.8039H21.6865V35.1664Z"
        fill={mutedColor}
      />
      <path
        d="M32.5303 49.5179C32.5303 48.9191 33.0157 48.4336 33.6146 48.4336H37.2291C37.8279 48.4336 38.3134 48.9191 38.3134 49.5179V59.9999H32.5303V49.5179Z"
        fill={mutedColor}
      />
      <path
        d="M43.3735 42.2894C43.3735 41.6906 43.859 41.2051 44.4579 41.2051H48.0723C48.6712 41.2051 49.1567 41.6906 49.1567 42.2894V60.0003H43.3735V42.2894Z"
        fill={mutedColor}
      />
      <path
        d="M54.2168 11.2054C54.2168 10.6066 54.7023 10.1211 55.3011 10.1211H58.9156C59.5145 10.1211 59.9999 10.6066 59.9999 11.2054V60.0006H54.2168V11.2054Z"
        fill={mainColor}
      />
      <path
        d="M0 42.2894C0 41.6906 0.485474 41.2051 1.08434 41.2051H4.70309C5.30195 41.2051 5.78743 41.6906 5.78743 42.2894V59.8534H0V42.2894Z"
        fill={mutedColor}
      />
    </svg>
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
  const maxPageButtons = 7;
  const pageStart = Math.max(
    1,
    Math.min(
      activities.page - Math.floor(maxPageButtons / 2),
      Math.max(1, activities.totalPages - maxPageButtons + 1),
    ),
  );
  const pageEnd = Math.min(activities.totalPages, pageStart + maxPageButtons - 1);
  const pageNumbers = Array.from(
    { length: Math.max(0, pageEnd - pageStart + 1) },
    (_, i) => pageStart + i,
  );

  return (
    <div className="space-y-6">
      {/* Header Row matching app.netzero2050.vn */}
      <div className="flex flex-wrap items-center gap-4">
        <h1 className="text-[20px] font-bold uppercase tracking-tight text-brand-navy">
          BẢNG TÓM TẮT
        </h1>

        <div className="relative inline-flex items-center">
          <select
            id="dashboard-year-select"
            aria-label="Chọn năm kiểm kê"
            value={year}
            onChange={(e) => {
              const nextYear = Number(e.target.value);
              setYear(nextYear);
              void refreshDashboard({ year: nextYear, page: 1 });
            }}
            className="nz-select-pill appearance-none pl-4 pr-10 text-sm font-medium shadow-sm focus:border-brand-primary focus:outline-none"
          >
            {dashboard.availableYears.map((y) => (
              <option key={y} value={y}>
                Năm {y}
              </option>
            ))}
          </select>
          <Calendar
            className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-navy"
            aria-hidden="true"
          />
        </div>

        {loading && (
          <Loader2
            className="h-4 w-4 animate-spin text-brand-primary"
            aria-label="Đang tải dữ liệu"
          />
        )}
      </div>

      {/* 4 KPI Cards matching app.netzero2050.vn */}
      <div className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* Card 1: 1:1 Legacy Total Gradient Card with union.png cloud behind number & unit */}
        <article className="nz-card-total flex h-full flex-col items-center justify-between rounded-2xl p-5 text-center text-white shadow-sm">
          <p className="text-base font-bold text-white">Tổng lượng khí thải</p>

          <div className="nz-cloud-badge mt-1 flex flex-col items-center justify-end pb-4 pt-12">
            <p className="text-2xl font-bold leading-none tracking-[0.04em] text-white tabular-nums">
              {formatViNumber(kpi.total, 2)}
            </p>
            <p className="mt-1.5 text-[15px] font-medium leading-none text-brand-navy">
              tấn CO<sub className="bottom-0">2</sub>e
            </p>
          </div>

          <div className="mt-2 grid w-full grid-cols-3 gap-2 pt-1 text-xs">
            <div>
              <p className="font-normal text-white">Phạm vi 1</p>
              <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white">
                <div className="h-full w-1/4 rounded-full bg-brand-navy" />
              </div>
            </div>
            <div>
              <p className="font-normal text-white">Phạm vi 2</p>
              <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white">
                <div className="h-full w-1/4 rounded-full bg-brand-navy" />
              </div>
            </div>
            <div>
              <p className="font-normal text-white">Phạm vi 3</p>
              <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white">
                <div className="h-full w-1/4 rounded-full bg-brand-navy" />
              </div>
            </div>
          </div>
        </article>

        {/* Card 2: Scope 1 */}
        <article className="flex h-full flex-col justify-between rounded-2xl bg-white p-6 shadow-sm">
          <div className="flex flex-1 flex-col justify-between">
            <p className="text-sm font-normal text-sky-500">Phạm vi 1</p>
            <div className="my-2 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-[28px] font-bold leading-tight tracking-tight text-brand-navy tabular-nums">
                  {formatViNumber(kpi.scope1, 2)}
                </p>
                <span className="mt-0.5 block text-right text-sm text-brand-navy">
                  tấn CO<sub className="bottom-0">2</sub>e
                </span>
              </div>
              <ScopeBarsSparkline
                mainColor="#1890FF"
                mutedColor="rgba(24, 144, 255, 0.5)"
              />
            </div>
          </div>
          <ScopeDeltaRow current={kpi.scope1} previous={kpi.prevScope1} />
        </article>

        {/* Card 3: Scope 2 */}
        <article className="flex h-full flex-col justify-between rounded-2xl bg-white p-6 shadow-sm">
          <div className="flex flex-1 flex-col justify-between">
            <p className="text-sm font-normal text-green-600">Phạm vi 2</p>
            <div className="my-2 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-[28px] font-bold leading-tight tracking-tight text-brand-navy tabular-nums">
                  {formatViNumber(kpi.scope2, 2)}
                </p>
                <span className="mt-0.5 block text-right text-sm text-brand-navy">
                  tấn CO<sub className="bottom-0">2</sub>e
                </span>
              </div>
              <ScopeBarsSparkline mainColor="#04B301" mutedColor="#BEEDBE" />
            </div>
          </div>
          <ScopeDeltaRow current={kpi.scope2} previous={kpi.prevScope2} />
        </article>

        {/* Card 4: Scope 3 */}
        <article className="flex h-full flex-col justify-between rounded-2xl bg-white p-6 shadow-sm">
          <div className="flex flex-1 flex-col justify-between">
            <p className="text-sm font-normal text-scope-three">Phạm vi 3</p>
            <div className="my-2 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-[28px] font-bold leading-tight tracking-tight text-brand-navy tabular-nums">
                  {formatViNumber(kpi.scope3, 2)}
                </p>
                <span className="mt-0.5 block text-right text-sm text-brand-navy">
                  tấn CO<sub className="bottom-0">2</sub>e
                </span>
              </div>
              <ScopeBarsSparkline
                mainColor="#FF2222"
                mutedColor="rgba(255, 34, 34, 0.5)"
              />
            </div>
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
      <section className="rounded-2xl bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="nz-text-gradient text-title-card font-bold">
            Hoạt động mới nhất
          </h2>

          <div className="relative">
            <select
              id="activity-company-filter"
              aria-label="Lọc hoạt động theo cơ sở"
              value={activityCompanyId}
              onChange={(e) => {
                const cid = e.target.value;
                setActivityCompanyId(cid);
                void refreshDashboard({ activityCompanyId: cid, page: 1 });
              }}
              className="nz-select-pill appearance-none pl-4 pr-9 text-sm font-medium shadow-sm focus:border-brand-primary focus:outline-none"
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
