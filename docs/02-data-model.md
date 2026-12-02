# Mô hình Dữ liệu – Schema `cic_netzero` (PostgreSQL / Supabase)

Nguồn đối chiếu gốc: bản dump production mới nhất `d:\Workspace\netzero\database\netzerlwfeoj_db_2026-12-02.sql` (31 bảng MySQL, 840 dòng, cập nhật tới 18/11/2026).

## 1. Phân loại 31 bảng gốc (đã kiểm chứng chéo toàn bộ source code)

### Nhóm A – Danh mục & Hệ số phát thải (10 bảng – GIỮ & CHUẨN HÓA)
| Bảng MySQL gốc | Bảng PostgreSQL (`cic_netzero`) | Vai trò |
|---|---|---|
| `scopes` | `scopes` | Cây phạm vi kiểm kê (Scope 1, 2, 3, Cây xanh & các nhánh con) |
| `emissions` | `emissions` | Loại nguồn phát thải (`co-dinh`, `di-dong`, `moi-chat-lanh`, `xi-mang`...) |
| `gases` | `gases` | Danh mục khí nhà kính & hệ số GWP |
| `fueles` | `fuels` | Danh mục nhiên liệu & nhiệt trị mặc định (sửa lỗi chính tả tên bảng) |
| `factors` | `factors` | Hệ số phát thải theo cặp `(emission_id, fuel_id)` |
| `leakages` | `leakages` | Hệ số rò rỉ (MCL, PCCC, XLNT) |
| `processes` | `processes` | Hệ số quá trình sản xuất (Xi măng, Thép, Khai thác than) |
| `steels` | `steels` | Danh mục vật liệu/hệ số ngành thép |
| `green_trees` | `green_trees` | Danh mục hệ số hấp thụ CO2 từ cây xanh |
| `annuals` | `annuals` | Hệ số phát thải lưới điện/hơi theo năm |

### Nhóm B – Dữ liệu kiểm kê GHG (4 bảng – CHUẨN HÓA MẠNH)
| Bảng MySQL gốc | Bảng PostgreSQL (`cic_netzero`) | Vai trò |
|---|---|---|
| `sources` | `emission_records` | Bản ghi phát thải theo công ty, phạm vi, kỳ kiểm kê, tổng `tCO2e` |
| `source_values` | `emission_detail_items` | Chi tiết dòng nhập liệu rò rỉ / quá trình sản xuất (chuẩn hóa thay 45 cột `varchar`) |
| `source_steels` | `emission_steel_items` | Chi tiết dòng sản xuất thép |
| `histories` | `audit_logs` | Nhật ký thao tác & biến động dữ liệu (trigger DB tự động) |

### Nhóm C – Tài khoản & Multi-tenant Doanh nghiệp (4 bảng – TÁCH AUTH RÕ RÀNG)
| Bảng MySQL gốc | Bảng PostgreSQL (`cic_netzero`) | Vai trò |
|---|---|---|
| `customers` | `customer_profiles` (+ `auth.users`) | Hồ sơ khách hàng SaaS (bỏ ~30 cột thừa bán hàng), liên kết tài khoản cha–con |
| `companies` | `companies` | Cơ sở / nhà máy / doanh nghiệp được kiểm kê |
| `customer_companies` | `company_memberships` | Phân quyền `can_view`, `can_add`, `can_edit`, `can_delete` theo công ty |
| `users` | `admin_profiles` (+ `auth.users`) | Quản trị viên CMS (`admin`, `staff`, `editor`) |

### Nhóm D – CMS Tin tức, Hướng dẫn, Điều khoản & SEO (8 bảng – GIỮ ĐẦY ĐỦ)
| Bảng MySQL gốc | Bảng PostgreSQL (`cic_netzero`) | Ghi chú kiểm chứng |
|---|---|---|
| `contents` + `services` | `articles` (`type: 'news' \| 'guide' \| 'term'`) | **BẮT BUỘC GIỮ `services`**: đang được dùng thật bởi `GuidesController`, `TermsController`, `BlogController` |
| `customer_contents` | `customer_article_reads` | **BẮT BUỘC GIỮ**: `BlogController` dùng để đánh dấu khách hàng đã đọc bài viết/hướng dẫn |
| `categories` | `categories` | Danh mục tin tức |
| `banners` | `banners` | Banner giao diện |
| `pages` | `pages` | Trang tĩnh |
| `page_infos` | `site_settings` | Cấu hình website, liên hệ, SEO toàn cục |
| `redirects` | `seo_redirects` | Điều hướng URL 301/302 |

### Nhóm E – Bảng không sử dụng (5 bảng – LOẠI BỎ AN TOÀN)
- `orders` (bảng mua khóa học/đề thi `course_id`, `exam_id` từ template cũ; `PaymentController` không có route).
- `contacts` (bị comment out, 0 route, 0 dòng trên DB production).
- `analytics` (không xuất hiện ở bất kỳ file nào, 0 dòng).
- `excels` (không có route, 6 dòng đều `link = NULL, template = NULL`).
- `file_items` (0 dòng trên DB production; thay bằng `media_assets` + Supabase Storage).

## 2. Lưu trữ Tệp tin (Supabase Storage)
- `cic-netzero-public`: Ảnh tin tức, hướng dẫn, banner, avatar (Public URL).
- `cic-netzero-private-docs`: Hồ sơ minh chứng kiểm kê (`document`: pdf, xlsx, ảnh <= 5MB) — **Private Bucket**, chỉ truy cập bằng Signed URL (TTL 60–1800 giây).
