"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, FileSpreadsheet, Send, Upload } from "lucide-react";
import { ToastBanner, type ToastMessage } from "@/components/ui/toast-banner";
import type { SupportedScopeSlug } from "@/features/emissions/builders";
import { ActivityMetaCard } from "./activity-meta-card";
import {
  buildSubmitPayload,
  createInitialScopeStates,
  type AllScopeStates,
} from "./form-state-helpers";
import { CombustionFields } from "./forms/combustion-fields";
import { ElectricityFields } from "./forms/electricity-fields";
import { GreenTreeFields } from "./forms/green-tree-fields";
import { LeakFields } from "./forms/leak-fields";
import { ProcessFields } from "./forms/process-fields";
import { SteamFields } from "./forms/steam-fields";
import { InventoryTable } from "./inventory-table";
import { ScopeSummaryBanner } from "./scope-summary-banner";
import type {
  CompanyWithPerms,
  EditRecordData,
  ScopeWorkspacePayload,
} from "./types";

interface ScopeWorkspaceShellProps {
  scopeSlug: SupportedScopeSlug;
  editRecordId?: string;
}

function getDefaultDates() {
  const year = new Date().getFullYear();
  return {
    startDate: `${year}-01-01`,
    endDate: `${year}-12-31`,
  };
}

export function ScopeWorkspaceShell({
  scopeSlug,
  editRecordId,
}: ScopeWorkspaceShellProps) {
  const router = useRouter();
  const isEdit = Boolean(editRecordId);

  const [workspace, setWorkspace] = useState<ScopeWorkspacePayload | null>(null);
  const [companies, setCompanies] = useState<CompanyWithPerms[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Filters
  const [filterYear, setFilterYear] = useState("");
  const [filterCompanyId, setFilterCompanyId] = useState("");
  const [page, setPage] = useState(1);

  // Form states
  const [states, setStates] = useState<AllScopeStates | null>(null);
  const [companyId, setCompanyId] = useState("");
  const [startDate, setStartDate] = useState(() => getDefaultDates().startDate);
  const [endDate, setEndDate] = useState(() => getDefaultDates().endDate);
  const [note, setNote] = useState("");
  const [documentPath, setDocumentPath] = useState<string | null>(null);
  const [documentFileName, setDocumentFileName] = useState<string | null>(null);
  const [status, setStatus] = useState<0 | 1>(1);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const notify = useCallback(
    (tone: "success" | "error" | "info", message: string) => {
      setToast({ id: String(Date.now()), tone, message });
    },
    [],
  );

  const loadWorkspace = useCallback(
    async (opts?: { reinitForm?: boolean }) => {
      setLoading(true);
      try {
        const qs = new URLSearchParams({
          scopeSlug,
          page: String(page),
          pageSize: "10",
        });
        if (filterYear) qs.set("year", filterYear);
        if (filterCompanyId) qs.set("companyId", filterCompanyId);

        const [wsRes, editRes] = await Promise.all([
          fetch(`/api/emissions/workspace?${qs.toString()}`),
          editRecordId
            ? fetch(`/api/emissions/records/${encodeURIComponent(editRecordId)}`)
            : Promise.resolve(null),
        ]);

        const wsJson = (await wsRes.json()) as {
          ok: boolean;
          workspace?: ScopeWorkspacePayload;
          companies?: CompanyWithPerms[];
          error?: string;
        };
        if (!wsRes.ok || !wsJson.ok || !wsJson.workspace) {
          notify("error", wsJson.error ?? "Không thể tải dữ liệu kiểm kê.");
          return;
        }

        let editData: EditRecordData | null = null;
        if (editRes) {
          const editJson = (await editRes.json()) as {
            ok: boolean;
            data?: EditRecordData;
            error?: string;
          };
          if (!editRes.ok || !editJson.ok || !editJson.data) {
            notify("error", editJson.error ?? "Không tìm thấy bản ghi cần cập nhật.");
            return;
          }
          editData = editJson.data;
        }

        const listCompanies = wsJson.companies ?? [];
        setWorkspace(wsJson.workspace);
        setCompanies(listCompanies);

        if (opts?.reinitForm || !states) {
          const initialStates = createInitialScopeStates(
            wsJson.workspace.options,
            editData,
          );
          setStates(initialStates);

          if (editData) {
            const r = editData.record;
            setCompanyId(r.company_id ?? listCompanies[0]?.id ?? "");
            setStartDate(r.start_date?.slice(0, 10) ?? getDefaultDates().startDate);
            setEndDate(r.end_date?.slice(0, 10) ?? getDefaultDates().endDate);
            setNote(r.note ?? "");
            setDocumentPath(r.document_path ?? null);
            setDocumentFileName(null);
            setStatus(r.status);
          } else {
            const firstWritable =
              listCompanies.find((c) => c.permissions.canAdd) ??
              listCompanies[0];
            setCompanyId((prev) => prev || firstWritable?.id || "");
          }
        }
      } catch {
        notify("error", "Lỗi kết nối máy chủ khi tải dữ liệu phạm vi.");
      } finally {
        setLoading(false);
      }
    },
    [scopeSlug, page, filterYear, filterCompanyId, editRecordId, states, notify],
  );

  useEffect(() => {
    void loadWorkspace();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scopeSlug, page, filterYear, filterCompanyId, editRecordId]);

  const writableCompanies = companies.filter((c) =>
    isEdit ? c.permissions.canEdit : c.permissions.canAdd,
  );
  const canSubmit = writableCompanies.some((c) => c.id === companyId);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!workspace || !states) return;
    if (!companyId) {
      notify("error", "Vui lòng chọn cơ sở.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = buildSubmitPayload({
        scopeSlug,
        options: workspace.options,
        states,
        meta: {
          companyId,
          startDate,
          endDate,
          note,
          documentPath,
          status,
        },
      });

      const url = isEdit
        ? `/api/emissions/records/${encodeURIComponent(editRecordId!)}`
        : "/api/emissions/records";
      const res = await fetch(url, {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scopeSlug, payload }),
      });

      const json = (await res.json()) as {
        ok: boolean;
        count?: number;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        notify("error", json.error ?? "Không thể lưu dữ liệu kiểm kê.");
        return;
      }

      if (isEdit) {
        notify("success", "Đã cập nhật bản ghi kiểm kê thành công.");
        setTimeout(() => {
          router.push(workspace.meta.routePath);
        }, 700);
      } else {
        notify(
          "success",
          `Đã lưu thành công ${json.count ?? 1} bản ghi vào cơ sở dữ liệu.`,
        );
        setNote("");
        setDocumentPath(null);
        setDocumentFileName(null);
        setPage(1);
        await loadWorkspace({ reinitForm: true });
      }
    } catch {
      notify("error", "Lỗi kết nối khi lưu dữ liệu.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading && !workspace) {
    return (
      <div className="space-y-4">
        <div className="h-36 animate-pulse rounded-2xl bg-white/80" />
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="h-80 animate-pulse rounded-2xl bg-white/80 lg:col-span-7" />
          <div className="h-80 animate-pulse rounded-2xl bg-white/80 lg:col-span-5" />
        </div>
      </div>
    );
  }

  if (!workspace || !states) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">
        Không thể tải giao diện tính toán. Vui lòng thử tải lại trang.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {isEdit ? (
        <div>
          <Link
            href={workspace.meta.routePath}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-primary hover:underline"
          >
            <ArrowLeft className="h-4 w-4" />
            Quay lại bảng kiểm kê {workspace.meta.titleUpper}
          </Link>
        </div>
      ) : null}

      <ScopeSummaryBanner
        titleUpper={workspace.meta.titleUpper}
        metricLabel={workspace.meta.metricLabel}
        description={workspace.meta.description}
        note={workspace.meta.note}
        totalTco2e={workspace.totalTco2e}
        availableYears={workspace.availableYears}
        companies={companies}
        selectedYear={filterYear}
        selectedCompanyId={filterCompanyId}
        editMode={isEdit}
        onYearChange={(y) => {
          setFilterYear(y);
          setPage(1);
        }}
        onCompanyChange={(cid) => {
          setFilterCompanyId(cid);
          setPage(1);
        }}
      />

      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5">
        <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-12">
          {/* Left 7 cols: Activity Data Form */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-7">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <h2 className="text-base font-bold text-brand-primary">
                Nhập dữ liệu hoạt động
              </h2>

              {!isEdit ? (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      notify(
                        "info",
                        "Tính năng Tải file mẫu Excel (2 sheet Data + Reference) sẽ được mở ở Giai đoạn 4.",
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-brand-primary hover:bg-emerald-100"
                  >
                    <FileSpreadsheet className="h-3.5 w-3.5" />
                    Tải file mẫu
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      notify(
                        "info",
                        "Tính năng Import hàng loạt từ Excel sẽ được mở ở Giai đoạn 4.",
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    <Upload className="h-3.5 w-3.5" />
                    Import
                  </button>
                </div>
              ) : null}
            </div>

            {(scopeSlug === "nguon-co-dinh" || scopeSlug === "nguon-di-dong") && (
              <CombustionFields
                options={workspace.options}
                state={states.combustion}
                editMode={isEdit}
                onChange={(combustion) =>
                  setStates((prev) => (prev ? { ...prev, combustion } : prev))
                }
              />
            )}

            {scopeSlug === "nguon-ro-ri" && (
              <LeakFields
                options={workspace.options}
                state={states.leak}
                editMode={isEdit}
                onChange={(leak) =>
                  setStates((prev) => (prev ? { ...prev, leak } : prev))
                }
              />
            )}

            {scopeSlug === "phat-thai-tu-qua-trinh-san-xuat" && (
              <ProcessFields
                options={workspace.options}
                state={states.process}
                editMode={isEdit}
                onChange={(process) =>
                  setStates((prev) => (prev ? { ...prev, process } : prev))
                }
              />
            )}

            {scopeSlug === "phat-thai-gian-tiep-dien" && (
              <ElectricityFields
                options={workspace.options}
                state={states.electricity}
                editMode={isEdit}
                onChange={(electricity) =>
                  setStates((prev) => (prev ? { ...prev, electricity } : prev))
                }
              />
            )}

            {scopeSlug === "phat-thai-gian-tiep-hoi" && (
              <SteamFields
                options={workspace.options}
                state={states.steam}
                editMode={isEdit}
                onChange={(steam) =>
                  setStates((prev) => (prev ? { ...prev, steam } : prev))
                }
              />
            )}

            {scopeSlug === "hap-thu-tu-cay-xanh" && (
              <GreenTreeFields
                options={workspace.options}
                state={states.greenTree}
                editMode={isEdit}
                onChange={(greenTree) =>
                  setStates((prev) => (prev ? { ...prev, greenTree } : prev))
                }
              />
            )}
          </div>

          {/* Right 5 cols: Activity Metadata & Evidence Upload */}
          <div className="lg:col-span-5">
            <ActivityMetaCard
              companies={writableCompanies.length > 0 ? writableCompanies : companies}
              companyId={companyId}
              startDate={startDate}
              endDate={endDate}
              documentPath={documentPath}
              documentFileName={documentFileName}
              editRecordId={editRecordId}
              disabled={writableCompanies.length === 0}
              onCompanyChange={setCompanyId}
              onStartDateChange={setStartDate}
              onEndDateChange={setEndDate}
              onDocumentUploaded={(objPath, fileName) => {
                setDocumentPath(objPath);
                setDocumentFileName(fileName);
              }}
              onNotify={notify}
            />
          </div>
        </div>

        {/* Bottom Note + Status Strip */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-7">
            <label className="mb-2 block text-sm font-bold text-slate-800">
              Ghi chú
            </label>
            <div className="relative flex items-center">
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Nhập ghi chú, nguồn số liệu hoặc hệ số chuyển đổi nếu có..."
                className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-3.5 pr-10 text-sm text-slate-800 outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20"
              />
              <Send className="pointer-events-none absolute right-3 h-4 w-4 text-brand-primary" />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5">
            <label className="mb-2 block text-sm font-bold text-slate-800">
              Trạng thái
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(Number(e.target.value) === 0 ? 0 : 1)}
              className="h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-800 outline-none focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/20"
            >
              <option value={1}>Hoàn thiện</option>
              <option value={0}>Bản Nháp</option>
            </select>
          </div>
        </div>

        {/* Full-Width Primary Submit Button */}
        <div>
          <button
            type="submit"
            disabled={submitting || !canSubmit}
            className="nz-btn-green flex h-12 w-full items-center justify-center rounded-xl text-sm font-bold shadow-sm disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting
              ? "Đang tính toán & lưu dữ liệu..."
              : isEdit
                ? "Lưu bản cập nhật"
                : "Lưu vào cơ sở dữ liệu"}
          </button>
          {!canSubmit ? (
            <p className="mt-2 text-center text-xs text-rose-600">
              Tài khoản của bạn hiện chưa được cấp quyền{" "}
              {isEdit ? "chỉnh sửa" : "thêm mới"} dữ liệu cho cơ sở đang chọn.
            </p>
          ) : null}
        </div>
      </form>

      {!isEdit ? (
        <InventoryTable
          isGreenTree={scopeSlug === "hap-thu-tu-cay-xanh"}
          rows={workspace.rows}
          companies={companies}
          pagination={workspace.pagination}
          hasActiveFilters={Boolean(filterYear || filterCompanyId)}
          onResetFilters={() => {
            setFilterYear("");
            setFilterCompanyId("");
            setPage(1);
          }}
          onPageChange={setPage}
          onDeleted={() => void loadWorkspace()}
          onNotify={notify}
        />
      ) : null}

      <ToastBanner toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
