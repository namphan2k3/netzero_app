import type { Metadata } from "next";
import { AdminArticlesView } from "@/components/admin/admin-articles-view";

export const metadata: Metadata = {
  title: "Quản lý tin tức | Quản trị CIC NetZero 2050",
};

export default function AdminNewsPage() {
  return <AdminArticlesView articleType="news" />;
}
