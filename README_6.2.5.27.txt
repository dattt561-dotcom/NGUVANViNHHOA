PHYSICS HUB 6.2.5.27 — EXAM WORKFLOW, SERVER GRADING & CTT

NỀN MÃ NGUỒN
- Tiếp nối đúng patch PHYSICS_HUB_6.2.5.26_EXAM_RUNNER_AUTO_CLOSE_PATCH.zip.
- Giữ nguyên các bản sửa đồng bộ Supabase 6.2.5.19–6.2.5.25 và cơ chế tự đóng phòng thi của 6.2.5.26.
- Không sửa thuật toán/parser/AST, bộ tách đề Word, bộ nhận diện đáp án hay luồng import đề hiện có trong js/pages/12-teacher-assignments.js. Chỉ bổ sung phần gom cấu hình examConfig vào payload khi lưu bài.

PHẦN BỔ SUNG Ở 6.2.5.27
1. Cấu hình bài thi
- Thời điểm mở đề/đóng đề.
- Giới hạn lượt thi (0 = không giới hạn), cách tính điểm giữa các lượt (lần đầu/cao nhất/gần nhất).
- Chế độ công bố điểm và đáp án độc lập; ngưỡng điểm để mở đáp án; ẩn đáp án đúng của câu sai.
- Chế độ chấm nhiều đáp án đúng (đúng hết hoặc điểm từng ý), bật/tắt đảo câu trong phần và đảo phương án.
- Mặc định của bài cũ được bảo toàn: không tự ý công bố điểm/đáp án và không tự áp giới hạn lượt nếu chưa cấu hình.

2. Chấm điểm bảo mật phía Supabase
- Thêm migration riêng tạo kho điểm private.hv_submission_grades (RLS bật, không cấp SELECT trực tiếp cho anon/authenticated).
- RPC hv_grade_and_submit xác định học sinh từ student_sessions hoặc profiles, khóa cạnh tranh khi kiểm tra số lượt, kiểm tra thời gian mở/đóng đề, lưu submission và chấm MCQ/TF/SHORT_ANSWER phía server.
- MCQ hỗ trợ ALL_OR_NOTHING/PARTIAL; nhiều lựa chọn gửi từ client vẫn được đối chiếu theo chỉ số gốc, không tin nhãn A/B đã hiển thị.
- Đúng/Sai áp dụng hệ số 10%/25%/50%/100% cho nhóm 4 ý; nhóm thiếu khóa đáp án không bị tự chấm thành sai.
- Trả lời ngắn hỗ trợ nhiều đáp án chấp nhận phân cách bằng dấu |, chuẩn hóa khoảng trắng và dấu thập phân.
- Bài có tự luận chuyển PENDING_ESSAY; giáo viên nhập điểm thành phần tự luận, máy chủ quy đổi theo trọng số và cộng với điểm khách quan.
- hv_student_get_exam_result chỉ trả điểm/đáp án chi tiết khi chính sách công bố cho phép; score và question_results không bị ghi vào bản ghi công khai submissions.
- hv_teacher_regrade_assignment chấm lại trên máy chủ, đồng thời giữ nguyên điểm thành phần tự luận giáo viên đã chấm.
- RPC giáo viên có kiểm tra vai trò/phạm vi lớp. Các hàm dùng SECURITY DEFINER đặt search_path rỗng và định danh đối tượng đầy đủ.

3. Exam Runner và phục hồi
- Lưu bản nháp câu trả lời trên IndexedDB, phục hồi khi tải lại trang trên cùng thiết bị.
- Duy trì ID bài nộp ổn định qua lần thử lại sau lỗi mạng để tránh tạo submission trùng.
- Lưu seed đảo đề/đảo phương án; giữ ánh xạ chỉ số phương án gốc để server chấm đúng và phần xem lại hiển thị đúng nhãn.
- Chặn mở phòng thi trước giờ mở và sau giờ đóng ở giao diện; máy chủ vẫn kiểm tra lại mọi điều kiện khi nộp.
- Giữ nguyên đường nộp bài có biên nhận thành công và tự đóng #hvQuizAttempt của 6.2.5.26.

4. Kết quả, chấm lại và thống kê
- Thêm màn hình Kết quả/Xem lại bài phía học sinh, gọi RPC xác thực quyền sở hữu submission và áp dụng show_score_mode/show_answer_mode/hide_wrong_answer_key. UI chỉ hiện điểm từng câu khi chính sách công bố điểm bật; công bố đáp án độc lập không tự làm lộ điểm câu.
- Thêm công cụ giáo viên tải điểm riêng từ server, chấm lại toàn lớp, xem trạng thái/điểm tổng hợp.
- Tính CTT p-value và độ phân biệt theo nhóm 27% cao/thấp, xuất CSV.
- Điểm server được nạp lại theo yêu cầu giáo viên; không lưu kho điểm private thành dữ liệu client công khai. Điểm tổng hợp, điểm thành phần và lời phê chấm tay được giữ ở trường runtime không enumerable; không sao chép lời phê riêng vào submissions.comment.

MIGRATION SUPABASE — BẮT BUỘC ĐỂ BẬT CHẤM SERVER
Tệp đi kèm:
supabase/migrations/20261213190000_exam_engine_server_grading.sql

Migration chưa được chạy trên project live. Sau khi triển khai patch frontend, quản trị viên cần kiểm tra đúng project nehjwjmgmxkgxujcpric, xem lại SQL rồi chạy toàn bộ migration một lần trong Supabase SQL Editor. Khi RPC chưa tồn tại, frontend tiếp tục fallback sang đường lưu bài cũ hv_student_submit và báo rõ rằng chấm tự động/xem lại server chưa được bật. Không cấp SELECT cho học sinh trên bảng assignments gốc hoặc private.hv_submission_grades; học sinh vẫn chỉ đọc đề qua view an toàn hv_student_assignments_625.

CÁC PHẦN MASTER BLUEPRINT ĐÃ CÓ NỀN TẢNG NHƯNG CHƯA HOÀN TẤT TRONG BẢN NÀY
- Parser DOCX và Exam Runner hiện hữu đã có nhiều sửa chữa trước đó; patch này không thay thế parser.
- Chưa hoàn thành trọn bộ PDF scan/OCR Tesseract offline, TeX/XLSX/QTI/Moodle import, XY-Cut tổng quát và mọi trường hợp Geometric Mark Detector/MTEF.
- Chưa hoàn thiện toàn bộ Split-Screen Editor 3 bước, Ngân hàng ma trận/rút câu theo mức độ, trộn/xuất nhiều mã đề và các đầu ra QTI/Google Forms.
- Chưa triển khai khóa lượt nghe Audio Listening.
- IndexedDB hiện lưu nháp làm bài trên thiết bị; chưa phải hàng đợi đồng bộ nền hoàn chỉnh bằng Service Worker Background Sync khi ngoại tuyến.
- Chưa triển khai tạo đề ôn tập cá nhân hóa 1-click.
- Không bổ sung lời gọi LLM/AI API bên ngoài trong module 6.2.5.27; các tích hợp AI cũ ở những màn hình khác không bị thay đổi bởi patch này.

KIỂM THỬ ĐÃ CHẠY TRÊN MÃ NGUỒN
- node --check trên các JS/module/test có liên quan: PASS.
- tools/test-exam-workflow.mjs: PASS.
- tools/test-assignment-exam-sync.mjs: PASS.
- tools/test-exam-parser-ast.mjs: PASS (25 AST/UI suites).
- tools/test-supabase-cloud-first.mjs: PASS.
- Fingerprints index.html và sw.js: 50/50 tài nguyên trùng khớp SHA-1 cache reference.
- ZIP được kiểm tra integrity sau khi đóng gói.

GIỚI HẠN XÁC MINH
- Chưa deploy EdgeOne, không commit GitHub.
- Chưa áp dụng migration SQL live; do đó không tuyên bố RPC mới đã chạy trên production.
- Chưa có kiểm thử browser đa thiết bị bằng tài khoản học sinh/giáo viên thật trong lần đóng gói này.
- Test runner có log lỗi render giả lập và cảnh báo IndexedDB unavailable ở nhánh test âm; đó là test case phục hồi có chủ đích, các suite vẫn kết thúc bằng PASS.

DANH SÁCH FILE PATCH
- README_6.2.5.27.txt
- index.html
- sw.js
- js/core/03-supabase.js
- js/pages/11-student-submit.js
- js/pages/12-teacher-assignments.js
- js/pages/15-dashboard-khbd.js
- js/features/46-exam-workflow.js
- js/features/47-assignment-exam-sync.js
- tools/test-exam-workflow.mjs
- tools/test-exam-parser-ast.mjs
- supabase/migrations/20261213190000_exam_engine_server_grading.sql
