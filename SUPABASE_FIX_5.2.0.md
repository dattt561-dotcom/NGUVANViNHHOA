# Hướng dẫn xử lý Supabase — KHTN HUB 5.3.0

## Ý nghĩa hai lỗi trong ảnh

- `401` ở `HEAD /rest/v1/`: bản 5.1 chỉ gửi `apikey`, chưa gửi `Authorization: Bearer`. Bản 5.2 đã bổ sung cả hai header cho yêu cầu kiểm tra đồng hồ Cloud.
- `42P01`: PostgreSQL không tìm thấy bảng/quan hệ mà ứng dụng đang truy vấn. Đây không phải lỗi mất Internet. Bản 5.2 ghi lại tên bảng lỗi và hiển thị thông báo Cloud cần kiểm tra thay vì báo ngoại tuyến.

## Cách khắc phục bảng thiếu

1. Mở đúng dự án Supabase đang được cấu hình trong VẬT LÍ HUB.
2. Vào **SQL Editor → New query**.
3. Mở `supabase_setup.sql` trong gói ZIP, dán toàn bộ nội dung và chạy.
4. Ở kết quả cuối, kiểm tra danh sách bảng. Tất cả dòng cần có trạng thái `OK`.
5. Tải lại trang web bằng cách đóng tab cũ và mở lại URL. Trên trình duyệt đã cài PWA, nên đóng hẳn cửa sổ PWA trước khi mở lại để Service Worker nhận bản mới.

Tệp SQL được thiết kế chạy lặp lại với `CREATE TABLE IF NOT EXISTS`, `ADD COLUMN IF NOT EXISTS` và các thao tác tạo lại policy/hàm có chủ đích. Nếu dự án có policy tùy chỉnh riêng, hãy sao lưu SQL hiện tại trước khi chạy.

## Về dữ liệu cục bộ

LocalStorage/IndexedDB chỉ được dùng làm cache giao diện, cài đặt và hàng đợi dự phòng ở các luồng đã thiết kế. Bản 5.2 tải cache ngay để giao diện xuất hiện nhanh, sau đó đồng bộ Supabase ở nền. Khi Cloud trả dữ liệu hợp lệ, dữ liệu Cloud được áp dụng lại. Nếu bảng thiếu/quyền bị từ chối, ứng dụng hiển thị lỗi cụ thể; không giả mạo trạng thái `Offline`.

Không đưa `service_role key` vào mã trình duyệt. Chỉ dùng anon/publishable key cùng RLS.
