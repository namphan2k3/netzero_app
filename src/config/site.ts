export const siteConfig = {
  name: "CIC NetZero",
  shortName: "NetZero 2050",
  tagline: "Hệ thống kiểm kê khí nhà kính (GHG Accounting) chuẩn ISO 14064-1",
  description:
    "Nền tảng tính toán, quản lý và lập báo cáo phát thải khí nhà kính Phạm vi 1, Phạm vi 2 và hấp thụ cây xanh cho doanh nghiệp Việt Nam.",
  organization: "Công ty Cổ phần Công nghệ và Tư vấn CIC",
  defaultUrl: "https://app.netzero2050.vn",
  contact: {
    email: "info@cic.com.vn",
    phone: "0866 059 659",
    address: "Tầng 4, VG Building, số 235 Nguyễn Trãi, P. Khương Đình, TP. Hà Nội",
    website: "https://www.cic.com.vn",
    landingUrl: "https://netzero2050.vn",
    supportLabel: "Bộ phận Hỗ trợ NetZero – CIC",
  },
  migration: {
    currentPhase: "Giai đoạn 3A – Data Layer 5-File & Auth/Tenant Guard (Hoàn thành)",
    nextPhase: "Giai đoạn 3B – Auth UI, Dashboard & Quản lý Công ty / Tài khoản con",
    targetSchema: "cic_netzero",
  },
} as const;
