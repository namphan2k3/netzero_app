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
    website: "https://www.cic.com.vn",
    supportLabel: "Bộ phận Hỗ trợ NetZero – CIC",
  },
  migration: {
    currentPhase: "Giai đoạn 0 – Foundation & Quality Gates",
    nextPhase: "Giai đoạn 1 – SQL Migrations & Seed từ Production Dump",
    targetSchema: "cic_netzero",
  },
} as const;
