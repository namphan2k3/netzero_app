export interface NavChildItem {
  label: string;
  href: string;
}

export interface NavItem {
  id: string;
  label: string;
  href?: string;
  badge?: string;
  icon:
    | "dashboard"
    | "scope1"
    | "scope2"
    | "scope3"
    | "tree"
    | "report"
    | "news"
    | "profile"
    | "companies"
    | "users";
  children?: NavChildItem[];
  parentOnly?: boolean;
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export const SAAS_NAV_GROUPS: NavGroup[] = [
  {
    title: "Tổng quan",
    items: [
      {
        id: "dashboard",
        label: "DASHBOARD",
        href: "/",
        icon: "dashboard",
      },
    ],
  },
  {
    title: "Tính toán phát thải",
    items: [
      {
        id: "scope-1",
        label: "Phạm vi 1",
        icon: "scope1",
        children: [
          { label: "Nguồn cố định", href: "/pham-vi-1/nguon-co-dinh" },
          { label: "Nguồn di động", href: "/pham-vi-1/nguon-di-dong" },
          { label: "Nguồn rò rỉ", href: "/pham-vi-1/nguon-ro-ri" },
          {
            label: "Quá trình sản xuất",
            href: "/pham-vi-1/qua-trinh-san-xuat",
          },
        ],
      },
      {
        id: "scope-2",
        label: "Phạm vi 2",
        icon: "scope2",
        children: [
          {
            label: "Phát thải gián tiếp - Điện",
            href: "/pham-vi-2/phat-thai-gian-tiep-dien",
          },
          {
            label: "Phát thải gián tiếp - Hơi",
            href: "/pham-vi-2/phat-thai-gian-tiep-hoi",
          },
        ],
      },
      {
        id: "scope-3",
        label: "Phạm vi 3",
        icon: "scope3",
        badge: "Sắp ra mắt",
      },
      {
        id: "tree",
        label: "Hấp thụ từ cây xanh",
        href: "/hap-thu-tu-cay-xanh",
        icon: "tree",
      },
    ],
  },
  {
    title: "Phân tích khí thải",
    items: [
      {
        id: "results",
        label: "Kết quả phát thải",
        href: "/ket-qua-phat-thai",
        icon: "report",
      },
    ],
  },
  {
    title: "Tin tức & Tài liệu",
    items: [
      {
        id: "news",
        label: "Danh sách tin tức",
        href: "/tin-tuc",
        icon: "news",
      },
    ],
  },
  {
    title: "Quản trị tài khoản",
    items: [
      {
        id: "profile",
        label: "Hồ sơ tài khoản",
        href: "/tai-khoan",
        icon: "profile",
      },
      {
        id: "companies",
        label: "Danh sách cơ sở",
        href: "/tai-khoan/danh-sach-cong-ty",
        icon: "companies",
      },
      {
        id: "sub-users",
        label: "Quản lý tài khoản con",
        href: "/tai-khoan/danh-sach-user",
        icon: "users",
        parentOnly: true,
      },
    ],
  },
];
