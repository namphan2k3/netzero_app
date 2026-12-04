import type { AdminRole } from "@/features/admin-users/schema";

export interface AdminNavChild {
  label: string;
  href: string;
  roles: readonly AdminRole[];
  implemented: boolean;
}

export interface AdminNavItem {
  id: string;
  label: string;
  href?: string;
  icon:
    | "dashboard"
    | "table"
    | "customer"
    | "website"
    | "users"
    | "settings";
  roles: readonly AdminRole[];
  implemented?: boolean;
  children?: AdminNavChild[];
}

/**
 * Nhóm 1 – THÔNG TIN CHUNG: bám sát 1:1 sidebar của `https://app.netzero2050.vn/admin`
 * (bổ sung Tổng quan ở đầu để khắc phục lỗi 500 `/admin/dashboards` bản cũ).
 */
export const ADMIN_NAV_ITEMS: AdminNavItem[] = [
  {
    id: "dashboards",
    label: "Tổng quan",
    href: "/admin/dashboards",
    icon: "dashboard",
    roles: ["admin", "staff"],
    implemented: true,
  },
  {
    id: "fueles",
    label: "Quản lý nhiên liệu",
    href: "/admin/fueles",
    icon: "table",
    roles: ["admin", "staff"],
    implemented: true,
  },
  {
    id: "gases",
    label: "Quản lý hệ số GWP",
    href: "/admin/gases",
    icon: "table",
    roles: ["admin", "staff"],
    implemented: true,
  },
  {
    id: "annuals",
    label: "Quản lý hệ số phát thải năm",
    href: "/admin/annuals",
    icon: "table",
    roles: ["admin", "staff"],
    implemented: true,
  },
  {
    id: "emissions",
    label: "Quản lý loại hình phát thải",
    href: "/admin/emissions",
    icon: "table",
    roles: ["admin", "staff"],
    implemented: true,
  },
  {
    id: "green_trees",
    label: "Quản lý hệ số hấp thụ cây",
    href: "/admin/green_trees",
    icon: "table",
    roles: ["admin", "staff"],
    implemented: true,
  },
  {
    id: "steels",
    label: "Quản lý hệ số QTSX thép",
    href: "/admin/steels",
    icon: "table",
    roles: ["admin", "staff"],
    implemented: true,
  },
  {
    id: "scopes",
    label: "Quản lý phạm vi",
    icon: "table",
    roles: ["admin", "staff"],
    children: [
      { label: "Phạm vi 1", href: "/admin/scopes?id=1", roles: ["admin", "staff"], implemented: true },
      { label: "Phạm vi 2", href: "/admin/scopes?id=2", roles: ["admin", "staff"], implemented: true },
      { label: "Phạm vi 3", href: "/admin/scopes?id=3", roles: ["admin", "staff"], implemented: true },
      { label: "Kết quả", href: "/admin/scopes?id=12", roles: ["admin", "staff"], implemented: true },
    ],
  },
  {
    id: "customers",
    label: "Quản lý khách hàng",
    href: "/admin/customers",
    icon: "customer",
    roles: ["admin", "staff"],
    implemented: true,
  },
  {
    id: "website",
    label: "Quản lý website",
    icon: "website",
    roles: ["admin", "staff", "user"],
    children: [
      { label: "Quản lý banner", href: "/admin/banners", roles: ["admin", "staff", "user"], implemented: true },
      { label: "Quản lý tin tức", href: "/admin/news", roles: ["admin", "staff", "user"], implemented: true },
      { label: "Quản lý hướng dẫn", href: "/admin/guides", roles: ["admin", "staff", "user"], implemented: true },
      { label: "Quản lý chính sách", href: "/admin/terms", roles: ["admin", "staff", "user"], implemented: true },
      { label: "Quản lý meta description", href: "/admin/pages", roles: ["admin", "staff", "user"], implemented: true },
      { label: "Quản lý chuyển hướng", href: "/admin/redirects", roles: ["admin", "staff", "user"], implemented: true },
      { label: "Quản lý sitemap", href: "/admin/sitemaps", roles: ["admin"], implemented: true },
    ],
  },
];

/**
 * Nhóm 2 – THÔNG TIN WEBSITE: tách riêng 1:1 theo sidebar gốc `master.blade.php`
 */
export const ADMIN_WEBSITE_INFO_ITEMS: AdminNavItem[] = [
  {
    id: "users",
    label: "Quản lý người dùng",
    href: "/admin/users",
    icon: "users",
    roles: ["admin"],
    implemented: true,
  },
  {
    id: "info",
    label: "Cài đặt",
    href: "/admin/info",
    icon: "settings",
    roles: ["admin", "staff"],
    implemented: true,
  },
];

export const ADMIN_ROLE_LABELS: Record<AdminRole, string> = {
  admin: "Quản trị viên",
  staff: "Chuyên viên hệ số",
  user: "Biên tập nội dung",
};
