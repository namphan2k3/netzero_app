import Link from "next/link";
import { Leaf } from "lucide-react";
import { siteConfig } from "@/config/site";

export function SaasFooter() {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white px-4 py-4 sm:px-6">
      <div className="flex flex-col items-center justify-between gap-2 text-center text-caption-min text-slate-500 sm:flex-row sm:text-left">
        <div className="flex items-center gap-2">
          <span className="flex h-6 w-6 items-center justify-center rounded-md bg-brand-primary-light text-brand-primary">
            <Leaf className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <span>
            Sản phẩm này của{" "}
            <strong className="font-semibold text-slate-700">
              {siteConfig.organization}
            </strong>
          </span>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/tin-tuc"
            prefetch={false}
            className="font-medium text-slate-600 hover:text-brand-primary hover:underline"
          >
            Chính sách sử dụng và bảo mật thông tin
          </Link>
        </div>
      </div>
    </footer>
  );
}
