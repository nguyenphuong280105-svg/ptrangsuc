# 🌿 ZENORA – Handmade Feng Shui E-commerce Platform

> **Find Your Balance. Wear Your Meaning.**  
> Nền tảng thương mại điện tử chuyên biệt về trang sức phong thủy thủ công, kết hợp không gian **3D Custom Bracelet Builder** và công cụ **Tư Vấn Ngũ Hành AI**.

---

## 🛠 Tech Stack

- **Monorepo:** pnpm workspaces + Turborepo
- **Storefront & Admin:** Next.js 15, React 19, TypeScript, Tailwind CSS, Lucide Icons
- **Backend API:** NestJS 11, TypeScript, Swagger OpenAPI
- **Database & ORM:** PostgreSQL 17 + Prisma ORM
- **Cache & Queue:** Redis 7
- **Aesthetic:** Asian Zen Luxury (`#65745D`, `#F7F5EF`, `#302F29`, `#B69B72`, Cormorant Garamond & Be Vietnam Pro)

---

## 🚀 Cấu Trúc Monorepo

```text
zenora/
├── apps/
│   ├── storefront/         # Cổng bán hàng khách hàng (Port 3000)
│   ├── admin/              # Cổng quản trị xưởng & đơn hàng (Port 3001)
│   └── api/                # NestJS REST API & Swagger (Port 4000)
├── packages/
│   └── shared-types/       # Enums, DTOs và types dùng chung
├── prisma/
│   ├── schema.prisma       # Mô hình CSDL chuẩn hóa
│   └── seed.ts             # Dữ liệu mẫu phong thủy, đá tự nhiên & charm
├── docs/                   # Tài liệu PRD, Architecture, Database
└── docker-compose.yml      # PostgreSQL 17 & Redis 7
```

---

## 📦 Hướng Dẫn Cài Đặt & Chạy Môi Trường Local (Sprint 1)

### 1. Yêu cầu tiên quyết
- **Node.js** >= 18 (Khuyên dùng v20 hoặc v24)
- **pnpm** >= 9
- **Docker Desktop** (Dành cho PostgreSQL và Redis)

### 2. Khởi chạy cơ sở dữ liệu (Docker)
```bash
docker compose up -d
```
Lệnh này sẽ khởi động:
- **PostgreSQL 17** tại cổng `5432` (User: `zenora`, Password: `zenora_secret_password`, DB: `zenora`)
- **Redis 7** tại cổng `6379`

### 3. Cài đặt dependencies
```bash
pnpm install
```

### 4. Thiết lập Prisma & Nạp dữ liệu mẫu
```bash
# Sinh client Prisma
pnpm prisma:generate

# Tạo migration cơ sở dữ liệu
pnpm prisma:migrate

# Seed dữ liệu đá thiên nhiên, sản phẩm và tài khoản mẫu
pnpm prisma:seed
```

### 5. Khởi chạy toàn bộ hệ thống
```bash
pnpm dev
```

Sau khi khởi chạy:
- 🌿 **Storefront Khách hàng:** [http://localhost:3000](http://localhost:3000)
- 📊 **Admin Dashboard:** [http://localhost:3001](http://localhost:3001)
- 🔌 **NestJS Backend API:** [http://localhost:4000/api/v1](http://localhost:4000/api/v1)
- 📖 **Swagger OpenAPI Documentation:** [http://localhost:4000/docs](http://localhost:4000/docs)
- 🗄 **Prisma Studio:** `pnpm prisma:studio`

---

## 💎 Điểm Nhấn Công Nghệ

1. **3D Custom Bracelet Builder Studio:**
   - Điều chỉnh chu vi cổ tay thật từ 14cm đến 20cm.
   - Tính toán cơ học chính xác số lượng hạt đá $N \approx \frac{\text{WristSize} + 12}{\text{BeadSize}}$.
   - Render đồ họa khối 3D ánh sáng phản chiếu trên Canvas.
   - Báo giá chính xác server-side theo từng viên đá.

2. **AI Feng Shui Recommendation Engine:**
   - Tra cứu cung mệnh nạp âm tự động theo năm sinh.
   - Ma trận ngũ hành Tương Sinh (Kim → Thủy → Mộc → Hỏa → Thổ → Kim).
   - Tự động diễn giải ý nghĩa văn hóa và đề xuất mẫu vòng phù hợp nhất.

3. **Quản Lý Vòng Đời Đơn Hàng (State Machine):**
   - Tuân thủ quy tắc nghiệp vụ BR07 chống nhảy cóc trạng thái trái phép.
   - Ghi nhận lịch sử chuyển đổi và nhân sự thao tác.

## 💳 Thiết Lập Thanh Toán VietQR / SePay

1. Cấu hình `PAYMENT_MODE=sandbox`, `SEPAY_API_KEY` và `SITE_URL` trong môi trường của máy chủ API. Không nhập khóa SePay vào giao diện quản trị hoặc mã nguồn.
2. Trong quản trị, mở **Cài đặt hệ thống > Thanh toán**, xác nhận tên ngân hàng, BIN, số tài khoản và chủ tài khoản. Chỉ `super_admin` được sửa thông tin nhận tiền.
3. Tạo webhook trong [my.sepay.vn](https://my.sepay.vn), chọn `POST`, sự kiện tiền vào và xác thực API Key. Địa chỉ webhook là `https://<tên-miền-cửa-hàng>/api/payments/webhook`; không dùng địa chỉ `localhost` cho webhook thật.
4. Kiểm tra mã QR, nội dung chuyển khoản, số tiền, giao dịch lặp, sai lệch và thông báo đơn hàng trong chế độ thử nghiệm. Chỉ chuyển `PAYMENT_MODE=live` sau khi xác nhận giao dịch thử thành công.
5. Chọn xác nhận tự động qua SePay hoặc xác nhận thủ công trong cài đặt. Giao dịch chuyển thiếu, chuyển thừa, sai nội dung hoặc đến sau khi đơn hết hạn cần được xử lý trong mục **Cần xử lý**.

> Hệ thống hiện ghi sổ giữ hàng và trạng thái giải phóng/tiêu thụ theo đơn. Dữ liệu tồn kho hiện có trong trang quản trị chưa liên kết với mã sản phẩm và không phải nguồn tồn kho giao dịch; cần tích hợp kho có số lượng thực trước khi trừ tồn tự động trên môi trường thật.
