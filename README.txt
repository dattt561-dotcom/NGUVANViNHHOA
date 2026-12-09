KHTN HUB 5.4.0 — THCS & THPT VĨNH HÒA
DISCOVERY EDITION · RESPONSIVE & ROLE-FIRST AUTH

CÁC ĐIỂM MỚI 5.4.0
1. Intro Discovery mới: đồ họa nguyên tử/quỹ đạo 3 phân môn, typography thích ứng, tiến trình khởi tạo theo trạng thái thực và nút bỏ qua.
2. Đăng nhập: chọn Học sinh hoặc Giáo viên ngay khi mở form; sau đó mới xuất hiện email/mật khẩu và trường mã tương ứng.
3. Đăng ký: chọn Học sinh hoặc Giáo viên trước. Học sinh nhập mã lớp để mở cổng nhận tài khoản đã cấp; giáo viên mở form đăng ký và mã giáo viên chỉ xuất hiện ở bước này.
4. Giữ nguyên cơ chế Supabase hiện có: hv_student_login RPC, Supabase Auth cho giáo viên, vai trò phụ huynh, và cổng tra cứu tài khoản học sinh.
5. Responsive theo loại thiết bị: mobile một cột và bottom navigation, tablet/laptop/desktop có bố cục riêng, hỗ trợ safe-area, landscape và màn nhỏ.
6. Animation dùng transform/opacity và requestAnimationFrame theo refresh-rate thiết bị; thiết bị tiết kiệm pin, cấu hình thấp và cài đặt giảm chuyển động được giảm hiệu ứng tự động.

CÀI ĐẶT
- Giải nén toàn bộ thư mục và triển khai giữ nguyên cấu trúc tệp.
- Supabase schema/RLS, tài khoản, API và dữ liệu không bị thay đổi trong bản này.
- Sau khi triển khai, mở trang bằng tab mới hoặc làm mới mạnh để Service Worker nhận bản mới.

LƯU Ý HIỆU NĂNG
Trang không thể ép màn hình 60 Hz thành 120 Hz. Các hoạt ảnh được viết theo requestAnimationFrame/compositor để tận dụng tần số làm tươi mà thiết bị, trình duyệt và hệ điều hành thực sự hỗ trợ.
