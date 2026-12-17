
/* ============================================================
   Physics Hub 6.2.5.43 — JAVASCRIPT PHẦN 1
   ============================================================ */

/* ⚠️ Bọc try/catch chống crash khi CDN lỗi */
try { if (typeof gsap !== 'undefined') gsap.registerPlugin(ScrollTrigger); }
catch(e) { console.warn('⚠️ GSAP/ScrollTrigger chưa load'); }
try { if (typeof mermaid !== 'undefined') mermaid.initialize({ startOnLoad: false, theme:'default', securityLevel:'loose', fontFamily:'Inter' }); }
catch(e) { console.warn('⚠️ Mermaid chưa load'); }

/* ========== SKIP INTRO ========== */
function skipIntro() {
    const splash = document.getElementById('introSplash');
    if (splash) { splash.classList.add('hide'); setTimeout(function(){ splash.style.display = 'none'; }, 380); }
}

/* ========== HELPERS ========== */
function safeGetItem(k, d=null) { try { return localStorage.getItem(k) || d; } catch(e) { return d; } }
function safeSetItem(k, v) { try { localStorage.setItem(k, v); } catch(e) {} }
function safeSessionGet(k, d=null) { try { return sessionStorage.getItem(k) || d; } catch(e) { return d; } }
function safeSessionSet(k, v) { try { sessionStorage.setItem(k, v); } catch(e) {} }
function safeSessionRemove(k) { try { sessionStorage.removeItem(k); } catch(e) {} }
function escapeHtml(s) { return String(s||'').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch])); }
function removeDiacritics(str) { return String(str||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/đ/g,'d').replace(/Đ/g,'D'); }
function randPass(len=8) { const c='ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789'; let s=''; for (let i=0;i<len;i++) s+=c[Math.floor(Math.random()*c.length)]; return s; }
function randCode(len=6) { const c='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s=''; for (let i=0;i<len;i++) s+=c[Math.floor(Math.random()*c.length)]; return s; }
function timeAgo(ts) { if (!ts) return 'vừa xong'; const d = Date.now() - ts; if (d<60000) return 'vừa xong'; if (d<3600000) return Math.floor(d/60000)+' phút trước'; if (d<86400000) return Math.floor(d/3600000)+' giờ trước'; return Math.floor(d/86400000)+' ngày trước'; }
function togglePasswordVisibility(id, btn) { const inp = document.getElementById(id); if (!inp) return; const isPass = inp.type === 'password'; inp.type = isPass ? 'text' : 'password'; const ic = btn.querySelector('i'); if (ic) ic.className = isPass ? 'fa-solid fa-eye-slash text-xs' : 'fa-solid fa-eye text-xs'; }
function uid(){ return Date.now().toString(36) + Math.random().toString(36).slice(2,7); }

/* ========== CONFIG ========== */
const SUPER_ADMIN_CODE = "bogiaoduc";
const TEACHER_CODE_PREFIX = "bogiaoduc";
const RUBRIC_CRITERIA = [
    { id:1, name:"1. Xác định đúng vấn đề, câu hỏi và dữ kiện khoa học" },
    { id:2, name:"2. Hiểu và sử dụng chính xác khái niệm Vật lí liên quan" },
    { id:3, name:"3. Lựa chọn mô hình, định luật và quy luật Vật lí phù hợp" },
    { id:4, name:"4. Lập luận khoa học, giải thích cơ chế và mối quan hệ" },
    { id:5, name:"5. Tính toán, phân tích số liệu hoặc xử lí kết quả chính xác" },
    { id:6, name:"6. Dùng đúng đơn vị, kí hiệu, công thức và thuật ngữ chuyên môn" },
    { id:7, name:"7. Vận dụng bằng chứng, mô tả phương pháp đo và an toàn thí nghiệm" },
    { id:8, name:"8. Kết luận có căn cứ và đánh giá giới hạn của kết quả" }
];
const DEFAULT_CLASSES = [
    { id:'C_10A1', name:'10A1', code:'LOP-10A1-A3F2', teacherCode:'bogiaoduc1', grade:10, createdAt:new Date().toISOString() },
    { id:'C_10A2', name:'10A2', code:'LOP-10A2-B7C1', teacherCode:'bogiaoduc1', grade:10, createdAt:new Date().toISOString() },
    { id:'C_11A1', name:'11A1', code:'LOP-11A1-D9E4', teacherCode:'bogiaoduc1', grade:11, createdAt:new Date().toISOString() },
    { id:'C_12A1', name:'12A1', code:'LOP-12A1-G3H7', teacherCode:'bogiaoduc2', grade:12, createdAt:new Date().toISOString() }
];
const DEFAULT_USERS = []; // Không nhúng tài khoản/mật khẩu quản trị mặc định trong mã công khai.
const DEFAULT_TEACHERS = {
    "bogiaoduc":{name:"Tổ trưởng", email:"tovatly@vinhhoa.edu.vn"},
    "bogiaoduc1":{name:"Cô Trần Thu Hà", email:"ha.vatly@vinhhoa.edu.vn"},
    "bogiaoduc2":{name:"Thầy Nguyễn Đình Khoa", email:"khoa.vatly@vinhhoa.edu.vn"}
};
const DEFAULT_STUDENTS = [
    { id:"HS001", name:"Đặng Khánh Linh", classId:"C_10A1", tx1:7.5, tx2:8.0, tx3:8.5, tx4:8.0, gk:8.5, ck:9.0, tbm:8.4, nhanXet:"Nắm chắc kiến thức", rubricScores:[4,3,4,4,3,4,4,3], target:"Rèn phản biện", b1:7.5,b2:8,b3:8.5,b4:8,b5:9 }
];

/* ========== STATE ========== */
let currentUser = null;
let studentsData = [...DEFAULT_STUDENTS];
let submissionsData = [];
let assignmentsData = [];
let classesData = [...DEFAULT_CLASSES];
let activeSubmissionId = null;
let readingViewSubId = null;
let currentAssignmentContext = null;
let currentClassIdForUser = null;
let cmView = 'teachers', cmTeacherCode = null, cmClassId = null;
let progressChartInstance = null, vpsPieChartInstance = null, rubricRadarChartInstance = null;
let macroGradeChartInstance = null, macroDistChartInstance = null;
let blindGrading = false;
let discussionData = [];
let chatData = [];
let discTab = 'topics';
let pendingStudentAccount = null;
let pendingAttachments = [];
let pendingAssignmentAttachments = [];
let mcqList = [], tfList = [];
let khbdList = [];
let currentKHBDId = null;
let gradeHistoryData = [];
let trendChartInst = null, gdptRadarInst = null;
let onlineStudents = new Set();
let audioUnlocked = false;
let chatWidgetOpen = false;
let chatWidgetHistory = [];

/* ========== SINGLE SOURCE OF TRUTH: STUDENT INTERNAL EMAIL & RETRY BACKOFF ========== */
function hvSlugifyStudentToken(value) {
    let s = String(value == null ? '' : value).trim();
    if (!s) return '';
    s = s.replace(/[đĐ]/g, ch => ch === 'Đ' ? 'D' : 'd');
    try { s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (_) {}
    return s.toLowerCase()
        .replace(/[^a-z0-9]+/g, '.')
        .replace(/\.{2,}/g, '.')
        .replace(/^\.+|\.+$/g, '');
}
function hvResolveStudentAuthEmail(rawInput, classCode) {
    const raw = String(rawInput == null ? '' : rawInput).trim().replace(/\s+/g, ' ');
    if (!raw) return '';
    if (raw.indexOf('@') >= 0) return raw.toLowerCase();
    const nameSlug = hvSlugifyStudentToken(raw);
    const classSlug = hvSlugifyStudentToken(String(classCode == null ? '' : classCode).trim());
    if (!nameSlug) return '';
    // New accounts use a stable identity independent of class membership.
    // Passing a class code still builds the legacy address for backward compatibility.
    return classSlug
        ? 'hs.' + nameSlug + '.' + classSlug + '@student.physicshub.local'
        : 'hs.' + nameSlug + '@student.physicshub.local';
}
window.hvSlugifyStudentToken = hvSlugifyStudentToken;
window.hvResolveStudentAuthEmail = hvResolveStudentAuthEmail;

function hvIsRetryableNetworkError(err) {
    if (!err) return false;
    const status = Number(err.status || err.statusCode || (err.cause && err.cause.status) || 0);
    if ([408, 425, 429, 500, 502, 503, 504].includes(status)) return true;
    const name = String(err.name || '');
    if (name === 'AbortError' || name === 'TimeoutError') return true;
    const msg = String(err.message || err.details || err || '').toLowerCase();
    if (/invalid login credentials|already registered|user already|wrong password|email not confirmed/i.test(msg)) return false;
    return /failed to fetch|networkerror|network request failed|load failed|timeout|timed out|aborted|429|502|503|504|too many requests|rate limit|temporarily unavailable|econnreset/i.test(msg);
}

async function hvWithRetryBackoff(fn, options) {
    const opts = options || {};
    const maxRetries = Number.isFinite(Number(opts.maxRetries)) ? Math.max(0, Number(opts.maxRetries)) : 3;
    const timeoutMs = Number.isFinite(Number(opts.timeoutMs)) ? Math.max(1000, Number(opts.timeoutMs)) : 10000;
    const delays = Array.isArray(opts.delays) && opts.delays.length ? opts.delays : [350, 900, 1800];
    const shouldRetry = typeof opts.shouldRetry === 'function' ? opts.shouldRetry : hvIsRetryableNetworkError;
    let lastError = null;
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
        let timer = null;
        try {
            const timeoutPromise = new Promise(function (_, reject) {
                timer = setTimeout(function () {
                    try { if (controller) controller.abort(); } catch (_) {}
                    const te = new Error('Kết nối máy chủ quá thời gian (' + Math.round(timeoutMs / 1000) + 's).');
                    te.name = 'TimeoutError';
                    te.status = 504;
                    reject(te);
                }, timeoutMs);
            });
            const result = await Promise.race([
                Promise.resolve().then(function () { return fn(controller ? controller.signal : undefined, attempt); }),
                timeoutPromise
            ]);
            clearTimeout(timer);
            return result;
        } catch (err) {
            clearTimeout(timer);
            lastError = err;
            if (attempt >= maxRetries || !shouldRetry(err)) throw err;
            const base = delays[Math.min(attempt, delays.length - 1)] || 1800;
            const jitter = Math.floor(Math.random() * 401);
            const waitMs = base + jitter;
            if (typeof opts.onRetry === 'function') {
                try { opts.onRetry(attempt + 1, maxRetries, waitMs, err); } catch (_) {}
            }
            await new Promise(function (resolve) { setTimeout(resolve, waitMs); });
        }
    }
    throw lastError;
}
window.hvIsRetryableNetworkError = hvIsRetryableNetworkError;
window.hvWithRetryBackoff = hvWithRetryBackoff;
window.withRetryBackoff = hvWithRetryBackoff;

