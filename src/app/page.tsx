import type { Metadata } from "next";
import { CheckCircle2, Database, ShieldCheck, Layers } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { siteConfig } from "@/config/site";
import { getSystemHealth } from "@/features/system/service";

export const metadata: Metadata = {
  title: "Khởi tạo Hệ thống Kiểm kê Khí nhà kính",
  description: siteConfig.description,
  alternates: { canonical: "/" },
};

export default function HomePage() {
  const health = getSystemHealth();

  return (
    <main className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <header className="mb-8 space-y-4">
        <Badge tone="primary">
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          {siteConfig.migration.currentPhase}
        </Badge>
        <h1 className="text-display-hero font-black text-slate-900">
          {siteConfig.name}
        </h1>
        <p className="max-w-3xl text-body-std text-slate-600">
          {siteConfig.description}
        </p>
      </header>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card className="space-y-2">
          <div className="flex items-center gap-2 text-brand-primary">
            <Layers className="h-5 w-5" aria-hidden="true" />
            <h2 className="text-title-card font-bold text-slate-900">
              Kiến trúc 4 lớp
            </h2>
          </div>
          <p className="text-body-sub text-slate-600">
            UI → Service → Repository (Mock / Supabase) kết hợp GHG Pure
            Calculation Engine có kiểm thử đối chiếu.
          </p>
        </Card>

        <Card className="space-y-2">
          <div className="flex items-center gap-2 text-brand-primary">
            <Database className="h-5 w-5" aria-hidden="true" />
            <h2 className="text-title-card font-bold text-slate-900">
              Schema cô lập: {health.dbSchema}
            </h2>
          </div>
          <p className="text-body-sub text-slate-600">
            Nguồn hiện tại: <strong>{health.dataSource.toUpperCase()}</strong> •
            Sẵn sàng chạy Supabase Cloud và chuyển sang Viettel Self-Host không
            cần sửa code.
          </p>
        </Card>

        <Card className="space-y-2">
          <div className="flex items-center gap-2 text-brand-primary">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            <h2 className="text-title-card font-bold text-slate-900">
              CI Quality Gates
            </h2>
          </div>
          <p className="text-body-sub text-slate-600">
            Secret Scan, Dependency Audit, TypeScript strict, ESLint 0 warning,
            Vitest Architecture Guards & Structured JSON Logging.
          </p>
        </Card>
      </section>

      <section className="mt-6">
        <Card className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-body-sub font-bold text-slate-900">
              Bước tiếp theo: {siteConfig.migration.nextPhase}
            </p>
            <p className="text-caption-pill text-slate-600">
              {siteConfig.organization} • Liên hệ: {siteConfig.contact.email}
            </p>
          </div>
          <Badge tone="info">API Health: /api/health</Badge>
        </Card>
      </section>
    </main>
  );
}
