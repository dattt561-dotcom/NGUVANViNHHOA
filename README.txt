KHTN HUB 5.3.0 — THCS & THPT VĨNH HÒA

Nền tảng web phục vụ dạy và học Khoa học Tự nhiên theo hướng liên môn, tích hợp Vật lí, Hóa học và Sinh học. Hệ thống hỗ trợ quản lý lớp/tài khoản, giao và nộp bài, đánh giá theo rubric KHTN, học liệu số, kế hoạch bài dạy, thí nghiệm/quan sát, trợ lý AI, phòng thi, trò chơi, thống kê và PWA.

CÁCH CHẠY
Mở index.html bằng trình duyệt hoặc triển khai toàn bộ thư mục lên máy chủ tĩnh có HTTPS. Các thư viện CDN, Supabase và dịch vụ AI cần kết nối Internet.

ĐIỂM MỚI Ở BẢN 5.3.0
- Mở rộng thương hiệu từ VẬT LÍ HUB thành KHTN HUB; biểu tượng kính hiển vi và ngôn ngữ nhận diện khoa học tự nhiên.
- Nội dung mẫu được mở rộng theo ba phân môn Vật lí, Hóa học và Sinh học: câu hỏi, flashcard, sơ đồ tư duy, phiếu học tập, thí nghiệm/quan sát và ví dụ thư viện.
- Rubric và hướng dẫn AI chuyển sang đánh giá năng lực khoa học tự nhiên liên môn; AI được nhắc xác định đúng phân môn trước khi phản hồi.
- Giáo viên có nút bút chì cạnh hồ sơ tài khoản (trên cả máy tính và điện thoại) để tự đổi tên hiển thị. Tên được cập nhật vào Supabase profiles, teachers và Auth metadata khi tài khoản đã liên kết Supabase Auth.

LƯU Ý DỮ LIỆU
Các tên bảng, RPC và khóa lưu trữ kỹ thuật cũ được giữ có chủ đích để tương thích dữ liệu hiện hữu. Không có bảng hoặc dữ liệu học tập nào bị xóa/đổi tên trong bản này. Nội dung bài học đã lưu trước đó trên Supabase không tự động bị sửa; giáo viên có thể tiếp tục dùng, chỉnh hoặc tạo học liệu KHTN mới.

TÀI KHOẢN GIÁO VIÊN
Giáo viên đăng nhập như trước. Bấm biểu tượng bút chì cạnh tên ở cuối thanh bên hoặc trên thanh công cụ điện thoại để mở hộp thoại đổi tên; tên sẽ được đồng bộ Cloud. Nếu là tài khoản demo/local chưa có Supabase Auth ID, ứng dụng báo rõ tên chỉ lưu trên thiết bị hiện tại.

Trước khi triển khai thật, sao lưu dữ liệu, kiểm tra chính sách RLS và cấu hình Supabase/Gemini.
