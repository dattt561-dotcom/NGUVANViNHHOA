# KHTN HUB 6.0.0 — INTELLIGENCE EDITION

## AI orchestration & resilience
- Thêm Supabase Edge Function `ai-orchestrator` hỗ trợ OpenAI, Anthropic Claude, Gemini, DeepSeek, Groq, Mistral và OpenRouter.
- Tự động chuyển provider theo thứ tự cấu hình khi provider lỗi, hết quota, timeout hoặc trả nội dung rỗng.
- Hỗ trợ thứ tự provider theo nhiệm vụ: grading, chat, lesson, quiz, dictionary, feedback, general.
- API key và model ID được cấu hình ở Supabase Edge Function Secrets; frontend không lưu khóa provider trong cấu hình router.
- Thêm xác thực Supabase Auth hoặc phiên student/parent token, kèm quota server-side mặc định 40 yêu cầu/giờ/tài khoản.
- Giữ tương thích tùy chọn với Gemini key cá nhân trên thiết bị; loại bỏ gửi tự động nội dung sang endpoint AI công cộng không xác thực khi tuyến bảo mật thất bại.

## Motion system
- Cập nhật GSAP + ScrollTrigger lên 3.15.1 và thêm Lenis 1.3.30.
- Kết nối Lenis với GSAP ticker theo khuyến nghị tích hợp chính thức; đồng bộ cập nhật ScrollTrigger.
- Smooth wheel cho thiết bị con trỏ chính xác; touch tiếp tục dùng native momentum; các vùng nhập liệu, modal và vùng cuộn riêng được bảo vệ.
- Có native fallback nếu CDN không tải, tôn trọng `prefers-reduced-motion`, tạm dừng khi tab ẩn và hỗ trợ refresh khi chuyển tab.
- Thêm hiệu ứng tiết chế cho tiêu đề intro, vùng nội dung và các section; không ép 120 FPS, sử dụng refresh rate thực tế của thiết bị.

## Reliability & data workflows
- Nhập Excel/CSV: giới hạn 20 MB, kiểm tra file/sheet, nhận diện cột theo tiêu đề, phân biệt TX1–TX4, GK/CK/TBM, xử lý dấu phẩy thập phân và kiểm tra điểm 0–10.
- Xuất sổ điểm XLSX theo phạm vi lớp được phép, có sheet thông tin, bộ lọc và độ rộng cột.
- Hoàn thiện xuất sơ đồ tư duy PDF; có fallback xuất SVG khi PDF engine không tải.
- Hoàn thiện xuất KHBD PDF với fallback in trình duyệt.
- Backup JSON có version, app version, timestamp và thống kê; khôi phục có preflight cấu trúc, giới hạn kích thước và xác nhận trước khi ghi Cloud.
- Thêm HVDiagnostics để kiểm tra browser storage, IndexedDB, Service Worker, GSAP, ScrollTrigger, Lenis, Supabase, AI Router, thư viện Excel/PDF/Mermaid và xuất báo cáo JSON.

## Versioning & PWA
- Cập nhật app version, cache Service Worker và shell assets lên 6.0.0.
- Thêm hai module JS mới: `44-motion-system.js`, `45-platform-upgrade.js`.
- Bổ sung thư mục `supabase/functions/ai-orchestrator` và `supabase/config.toml`.

## Required deployment steps
1. Upload website ZIP contents to EdgeOne root.
2. Run the 6.0.0 SQL section.
3. Deploy `ai-orchestrator` Edge Function with `--no-verify-jwt`; the function validates Auth or student/parent session using the database quota RPC.
4. Add provider key/model Secrets and allowed production origins.
5. Test in Settings → AI Router → Kiểm tra tuyến.

## Verification boundary
- Static JavaScript, CSS, HTML, reference paths and ZIP structure are checked locally.
- External provider responses, real Supabase Auth/session authorization, provider quota/failover and production 120 FPS cannot be verified until this project is deployed with valid provider secrets and tested on target devices.


## Reliability pass — cuối bản 6.0.0
- Backup JSON v3 có SHA-256, xác thực cấu trúc và cảnh báo chứa dữ liệu cá nhân trước khi tạo/phục hồi.
- Xuất sổ điểm/backup/khbd có kiểm tra vai trò; Excel chỉ xuất phạm vi lớp đang được quyền xem.
- Gemini fallback không còn báo sẵn sàng giả khi chỉ tồn tại Pollinations fallback; bài kiểm tra Gemini riêng kiểm tra đúng khóa cục bộ.
- AI Router giới hạn timeout từng provider và tổng thời gian; xác thực task trong SQL, chặn học sinh/phụ huynh gọi pipeline chấm bài giáo viên.
- Service Worker đồng bộ URL cache CSS/JS với index.html; kiểm tra lại toàn bộ tệp nội bộ.


## Bảo vệ dữ liệu AI và backup — hoàn thiện trước đóng gói
- Không tự động chuyển bài làm/dữ liệu cá nhân sang dịch vụ AI công cộng không xác thực khi AI Router thất bại. Chỉ dùng chuỗi provider đã cấu hình trên Supabase; Gemini key cục bộ chỉ là tùy chọn do người dùng tự cung cấp.
- Phân loại tác vụ chấm điểm dựa trên chỉ dẫn hệ thống chuyên biệt, tránh khóa nhầm câu hỏi học tập chỉ vì có từ “đáp án/bài làm”; các luồng chấm bài, KHBD, tạo quiz và nhận xét gửi loại tác vụ tường minh.
- Backup mới không âm thầm hạ cấp sang bản không checksum khi Web Crypto lỗi; file có khai báo integrity nhưng dùng thuật toán không hỗ trợ sẽ bị từ chối trước khi khôi phục.
- Bổ sung CORS allowlist mặc định cho domain EdgeOne đã biết; yêu cầu khai báo origin khi triển khai domain tùy chỉnh. Học sinh/phụ huynh bị chặn với cả tác vụ chấm bài và soạn kế hoạch bài dạy dành riêng cho giáo viên.


## Kiểm tra quyền và độ bền dữ liệu — pass bổ sung
- Chấm bài, áp dụng điểm, nhập Excel, xuất thông tin tài khoản và sao chép thông tin đăng nhập được khóa theo vai trò giáo viên; phạm vi lớp được đối chiếu với lớp giáo viên phụ trách.
- Reset toàn hệ thống chỉ dành cho superadmin.
- Backup của giáo viên chỉ chứa lớp/dữ liệu có thể xác định thuộc phạm vi phụ trách; khôi phục từ backup giáo viên khác hoặc file chứa dữ liệu ngoài phạm vi sẽ bị chặn.
- Kiểm tra số điểm AI 0–10 và từng tiêu chí trước khi cho áp dụng; nhận xét từ AI được giới hạn độ dài.
- Nhập Excel giới hạn tối đa 10.000 học sinh mỗi lượt và ghi Cloud theo lô 250 bản ghi để giảm timeout với file lớn.
- Preflight khôi phục kiểm tra kiểu từng bản ghi và trường định danh bắt buộc trước khi bắt đầu ghi dữ liệu.
- Deferred các thư viện JS lớn (GSAP, ScrollTrigger, Chart.js, Supabase client, marked, confetti) để giảm script chặn render; Tailwind giữ thứ tự khởi tạo cấu hình hiện hành.

## Build verification
- Đã kiểm tra cú pháp 35 JavaScript, TypeScript Edge Function, 13 CSS, 515 ID HTML, 48 tài nguyên CSS/JS và 50 mục cache Service Worker.
- Đồng bộ fingerprint của mọi CSS/JS giữa `index.html` và Service Worker; đổi namespace cache sang `hv-6.0.0-r2` để loại cache shell cũ.
- Chromium smoke test trong môi trường build bị chặn `127.0.0.1`; không tuyên bố đã test end-to-end trên trình duyệt thật. Supabase/AI provider cần triển khai và cấu hình secrets trên dự án thật mới xác minh được.
