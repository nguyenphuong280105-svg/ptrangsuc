# ZENORA – System Architecture

## 1. Monorepo Organization
```
zenora/
├── apps/
│   ├── storefront/         # Next.js 15 (App Router, Tailwind CSS, Zen Luxury UI)
│   ├── admin/              # Next.js 15 (Management Dashboard, Order Kanban, Inventory)
│   └── api/                # NestJS 11 (Modular Monolith REST API + Swagger Docs)
├── packages/
│   └── shared-types/       # TypeScript interfaces, enums (FengShuiElement, OrderStatus, etc.)
├── prisma/
│   ├── schema.prisma       # Full normalized PostgreSQL Schema with relations
│   └── seed.ts             # Seed script for gemstones, charms, categories, products
├── docker-compose.yml      # PostgreSQL 17 + Redis 7 local development
└── turbo.json              # Turborepo task pipeline
```

## 2. API Contract & Standards
- Base URL: `/api/v1`
- Swagger Documentation: `http://localhost:4000/docs`
- Thống nhất cấu trúc Response:
  - Thành công: `{ "success": true, "data": { ... }, "meta": null }`
  - Danh sách phân trang: `{ "success": true, "data": [ ... ], "meta": { "page": 1, "limit": 20, "total": 100, "totalPages": 5 } }`
  - Lỗi: `{ "success": false, "error": { "code": "STRING_CODE", "message": "Chi tiết lỗi", "details": [] } }`

## 3. Flagship Modules Deep-Dive

### A. 3D Bracelet Customizer
- **Công thức tính số hạt:**
  $$\text{TotalBeads} = \text{round}\left(\frac{\text{WristSizeMm} + 12}{\text{BeadSizeMm}}\right)$$
  *(Trong đó 12mm là độ dư thoải mái để vòng không thít chặt vào cổ tay)*
- **Báo giá Server-side:**
  $$\text{TotalEstimatedPrice} = \text{CraftFee} + \sum (\text{Quantity}_i \times \text{PricePerBead}_i) + \text{CharmPrice}$$
  Frontend không được tự quyết định giá tiền gửi lên để phòng chống gian lận.

### B. AI Feng Shui Recommendation Engine
- **Trọng số xếp hạng:**
  $$\text{Score} = 0.35 \times C_{\text{Element}} + 0.25 \times G_{\text{Goal}} + 0.25 \times B_{\text{Budget}} + 0.15 \times M_{\text{Color}}$$
- **Ngũ hành tương sinh:**
  - Kim sinh Thủy
  - Thủy sinh Mộc
  - Mộc sinh Hỏa
  - Hỏa sinh Thổ
  - Thổ sinh Kim
- **Guardrails:** Kết quả luôn đi kèm giải thích văn hóa và tuyên bố trách nhiệm (Disclaimer) minh bạch.
