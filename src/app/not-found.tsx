import type { Metadata } from "next";
import Link from "next/link";
import { Card } from "@/components/ui/card";
import { NOINDEX_ROBOTS } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Không tìm thấy trang (404)",
  description: "Đường dẫn bạn truy cập không tồn tại trên hệ thống Net Zero.",
  robots: NOINDEX_ROBOTS,
};

export default function NotFoundPage() {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-xl items-center justify-center px-4 py-12">
      <Card className="w-full space-y-4 text-center">
        <p className="text-caption-pill font-bold text-brand-primary">LỖI 404</p>
        <h1 className="text-heading-section font-black text-slate-900">
          Không tìm thấy trang
        </h1>
        <p className="text-body-sub text-slate-600">
          Đường dẫn không tồn tại hoặc đã được di chuyển.
        </p>
        <div className="pt-2">
          <Link
            href="/"
            className="btn-md inline-flex bg-brand-primary text-white hover:bg-brand-primary-hover"
          >
            Quay về trang chủ
          </Link>
        </div>
      </Card>
    </main>
  );
}
