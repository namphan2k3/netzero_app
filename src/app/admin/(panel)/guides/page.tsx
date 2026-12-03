import type { Metadata } from "next";
import { AdminArticlesView } from "@/components/admin/admin-articles-view";

export const metadata: Metadata = {
  title: "Quản lý hướng dẫn | Quản trị CIC NetZero 2050",
};

export default function AdminGuidesPage() {
  return <AdminArticlesView articleType="guide" />;
}
