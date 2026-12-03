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
    | "fuel"
    | "gas"
    | "annual"
    | "emission"
    | "tree"
    | "steel"
    | "scope"
    | "customer"
    | "website";
  roles: readonly AdminRole[];
  implemented?: boolean;
  children?: AdminNavChild[];
}

/**
 * Cây menu 1:1 với sidebar của `https://app.netzero2050.vn/admin`
 * (bổ sung mục Tổng quan ở đầu để khắc phục lỗi HTTP 500 `/admin/dashboards` bản gốc).
 * 3 bảng hệ số liên kết (`factors`, `leakages`, `processes`) đi vào trực tiếp từ nút `Hệ số PT` trong `Quản lý loại hình phát thải`.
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
    icon: "fuel",
    roles: ["admin", "staff"],
    implemented: true,
  },
  {
    id: "gases",
    label: "Quản lý hệ số GWP",
    href: "/admin/gases",
    icon: "gas",
    roles: ["admin", "staff"],
    implemented: true,
  },
  {
    id: "annuals",
    label: "Quản lý hệ số phát thải năm",
    href: "/admin/annuals",
    icon: "annual",
    roles: ["admin", "staff"],
    implemented: true,
  },
  {
    id: "emissions",
    label: "Quản lý loại hình phát thải",
    href: "/admin/emissions",
    icon: "emission",
    roles: ["admin", "staff"],
    implemented: true,
  },
  {
    id: "green_trees",
    label: "Quản lý hệ số hấp thụ cây",
    href: "/admin/green_trees",
    icon: "tree",
    roles: ["admin", "staff"],
    implemented: true,
  },
  {
    id: "steels",
    label: "Quản lý hệ số QTSX thép",
    href: "/admin/steels",
    icon: "steel",
    roles: ["admin", "staff"],
    implemented: true,
  },
  {
    id: "scopes",
    label: "Quản lý phạm vi",
    icon: "scope",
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
    roles: ["admin"],
    implemented: false,
  },
  {
    id: "website",
    label: "Quản lý website",
    icon: "website",
    roles: ["admin", "staff", "user"],
    children: [
      { label: "Quản lý banner", href: "/admin/banners", roles: ["admin", "staff", "user"], implemented: false },
      { label: "Quản lý tin tức", href: "/admin/news", roles: ["admin", "staff", "user"], implemented: false },
      { label: "Quản lý hướng dẫn", href: "/admin/guides", roles: ["admin", "staff", "user"], implemented: false },
      { label: "Quản lý chính sách", href: "/admin/terms", roles: ["admin", "staff", "user"], implemented: false },
      { label: "Quản lý meta description", href: "/admin/pages", roles: ["admin", "staff", "user"], implemented: false },
      { label: "Quản lý chuyển hướng", href: "/admin/redirects", roles: ["admin", "staff", "user"], implemented: false },
      { label: "Quản lý sitemap", href: "/admin/sitemaps", roles: ["admin"], implemented: false },
      { label: "Quản lý người dùng", href: "/admin/users", roles: ["admin"], implemented: false },
      { label: "Cài đặt", href: "/admin/info", roles: ["admin", "staff"], implemented: false },
    ],
  },
];

export const ADMIN_ROLE_LABELS: Record<AdminRole, string> = {
  admin: "Quản trị viên",
  staff: "Chuyên viên hệ số",
  user: "Biên tập nội dung",
};
