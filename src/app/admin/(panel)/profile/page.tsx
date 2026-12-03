import type { Metadata } from "next";
import { AdminProfileView } from "@/components/admin/admin-profile-view";

export const metadata: Metadata = {
  title: "Hồ sơ Quản trị viên | CIC NetZero 2050",
  description: "Cập nhật thông tin tài khoản và đổi mật khẩu quản trị hệ thống CIC NetZero 2050.",
};

export default function AdminProfilePage() {
  return <AdminProfileView />;
}
