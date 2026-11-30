# Sản phẩm cần nhập tồn kho

Đã đọc chỉ-đọc cơ sở dữ liệu SQLite cục bộ `server/data/zenora.sqlite`. Cơ sở dữ liệu này hiện chưa có cột `stock_quantity`, nên số tồn hiện tại chưa thể xác nhận. Khi khởi động máy chủ với migration mới, 50 sản phẩm bên dưới sẽ được khởi tạo tồn kho bằng 0; không có số lượng nào được suy đoán. Không phát hiện biến thể trong payload của các sản phẩm này.

| ID | Sản phẩm |
|---|---|
| `prod-032` | Bông Tai Bạc 925 Mạ Vàng Nụ Ngọc Trai Trắng |
| `prod-051` | Bông Tai Bạc 925 Mạ Vàng Đính Đá Aquamarine Biển Sâu |
| `prod-041` | Bông Tai Hoàng Phỉ Thúy Vàng 14K Giác Vuông Đón Tài |
| `prod-004` | Bông Tai Ngọc Trai Biển & Vàng 14K |
| `prod-031` | Bông Tai Vàng 14K Thả Dài Sapphire Xanh Hoàng Gia |
| `prod-042` | Bông Tai Vàng 14K Đính Đá Garnet Đỏ Mận |
| `prod-016` | Bông Tai Vàng 18K Thả Dài Ngọc Bích |
| `prod-052` | Bông Tai Vàng 18K Đính Ngọc Trai Nuôi & Kim Cương Tấm |
| `prod-005` | Chuỗi Hắc Diệu Thạch & Thạch Anh Đen |
| `prod-040` | Chuỗi Vòng Tay Hắc Thạch Obsidian & Bi Bạc 925 |
| `prod-028` | Dây Chuyền Bạc 925 Mạ Vàng Mặt Kim Tiền Chiêu Vận |
| `prod-014` | Dây Chuyền Bạc 925 Mặt Dây Phụng Hoàng |
| `prod-038` | Dây Chuyền Bạc 925 Mặt Ngọc Bích Giọt Nước Thanh Nhã |
| `prod-048` | Dây Chuyền Bạc 925 Mặt Tròn Khắc Chữ An Nhiên |
| `prod-027` | Dây Chuyền Hoàng Kim Vàng 24K Mặt Phượng Hoàng Lửa |
| `prod-037` | Dây Chuyền Ngọc Bích Phỉ Thúy Mặt Khóa Trường Thọ Vàng 18K |
| `prod-010` | Dây Chuyền Ngọc Trai Nữ Hoàng & Vàng 14K |
| `prod-008` | Dây chuyền Nguyệt Quang Vàng 18K & Ngọc Bích |
| `prod-019` | Hộp Quà Sinh Nhật Thạch Anh Tím 7 Hạt |
| `prod-049` | Hộp Quà Vòng Tay Thạch Anh Tóc Vàng & Dầu Gỗ Thơm |
| `prod-017` | Lắc Tay Bạc 925 Charm Mặt Trăng & Sao |
| `prod-043` | Lắc Tay Bạc 925 Charm Ngọc Bích Bát Quái Bình An |
| `prod-053` | Lắc Tay Bạc 925 Chuỗi Hạt Ngọc Bích & Khóa Trái Tim |
| `prod-003` | Lắc Tay Song Hạc Vàng 10K & Ruby |
| `prod-033` | Lắc Tay Vàng 10K Dây Mì Charm Cỏ Bốn Lá Ngọc Bích |
| `prod-007` | Nhẫn Bạc 925 Dạng Trăng Non Khuyết |
| `prod-026` | Nhẫn Bạc 925 Mạ Vàng 18K Đính Ruby Giọt Sương |
| `prod-046` | Nhẫn Bạc 925 Nút Thắt Vô Tận Tình Duyên |
| `prod-036` | Nhẫn Bạc 925 Đính Đá Thạch Anh Trắng Tinh Khiết |
| `prod-044` | Nhẫn Cặp Đôi Vàng 14K Khắc Lời Thề Nguyện Hỷ Lạc |
| `prod-045` | Nhẫn Hoa Mai Vàng 18K Đính Đá Citrine Tươi Sáng |
| `prod-024` | Nhẫn Hoàng Kim Vàng 18K Khắc Họa Tiết Rồng Mây |
| `prod-001` | Nhẫn Nguyệt Quang Vàng 18K Đính Ruby |
| `prod-006` | Nhẫn Ngọc Bích Mặt Vuông Vàng 14K |
| `prod-035` | Nhẫn Ngọc Bích Vàng 18K Khắc Chữ Phúc Cổ Truyền |
| `prod-034` | Nhẫn Phỉ Thúy Bản Liền Mài Giác Tròn |
| `prod-025` | Nhẫn Vàng 14K Đính Thạch Anh Vàng Citrine Chiêu Tài |
| `prod-009` | Nhẫn Vàng 18K Hình Sao Đêm & Sapphire |
| `prod-admin-1794413982480` | Nhẫn Vàng 18K Đính Ruby Ngọc Bích Phỉ Thúy Ở Ỷ Ữ |
| `prod-013` | Nhẫn Vàng 24K Khắc Hoa Cúc Vạn Thọ |
| `prod-020` | Set Cặp Vòng Tay Cặp Đôi Obsidian & Ngọc Trai |
| `prod-047` | Set Dây Chuyền Trái Tim Song Hỷ Vàng 18K & Ruby |
| `prod-018` | Set Quà Tặng Vàng & Ngọc Bích – Hỷ Lạc |
| `prod-039` | Vòng Tay Lục Phỉ Thúy Hoa Sen Vàng 14K |
| `prod-011` | Vòng Tay Lục Phỉ Thúy Phật Thủ |
| `prod-002` | Vòng Tay Phỉ Thúy Bản Tròn Cổ Điển |
| `prod-030` | Vòng Tay Thạch Anh Dâu Tây Xanh & Khoen Vàng 10K |
| `prod-015` | Vòng Tay Thạch Anh Hồng Hạt Mặt Trăng |
| `prod-050` | Vòng Tay Thạch Anh Tím Hạt Tròn & Charm Bạc 925 |
| `prod-029` | Vòng Tay Vàng 18K Đính Đá Mắt Hổ Hoàng Gia |

Sau khi áp dụng migration và khởi động máy chủ, hãy kiểm kê thực tế rồi nhập tồn qua trang quản trị. Không mở bán các sản phẩm đang hiển thị tồn bằng 0.
