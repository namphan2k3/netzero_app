"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Flame,
  Globe2,
  Loader2,
  Zap,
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

function DeltaBadge({
  current,
  previous,
  year,
}: {
  current: number;
  previous: number;
  year: number;
}) {
  if (previous <= 0) {
    return (
      <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-caption-min font-medium text-slate-600">
        Chưa có dữ liệu năm {year - 1}
      </span>
    );
  }
  const delta = calcPercentDelta(current, previous);
  const isIncrease = delta.direction === "up";
  const isNeutral = delta.direction === "flat";
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-caption-min font-bold ${
        isNeutral
          ? "bg-slate-100 text-slate-600"
          : isIncrease
            ? "bg-rose-50 text-rose-700"
            : "bg-emerald-50 text-emerald-700"
      }`}
    >
      {!isNeutral &&
        (isIncrease ? (
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <ArrowDownRight className="h-3.5 w-3.5" aria-hidden="true" />
        ))}
      <span>
        {isIncrease ? "+" : "-"}
        {formatViNumber(delta.percent, 1)}% so với {year - 1}
      </span>
    </span>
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

  const { kpi } = dashboard;
  const totalForShare = kpi.total > 0 ? kpi.total : 1;
  const scope1Pct = Math.min(100, Math.round((kpi.scope1 / totalForShare) * 100));
  const scope2Pct = Math.min(100, Math.round((kpi.scope2 / totalForShare) * 100));
  const scope3Pct = Math.min(100, Math.round((kpi.scope3 / totalForShare) * 100));

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-heading-section font-black tracking-tight text-slate-900">
            BẢNG TÓM TẮT
          </h1>
          <p className="text-body-sub text-slate-600">
            Tổng quan phát thải khí nhà kính doanh nghiệp năm {year}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {loading && (
            <Loader2
              className="h-4 w-4 animate-spin text-brand-primary"
              aria-label="Đang tải dữ liệu"
            />
          )}
          <div className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 shadow-sm">
            <Calendar className="h-4 w-4 text-brand-primary" aria-hidden="true" />
            <label
              htmlFor="dashboard-year-select"
              className="text-caption-min font-semibold text-slate-600"
            >
              Năm kiểm kê:
            </label>
            <select
              id="dashboard-year-select"
              value={year}
              onChange={(e) => {
                const nextYear = Number(e.target.value);
                setYear(nextYear);
                void refreshDashboard({ year: nextYear, page: 1 });
              }}
              className="bg-transparent text-caption-pill font-bold text-slate-900 focus:outline-none"
            >
              {dashboard.availableYears.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* Highlight Total Card */}
        <article className="flex flex-col justify-between rounded-2xl bg-gradient-to-br from-brand-primary to-brand-primary-hover p-5 text-white shadow-md">
          <div>
            <p className="text-caption-pill font-semibold text-emerald-100">
              Tổng lượng khí thải
            </p>
            <p className="mt-2 text-heading-section font-black tracking-tight text-white">
              {formatViNumber(kpi.total, 2)}
            </p>
            <p className="text-caption-min font-medium text-emerald-100">
              tấn CO2e
            </p>
          </div>

          <div className="mt-4 space-y-2 border-t border-white/20 pt-3 text-caption-min">
            <div className="flex items-center justify-between gap-2">
              <span className="text-emerald-100">Phạm vi 1</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/20">
                <div
                  className="h-full rounded-full bg-white"
                  style={{ width: `${scope1Pct}%` }}
                />
              </div>
              <span className="w-9 text-right font-bold">{scope1Pct}%</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-emerald-100">Phạm vi 2</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/20">
                <div
                  className="h-full rounded-full bg-sky-200"
                  style={{ width: `${scope2Pct}%` }}
                />
              </div>
              <span className="w-9 text-right font-bold">{scope2Pct}%</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-emerald-100">Phạm vi 3</span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/20">
                <div
                  className="h-full rounded-full bg-amber-200"
                  style={{ width: `${scope3Pct}%` }}
                />
              </div>
              <span className="w-9 text-right font-bold">{scope3Pct}%</span>
            </div>
          </div>
        </article>

        {/* Scope 1 */}
        <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-caption-pill font-bold text-slate-600">
                Phạm vi 1
              </p>
              <p className="text-caption-min text-slate-500">
                Phát thải trực tiếp
              </p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-primary-light text-brand-primary">
              <Flame className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>
          <div className="my-4">
            <p className="text-heading-section font-black text-slate-900">
              {formatViNumber(kpi.scope1, 2)}
            </p>
            <p className="text-caption-min font-medium text-slate-500">
              tấn CO2e
            </p>
          </div>
          <DeltaBadge
            current={kpi.scope1}
            previous={kpi.prevScope1}
            year={year}
          />
        </article>

        {/* Scope 2 */}
        <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-caption-pill font-bold text-slate-600">
                Phạm vi 2
              </p>
              <p className="text-caption-min text-slate-500">
                Phát thải gián tiếp năng lượng
              </p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-scope-two">
              <Zap className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>
          <div className="my-4">
            <p className="text-heading-section font-black text-slate-900">
              {formatViNumber(kpi.scope2, 2)}
            </p>
            <p className="text-caption-min font-medium text-slate-500">
              tấn CO2e
            </p>
          </div>
          <DeltaBadge
            current={kpi.scope2}
            previous={kpi.prevScope2}
            year={year}
          />
        </article>

        {/* Scope 3 */}
        <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-caption-pill font-bold text-slate-600">
                Phạm vi 3
              </p>
              <p className="text-caption-min text-slate-500">
                Chuỗi giá trị gián tiếp khác
              </p>
            </div>
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-scope-warn">
              <Globe2 className="h-5 w-5" aria-hidden="true" />
            </span>
          </div>
          <div className="my-4">
            <p className="text-heading-section font-black text-slate-900">
              {formatViNumber(kpi.scope3, 2)}
            </p>
            <p className="text-caption-min font-medium text-slate-500">
              tấn CO2e
            </p>
          </div>
          <DeltaBadge
            current={kpi.scope3}
            previous={kpi.prevScope3}
            year={year}
          />
        </article>
      </div>

      {/* 3 Recharts Charts */}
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

      {/* Recent Activities */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-primary-light text-brand-primary">
              <Activity className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-title-card font-bold text-slate-900">
                Hoạt động mới nhất
              </h2>
              <p className="text-caption-min text-slate-500">
                Hiển thị {dashboard.activities.items.length} /{" "}
                {dashboard.activities.total} bản ghi kiểm kê gần đây
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="activity-company-filter"
              className="shrink-0 text-caption-min font-semibold text-slate-600"
            >
              Lọc cơ sở:
            </label>
            <select
              id="activity-company-filter"
              value={activityCompanyId}
              onChange={(e) => {
                const cid = e.target.value;
                setActivityCompanyId(cid);
                void refreshDashboard({ activityCompanyId: cid, page: 1 });
              }}
              className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-caption-pill font-medium text-slate-800 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20"
            >
              <option value="">Tất cả cơ sở</option>
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {dashboard.activities.items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 py-10 text-center text-body-sub text-slate-500">
            Chưa có hoạt động kiểm kê nào được ghi nhận cho bộ lọc này.
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {dashboard.activities.items.map((item) => (
              <li key={item.id}>
                <Link
                  href={item.scopeHref}
                  prefetch={false}
                  className="group flex flex-col gap-2 py-3.5 transition hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between sm:px-2 sm:rounded-xl"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-body-sub font-semibold text-slate-900 group-hover:text-brand-primary">
                      {item.title}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-caption-min text-slate-500">
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                        {item.companyName}
                      </span>
                      <span className="rounded-md bg-brand-primary-light px-2 py-0.5 font-semibold text-brand-primary">
                        {item.scopeName}
                      </span>
                      <span>{formatViDateTime(item.createdAt)}</span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
                    <span className="text-caption-pill font-bold text-slate-900">
                      {formatViNumber(item.result, 3)} tấn CO2e
                    </span>
                    <ArrowRight
                      className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-brand-primary"
                      aria-hidden="true"
                    />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}

        {/* Pagination */}
        {dashboard.activities.totalPages > 1 && (
          <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
            <span className="text-caption-min text-slate-500">
              Trang {dashboard.activities.page} /{" "}
              {dashboard.activities.totalPages}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={dashboard.activities.page <= 1 || loading}
                onClick={() =>
                  void refreshDashboard({
                    page: dashboard.activities.page - 1,
                  })
                }
                className="btn-sm inline-flex items-center gap-1 border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                <span>Trước</span>
              </button>
              <button
                type="button"
                disabled={
                  dashboard.activities.page >= dashboard.activities.totalPages ||
                  loading
                }
                onClick={() =>
                  void refreshDashboard({
                    page: dashboard.activities.page + 1,
                  })
                }
                className="btn-sm inline-flex items-center gap-1 border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span>Sau</span>
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
