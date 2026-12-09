# KHTN HUB 5.4.0 — Discovery & Device-native UX

## Intro Discovery
- Thay intro cũ bằng bố cục Discovery: lõi kính hiển vi, 3 quỹ đạo Vật lí/Hóa học/Sinh học, thông điệp khoa học và chỉ báo Cloud.
- Thiết kế thích ứng cho màn hình nhỏ, tablet, laptop, desktop và điện thoại xoay ngang.
- Thanh tiến trình giữ cơ chế theo trạng thái khởi tạo/đồng bộ thực, chuyển động bằng transform và requestAnimationFrame.
- Giảm thời gian chờ intro; fallback không khóa người dùng khi dịch vụ Cloud phản hồi chậm.

## Authentication
- Bỏ trường mã giáo viên/mã lớp khỏi bước nhập email và mật khẩu.
- Ngay khi mở đăng nhập, người dùng chọn Học sinh/Giáo viên; sau đó mới xuất hiện email, mật khẩu và trường mã theo vai trò.
- Quy trình đăng ký cũng bắt đầu bằng hai lựa chọn vai trò.
- Học sinh dùng mã lớp để mở cổng tra cứu tài khoản được giáo viên cấp; không tự ý tạo tài khoản học sinh mới.
- Giáo viên nhập mã xác minh trong form đăng ký sau khi chọn vai trò Giáo viên.
- Giữ nguyên phụ huynh, Supabase Auth, RPC đăng nhập học sinh và cơ chế đăng ký GV hiện có.

## Device experience
- Bổ sung adaptive runtime đo viewport/orientation và profile cấu hình thấp/tiết kiệm dữ liệu.
- Mobile được tái bố cục một cột, bottom navigation, vùng chạm lớn và safe-area.
- Tablet/laptop/desktop có ngưỡng sidebar và padding riêng.
- Giảm blur/particle và hiệu ứng lặp vô ích trên thiết bị cấu hình thấp; tôn trọng prefers-reduced-motion.

## Bảo toàn dữ liệu
- Không đổi schema Supabase, tên bảng, RPC, khóa dữ liệu, ID phần tử ứng dụng hoặc phân quyền backend.
