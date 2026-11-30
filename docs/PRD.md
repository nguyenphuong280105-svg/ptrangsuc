# ZENORA – Product Requirements Document (PRD)

## 1. Tổng quan sản phẩm
- **Tên sản phẩm:** ZENORA
- **Loại hình:** B2C E-commerce Platform
- **Lĩnh vực:** Trang sức phong thủy & Đá tự nhiên thủ công (Handcrafted Gemstone Jewelry)
- **Thị trường mục tiêu:** Việt Nam & Quốc tế
- **Kiến trúc:** Modular Monolith + Monorepo (pnpm + Turborepo)
- **Tiền tệ:** VND (Lưu trữ số nguyên BIGINT, không dùng Float)
- **Múi giờ:** Asia/Ho_Chi_Minh

## 2. Các Domain Nghiệp Vụ (12 Modules)
1. **Authentication:** Đăng ký, đăng nhập JWT Access/Refresh Token rotation, RBAC (CUSTOMER, STAFF, ADMIN, SUPER_ADMIN).
2. **User:** Hồ sơ người dùng, ngày sinh, tính toán cung mệnh nạp âm tự động, sổ địa chỉ nhận hàng.
3. **Catalog:** Quản lý danh mục, sản phẩm, biến thể theo chu vi cổ tay và đường kính hạt đá.
4. **Gemstones:** Danh mục nguyên vật liệu đá thiên nhiên, đặc tính vật lý (độ cứng Mohs), xuất xứ, ý nghĩa năng lượng và ngũ hành.
5. **Search & Filter:** Lọc theo ngũ hành Kim - Mộc - Thủy - Hỏa - Thổ, khoảng giá, mục tiêu mong muốn.
6. **Cart:** Giỏ hàng đa phiên, lưu trữ cả sản phẩm có sẵn và bản thiết kế tùy biến.
7. **Checkout:** Tính toán tạm tính, chiết khấu coupon, phí vận chuyển và kiểm tra tính khả dụng.
8. **Payment:** Tích hợp COD, cổng VNPAY, MoMo với xử lý chống trùng webhook (Idempotency Key).
9. **Order:** Quản lý vòng đời đơn hàng nghiêm ngặt theo máy trạng thái.
10. **Inventory:** Quản lý tồn kho kép: Thành phẩm đã hoàn thiện và nguyên vật liệu rời (hạt đá, charm bạc/vàng, dây cước).
11. **Custom Bracelet Studio (3D):** Không gian tự xâu vòng theo chu vi cổ tay thật, tính giá server-side.
12. **AI Recommendation:** Thuật toán tư vấn tương sinh - tương hợp, giải thích bằng ngôn ngữ tự nhiên không cam kết mê tín.

## 3. Quy tắc Nghiệp vụ Cốt lõi (Business Rules)
- **BR01:** Chỉ sản phẩm ACTIVE mới được phép hiển thị và mua sắm.
- **BR02:** Giá bán luôn là số nguyên lớn hơn hoặc bằng 0 đơn vị VND.
- **BR03:** Không cho phép đặt vượt số lượng tồn kho khả dụng.
- **BR04:** Giá đơn hàng tại thời điểm mua phải được snapshot cố định vào bảng order_items.
- **BR05:** Mỗi đơn hàng có mã định danh duy nhất theo định dạng `ZEN-YYYYMMDD-XXXX`.
- **BR06:** Payment webhook phải xác minh chữ ký điện tử và lưu Idempotency Key để chống xử lý trùng lặp giao dịch.
- **BR07:** Trạng thái đơn hàng phải tuân theo State Machine hợp lệ:
  `PENDING -> [CONFIRMED, CANCELLED]`
  `CONFIRMED -> [PROCESSING, CANCELLED]`
  `PROCESSING -> [SHIPPING, CANCELLED]`
  `SHIPPING -> [DELIVERED, RETURN_REQUESTED]`
  `DELIVERED -> [COMPLETED, RETURN_REQUESTED]`
  `RETURN_REQUESTED -> [REFUNDED]`
- **BR08:** Coupon phải kiểm tra thời hạn, số lượt sử dụng tối đa và giá trị đơn hàng tối thiểu.
- **BR09:** Vòng tùy chỉnh phải được lưu snapshot cấu hình đầy đủ (chu vi mm, cỡ hạt, vị trí charm) trước khi checkout.
- **BR10:** AI recommendation tuyệt đối không khẳng định tác dụng chữa bệnh, không đưa ra cam kết tài lộc siêu nhiên.
