PHYSICS HUB 6.2.5.41 — PHYSICS SUBJECT EDITION

1. ĐỊNH HƯỚNG SẢN PHẨM
- Sản phẩm đã chuyển từ cách trình bày đa môn KHTN sang nền tảng chuyên môn môn Vật lí.
- Tên hiển thị, trang giới thiệu, menu khám phá, trợ lý AI, thư viện mẫu, câu hỏi nhanh, sơ đồ tư duy, flashcard, phiếu thí nghiệm, KHBD và nội dung thuyết minh được chuẩn hóa theo môn Vật lí.
- Học liệu minh họa tập trung vào cơ học, động lực học, năng lượng, điện học, từ học, dao động, sóng và quang học.

2. TƯƠNG THÍCH DỮ LIỆU CŨ
- Giữ nguyên tên bảng/cột Supabase, khóa localStorage/sessionStorage, channel realtime, DOM IDs và enum legacy để không làm mất liên kết dữ liệu đang chạy.
- Giá trị loại bài cũ `Tự luận KHTN` / `TU_LUAN_KHTN` vẫn được đọc; nhãn giao diện hiển thị là `Tự luận Vật lí`.
- Backup cũ `khtn-hub-backup` vẫn được nhập; backup mới dùng `physics-hub-backup`.
- Bản ghi KHBD cũ có môn KHTN/Khoa học tự nhiên được hiển thị là Vật lí khi mở chỉnh sửa. Không tự động ghi hàng loạt dữ liệu cũ lên Supabase. Giáo viên xác nhận rồi lưu để cập nhật bản ghi.
- Tên tài sản/cached key cũ được giữ nếu là định danh kỹ thuật, không hiển thị trong giao diện.

3. CẬP NHẬT
- Sao lưu toàn bộ website đang chạy trước khi thay.
- Giải nén ZIP; chép nội dung thư mục `PHYSICS_HUB_6.2.5.41` vào thư mục gốc website, không lồng thêm thư mục.
- Giữ cấu trúc `index.html`, `css/`, `js/`, `supabase/`, `tools/`.
- Kiểm thử trên staging trước khi cập nhật production; sau khi tải đủ tệp hãy hard refresh/xóa cache cũ. Service Worker dùng namespace `hv-6.2.5.41`.

4. PHẠM VI BẢO TOÀN
- `js/pages/12-teacher-assignments.js` giữ nguyên byte so với nền 6.2.5.40.
- Không đổi parser/AST splitter, engine chấm điểm server-side, Exam Runner, queue nộp bài offline, Audio Listening, MTEF/OLE decoder, kho câu hỏi Cloud hoặc Supabase schema/RLS/RPC.
- Không cần SQL migration mới. Không ghi dữ liệu production, không commit GitHub và không deploy EdgeOne trong build này.

5. GIỚI HẠN
- Nội dung mẫu và quiz minh họa là bộ mẫu giảng dạy; giáo viên cần rà soát mức độ/chương trình trước khi dùng chính thức.
- Tên khóa legacy còn xuất hiện trong mã vì tương thích dữ liệu, không phải tên môn hiển thị.
- Cần kiểm thử staging với dữ liệu thực tế trước khi đưa lên website chính.
