# VẬT LÍ HUB 5.2.0 — Change log

## Intro / trải nghiệm mở ứng dụng
- Thiết kế lại intro theo bố cục mobile-first, gọn và sáng rõ hơn.
- Thay các bộ đếm minh họa bằng ba năng lực thực tế: AI, Cloud và Lab.
- Thanh tiến trình chuyển sang animation GPU qua `transform: scaleX()` và nhận trạng thái từ bước khởi tạo thực tế; bỏ ramp giả theo thời gian.
- Giới hạn thời gian intro để không chặn ứng dụng khi Cloud phản hồi chậm.
- Tôn trọng `prefers-reduced-motion`.

## Supabase / trạng thái dữ liệu
- Sửa `HEAD /rest/v1/` gửi cả `apikey` và `Authorization: Bearer`, xử lý nguyên nhân 401 ở kiểm tra đồng hồ.
- Phân biệt trạng thái Internet, client Supabase, đồng bộ thành công, lỗi cấu trúc bảng và lỗi quyền.
- Không còn chuyển `42P01` hoặc lỗi truy vấn thành thông báo “ngoại tuyến”. Thông báo chỉ rõ bảng lỗi và hướng xử lý.
- Ghi lại lỗi truy vấn theo từng bảng thay vì nuốt lỗi trong `pullAll()`.
- Tách dựng giao diện khỏi chờ Cloud; dùng cache gần nhất để dựng nhanh, đồng bộ Supabase ở nền và áp dụng dữ liệu Cloud khi truy vấn hoàn tất.
- Bổ sung quyền bảng tường minh trong `supabase_setup.sql`, cùng truy vấn xác minh 18 bảng sau khi chạy script.

## Giới hạn triển khai
- ZIP chứa mã ứng dụng và SQL migration; không tự chạy SQL trong dự án Supabase từ trình duyệt.
- Với `42P01`, cần chạy `supabase_setup.sql` trong SQL Editor của đúng dự án Supabase. Xem `SUPABASE_FIX_5.2.0.md`.
- Kiểm tra cú pháp JS, tham chiếu asset cục bộ và tính toàn vẹn ZIP đã được thực hiện. Chưa thể xác nhận tài khoản/role/RLS thực tế trên backend từ ZIP.
