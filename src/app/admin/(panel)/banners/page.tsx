import type { Metadata } from "next";
import { AdminBannersView } from "@/components/admin/admin-banners-view";

export const metadata: Metadata = {
  title: "Quản lý banner | Quản trị CIC NetZero 2050",
};

export default function AdminBannersPage() {
  return <AdminBannersView />;
}
