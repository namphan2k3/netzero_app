import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import type { AdminRole } from "@/features/admin-users/schema";

const ROLE_LABELS: Record<AdminRole, string> = {
  admin: "Quản trị viên (admin)",
  staff: "Nhân viên (staff)",
  user: "Cộng tác viên (user)",
};

export function AdminForbiddenView({
  currentRole,
  requiredRoles,
  requiredRoleLabel,
}: {
  currentRole: AdminRole;
  requiredRoles?: readonly AdminRole[];
  requiredRoleLabel?: string;
}) {
  const requiredText =
    requiredRoleLabel ??
    (requiredRoles ?? ["admin"]).map((r) => ROLE_LABELS[r]).join(" hoặc ");
  return (
    <div className="mx-auto max-w-xl rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900 shadow-sm">
      <div className="flex items-start gap-3">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
        <div className="space-y-2">
          <h1 className="text-base font-bold text-amber-950">
            Không đủ quyền truy cập chức năng này (403)
          </h1>
          <p>
            Vai trò hiện tại của bạn là{" "}
            <strong>{ROLE_LABELS[currentRole]}</strong>. Chức năng này yêu cầu
            quyền <strong>{requiredText}</strong>.
          </p>
          <div className="pt-2">
            <Link
              href={currentRole === "user" ? "/admin/news" : "/admin/banners"}
              className="inline-flex items-center rounded-xl bg-amber-600 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-700"
            >
              Quay lại trang được phép
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
