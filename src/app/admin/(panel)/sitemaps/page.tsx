import type { Metadata } from "next";
import { AdminSitemapsView } from "@/components/admin/admin-sitemaps-view";

export const metadata: Metadata = {
  title: "Quản lý Sitemap XML | Quản trị CIC NetZero 2050",
};

export default function AdminSitemapsPage() {
  return <AdminSitemapsView />;
}
