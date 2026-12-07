"use client";

import { ChevronDown } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  LabelList,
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
import { formatViNumber } from "@/lib/format";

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
  "#1890FF",
  "#52C41A",
  "#FAAD14",
  "#FF4D4F",
  "#722ED1",
  "#13C2C2",
];

function formatTooltipValue(value: unknown): string {
  const num = typeof value === "number" ? value : Number(value ?? 0);
  return `${formatViNumber(Number.isFinite(num) ? num : 0, 2)} tấn CO2e`;
}

function formatBarTopLabel(value: unknown): string {
  const num = typeof value === "number" ? value : Number(value ?? 0);
  if (!Number.isFinite(num) || num <= 0) return "";
  return formatViNumber(num, 2);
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
    label: `Tháng ${pt.monthNum}`,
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
      {/* Chart 1: Full-width Monthly Emission Trend matching app.netzero2050.vn */}
      <section className="rounded-2xl bg-white p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h2 className="nz-text-gradient text-title-card font-bold">
            Xu hướng phát thải
          </h2>

          <div className="relative">
            <select
              id="chart-company-filter"
              aria-label="Chọn cơ sở cho biểu đồ xu hướng"
              value={chartCompanyId}
              onChange={(e) => onChangeChartCompany(e.target.value)}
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

        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={monthlyData}
              margin={{ top: 24, right: 16, left: 10, bottom: 4 }}
            >
              <CartesianGrid vertical={false} stroke="#CCCCCC" />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 12, fill: "#0E253C" }}
                axisLine={{ stroke: "#CCCCCC" }}
                tickLine={false}
              />
              <YAxis
                width={108}
                tickFormatter={(v: number) => formatViNumber(v, 2)}
                tick={{ fontSize: 12, fill: "#0E253C" }}
                axisLine={false}
                tickLine={false}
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
                fill="#00CC00"
                radius={[4, 4, 0, 0]}
                maxBarSize={22}
                isAnimationActive={false}
              >
                <LabelList
                  dataKey="total"
                  position="top"
                  formatter={formatBarTopLabel}
                  style={{ fontSize: 11, fill: "#334155", fontWeight: 500 }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Chart 2: Full-width Yearly by Company matching app.netzero2050.vn */}
      <section className="rounded-2xl bg-white p-5 shadow-sm">
        <div className="mb-4">
          <h2 className="nz-text-gradient text-title-card font-bold">
            Phát thải theo năm của từng cơ sở
          </h2>
        </div>

        {companies.length === 0 ? (
          <div className="flex h-64 items-center justify-center rounded-xl bg-slate-50 text-caption-pill text-slate-500">
            Chưa có dữ liệu cơ sở để hiển thị biểu đồ.
          </div>
        ) : (
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={yearlyData}
                margin={{ top: 24, right: 16, left: 10, bottom: 4 }}
              >
                <CartesianGrid vertical={false} stroke="#E0E0E0" />
                <XAxis
                  dataKey="year"
                  tick={{ fontSize: 12, fill: "#0E253C" }}
                  axisLine={{ stroke: "#CCCCCC" }}
                  tickLine={false}
                />
                <YAxis
                  width={104}
                  tickFormatter={(v: number) => formatViNumber(v, 0)}
                  tick={{ fontSize: 12, fill: "#0E253C" }}
                  axisLine={false}
                  tickLine={false}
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
                    radius={[4, 4, 0, 0]}
                    maxBarSize={56}
                    isAnimationActive={false}
                  >
                    <LabelList
                      dataKey={c.id}
                      position="top"
                      formatter={formatBarTopLabel}
                      style={{ fontSize: 11, fill: "#334155", fontWeight: 500 }}
                    />
                  </Bar>
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* Chart 3: Full-width Stacked Bar Yearly by Company matching app.netzero2050.vn */}
      <section className="rounded-2xl bg-white p-5 shadow-sm">
        <div className="mb-4">
          <h2 className="nz-text-gradient text-title-card font-bold">
            Biểu đồ cột chồng phát thải theo năm của từng cơ sở
          </h2>
        </div>

        {companies.length === 0 ? (
          <div className="flex h-64 items-center justify-center rounded-xl bg-slate-50 text-caption-pill text-slate-500">
            Chưa có dữ liệu cơ sở để hiển thị biểu đồ.
          </div>
        ) : (
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={yearlyData}
                margin={{ top: 24, right: 16, left: 10, bottom: 4 }}
              >
                <CartesianGrid vertical={false} stroke="#E0E0E0" />
                <XAxis
                  dataKey="year"
                  tick={{ fontSize: 12, fill: "#0E253C" }}
                  axisLine={{ stroke: "#CCCCCC" }}
                  tickLine={false}
                />
                <YAxis
                  width={104}
                  tickFormatter={(v: number) => formatViNumber(v, 0)}
                  tick={{ fontSize: 12, fill: "#0E253C" }}
                  axisLine={false}
                  tickLine={false}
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
                    maxBarSize={64}
                    isAnimationActive={false}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>
    </div>
  );
}
