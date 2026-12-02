"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type {
  MonthlyEmissionPoint,
  YearlyCompanyEmissionRow,
} from "@/features/emissions/schema";
import { formatViCompact, formatViNumber } from "@/lib/format";

interface CompanyOption {
  id: string;
  name: string;
}

interface EmissionChartsProps {
  year: number;
  companies: CompanyOption[];
  chartCompanyId: string;
  onChangeChartCompany: (companyId: string) => void;
  monthlySeries: MonthlyEmissionPoint[];
  yearlyByCompany: YearlyCompanyEmissionRow[];
}

const COMPANY_BAR_COLORS = [
  "#059669",
  "#0284C7",
  "#D97706",
  "#7C3AED",
  "#E11D48",
  "#0D9488",
];

function formatTooltipValue(value: unknown): string {
  const num = typeof value === "number" ? value : Number(value ?? 0);
  return `${formatViNumber(Number.isFinite(num) ? num : 0, 3)} tấn CO2e`;
}

export function EmissionCharts({
  year,
  companies,
  chartCompanyId,
  onChangeChartCompany,
  monthlySeries,
  yearlyByCompany,
}: EmissionChartsProps) {
  const monthlyData = monthlySeries.map((pt) => ({
    label: `T${pt.monthNum}`,
    fullLabel: `Tháng ${pt.monthNum}/${year}`,
    total: pt.totalTco2e,
  }));

  const yearlyData = yearlyByCompany.map((row) => {
    const entry: Record<string, string | number> = { year: String(row.year) };
    for (const c of companies) {
      entry[c.id] = row.totalsByCompany[c.id] ?? 0;
    }
    return entry;
  });

  return (
    <div className="space-y-6">
      {/* Chart 1: Monthly Emission Trend */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-title-card font-bold text-slate-900">
              Xu hướng phát thải theo tháng ({year})
            </h2>
            <p className="text-caption-min text-slate-500">
              Đơn vị: tấn CO2e — tổng hợp từ các hồ sơ kiểm kê đã xác nhận
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="chart-company-filter"
              className="shrink-0 text-caption-min font-semibold text-slate-600"
            >
              Cơ sở:
            </label>
            <select
              id="chart-company-filter"
              value={chartCompanyId}
              onChange={(e) => onChangeChartCompany(e.target.value)}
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

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={monthlyData}
              margin={{ top: 10, right: 16, left: 8, bottom: 4 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 12, fill: "#475569" }}
                axisLine={{ stroke: "#CBD5E1" }}
              />
              <YAxis
                width={68}
                tickFormatter={(v: number) => formatViCompact(v)}
                tick={{ fontSize: 12, fill: "#475569" }}
                axisLine={{ stroke: "#CBD5E1" }}
              />
              <Tooltip
                formatter={(val) => [formatTooltipValue(val), "Tổng phát thải"]}
                labelFormatter={(_label, payload) =>
                  (payload?.[0]?.payload as { fullLabel?: string } | undefined)
                    ?.fullLabel ?? ""
                }
                contentStyle={{
                  borderRadius: "12px",
                  borderColor: "#E2E8F0",
                  fontSize: "13px",
                }}
              />
              <Bar
                dataKey="total"
                name="Phát thải (tấn CO2e)"
                fill="#059669"
                radius={[6, 6, 0, 0]}
                maxBarSize={42}
                isAnimationActive={false}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Chart 2 & Chart 3: Yearly by Company (Grouped & Stacked) */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4">
            <h2 className="text-title-card font-bold text-slate-900">
              Phát thải theo năm của từng cơ sở
            </h2>
            <p className="text-caption-min text-slate-500">
              So sánh phát thải hàng năm giữa các cơ sở trực thuộc (tấn CO2e)
            </p>
          </div>

          {companies.length === 0 ? (
            <div className="flex h-64 items-center justify-center rounded-xl bg-slate-50 text-caption-pill text-slate-500">
              Chưa có dữ liệu cơ sở để hiển thị biểu đồ.
            </div>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={yearlyData}
                  margin={{ top: 10, right: 16, left: 8, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis
                    dataKey="year"
                    tick={{ fontSize: 12, fill: "#475569" }}
                    axisLine={{ stroke: "#CBD5E1" }}
                  />
                  <YAxis
                    width={68}
                    tickFormatter={(v: number) => formatViCompact(v)}
                    tick={{ fontSize: 12, fill: "#475569" }}
                    axisLine={{ stroke: "#CBD5E1" }}
                  />
                  <Tooltip
                    formatter={(val, name) => [
                      formatTooltipValue(val),
                      String(name),
                    ]}
                    contentStyle={{
                      borderRadius: "12px",
                      borderColor: "#E2E8F0",
                      fontSize: "13px",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  {companies.map((c, idx) => (
                    <Bar
                      key={c.id}
                      dataKey={c.id}
                      name={c.name}
                      fill={COMPANY_BAR_COLORS[idx % COMPANY_BAR_COLORS.length]}
                      radius={[5, 5, 0, 0]}
                      maxBarSize={44}
                      isAnimationActive={false}
                    />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4">
            <h2 className="text-title-card font-bold text-slate-900">
              Biểu đồ cột chồng phát thải theo năm
            </h2>
            <p className="text-caption-min text-slate-500">
              Tỷ trọng đóng góp phát thải cộng dồn của các cơ sở theo từng năm
            </p>
          </div>

          {companies.length === 0 ? (
            <div className="flex h-64 items-center justify-center rounded-xl bg-slate-50 text-caption-pill text-slate-500">
              Chưa có dữ liệu cơ sở để hiển thị biểu đồ.
            </div>
          ) : (
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={yearlyData}
                  margin={{ top: 10, right: 16, left: 8, bottom: 4 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis
                    dataKey="year"
                    tick={{ fontSize: 12, fill: "#475569" }}
                    axisLine={{ stroke: "#CBD5E1" }}
                  />
                  <YAxis
                    width={68}
                    tickFormatter={(v: number) => formatViCompact(v)}
                    tick={{ fontSize: 12, fill: "#475569" }}
                    axisLine={{ stroke: "#CBD5E1" }}
                  />
                  <Tooltip
                    formatter={(val, name) => [
                      formatTooltipValue(val),
                      String(name),
                    ]}
                    contentStyle={{
                      borderRadius: "12px",
                      borderColor: "#E2E8F0",
                      fontSize: "13px",
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: "12px" }} />
                  {companies.map((c, idx) => (
                    <Bar
                      key={c.id}
                      dataKey={c.id}
                      name={c.name}
                      stackId="company-total"
                      fill={COMPANY_BAR_COLORS[idx % COMPANY_BAR_COLORS.length]}
                      maxBarSize={48}
                      isAnimationActive={false}
                    />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
