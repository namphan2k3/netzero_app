"use client";

import { useCallback, useEffect, useState } from "react";
import { Calendar, ChevronDown, FileSpreadsheet, FileText, XCircle } from "lucide-react";
import { ToastBanner, type ToastMessage } from "@/components/ui/toast-banner";
import { formatViNumber } from "@/lib/format";

const DEFAULT_RESULT_DESCRIPTION =
  "Đây là bảng tương tác cho phép theo dõi và phân tích dữ liệu kiểm kê khí nhà kính (GHG) của doanh nghiệp bạn. Người dùng có thể lọc kết quả theo năm báo cáo và cơ sở phát thải để thực hiện phân tích chi tiết. Dữ liệu được trình bày tuân thủ các tiêu chuẩn quốc tế như ISO 14064 và Giao thức GHG, nhằm đảm bảo tính chính xác và đáp ứng yêu cầu trong công tác lập báo cáo phát thải.";

interface ResultActivityRow {
  emissionId: string;
  activityName: string;
  scopeSlug: string;
  totalTco2e: number;
  percentage: number;
}

interface ResultScopeGroup {
  parentScopeId: string;
  parentScopeName: string;
  parentScopeSlug: string;
  subtotalTco2e: number;
  items: ResultActivityRow[];
}

interface ResultsBundle {
  year: number | null;
  companyId: string | null;
  scopeId: string | null;
  availableYears: number[];
  totalEmissions: number;
  greenAbsorption: number;
  groups: ResultScopeGroup[];
  filterScopes: Array<{ id: string; name: string; slug: string }>;
}

interface CompanyOption {
  id: string;
  name: string;
  canExport: boolean;
}

export function ResultsView({ description }: { description?: string }) {
  const [results, setResults] = useState<ResultsBundle | null>(null);
  const [companies, setCompanies] = useState<CompanyOption[]>([]);
  const [canExport, setCanExport] = useState(false);
  const [loading, setLoading] = useState(true);

  const [year, setYear] = useState("");
  const [companyId, setCompanyId] = useState("");
  const [scopeId, setScopeId] = useState("");
  const [exporting, setExporting] = useState<"pdf" | "xlsx" | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = useCallback(
    (tone: "success" | "error" | "info", message: string) => {
      setToast({ id: String(Date.now()), tone, message });
    },
    [],
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (year) qs.set("year", year);
      if (companyId) qs.set("companyId", companyId);
      if (scopeId) qs.set("scopeId", scopeId);

      const res = await fetch(`/api/results?${qs.toString()}`);
      const json = (await res.json()) as {
        ok: boolean;
        results?: ResultsBundle;
        companies?: CompanyOption[];
        canExport?: boolean;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.results) {
        notify("error", json.error ?? "Không thể tải bảng kết quả phát thải.");
        return;
      }
      const nextCompanies = json.companies ?? [];
      setCompanies(nextCompanies);
      // 1:1 ResultController::index — lock to first company by default (no "All companies")
      if (!companyId && nextCompanies.length > 0) {
        setCompanyId(nextCompanies[0]!.id);
        return;
      }
      setResults(json.results);
      setCanExport(Boolean(json.canExport));
    } catch {
      notify("error", "Lỗi kết nối khi tải kết quả phát thải.");
    } finally {
      setLoading(false);
    }
  }, [year, companyId, scopeId, notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleExportClick(format: "pdf" | "xlsx") {
    if (!canExport) {
      notify("error", "Bạn chưa được cấp quyền xuất báo cáo cho cơ sở này.");
      return;
    }
    if (exporting) return;

    setExporting(format);
    try {
      const qs = new URLSearchParams({ format });
      if (year) qs.set("year", year);
      if (companyId) qs.set("companyId", companyId);
      if (scopeId) qs.set("scopeId", scopeId);

      const res = await fetch(`/api/reports/results?${qs.toString()}`);
      if (!res.ok) {
        const errJson = (await res.json().catch(() => ({}))) as {
          error?: string;
        };
        notify(
          "error",
          errJson.error ?? "Không thể xuất báo cáo. Vui lòng thử lại.",
        );
        return;
      }

      const blob = await res.blob();
      const cd = res.headers.get("content-disposition") ?? "";
      const match = cd.match(/filename="([^"]+)"/i);
      const fallbackName =
        format === "pdf"
          ? "bao-cao-tong-netzero.pdf"
          : "bao-cao-chi-tiet-netzero.xlsx";
      const downloadName = match?.[1] ?? fallbackName;

      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = objectUrl;
      anchor.download = downloadName;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(objectUrl);

      notify(
        "success",
        format === "pdf"
          ? `Đã xuất báo cáo tổng PDF (${downloadName}).`
          : `Đã xuất báo cáo chi tiết Excel (${downloadName}).`,
      );
    } catch {
      notify("error", "Lỗi kết nối khi tải xuống báo cáo.");
    } finally {
      setExporting(null);
    }
  }

  const defaultCompanyId = companies[0]?.id ?? "";

  return (
    <div className="space-y-6">
      {/* Top 2-col Header matching app.netzero2050.vn/ket-qua-phat-thai 1:1 */}
      <section className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
        <div className="flex flex-col justify-center space-y-2.5 lg:col-span-6">
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            KẾT QUẢ PHÁT THẢI
          </h1>
          <p className="text-sm leading-relaxed text-slate-600">
            {description || DEFAULT_RESULT_DESCRIPTION}
          </p>
        </div>

        {/* Right: 1:1 Legacy Green Cloud Card with 3 white rounded-[12px] filter pills */}
        <div className="nz-card-total rounded-2xl px-6 py-7 text-white shadow-sm lg:col-span-6">
          <div className="flex flex-col items-center justify-between gap-5 sm:flex-row">
            <div className="flex flex-1 flex-col items-center">
              <p className="mb-1.5 text-center text-base font-bold text-white">
                Tổng lượng khí thải
              </p>
              <div className="nz-cloud-badge flex flex-col items-center justify-end pb-4 pt-12">
                <div className="text-center text-2xl font-bold leading-none tracking-[0.04em] text-white tabular-nums">
                  {formatViNumber(results?.totalEmissions ?? 0, 2)}
                </div>
                <p className="mt-1.5 text-center text-[15px] font-medium leading-none text-white">
                  tấn CO<sub className="bottom-0">2</sub>e
                </p>
              </div>
            </div>

            <div className="flex w-full shrink-0 flex-col gap-3 sm:w-[168px]">
              <div className="relative">
                <select
                  aria-label="Lọc năm"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  className="nz-select-pill w-full appearance-none pl-4 pr-9 text-center text-sm font-medium shadow-sm outline-none [text-align-last:center] focus:ring-2 focus:ring-white/60"
                >
                  <option value="">Các năm</option>
                  {(results?.availableYears ?? []).map((y) => (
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
                  aria-label="Lọc cơ sở"
                  value={companyId}
                  onChange={(e) => setCompanyId(e.target.value)}
                  className="nz-select-pill w-full appearance-none truncate pl-4 pr-9 text-center text-sm font-medium shadow-sm outline-none [text-align-last:center] focus:ring-2 focus:ring-white/60"
                >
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

              <div className="relative">
                <select
                  aria-label="Lọc nguồn phát thải"
                  value={scopeId}
                  onChange={(e) => setScopeId(e.target.value)}
                  className="nz-select-pill w-full appearance-none truncate pl-4 pr-9 text-center text-sm font-medium shadow-sm outline-none [text-align-last:center] focus:ring-2 focus:ring-white/60"
                >
                  <option value="">Tất cả nguồn</option>
                  {(results?.filterScopes ?? []).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-navy"
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Grouped Summary Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        {/* Toolbar with 3 rounded-[12px] buttons matching result.css */}
        <div className="mb-4 flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            disabled={exporting !== null}
            onClick={() => void handleExportClick("pdf")}
            className="nz-btn-green inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm shadow-sm disabled:cursor-wait disabled:opacity-65"
          >
            <FileText className="h-4 w-4" />
            {exporting === "pdf" ? "Đang xuất PDF..." : "Xuất báo cáo tổng"}
          </button>
          <button
            type="button"
            disabled={exporting !== null}
            onClick={() => void handleExportClick("xlsx")}
            className="nz-btn-green inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm shadow-sm disabled:cursor-wait disabled:opacity-65"
          >
            <FileSpreadsheet className="h-4 w-4" />
            {exporting === "xlsx"
              ? "Đang xuất Excel..."
              : "Xuất báo cáo chi tiết"}
          </button>
          <button
            type="button"
            onClick={() => {
              setYear("");
              setCompanyId(defaultCompanyId);
              setScopeId("");
            }}
            className="nz-btn-danger inline-flex items-center gap-2 px-4 py-2 text-sm"
          >
            <span>Xóa tất cả bộ lọc</span>
            <XCircle className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {loading && !results ? (
          <div className="h-48 animate-pulse rounded-xl bg-slate-100" />
        ) : (
          <>
            {/* Desktop Table matching legacy result_table.blade.php (bordered + green absorption row) */}
            <div className="hidden overflow-x-auto md:block">
              <table className="saas-table-bordered w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="bg-slate-100 text-sm font-bold text-slate-800">
                    <th className="w-48 px-4 py-3.5">Phạm vi</th>
                    <th className="px-4 py-3.5">Nguồn phát thải</th>
                    <th className="w-52 px-4 py-3.5 text-center">
                      Lượng phát thải
                    </th>
                    <th className="w-28 px-4 py-3.5 text-right">%</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {!results || results.groups.length === 0 ? (
                    <tr>
                      <td
                        colSpan={4}
                        className="px-4 py-8 text-center text-sm text-slate-500"
                      >
                        Chưa có dữ liệu phát thải hoàn thiện cho bộ lọc hiện tại.
                      </td>
                    </tr>
                  ) : (
                    results.groups.map((group) =>
                      group.items.map((item, idx) => (
                        <tr
                          key={`${group.parentScopeId}-${item.emissionId}`}
                          className="hover:bg-slate-50/80"
                        >
                          {idx === 0 ? (
                            <td
                              rowSpan={group.items.length}
                              className="border-r border-slate-200 bg-slate-50/60 px-4 py-3.5 align-middle font-bold text-slate-900"
                            >
                              {group.parentScopeName}
                            </td>
                          ) : null}
                          <td className="px-4 py-3.5 text-slate-800">
                            {item.activityName}
                          </td>
                          <td className="px-4 py-3.5 text-right font-semibold tabular-nums text-slate-900">
                            {formatViNumber(item.totalTco2e, 2)}
                          </td>
                          <td className="px-4 py-3.5 text-right tabular-nums text-slate-600">
                            {formatViNumber(item.percentage, 2)}%
                          </td>
                        </tr>
                      )),
                    )
                  )}
                </tbody>
                <tfoot>
                  <tr className="border-t-2 border-slate-300 bg-white font-bold text-slate-900">
                    <td colSpan={2} className="px-4 py-3.5 text-center uppercase">
                      TỔNG LƯỢNG PHÁT THẢI
                    </td>
                    <td className="px-4 py-3.5 text-right text-base tabular-nums text-slate-900">
                      {formatViNumber(results?.totalEmissions ?? 0, 2)}
                    </td>
                    <td className="px-4 py-3.5 text-right tabular-nums text-slate-900">
                      100%
                    </td>
                  </tr>
                  <tr className="border-t border-slate-200 bg-white font-bold text-slate-900">
                    <td colSpan={2} className="px-4 py-3.5 text-center uppercase">
                      HẤP THỤ TỪ CÂY XANH
                    </td>
                    <td className="px-4 py-3.5 text-right text-base tabular-nums text-slate-900">
                      {formatViNumber(results?.greenAbsorption ?? 0, 2)}
                    </td>
                    <td className="px-4 py-3.5" />
                  </tr>
                </tfoot>
              </table>
            </div>

            {/* Mobile Stacked View */}
            <div className="space-y-4 md:hidden">
              {!results || results.groups.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-500">
                  Chưa có dữ liệu phát thải hoàn thiện cho bộ lọc hiện tại.
                </p>
              ) : (
                results.groups.map((group) => (
                  <div
                    key={group.parentScopeId}
                    className="overflow-hidden rounded-xl border border-slate-200"
                  >
                    <div className="bg-emerald-50 px-4 py-2.5 text-sm font-bold text-slate-900">
                      {group.parentScopeName}
                    </div>
                    <div className="divide-y divide-slate-100">
                      {group.items.map((item) => (
                        <div
                          key={item.emissionId}
                          className="flex items-center justify-between gap-2 px-4 py-3 text-sm"
                        >
                          <span className="text-slate-700">
                            {item.activityName}
                          </span>
                          <div className="text-right">
                            <p className="font-bold tabular-nums text-slate-900">
                              {formatViNumber(item.totalTco2e, 2)}
                            </p>
                            <p className="text-xs text-slate-500">
                              {formatViNumber(item.percentage, 2)}%
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))
              )}

              <div className="rounded-xl bg-emerald-50 p-4">
                <div className="flex items-center justify-between text-sm font-bold text-slate-900">
                  <span>TỔNG LƯỢNG PHÁT THẢI</span>
                  <span className="tabular-nums text-brand-primary">
                    {formatViNumber(results?.totalEmissions ?? 0, 2)} t CO₂e
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between border-t border-emerald-200 pt-2 text-sm font-bold text-emerald-800">
                  <span>HẤP THỤ TỪ CÂY XANH</span>
                  <span className="tabular-nums">
                    {formatViNumber(results?.greenAbsorption ?? 0, 2)} t CO₂e
                  </span>
                </div>
              </div>
            </div>
          </>
        )}
      </section>

      <ToastBanner toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
