# KHTN HUB 5.3.0 — Ghi chú nâng cấp

## Chuyển đổi phạm vi môn học
- Đổi nhận diện hiện hành từ VẬT LÍ HUB sang **KHTN HUB**; cập nhật tiêu đề, metadata, intro, thanh thương hiệu, PWA, xuất thẻ tài khoản và thuật ngữ giao diện.
- Biểu tượng thương hiệu chuyển sang kính hiển vi; mục tiêu nhận diện là Khoa học Tự nhiên, không còn giới hạn một tổ/môn Vật lí.
- Landing page, menu, KHBD, đề bài, thư viện và nội dung hướng dẫn được chuyển sang KHTN.
- Quiz giới thiệu và đấu trường có câu hỏi thuộc Vật lí, Hóa học, Sinh học.
- Flashcard, sơ đồ tư duy và nội dung sáng tạo bổ sung khái niệm Hóa học/Sinh học bên cạnh nội dung Vật lí.
- Thư viện có phiếu ôn tập, lời giải và phiếu thực hành/quan sát cho cả ba phân môn; ví dụ thực hành Hóa/Sinh có kèm lưu ý an toàn và giới hạn quan sát.
- Rubric 8 tiêu chí được viết lại theo năng lực khoa học tự nhiên, dùng được cho bài định lượng, bài giải thích, phân tích số liệu và thực hành.
- Lời nhắc AI/KHBD được yêu cầu nhận diện phân môn trước khi trả lời, không áp dụng máy móc công thức Vật lí sang Hóa học hoặc Sinh học.

## Tự đổi tên giáo viên
- Thêm nút bút chì bên cạnh hồ sơ ở thanh bên và trên thanh công cụ điện thoại; chỉ hiện với tài khoản giáo viên/quản trị.
- Hộp thoại cho phép đổi tên hiển thị độc lập, không thay đổi email, mật khẩu hoặc mã giáo viên.
- Khi có Supabase Auth ID, tên được cập nhật vào bảng `teachers`, `profiles.full_name` và Auth user metadata; sau đó cập nhật phiên hiện tại và UI.
- Tài khoản demo/local không có Auth ID được báo rõ rằng thay đổi chỉ lưu trên thiết bị, không giả báo đã đồng bộ Cloud.

## Tương thích
- Giữ nguyên tên bảng/RPC, mã lớp, mã giáo viên, khóa LocalStorage và cấu trúc dữ liệu học tập cũ.
- Không xóa dữ liệu hoặc tự động sửa các bài đã lưu trên Supabase.
- Service Worker, cache version, asset hash được cập nhật lên 5.3.0.
