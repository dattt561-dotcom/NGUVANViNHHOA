PHYSICS HUB 6.2.5.28 — AZOTA-STYLE FULL-SCREEN STUDENT RESULT / REVIEW

NỀN TẢNG
- Nâng cấp trực tiếp từ PHYSICS HUB 6.2.5.27 đã được người dùng xác nhận hoạt động tốt.
- Giữ nguyên logic chấm điểm hiện tại, hệ thống điểm private, các RPC chấm điểm và cấu hình show_score_mode / show_answer_mode / hide_wrong_answer_key.
- Không sửa bộ tách đề, parser, AST, nhận diện đáp án, import đề hoặc luồng lưu assignment trong js/pages/12-teacher-assignments.js.

1. MÀN HÌNH KẾT QUẢ / XEM LẠI BÀI
- Thay overlay/modal nhỏ bằng container toàn màn hình fixed/inset 0, nền #f3f6f9, z-index 9600, header nằm cố định và vùng nội dung cuộn riêng.
- Header có nút Quay lại, tiêu đề Kết quả: <Tên đề>, badge tổng điểm/Ẩn điểm và badge Đề đảo/Đã chấm/Chờ chấm tự luận.
- Có 5 bộ lọc nhanh: Tất cả, Trắc nghiệm, Đúng/Sai, Trả lời ngắn, Câu làm sai.
- Phần I: hiển thị thân câu, đầy đủ phương án theo thứ tự hoán vị của lượt thi, dải 4 ô A-D riêng để đối chiếu, lựa chọn thí sinh và đáp án đúng nếu được công bố. Ô đúng màu xanh, lựa chọn sai màu đỏ; nếu đáp án bị ẩn chỉ đánh dấu lựa chọn của học sinh mà không suy luận đúng/sai.
- Phần II: hiển thị đề dẫn/ngữ cảnh, đủ từng ý a-d, đáp án đúng, lựa chọn từng ý và danh sách ý sai; khi điểm/đáp án bị ẩn thì không suy ra kết quả.
- Phần III: hiển thị đề, bốn ô trả lời căn trái và đáp án chuẩn khi được phép xem.
- Phần IV: hiển thị ngữ cảnh/đề tự luận, bài làm, điểm tổng phần tự luận và lời phê chỉ khi chính sách công bố điểm cho phép. Điểm tổng tự luận chỉ xuất hiện một lần, không nhân bản trên mỗi câu.
- Dùng hvStudentRichHTML(text, assignment) cho nội dung câu hỏi, phương án, mọi đáp án dạng nội dung, công thức, bài làm và gọi hvStudentRenderRichMedia(body, assignment) ngay sau khi gắn DOM để xử lý ảnh/KaTeX. Khóa cuộn nền khi review mở; header ở ngoài vùng nội dung cuộn.
- Khi mở bài sau reload, tái dựng question model an toàn để có lại danh sách phương án và ngữ cảnh mà không lấy answer key từ client.

2. BẢO MẬT PAYLOAD KẾT QUẢ
- RPC hv_student_get_exam_result luôn trả về nội dung câu hỏi và câu trả lời do chính học sinh nhập, kể cả khi tổng điểm và đáp án đang ẩn.
- Nếu tổng điểm chưa công bố, loại bỏ earned/maxScore/matched; correctness chỉ được trả khi show_score_mode hoặc show_answer_mode cho phép.
- Nếu đáp án chưa công bố, loại bỏ expectedAnswer/explanation. Khi hide_wrong_answer_key bật, đáp án/lời giải của câu sai tiếp tục bị loại bỏ.
- RPC trả riêng essay_responses: câu hỏi + bài làm của học sinh; teacherScore/teacherComment/maxScore chỉ có giá trị khi score_visible=true.
- Essay response theo đúng attempt được chọn (first/highest/latest), không trộn bài làm của attempt khác.
- Migration delta chỉ thay thế 2 hàm private/public hiện hữu; không thay bảng, view, policy, dữ liệu bài làm hay quyền SELECT.

3. BỔ SUNG BLUEPRINT AN TOÀN
- Xuất thống kê CTT ra XLSX bằng SheetJS khi thư viện sẵn sàng; nếu thư viện không khả dụng thì tự fallback CSV.
- Bảo toàn IndexedDB, nộp bài cloud-first, logic tự đóng phòng thi và engine chấm của 6.2.5.27.

MIGRATION SUPABASE
- Nếu chưa áp dụng migration 6.2.5.27:
  1) Chạy toàn bộ supabase/migrations/20261213190000_exam_engine_server_grading.sql.
  2) Chạy tiếp supabase/migrations/20261213210000_student_exam_review_fullscreen.sql.
- Nếu migration 6.2.5.27 đã chạy:
  - Chỉ cần chạy supabase/migrations/20261213210000_student_exam_review_fullscreen.sql.
- Chỉ chạy trên đúng project nehjwjmgmxkgxujcpric sau khi quản trị viên rà soát. Không chạy migration trên project khác.
- Không cấp SELECT trên public.assignments hoặc private.hv_submission_grades cho học sinh. View hv_student_assignments_625 tiếp tục là nguồn đề học sinh.

KIỂM THỬ
- node --check trên toàn bộ JavaScript.
- tools/test-student-review-ui.mjs: full-screen layout, 5 filters, rich-content rendering and safe payload assertions.
- tools/test-exam-workflow.mjs: config defaults, CTT, server grading, answer/score release, private grade isolation and XLSX export.
- tools/test-assignment-exam-sync.mjs: runner, IndexedDB, stable submit identity and parser compatibility.
- tools/test-exam-parser-ast.mjs: 25 parser/AST/UI suites.
- tools/test-supabase-cloud-first.mjs: cloud-first writes and RLS guard suites.
- Kiểm tra cache fingerprint index.html / sw.js và tính toàn vẹn ZIP.

CÁC MỤC MASTER BLUEPRINT CHƯA HOÀN TẤT TRONG BẢN NÀY
- Chưa hoàn thiện toàn bộ giải mã MTEF/OLE binary và toàn bộ trường hợp PDF XY-Cut / Geometric Mark Detector.
- Chưa hoàn thành bộ import riêng cho TeX, QTI và Moodle XML với đầy đủ chuẩn/ma trận; các bộ DOCX/PDF/XLSX hiện hữu giữ nguyên.
- Chưa hoàn thiện Split-Screen Editor ba bước, ngân hàng ma trận/rút câu theo mức độ, trộn và xuất nhiều mã đề, Google Forms/QTI.
- Chưa có khóa lượt nghe Audio Listening.
- Chưa có Background Sync queue độc lập cho bài thi ngoại tuyến; IndexedDB tiếp tục là bản nháp phục hồi trên thiết bị.
- Chưa có tạo đề ôn tập cá nhân hóa 1-click cho từng học sinh.

GIỚI HẠN XÁC MINH
- Không áp dụng SQL lên Supabase live trong lần đóng gói này.
- Không deploy EdgeOne, không commit GitHub.
- Chưa có kiểm thử browser đa thiết bị với tài khoản học sinh/giáo viên thật.
