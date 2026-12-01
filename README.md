# 💎 PTrangSuc – Trang Sức Đá Tự Nhiên & Thiết Kế Vòng Tay 3D

> **Tinh hoa kim hoàn thủ công · Vàng 18K, Bạc 925 & Ngọc tự nhiên**  
> Nền tảng thương mại điện tử trang sức đá tự nhiên **PTrangSuc**, tích hợp **Studio Thiết Kế Vòng Tay 3D**, **Tư Vấn Phong Thủy Ngũ Hành**, thanh toán **VietQR / SePay tự động** và hệ thống **Quản Trị Đơn Hàng Thời Gian Thực**.

- 🌐 **Storefront (Khách hàng):** https://ptrangsuc.vercel.app
- 🛠 **Admin Portal (Quản trị):** https://ptrangsuc-admin.vercel.app
- 📦 **GitHub Repository:** https://github.com/nguyenphuong280105-svg/ptrangsuc

---

## 🛠 Tech Stack

- **Monorepo:** pnpm workspaces + Turborepo
- **Storefront & Admin:** Next.js 15, React 19, TypeScript, Tailwind CSS, Lucide Icons
- **Đồ họa 3D:** Three.js (Tùy chỉnh vòng tay 3D theo cỡ tay, kích thước hạt, loại đá & charm)
- **Backend API:** Node.js (>= 22) + Express REST API (`/api/v1`)
- **Database:** SQLite (`node:sqlite` `DatabaseSync`) hỗ trợ ACID Transaction (`BEGIN IMMEDIATE`) giữ chỗ & trừ tồn kho an toàn
- **Thanh toán & Email:** Chuẩn VietQR (EMVCo), `qrcode`, Webhook SePay, Nodemailer (SMTP)
- **Triển khai:** Vercel (Storefront & Admin) + Render (Backend API)

---

## 🚀 Cấu Trúc Monorepo

```text
ptrangsuc/
├── apps/
│   ├── storefront/         # Cổng bán hàng khách hàng (Port 3088)
│   └── admin/              # Cổng quản trị đơn hàng, kho & CMS (Port 3089)
├── server/                 # Express Backend API, SQLite DB & VietQR/SePay (Port 4088)
├── packages/
│   └── shared-types/       # Enums, formatVND & types dùng chung
└── docs/                   # Tài liệu kiến trúc & quy trình nghiệp vụ
```

---

## 📦 Hướng Dẫn Cài Đặt & Chạy Môi Trường Local

### 1. Yêu cầu tiên quyết
- **Node.js** >= 22
- **pnpm** >= 9

### 2. Cài đặt dependencies
```bash
pnpm install
pnpm run server:install
```

### 3. Nạp dữ liệu mẫu & khởi chạy hệ thống
```bash
# Khởi tạo dữ liệu mẫu SQLite
pnpm run server:seed

# Chạy Backend (Port 4088)
pnpm run server:dev

# Chạy Storefront & Admin (Port 3088 & 3089)
pnpm dev
```

Sau khi khởi chạy:
- 💎 **Storefront Khách hàng:** [http://localhost:3088](http://localhost:3088)
- 📊 **Admin Dashboard:** [http://localhost:3089/admin](http://localhost:3089/admin)
- 🔌 **Backend API:** [http://localhost:4088/api/v1](http://localhost:4088/api/v1)

---

## 💎 Điểm Nhấn Tính Năng & Vận Hành Đơn Hàng

1. **Thiết Kế Vòng Tay 3D (Three.js):**
   - Tùy chỉnh chu vi cổ tay (14cm–19cm), cỡ hạt (6mm–12mm), phối đá ngũ hành & charm trực quan 3D.
   - Tính toán số hạt và báo giá phía máy chủ (`calculateCustomBraceletPrice`).
2. **Giỏ Hàng & Kiểm Soát Tồn Kho Chặt Chẽ:**
   - Thêm/bớt/xóa sản phẩm cập nhật tổng tiền, phí vận chuyển và mã ưu đãi (`FREESHIP`, `PTS10`) theo thời gian thực.
   - Cảnh báo khi vượt quá số lượng tồn kho trên giao diện và khóa ghi `BEGIN IMMEDIATE` trên SQLite để chống âm kho khi đặt hàng đồng thời.
3. **Thanh Toán VietQR / SePay & Thông Báo Đơn Hàng Admin:**
   - Sinh mã VietQR động kèm thời gian giữ đơn **15 phút**; tự động hoàn kho nếu hết hạn chưa thanh toán.
   - Tự động đối soát tiền vào qua **SePay Webhook** (hoặc Admin xác nhận thủ công) và chuyển ngay sang màn hình thanh toán thành công.
   - Trang Admin tự động polling và phát **chuông + hộp thông báo đơn hàng mới** theo thời gian thực.
