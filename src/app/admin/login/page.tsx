import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminLoginForm } from "@/components/admin/admin-login-form";
import { NOINDEX_ROBOTS } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Đăng nhập Quản trị | Dashboard",
  description: "Cổng đăng nhập quản trị hệ thống kiểm kê khí nhà kính Net Zero.",
  robots: NOINDEX_ROBOTS,
};

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-admin-login-bg" />}>
      <AdminLoginForm />
    </Suspense>
  );
}
