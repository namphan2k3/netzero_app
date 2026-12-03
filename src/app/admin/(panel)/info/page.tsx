import type { Metadata } from "next";
import { AdminSettingsView } from "@/components/admin/admin-settings-view";

export const metadata: Metadata = {
  title: "Cài đặt Website & Mẫu Báo cáo | Quản trị CIC NetZero 2050",
};

export default function AdminInfoPage() {
  return <AdminSettingsView />;
}
