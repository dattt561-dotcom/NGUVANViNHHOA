# VẬT LÍ HUB 5.1.0 — Ghi chú chuyển đổi

## Mục tiêu
Chuyển bộ nhận diện và nội dung trình diễn từ nền tảng học Ngữ văn sang nền tảng hỗ trợ dạy học môn Vật lí, phục vụ báo cáo sản phẩm.

## Các thay đổi chính
- Đổi tên sản phẩm thành **VẬT LÍ HUB**; thay biểu tượng nhận diện bằng nguyên tử `⚛️` / `fa-atom` ở favicon, intro, thanh thương hiệu và biểu tượng PWA.
- Làm mới tông giao diện theo hướng xanh cyan – xanh navy – xanh dương; cập nhật màu nền hiệu ứng WebGL/WebGPU.
- Chuyển mô tả trang chủ, menu, thẻ tính năng, trợ lý AI, rubric chấm điểm và hướng dẫn giao bài sang ngữ cảnh Vật lí.
- Thay dữ liệu mẫu ở thư viện, flashcard, sơ đồ tư duy, trò chơi trắc nghiệm, phân tích dữ liệu và phòng thuyết minh bằng chủ đề Vật lí.
- Bổ sung mẫu nội dung về định luật II Newton, định luật Ôm, rơi tự do, động năng và bảo toàn cơ năng.
- Điều chỉnh bài thi mẫu, trường nhập dữ kiện và lời nhắc trình bày lời giải theo cách làm bài Vật lí: tóm tắt dữ kiện, đổi đơn vị SI, chọn định luật, lập công thức, thay số và kết luận.
- Cập nhật nhãn phiên bản và bộ nhớ đệm PWA sang **5.1.0**.

## Phạm vi được giữ nguyên
- Giữ cấu trúc SPA, các luồng đăng nhập, quản lý lớp, giao/nộp bài, chấm điểm, học liệu, cộng đồng, thống kê, xuất dữ liệu và PWA.
- Giữ nguyên các khóa lưu trữ nội bộ, tên bảng/RPC và cấu hình kết nối Supabase hiện hữu để tránh làm đứt liên kết kỹ thuật.

## Kiểm tra đã thực hiện
- Tất cả tệp JavaScript đã vượt qua `node --check`.
- Đã kiểm tra 44 đường dẫn CSS/JS nội bộ được tham chiếu từ `index.html`; không có tệp thiếu.
- Đã kiểm tra các cụm từ chuyên biệt của Ngữ văn trong giao diện và dữ liệu mẫu; không còn kết quả khớp trong phạm vi rà soát.
- Đã cập nhật danh sách precache và mã phiên bản của Service Worker.

## Lưu ý trước khi triển khai thật
- Đây là bản chuyển nhận diện và dữ liệu mẫu để trình diễn, không phải bản nâng cấp chương trình học hoàn chỉnh cho mọi khối lớp.
- Dữ liệu đã tồn tại trong Supabase không được tự động chuyển đổi. Nên sao lưu trước khi triển khai và kiểm tra tài khoản giáo viên, quyền truy cập, rubric, khóa Gemini và cấu hình Supabase.
- Kiểm tra cú pháp và liên kết tài nguyên đã thực hiện ở mức tĩnh; cần chạy thử trên môi trường HTTPS có kết nối CDN/Supabase/Gemini để xác nhận các dịch vụ ngoài.
