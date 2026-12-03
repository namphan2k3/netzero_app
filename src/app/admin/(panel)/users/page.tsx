import type { Metadata } from "next";
import { AdminUsersView } from "@/components/admin/admin-users-view";

export const metadata: Metadata = {
  title: "Quản lý người dùng quản trị | Quản trị CIC NetZero 2050",
};

export default function AdminUsersPage() {
  return <AdminUsersView />;
}
