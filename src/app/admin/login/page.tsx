import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminLoginForm } from "@/components/admin/admin-login-form";

export const metadata: Metadata = {
  title: "Đăng nhập Quản trị | CIC NetZero 2050",
  description: "Cổng đăng nhập quản trị hệ thống kiểm kê khí nhà kính CIC NetZero 2050.",
};

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-admin-login-bg" />}>
      <AdminLoginForm />
    </Suspense>
  );
}
