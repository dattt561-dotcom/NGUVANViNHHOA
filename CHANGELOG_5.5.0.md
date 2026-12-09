# KHTN HUB 5.5.0 — ORBIT EDITION

## Đăng nhập
- Chuyển đúng thứ tự: nhập email/tài khoản + mật khẩu → chọn Học sinh/Giáo viên → nhập mã lớp/mã giáo viên → xác thực.
- Giữ nguyên RPC `hv_student_login`, Supabase Auth và kiểm tra mã giáo viên hiện có.
- Thêm điều hướng quay lại giữa ba bước; luồng lấy tài khoản học sinh từ cổng portal được giữ tương thích.

## Intro
- Thiết kế lại thành hệ Mặt Trời: lõi KHTN cố định ở trung tâm, ba hành tinh Vật lí/Hóa học/Sinh học quay quanh trên các quỹ đạo đồng tâm với chu kỳ khác nhau.
- Hành tinh dạng cầu, có highlight và độ sâu; biểu tượng được giữ hướng đọc ổn định khi di chuyển trên quỹ đạo.
- Giảm bảng màu xuống navy, cyan, mint và ánh vàng; bỏ hiệu ứng gradient nhiều màu/đồ họa dạng card bo vuông ở intro.
- Motion ưu tiên `transform`/compositor, giữ chuyển động trang trí trên phần cứng yếu bằng chu kỳ dài hơn thay vì tắt hàng loạt. Vẫn tôn trọng `prefers-reduced-motion`.

## Giao diện
- Làm phẳng bề mặt xác thực, giảm bo góc và lớp kính/gradient, cải thiện phân cấp chữ, focus và tương tác.
- Mobile hiển thị lựa chọn vai trò thành hàng dọc; desktop hiển thị hai cột.
- Không thay đổi schema Supabase hoặc yêu cầu migration cơ sở dữ liệu.

## Kiểm tra
- Đã kiểm tra cú pháp JavaScript, cấu trúc HTML, ID trùng, tham chiếu CSS/JS và gói ZIP.
- Chưa xác minh giao dịch xác thực trực tiếp trên tài khoản Supabase thật.

## Hoàn thiện giao diện toàn hệ thống (bổ sung)
- Chuẩn hóa bề mặt thẻ, khung nội dung và đường viền theo phong cách editorial; giảm bo góc lớn, bóng đổ dày và lớp kính mờ.
- Bỏ hiệu ứng viền cầu vồng, ánh sáng quét, nền gradient nhiều tông và chữ gradient chuyển màu khỏi các thành phần giao diện phổ biến.
- Chuẩn hóa màu nhấn thành cyan trầm/xanh ngọc, có biến thể tương phản cho dark mode.
- Biểu tượng các phân khu được chuyển từ khối vuông bóng sang hình tròn phẳng; giữ chuyển động hover nhẹ để giao diện vẫn có phản hồi.
- Nền động vẫn hoạt động nhưng biên độ và độ tương phản được giảm; intro hệ hành tinh vẫn quay liên tục.
- Thời lượng chuyển tiếp tương tác phổ biến khoảng 180–200 ms; ưu tiên transform/opacity và không tắt motion trên thiết bị cấu hình thấp (trừ khi người dùng bật giảm chuyển động ở hệ điều hành).
- Màn xác thực mặc định đi thẳng vào email/tài khoản và mật khẩu; thanh tab Đăng nhập/Đăng ký/Phụ huynh được thay bằng liên kết phụ để tránh yêu cầu chọn một màn trước khi nhập thông tin.
- Đăng ký và cổng phụ huynh vẫn truy cập được từ liên kết dưới form; mỗi luồng có đường quay lại đăng nhập.
