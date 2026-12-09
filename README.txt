KHTN HUB 6.0.0 — INTELLIGENCE EDITION

CÁCH TRIỂN KHAI WEBSITE
1. Giải nén ZIP.
2. Upload toàn bộ nội dung trong thư mục gốc (index.html, css/, js/, sw.js, ...) lên thư mục gốc EdgeOne.
3. Giữ nguyên cấu trúc thư mục. Không upload thư mục bọc ngoài.
4. Xóa cache PWA/Service Worker hoặc tải lại cứng sau khi deploy.

NÂNG CẤP NỔI BẬT
- GSAP 3.15.1 + ScrollTrigger, Lenis 1.3.30; đồng bộ Lenis với GSAP ticker.
- Chuyển động có fallback native, hỗ trợ reduced motion và ưu tiên scroll gốc trên touch.
- AI Router server-side: OpenAI, Anthropic Claude, Gemini, DeepSeek, Groq, Mistral, OpenRouter; tự động chuyển nhà cung cấp khi lỗi/quota/timeout.
- API key nhà cung cấp lưu ở Supabase Edge Function Secrets, không nhúng vào frontend.
- Có giới hạn lượt gọi AI theo phiên/tài khoản và xác thực session học sinh/phụ huynh.
- Cải thiện nhập Excel (nhận diện riêng TX1–TX4, kiểm tra điểm 0–10, bỏ dòng trùng, tối đa 10.000 dòng/lượt và ghi Cloud theo lô), xuất sổ điểm theo phạm vi lớp, xuất sơ đồ tư duy PDF/SVG, xuất KHBD PDF/Print, backup v3 có SHA-256 và báo cáo chẩn đoán.
- Tăng cường phân quyền chấm bài, nhập/xuất dữ liệu và xem thông tin tài khoản; backup giáo viên giới hạn theo lớp phụ trách, reset hệ thống chỉ superadmin.

AI ROUTER — BẮT BUỘC THIẾT LẬP RIÊNG
1. Chạy phần SQL 6.0.0 được thêm ở cuối supabase_setup.sql (hoặc supabase/ai_router_setup.sql) trong Supabase SQL Editor.
2. Deploy Edge Function từ thư mục dự án: supabase functions deploy ai-orchestrator --no-verify-jwt
3. Cấu hình API key + model ID cho những provider muốn sử dụng trong Supabase Edge Function Secrets. Không có key/model thì provider đó sẽ được bỏ qua trong chuỗi. Mặc định CORS chỉ cho phép domain EdgeOne đã biết; domain riêng phải cập nhật AI_ALLOWED_ORIGINS.
4. Xem hướng dẫn chi tiết trong AI_ROUTER_SETUP_6.0.0.md.
5. Khi triển khai bằng domain riêng, thêm domain vào AI_ALLOWED_ORIGINS trong Supabase Secrets.

LƯU Ý
- Website tĩnh có thể deploy riêng, nhưng đa mô hình AI chỉ hoạt động đầy đủ sau khi SQL + Edge Function + Secrets được cấu hình.
- Gemini key cá nhân trên trình duyệt chỉ là fallback tương thích, không dùng API key dùng chung trong localStorage. Tuyến chính là Edge Function đã xác thực.
- Backup hệ thống có thông tin tài khoản học sinh/phụ huynh; lưu trữ và chia sẻ file cẩn thận.
- 120 FPS không thể ép trên mọi thiết bị; GSAP/Lenis đồng bộ theo nhịp làm tươi màn hình thực tế.
