# Báo cáo kiểm thử PTrangSuc

Thời điểm chạy: 2026-11-16T02:17:51.111Z

- Tổng số ca: 12
- Đạt: 11
- Không đạt: 0
- Không chạy được: 1
- Môi trường: Node v24.20.0; SQLite tạm riêng; email và webhook giả lập; Playwright Chromium; không dùng khóa hoặc dữ liệu thật.
- Voucher đã seed trong DB thử: PTS10, FREESHIP, SINHNHAT.
- Lệnh chạy: `npm run test:report`.

## Kết quả từng ca

| Mã | Kịch bản | Kết quả mong đợi | Kết quả thực tế | Trạng thái | Tệp test | Thời gian chạy |
|---|---|---|---|---|---|---:|
| TC03 | Đăng ký email mới và phát hành mã ưu đãi | Thông báo thành công, mã PTS-XXXX-XXXX duy nhất hết hạn sau 30 ngày; email giả nhận 1 thư có mã; API không trả mã | 201; PTS-8PHN-8QUV; hạn còn khoảng 30 ngày; 1 thư mock; mã không xuất hiện trong JSON | Đạt | `scripts/test-report.cjs` | 63 ms |
| TC04 | Đăng ký lại cùng email, khác cách viết hoa và khoảng trắng | Báo “Email này đã nhận mã ưu đãi trước đó”, không tạo voucher hoặc gửi thêm email | 200; "Email này đã nhận mã ưu đãi trước đó."; voucher và email không tăng | Đạt | `scripts/test-report.cjs` | 9 ms |
| TC05 | Áp dụng PTS10 cho đơn 0 đồng và đơn 2.000.000 đồng | Đơn 0 đồng giảm 0; đơn 2.000.000 đồng giảm 10%; đơn tạo dùng giá máy chủ, bỏ qua giá trình duyệt | 0 đồng giảm 0; 2.000.000 đồng giảm 200.000; giá trình duyệt 1 đồng bị bỏ qua | Đạt | `scripts/test-report.cjs` | 56 ms |
| TC06 | Áp dụng FREESHIP dưới ngưỡng và đúng 1.000.000 đồng | Dưới ngưỡng bị từ chối với thông báo đơn chưa đạt tối thiểu; đúng ngưỡng giảm 30.000 đồng phí giao hàng | Dưới ngưỡng bị từ chối; đúng 1.000.000 đồng phí giao hàng 0 đồng | Đạt | `scripts/test-report.cjs` | 51 ms |
| TC07 | Đối soát webhook hợp lệ và ghi nhận các tác động sau thanh toán | Đơn đã thanh toán; số lượng tồn kho giảm; voucher dùng; email xác nhận và audit log được tạo | Đơn paid; tồn 10→8, giữ chỗ 2→0, một movement ORDER_DEDUCT −2; voucher USED; email mock và audit log đều có. Danh sách admin: Tồn kho 8 · Đang giữ 0 · Còn bán được 8 | Đạt | `scripts/test-report.cjs` | 117 ms |
| TC08 | Gửi lại cùng webhook có cùng mã giao dịch | Webhook lặp chỉ giảm số lượng tồn kho một lần, gửi một email và tạo một payment record | Hai webhook song song: tồn 10→8 đúng một lần; một payment record, một email và một movement ORDER_DEDUCT | Đạt | `scripts/test-report.cjs` | 46 ms |
| TC09 | Sai số tiền, mã đơn và khóa webhook | Sai khóa trả 401/403; sai số tiền hoặc mã đơn không trả paid và xuất hiện trong danh sách Cần xử lý | Sai khóa 401; thiếu/thừa tiền và mã đơn sai đều pending review; đơn chưa paid; chủ đơn được xem trạng thái còn khách khác nhận 403 | Đạt | `scripts/test-report.cjs` | 229 ms |
| TC10 | Đơn hết hạn và webhook đến muộn | Đơn chuyển Đã hủy, giữ hàng được trả, webhook đến muộn không tự động đánh dấu đã thanh toán | Đơn cancelled/expired; giữ hàng RELEASED; webhook muộn vào danh sách xử lý | Đạt | `scripts/test-report.cjs` | 58 ms |
| TC11 | Bảo vệ trang và API quản trị với phiên thiếu/hết hạn/không đủ quyền | Trang chuyển /admin/login; API trả 401/403 không lộ dữ liệu; staff bị chặn ở settings/staff; khách không thấy thanh chỉnh sửa | 22 API route: thiếu/hết phiên đều 401 và không lộ dữ liệu; staff settings/staff 403; /admin và /admin/products chuyển tới /admin/login; HTML storefront khách không có liên kết admin hoặc thanh chỉnh sửa | Đạt | `scripts/test-report.cjs` | 38744 ms |
| TC12 | Khóa đăng nhập sau năm lần sai và lưu nhật ký xác thực | Năm lần sai báo lỗi chung; lần thứ sáu bị khóa 15 phút; có audit log; mật khẩu băm; production từ chối mật khẩu yếu | Đã khóa 15 phút sau 5 lần sai (còn khoảng 15 phút); mật khẩu lưu dạng scrypt; có audit log; production từ chối mật khẩu yếu | Đạt | `scripts/test-report.cjs` | 610 ms |
| TC13 | Không có nội dung mô tả TC13 trong danh sách ca kiểm thử được cung cấp | Có kịch bản và kết quả mong đợi để kiểm thử | Không thể tạo kết quả thực tế vì yêu cầu không nêu mã/kịch bản TC13. | Không chạy được | `Không có tệp test` | 0 ms |
| TC14 | Lưu tên sản phẩm tiếng Việt, kiểm tra API quản trị, giao diện storefront và CSV | Tên giữ nguyên mọi dấu ở danh sách/form sửa quản trị, trang sản phẩm storefront và CSV/export; không có ký tự thay thế | Đã xác nhận tên chính xác tại danh sách quản trị, biểu mẫu sửa, trang sản phẩm, danh mục Nhẫn và CSV; kiểm tra đủ nhãn giao diện tiếng Việt ở 1440 px. Ảnh: reports/e2e/01-admin-login.png, reports/e2e/02-admin-products-1440.png, reports/e2e/03-product-create-form.png, reports/e2e/04-admin-product-list-reloaded.png, reports/e2e/05-product-edit-form.png, reports/e2e/06-public-product-page.png, reports/e2e/07-storefront-category-list.png, reports/e2e/08-csv-export.png | Đạt | `tests/e2e/tc14.spec.cjs` | 21715 ms |

## Kiểm thử tồn kho bổ sung

| Kịch bản | Kết quả mong đợi | Kết quả thực tế | Trạng thái |
|---|---|---|---|
| TC07: Thanh toán QR cho 2 sản phẩm A, tồn đầu 10 | Thanh toán thành công; tồn 8, giữ chỗ 0; movement xuất kho -2; voucher, email và audit log được ghi | Đơn paid; tồn 10→8, giữ chỗ 2→0, một movement ORDER_DEDUCT −2; voucher USED; email mock và audit log đều có. Danh sách admin: Tồn kho 8 · Đang giữ 0 · Còn bán được 8 | Đạt |
| TC08: Gửi đồng thời hai webhook cùng giao dịch | Chỉ xuất kho một lần; một payment record, một email và một movement | Hai webhook song song: tồn 10→8 đúng một lần; một payment record, một email và một movement ORDER_DEDUCT | Đạt |
| Tạo đơn vượt tồn có sẵn | Đơn bị từ chối, không tạo giữ chỗ vượt mức tồn. | Đạt: HTTP 409; tồn sản phẩm B vẫn 1; không có lượt giữ chỗ. | Đạt |
| Hai đơn đồng thời tranh sản phẩm B cuối cùng | Chính xác một đơn thành công và một đơn bị từ chối. | Đạt: một phản hồi HTTP 201, một phản hồi HTTP 409; chỉ giữ đúng một sản phẩm. | Đạt |
| Đơn hết hạn và webhook đến muộn | Đơn bị hủy; lượt giữ được trả; webhook muộn không trừ kho và vào danh sách cần xử lý. | Đạt: trạng thái expired/cancelled; reservation RELEASED; webhook muộn được yêu cầu xử lý. | Đạt |
| Hủy đơn đã thanh toán | Tồn kho được hoàn lại đúng một lần và có movement hoàn kho. | Đạt: tồn 9→10; một movement CANCEL_RESTORE +1. | Đạt |
| Hoàn tiền đơn đã thanh toán | Đơn chuyển sang refunded; tồn kho được hoàn lại đúng một lần. | Đạt: tồn 9→10; paymentStatus refunded; một movement CANCEL_RESTORE +1. | Đạt |
| Webhook thiếu tiền | Đơn không được đánh dấu paid và không giảm tồn. | Đạt: paymentStatus review_required; không phát sinh movement xuất kho. | Đạt |

## Các lệnh kiểm thử và kiểm tra bổ sung

| Bộ kiểm thử | Lệnh | Trạng thái | Thời gian chạy |
|---|---|---|---:|
| Ma trận hàm bản mệnh | `node --experimental-strip-types --input-type=module` | Đạt | 140 ms |
| Ma trận số hạt vòng | `node --experimental-strip-types --input-type=module` | Đạt | 239 ms |
| Kiểm thử logic và tích hợp thanh toán | `node --test ./server/services/payment-core.test.js ./server/tests/payment-integration.test.cjs` | Đạt | 6187 ms |
| Kiểm thử vòng 3D | `node --experimental-strip-types --test ./apps/storefront/src/lib/bracelet-design.test.mjs` | Đạt | 197 ms |
| Kiểm thử trắc nghiệm phong thủy | `node --experimental-strip-types --test ./apps/storefront/src/lib/quiz-scoring.test.mjs` | Đạt | 192 ms |
| Kiểm tra UTF-8 | `node ./scripts/check-vietnamese-encoding.mjs` | Đạt | 259 ms |
| Kiểm thử xác thực quản trị PostgreSQL | `node ./apps/api/scripts/test-admin-auth.cjs` | Không chạy được | 0 ms |
| Kiểm thử trình duyệt TC14 (Playwright Chromium) | `npm run test:e2e` | Đạt | 21715 ms |

## Đầu ra thực tế của các bộ kiểm thử

### Kiểm thử logic và tích hợp thanh toán

```text
✔ tính tổng đơn từ giá đã xác minh và phí giao hàng phía máy chủ (1.9475ms)
✔ tính giá vòng 3D bằng bảng giá dùng chung, không nhận giá do trình duyệt gửi (0.5529ms)
✔ xác thực khóa webhook và token riêng của từng đơn (0.8909ms)
✔ chỉ chấp nhận giao dịch đúng tiền, đúng trạng thái và chưa hết hạn (1.4844ms)
▶ đối soát VietQR và tồn kho: tính tiền, quyền xem đơn, giữ chỗ, xuất kho, hoàn kho và hết hạn
  ✔ từ chối đơn vượt tồn kho (37.6229ms)
  ✔ chỉ một trong hai đơn đồng thời giữ được sản phẩm cuối (78.6087ms)
  ✔ hủy đơn đã thanh toán hoàn lại tồn kho đúng một lần (96.842ms)
  ✔ hoàn tiền đơn đã thanh toán hoàn lại tồn kho đúng một lần (91.1931ms)
✔ đối soát VietQR và tồn kho: tính tiền, quyền xem đơn, giữ chỗ, xuất kho, hoàn kho và hết hạn (5830.9796ms)
ℹ tests 9
ℹ suites 0
ℹ pass 9
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 6115.7023
```

### Kiểm thử vòng 3D

```text
(node:33452) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///C:/Users/nguye/.gemini/antigravity/scratch/zenora/apps/storefront/src/lib/bracelet-design.ts is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to \\?\C:\Users\nguye\.gemini\antigravity\scratch\zenora\apps\storefront\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
✔ giữ đúng số hạt và bán kính theo công thức của bộ thiết kế (0.6751ms)
✔ tính đúng số đá chủ đạo, đá phụ và tổng giá có charm, công chế tác (0.3606ms)
✔ đếm hạt đúng khi một hạt được đổi riêng (0.1297ms)
✔ mã hóa và giải mã thiết kế chia sẻ mà không mất dữ liệu (1.7159ms)
✔ từ chối liên kết thiết kế bị lỗi hoặc vượt giới hạn (0.6578ms)
ℹ tests 5
ℹ suites 0
ℹ pass 5
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 133.6354
```

### Kiểm thử trắc nghiệm phong thủy

```text
(node:9256) [MODULE_TYPELESS_PACKAGE_JSON] Warning: Module type of file:///C:/Users/nguye/.gemini/antigravity/scratch/zenora/apps/storefront/src/lib/quiz-scoring.ts is not specified and it doesn't parse as CommonJS.
Reparsing as ES module because module syntax was detected. This incurs a performance overhead.
To eliminate this warning, add "type": "module" to \\?\C:\Users\nguye\.gemini\antigravity\scratch\zenora\apps\storefront\package.json.
(Use `node --trace-warnings ...` to show where the warning was created)
✔ câu hỏi và lựa chọn khớp nguyên văn với bộ câu hỏi đã duyệt (1.8748ms)
✔ cả năm kiểu tính cách đều có thể đạt được từ câu trả lời (11.3486ms)
✔ điểm bằng nhau được ưu tiên theo câu 8 trước, sau đó câu 9 (0.196ms)
✔ kết quả có cả hành chính và hành phụ theo điểm cao nhất (0.1046ms)
✔ năm sinh không bắt buộc và không ảnh hưởng điểm tính cách (1.6305ms)
✔ mã chia sẻ giữ đủ câu trả lời nhưng không đưa năm sinh vào liên kết (2.4514ms)
✔ từ chối bộ câu trả lời chưa hoàn chỉnh hoặc không hợp lệ (3.5221ms)
ℹ tests 7
ℹ suites 0
ℹ pass 7
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 138.4776
```

### Kiểm tra UTF-8

```text
Đã kiểm tra UTF-8 và dấu tiếng Việt trong mã nguồn, dữ liệu ứng dụng, seed và lược đồ.
```

### Kiểm thử xác thực quản trị PostgreSQL

```text
Không chạy trong báo cáo vì bộ test này cần PostgreSQL riêng và hiện localhost:5432 không khả dụng; không kết nối hoặc ghi vào DB khác.
```

### Kiểm thử trình duyệt TC14 (Playwright Chromium)

```text
Đã xác nhận tên chính xác tại danh sách quản trị, biểu mẫu sửa, trang sản phẩm, danh mục Nhẫn và CSV; kiểm tra đủ nhãn giao diện tiếng Việt ở 1440 px. Ảnh: reports/e2e/01-admin-login.png, reports/e2e/02-admin-products-1440.png, reports/e2e/03-product-create-form.png, reports/e2e/04-admin-product-list-reloaded.png, reports/e2e/05-product-edit-form.png, reports/e2e/06-public-product-page.png, reports/e2e/07-storefront-category-list.png, reports/e2e/08-csv-export.png
Ảnh: 01-admin-login.png, 02-admin-products-1440.png, 03-product-create-form.png, 04-admin-product-list-reloaded.png, 05-product-edit-form.png, 06-public-product-page.png, 07-storefront-category-list.png, 08-csv-export.png
```

## Kết quả hàm mệnh

| Năm/ngày dương | Năm âm | Can chi | Nạp âm | Hành |
|---|---:|---|---|---|
| 1985 | 1985 | Ất Sửu | Hải Trung Kim | METAL |
| 1988 | 1988 | Mậu Thìn | Đại Lâm Mộc | WOOD |
| 1990 | 1990 | Canh Ngọ | Lộ Bàng Thổ | EARTH |
| 1992 | 1992 | Nhâm Thân | Kiếm Phong Kim | METAL |
| 1995 | 1995 | Ất Hợi | Sơn Đầu Hỏa | FIRE |
| 1996 | 1996 | Bính Tý | Giản Hạ Thủy | WATER |
| 1998 | 1998 | Mậu Dần | Thành Đầu Thổ | EARTH |
| 2000 | 2000 | Canh Thìn | Bạch Lạp Kim | METAL |
| 2002 | 2002 | Nhâm Ngọ | Dương Liễu Mộc | WOOD |
| 1990-01-20 | 1989 | Kỷ Tỵ | Đại Lâm Mộc | WOOD |

## Ma trận số hạt thực tế

| Chu vi cổ tay | Cỡ hạt | Số hạt |
|---|---:|---:|
| 14 cm | 6 mm | 25 |
| 14 cm | 8 mm | 19 |
| 14 cm | 10 mm | 15 |
| 14 cm | 12 mm | 13 |
| 16 cm | 6 mm | 29 |
| 16 cm | 8 mm | 22 |
| 16 cm | 10 mm | 17 |
| 16 cm | 12 mm | 14 |
| 18 cm | 6 mm | 32 |
| 18 cm | 8 mm | 24 |
| 18 cm | 10 mm | 19 |
| 18 cm | 12 mm | 16 |
| 20 cm | 6 mm | 32 |
| 20 cm | 8 mm | 27 |
| 20 cm | 10 mm | 21 |
| 20 cm | 12 mm | 18 |

## Lỗi ở các ca TC

Không có lỗi được ghi nhận trong các ca đã chạy.

## Lỗi phát hiện và đã sửa sau lần chạy ban đầu

- FREESHIP kiểm tra ngưỡng 1.000.000 đồng cả khi xác thực mã và khi tạo đơn.
- Webhook yêu cầu khóa hợp lệ; không chấp nhận chỉ vì khớp số tài khoản và không ghi toàn bộ headers/body vào nhật ký.
- Giao dịch chuyển thừa tiền được đưa vào danh sách cần xử lý, không tự động xác nhận.
- API trạng thái thanh toán yêu cầu đúng token truy cập của đơn.
- Đăng nhập quản trị khóa 15 phút sau 5 lần sai và ghi audit log.
- Lược đồ SQLite mới có cột needs_photo; truy vấn kiểm tra voucher dùng literal SQLite hợp lệ.
- Bổ sung API xuất CSV danh sách sản phẩm với BOM UTF-8.
- Thêm import attribute JSON để bộ test Node 24 chạy được module vòng 3D.
- Mailer hỗ trợ EMAIL_PREVIEW_DIR để test email trong thư mục tạm, không ghi vào dữ liệu ứng dụng.
- Bổ sung tồn kho sản phẩm/biến thể, lượt giữ chỗ, ledger biến động và xuất/hoàn kho trong giao dịch.
- Bổ sung migration Prisma cho PostgreSQL, điều chỉnh tồn kho có lý do và phân quyền admin.
- Sửa getOrder để trả alias status; lỗi tạo đơn hoặc cập nhật trạng thái trong DB không bị biến thành thành công giả.
- Sửa TC07 để so sánh từng cột của bản ghi SQLite (có prototype null), không bỏ qua bất kỳ giá trị nghiệp vụ nào.
- Sửa kiểm tra reservation trong tích hợp để lọc theo đúng đơn; đơn thử khác trên cùng sản phẩm giữ chỗ hợp lệ.
- payment-core.test.js kỳ vọng cả baseShippingFee và shippingDiscount vì calculateOrderTotals cố ý trả tổng phí/giảm phí giao hàng.
- Bổ sung TC14 Playwright Chromium chạy admin/storefront trên SQLite riêng, dùng tài khoản thử được seed riêng và chụp ảnh các bước.

## Hạn chế còn lại

- Bộ kiểm thử xác thực quản trị PostgreSQL không chạy được do PostgreSQL tại localhost:5432 không khả dụng; không kết nối hoặc ghi vào cơ sở dữ liệu đó.
- TC13 không có đặc tả trong yêu cầu gốc nên không thể chạy.
- Ảnh kiểm thử trình duyệt TC14 được lưu trong `reports/e2e/`.
- Migration PostgreSQL chưa được thực thi vì không có máy chủ PostgreSQL khả dụng; chỉ Prisma validate/generate và Nest build chạy được.
- Sau migration, mọi sản phẩm/biến thể cũ mặc định tồn 0; cần kiểm kê và nhập số thật trước khi mở bán. Không có số lượng thật nào được suy đoán.

## Kiểm tra bổ sung

- Ma trận số hạt: 4 chu vi (14, 16, 18, 20 cm) × 4 cỡ hạt (6, 8, 10, 12 mm); hàm dùng `(chu_vi_mm + 12) / cỡ_hạt_mm`, làm tròn gần nhất và giới hạn 12–32 hạt. Charm chiếm một vị trí trong tổng số hạt.
- Hàm mệnh dùng chung: `calculateDetailedFengShui` trong `apps/storefront/src/lib/lunar-fengshui.ts`; trang tư vấn gọi hàm này trực tiếp, phần năm sinh tùy chọn của trắc nghiệm cũng gọi hàm này.
- TC13 không có đặc tả trong yêu cầu nên được ghi “Không chạy được”, không tự tạo kịch bản.
