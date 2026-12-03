"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  Building2,
  Database,
  FileCheck2,
  Newspaper,
  Users,
} from "lucide-react";
import { formatVnNumber } from "@/components/emissions/types";
import { CATALOG_CONFIGS, type AdminCatalogResource } from "@/features/admin-catalogs/registry";

interface DashboardSummary {
  kpis: {
    totalCustomers: number;
    activeCustomers: number;
    totalCompanies: number;
    totalConfirmedRecords: number;
    totalEmissionsTco2e: number;
    totalArticles: number;
    totalAdmins: number;
  };
  catalogCounts: Record<AdminCatalogResource, number>;
  recentAudits: Array<{
    id: string;
    tableName: string;
    action: string;
    createdAt: string;
  }>;
}

export function AdminDashboardView() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch("/api/admin/dashboard");
        const json = (await res.json()) as {
          ok: boolean;
          summary?: DashboardSummary;
          error?: string;
        };
        if (!active) return;
        if (!res.ok || !json.ok || !json.summary) {
          setError(json.error ?? "Không thể tải tổng quan quản trị.");
          return;
        }
        setSummary(json.summary);
      } catch {
        if (active) setError("Lỗi kết nối khi tải Dashboard quản trị.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-200/70" />
          ))}
        </div>
        <div className="h-64 animate-pulse rounded-2xl bg-slate-200/70" />
      </div>
    );
  }

  if (error || !summary) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700">
        {error ?? "Không có dữ liệu tổng quan."}
      </div>
    );
  }

  const kpiCards = [
    {
      label: "Khách hàng doanh nghiệp",
      value: `${summary.kpis.activeCustomers} / ${summary.kpis.totalCustomers}`,
      sub: "Đang kích hoạt / Tổng tài khoản",
      icon: Users,
    },
    {
      label: "Cơ sở / Nhà máy",
      value: String(summary.kpis.totalCompanies),
      sub: "Đơn vị kiểm kê trên hệ thống",
      icon: Building2,
    },
    {
      label: "Bản ghi kiểm kê Hoàn thiện",
      value: String(summary.kpis.totalConfirmedRecords),
      sub: `Tổng ${formatVnNumber(summary.kpis.totalEmissionsTco2e, 2)} tấn CO₂e`,
      icon: FileCheck2,
    },
    {
      label: "Bài viết & Hướng dẫn",
      value: String(summary.kpis.totalArticles),
      sub: `${summary.kpis.totalAdmins} tài khoản quản trị hoạt động`,
      icon: Newspaper,
    },
  ];

  const catalogEntries = Object.values(CATALOG_CONFIGS);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
          TỔNG QUAN HỆ THỐNG QUẢN TRỊ
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Theo dõi nhanh trạng thái khách hàng, cơ sở kiểm kê, 10 danh mục hệ số phát thải và nhật ký thay đổi.
        </p>
      </div>

      {/* 4 KPI Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.label}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-500">
                  {card.label}
                </p>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-extrabold tabular-nums text-slate-900">
                {card.value}
              </p>
              <p className="mt-1 text-xs text-slate-500">{card.sub}</p>
            </div>
          );
        })}
      </section>

      {/* 10 Catalog Quick Access Grid */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center gap-2">
          <Database className="h-5 w-5 text-emerald-600" />
          <h2 className="text-base font-bold text-slate-900">
            10 Danh mục Hệ số Phát thải & Phạm vi
          </h2>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {catalogEntries.map((cfg) => (
            <Link
              key={cfg.resource}
              href={`/admin/${cfg.resource}`}
              className="group rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 transition hover:border-emerald-300 hover:bg-emerald-50/40"
            >
              <p className="text-xs font-semibold text-slate-600 group-hover:text-emerald-800">
                {cfg.title}
              </p>
              <p className="mt-2 text-xl font-extrabold tabular-nums text-slate-900">
                {summary.catalogCounts[cfg.resource] ?? 0}
              </p>
              <p className="mt-0.5 text-xs text-slate-400">bản ghi cấu hình</p>
            </Link>
          ))}
        </div>
      </section>

      {/* Recent Audit Logs */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-3 flex items-center gap-2">
          <Activity className="h-5 w-5 text-emerald-600" />
          <h2 className="text-base font-bold text-slate-900">
            Nhật ký thay đổi dữ liệu gần nhất (Audit Logs)
          </h2>
        </div>
        {summary.recentAudits.length === 0 ? (
          <p className="text-sm text-slate-500">
            Chưa phát sinh nhật ký thay đổi gần đây trên môi trường hiện tại.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {summary.recentAudits.map((log) => (
              <div
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
              >
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700">
                    {log.action}
                  </span>
                  <span className="font-mono font-medium text-slate-700">
                    cic_netzero.{log.tableName}
                  </span>
                </div>
                <span className="text-slate-500">
                  {new Date(log.createdAt).toLocaleString("vi-VN")}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
