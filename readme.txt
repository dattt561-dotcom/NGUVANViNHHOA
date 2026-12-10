KHTN HUB 6.0.2 — VISUAL & STARTUP FIX RELEASE
TRƯỜNG THCS & THPT VĨNH HÒA

CẤU TRÚC GÓI PHÁT HÀNH (GIỮ NGUYÊN)
- css/                 Giao diện, responsive và ảnh nền minh họa KHTN
- js/                  Logic, trang và tính năng
- tools/               Công cụ restamp và mã nguồn AI Edge Function
- index.html           Điểm vào website
- supabase_setup.sql   SQL khởi tạo/cập nhật Supabase
- sw.js                Service Worker và cache PWA
- readme.txt           Hướng dẫn này
- _headers             HTTP security headers

TRIỂN KHAI WEBSITE EDGEONE
1. Giải nén ZIP.
2. Upload NỘI DUNG bên trong gói trực tiếp vào web root của EdgeOne.
3. Giữ nguyên css/, js/, tools/, index.html, supabase_setup.sql, sw.js, readme.txt và _headers.
4. Không upload thêm thư mục bọc bên ngoài ZIP.
5. Sau khi deploy, xóa dữ liệu website/cache cũ trên trình duyệt hoặc gỡ Service Worker cũ rồi tải lại website.

SUPABASE SQL
- Mở Supabase Dashboard → chọn đúng project → SQL Editor → New query.
- Với project mới: kiểm tra cấu hình và chạy toàn bộ supabase_setup.sql một lần.
- Với project 5.x đã có dữ liệu: KHÔNG chạy lại mù quáng toàn bộ file vì phần RLS/policy có thể được tạo lại. Chỉ chạy phần cập nhật cần thiết sau khi sao lưu database và rà soát SQL; phần AI Router nằm gần cuối file, bắt đầu tại comment "6.0) AI ROUTER".
- Chạy SQL trên đúng project mà website đang dùng. Không dán SQL vào Edge Functions hoặc EdgeOne.

DEPLOY AI EDGE FUNCTION
- Mã nguồn nằm trong tools/ai-orchestrator/index.ts.
- Cài Supabase CLI và đăng nhập CLI trước.
- Lấy Project Reference trong Supabase Dashboard → Project Settings → General.
- Đặt biến môi trường SUPABASE_PROJECT_REF bằng Project Reference của project.
- Chạy tools/deploy-ai-router.sh (macOS/Linux/Git Bash). Script tạo cấu trúc Supabase tạm thời, deploy function rồi tự dọn thư mục tạm; ZIP không cần có thư mục supabase/ ở cấp gốc.
- Function sử dụng verify_jwt = false vì hệ thống có token phiên học sinh/phụ huynh riêng; mọi request vẫn phải qua hàm SQL hv_ai_consume_quota để xác thực và giới hạn lượt gọi.

CẤU HÌNH AI SECRETS
Trong Supabase Dashboard → Edge Functions → Secrets, chỉ thêm những nhà cung cấp có API key hợp lệ:
- OPENAI_API_KEY, OPENAI_MODEL
- ANTHROPIC_API_KEY, ANTHROPIC_MODEL
- GEMINI_API_KEY, GEMINI_MODEL
- DEEPSEEK_API_KEY, DEEPSEEK_MODEL
- GROQ_API_KEY, GROQ_MODEL
- MISTRAL_API_KEY, MISTRAL_MODEL
- OPENROUTER_API_KEY, OPENROUTER_MODEL

Các biến tùy chọn:
AI_PROVIDER_ORDER=openai,anthropic,gemini,deepseek,groq,mistral,openrouter
AI_PROVIDER_ORDER_GRADING=anthropic,openai,gemini,deepseek
AI_PROVIDER_ORDER_CHAT=groq,openai,gemini,deepseek,openrouter
AI_RATE_LIMIT=40
AI_RATE_WINDOW_MINUTES=60
AI_MAX_INPUT_CHARS=70000
AI_PROVIDER_TIMEOUT_MS=16000
AI_TOTAL_TIMEOUT_MS=90000
AI_ALLOWED_ORIGINS=https://bare-fuchsia-bs8iza5h.edgeone.dev
AI_ALLOW_CLIENT_ORDER=false

Không đưa API key thật vào index.html, js/, localStorage, Git hoặc ZIP. Không cần cấu hình provider nào chưa có key/model.

CẬP NHẬT 6.0.2
- Đã chuyển helper hủy truy vấn hvPullSignal vào js/core/03-supabase.js để tồn tại trước khi checkAuth và đồng bộ Cloud chạy; tránh lỗi khởi động "hvPullSignal is not defined".
- Intro dùng chuyển động quỹ đạo riêng cho ba hành tinh; mỗi hành tinh có tốc độ và chu kỳ khác nhau. Trên thiết bị bật giảm chuyển động, quỹ đạo chậm lại thay vì đứng yên hoàn toàn.
- Thanh bên desktop có hai trạng thái mở rộng/thu gọn thực sự: flex-basis được đổi đồng bộ với width, nội dung chính tự nhận lại phần chiều rộng vừa giải phóng; trạng thái được lưu và nút có aria-label/aria-expanded.
- Bổ sung ảnh nền minh họa lớp học vào css/khtn-learning-bg.webp; nền và các bề mặt glass được phối màu xanh trời, xanh ngọc và navy. Không thêm thư mục cấp gốc.
- Giữ nguyên 8 mục cấp gốc: css/, js/, tools/, index.html, supabase_setup.sql, sw.js, readme.txt, _headers.

KIỂM TRA SAU KHI TRIỂN KHAI
1. Mở website bằng cửa sổ ẩn danh hoặc xóa cache cũ.
2. Kiểm tra đăng nhập giáo viên/học sinh bằng đúng vai trò và mã tương ứng.
3. Kiểm tra tạo/sửa lớp, giao bài, nộp bài, chấm bài, sổ điểm và xuất file bằng dữ liệu thử.
4. Vào Cài đặt → AI Router → Kiểm tra tuyến. Kết quả phải hiển thị provider/model thực sự đã cấu hình.
5. Kiểm tra log Supabase nếu request trả về 401, 403, 404 hoặc lỗi PostgreSQL.

LƯU Ý BẢO MẬT QUAN TRỌNG
- Bản 6.0.2 đã bỏ tài khoản/mật khẩu quản trị mặc định khỏi mã frontend và FAQ; không có tài khoản dùng chung được nhúng trong website.
- Đã chặn tự đăng ký bằng mã superadmin và kiểm tra vai trò/mã khớp với hồ sơ tài khoản khi đăng nhập.
- Trong supabase_setup.sql hiện còn các policy RLS dạng rộng (hv_auth_all và một số hv_anon_*). Đây là di sản từ các bản trước, chưa được thay bằng chính sách theo từng lớp vì cần kiểm thử đúng luồng RPC và quyền của giáo viên/học sinh. Không nên đưa dữ liệu học sinh thật hoặc thông tin cá nhân nhạy cảm lên project production cho tới khi rà soát và thay các policy này bằng quyền theo lớp/teacher_code. Việc chỉ ẩn menu trên frontend không phải là phân quyền dữ liệu.
- Không chia sẻ tài khoản thử/mật khẩu qua chat công khai. Nếu mật khẩu đã được gửi trong cuộc trò chuyện, hãy đổi mật khẩu sau khi kiểm thử.
- Kiểm tra tĩnh mã nguồn không thay thế kiểm thử đăng nhập thật, RLS, Edge Function và xuất file trên project production.
