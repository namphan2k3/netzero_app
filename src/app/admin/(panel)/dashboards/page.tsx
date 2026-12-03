import type { Metadata } from "next";
import { AdminDashboardView } from "@/components/admin/admin-dashboard-view";
import { requireAdminSession } from "@/lib/auth/tenant-guard";

export const metadata: Metadata = {
  title: "Tổng quan Quản trị | CIC NetZero 2050",
  description: "Bảng tổng quan số liệu doanh nghiệp, bản ghi kiểm kê và 10 danh mục hệ số phát thải.",
};

export default async function AdminDashboardPage() {
  const { admin } = await requireAdminSession();
  if (admin.role === "user") {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
        Tài khoản biên tập viên (<code>user</code>) chỉ có quyền truy cập nhóm{" "}
        <strong>Quản lý website</strong> và <strong>Hồ sơ cá nhân</strong>.
      </div>
    );
  }
  return <AdminDashboardView />;
}
