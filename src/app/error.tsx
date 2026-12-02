"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function GlobalErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Error digest được Next.js đồng bộ về server log
    void error;
  }, [error]);

  return (
    <main className="mx-auto flex min-h-[70vh] max-w-xl items-center justify-center px-4 py-12">
      <Card className="w-full space-y-4 text-center">
        <p className="text-caption-pill font-bold text-rose-600">
          SỰ CỐ HỆ THỐNG
        </p>
        <h1 className="text-heading-card font-bold text-slate-900">
          Đã xảy ra lỗi không mong muốn
        </h1>
        <p className="text-body-sub text-slate-600">
          Vui lòng thử tải lại trang. Mã tham chiếu:{" "}
          <span className="font-mono">{error.digest ?? "N/A"}</span>
        </p>
        <div className="pt-2">
          <Button variant="primary" size="md" onClick={reset}>
            Thử lại
          </Button>
        </div>
      </Card>
    </main>
  );
}
