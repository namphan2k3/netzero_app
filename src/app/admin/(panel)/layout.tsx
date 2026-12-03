import type { ReactNode } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminWorkspaceShell } from "@/components/admin/admin-shell";
import { requireAdminSession } from "@/lib/auth/tenant-guard";

export const metadata: Metadata = {
  title: "Quản trị hệ thống | CIC NetZero 2050",
  description: "Không gian quản trị hệ số phát thải, khách hàng và nội dung CIC NetZero 2050.",
};

export default async function AdminPanelLayout({
  children,
}: {
  children: ReactNode;
}) {
  let session;
  try {
    session = await requireAdminSession();
  } catch {
    redirect("/admin/login");
  }

  return (
    <AdminWorkspaceShell
      admin={{
        id: session.admin.id,
        username: session.admin.username,
        fullName: session.admin.full_name,
        email: session.admin.email,
        role: session.admin.role,
      }}
    >
      {children}
    </AdminWorkspaceShell>
  );
}
