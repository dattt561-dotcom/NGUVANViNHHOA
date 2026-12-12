/* Physics Hub 6.0 — platform reliability, multi-model AI client, exports and diagnostics */
(function () {
  'use strict';
  const APP_VERSION = '6.2.5.6';
  const ROUTE_KEY = 'hv_ai_provider_order';
  const DEFAULT_ROUTE = 'openai,anthropic,gemini,deepseek,groq,mistral,openrouter';
  const allowedProviders = ['openai', 'anthropic', 'gemini', 'deepseek', 'groq', 'mistral', 'openrouter'];
  const legacyGenerate = (typeof GeminiAI !== 'undefined' && GeminiAI.generate) ? GeminiAI.generate.bind(GeminiAI) : null;
  const legacyChat = (typeof GeminiAI !== 'undefined' && GeminiAI.chat) ? GeminiAI.chat.bind(GeminiAI) : null;

  function hvText(v) { return String(v == null ? '' : v); }
  function hvTaskFrom(prompt, systemPrompt, requestedTask) {
    const validTasks = ['grading', 'chat', 'lesson', 'quiz', 'dictionary', 'feedback', 'general'];
    if (validTasks.includes(String(requestedTask || '').toLowerCase())) return String(requestedTask).toLowerCase();
    const user = hvText(prompt).toLowerCase();
    const system = hvText(systemPrompt).toLowerCase();
    const all = system + ' ' + user;
    // Only classify as grading when the system instruction is explicitly an evaluation rubric.
    // A learner asking about an answer or their work must remain a normal learning/chat request.
    if (/(chấm bài|chấm điểm|đánh giá bài làm|rubric|scoring)/.test(system) && /(bài làm|đáp án|submission|essay)/.test(all)) return 'grading';
    if (/(kế hoạch bài dạy|khbd|giáo án|hoạt động dạy học)/.test(system)) return 'lesson';
    if (/(tạo|soạn|sinh|generate).{0,50}(trắc nghiệm|câu hỏi|đề kiểm tra|quiz)/.test(system)) return 'quiz';
    if (/(thuật ngữ|định nghĩa|khái niệm)/.test(all)) return 'dictionary';
    if (/(nhận xét năng lực|viết nhận xét|phản hồi học tập)/.test(system)) return 'feedback';
    return 'chat';
  }
  function hvCurrentSessionAvailable() {
    try {
      if (typeof currentUser === 'undefined' || !currentUser) return false;
      if (typeof SupabaseDB === 'undefined' || !SupabaseDB.client) return false;
      return !!(currentUser && SupabaseDB.client);
    } catch (_) { return false; }
  }
  function hvRouteOrder() {
    let raw = '';
    try { raw = safeGetItem(ROUTE_KEY, '') || ''; } catch (_) {}
    const parsed = raw.split(',').map(x => x.trim().toLowerCase()).filter(x => allowedProviders.includes(x));
    return [...new Set(parsed.length ? parsed : DEFAULT_ROUTE.split(','))];
  }
  function hvSetStatus(text, kind) {
    const el = document.getElementById('hvAiRouterStatus');
    if (!el) return;
    const colors = { ok: '#047857', warn: '#a16207', error: '#be123c', info: '#0e7490' };
    el.textContent = text;
    el.style.color = colors[kind || 'info'];
  }
  function hvSessionHeaders() {
    const h = {};
    try {
      if (typeof currentUser !== 'undefined' && currentUser && currentUser.sessionToken) h['x-hv-session'] = String(currentUser.sessionToken);
    } catch (_) {}
    return h;
  }
  const HVAIRouter = {
    functionName: 'ai-orchestrator',
    lastResult: null,
    lastError: null,
    available() {
      try { return hvCurrentSessionAvailable() && !!SupabaseDB.client.functions && typeof SupabaseDB.client.functions.invoke === 'function'; }
      catch (_) { return false; }
    },
    async request(opts) {
      opts = opts || {};
      const prompt = hvText(opts.prompt || opts.userMessage || '');
      const systemPrompt = hvText(opts.systemPrompt || '');
      const messages = Array.isArray(opts.history) ? opts.history.map(function (m) {
        const role = m && (m.role === 'assistant' || m.role === 'model') ? 'assistant' : 'user';
        return { role, content: hvText(m && (m.content || m.text)) };
      }) : [];
      if (opts.userMessage) messages.push({ role: 'user', content: hvText(opts.userMessage) });
      else if (prompt) messages.push({ role: 'user', content: prompt });
      const payload = {
        task: hvTaskFrom(prompt, systemPrompt, opts.task),
        systemPrompt,
        messages,
        temperature: Number.isFinite(Number(opts.temperature)) ? Number(opts.temperature) : 0.55,
        maxTokens: Number.isFinite(Number(opts.maxTokens)) ? Number(opts.maxTokens) : 1800,
        preferredProviders: hvRouteOrder()
      };
      if (!hvCurrentSessionAvailable()) throw new Error('Hãy đăng nhập và kết nối Supabase để dùng bộ điều phối AI an toàn.');
      const client = SupabaseDB.client;
      if (!client || !client.functions || typeof client.functions.invoke !== 'function') throw new Error('Supabase Functions chưa sẵn sàng.');
      const { data, error } = await client.functions.invoke(this.functionName, { body: payload, headers: hvSessionHeaders() });
      if (error) {
        let message = error.message || 'Edge Function không phản hồi';
        try { if (error.context && typeof error.context.json === 'function') { const j = await error.context.json(); message = j.error || j.message || message; } } catch (_) {}
        throw new Error(message);
      }
      if (!data || typeof data.text !== 'string' || !data.text.trim()) throw new Error((data && data.error) || 'Bộ điều phối AI trả về nội dung rỗng.');
      this.lastResult = { provider: data.provider, model: data.model, latencyMs: data.latencyMs, attempts: data.attempts, task: payload.task };
      this.lastError = null;
      return data;
    },
    async generate(opts) { const r = await this.request(opts); return r.text; },
    async chat(opts) { const r = await this.request(opts); return r.text; },
    routeOrder: hvRouteOrder
  };
  window.HVAIRouter = HVAIRouter;

  if (typeof GeminiAI !== 'undefined') {
    GeminiAI.hasKey = function () { return HVAIRouter.available() || (typeof legacyGenerate === 'function' && !!this.getApiKey()); };
    GeminiAI.generate = async function (opts) {
      try { return await HVAIRouter.generate(opts || {}); }
      catch (routerError) {
        HVAIRouter.lastError = routerError;
        if (typeof legacyGenerate === 'function' && this.getApiKey()) {
          try { return await legacyGenerate(opts || {}); } catch (legacyError) { routerError = legacyError; }
        }
        // Do not silently send student work to an unauthenticated public fallback.
        // The only browser-side compatibility fallback is a key the user explicitly saved locally.
        throw routerError;
      }
    };
    GeminiAI.chat = async function (opts) {
      try { return await HVAIRouter.chat(opts || {}); }
      catch (routerError) {
        HVAIRouter.lastError = routerError;
        if (typeof legacyChat === 'function' && this.getApiKey()) {
          try { return await legacyChat(opts || {}); } catch (legacyError) { routerError = legacyError; }
        }
        // Keep chat data inside the configured, authenticated provider chain.
        throw routerError;
      }
    };
  }
  /* Prevent the old Gemini panel from claiming readiness just because a public fallback exists. */
  const oldRefreshGeminiUI = window.refreshGeminiUI;
  window.refreshGeminiUI = function () {
    if (typeof oldRefreshGeminiUI === 'function') oldRefreshGeminiUI();
    const status = document.getElementById('geminiStatus');
    if (!status) return;
    if (HVAIRouter.available()) {
      status.innerHTML = '<span class="text-cyan-800 font-bold"><i class="fa-solid fa-shield-halved"></i> Đã có phiên Supabase. Bấm “Kiểm tra tuyến” để xác nhận mô hình và API key đang hoạt động.</span>';
    } else if (typeof GeminiAI !== 'undefined' && GeminiAI.getApiKey()) {
      status.innerHTML = '<span class="text-amber-700 font-bold"><i class="fa-solid fa-key"></i> Đã lưu khóa Gemini dự phòng trên thiết bị này.</span>';
    } else {
      status.innerHTML = '<span class="text-amber-700 font-bold"><i class="fa-solid fa-circle-info"></i> Chưa có khóa Gemini cục bộ; hãy đăng nhập và cấu hình AI Router.</span>';
    }
  };
  window.testGeminiConfig = async function () {
    const status = document.getElementById('geminiStatus');
    if (!status) return;
    if (!GeminiAI.getApiKey() || typeof legacyGenerate !== 'function') {
      status.textContent = 'Chưa lưu khóa Gemini dự phòng trên thiết bị.';
      showToast('Chưa cấu hình khóa Gemini dự phòng.', 'warning');
      return;
    }
    status.textContent = 'Đang kiểm tra Gemini dự phòng…';
    try {
      const answer = await legacyGenerate({ prompt: 'Trả lời đúng một từ: OK', temperature: 0, maxTokens: 8 });
      status.textContent = 'Gemini dự phòng hoạt động: ' + hvText(answer).slice(0, 60);
      showToast('Gemini dự phòng hoạt động.', 'success');
    } catch (err) {
      status.textContent = 'Gemini dự phòng lỗi: ' + (err.message || err);
      showToast('Gemini kiểm tra thất bại: ' + (err.message || ''), 'error');
    }
  };

  window.callAI = async function (systemPrompt, userPrompt, options) {
    options = options || {};
    try {
      return await HVAIRouter.generate({ systemPrompt, prompt: userPrompt, ...options, task: hvTaskFrom(userPrompt, systemPrompt, options.task) });
    } catch (routerError) {
      HVAIRouter.lastError = routerError;
      if (typeof legacyGenerate === 'function' && typeof GeminiAI !== 'undefined' && GeminiAI.getApiKey()) {
        try { return await legacyGenerate({ systemPrompt, prompt: userPrompt, ...options }); } catch (_) {}
      }
      throw routerError;
    }
  };

  window.saveHVAIRouterConfig = function () {
    const el = document.getElementById('hvAiProviderOrder');
    const route = (el ? el.value : DEFAULT_ROUTE).split(',').map(x => x.trim().toLowerCase()).filter(x => allowedProviders.includes(x));
    const unique = [...new Set(route)];
    if (!unique.length) { showToast('Chọn ít nhất một nhà cung cấp AI hợp lệ.', 'error'); return; }
    try { safeSetItem(ROUTE_KEY, unique.join(',')); } catch (_) {}
    if (el) el.value = unique.join(',');
    hvSetStatus('Đã lưu thứ tự ưu tiên trên thiết bị này. API key được giữ ở Supabase Edge Function, không lưu trong trình duyệt.', 'ok');
    showToast('Đã lưu tuyến ưu tiên AI.', 'success');
  };
  window.refreshHVAIRouterUI = function () {
    const el = document.getElementById('hvAiProviderOrder');
    if (el) el.value = hvRouteOrder().join(',');
    if (HVAIRouter.available()) hvSetStatus('Có phiên đăng nhập và Supabase Functions. Thứ tự trên thiết bị chỉ được áp dụng khi máy chủ bật AI_ALLOW_CLIENT_ORDER=true; bấm “Kiểm tra tuyến” để xác nhận các mô hình đang hoạt động.', 'info');
    else hvSetStatus('Cần đăng nhập và cấu hình Supabase để gọi bộ điều phối AI.', 'warn');
  };
  window.testHVAIRouter = async function () {
    const btn = document.getElementById('hvAiRouterTest');
    if (btn) { btn.disabled = true; btn.dataset.old = btn.innerHTML; btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Đang kiểm tra…'; }
    hvSetStatus('Đang gọi tuyến AI và kiểm tra cơ chế dự phòng…', 'info');
    try {
      const r = await HVAIRouter.request({ task: 'general', systemPrompt: 'Chỉ trả lời đúng một từ: OK.', prompt: 'Kiểm tra kết nối.', temperature: 0, maxTokens: 8 });
      const meta = [r.provider, r.model, Number.isFinite(r.latencyMs) ? r.latencyMs + ' ms' : ''].filter(Boolean).join(' · ');
      hvSetStatus('Kết nối thành công: ' + meta + (r.attempts > 1 ? ' · đã dự phòng ' + (r.attempts - 1) + ' lần' : ''), 'ok');
      showToast('AI hoạt động: ' + (r.provider || 'provider') + ' / ' + (r.model || ''), 'success');
    } catch (e) {
      hvSetStatus(e.message || 'Không gọi được AI. Kiểm tra Edge Function và Secrets.', 'error');
      showToast('Kiểm tra AI thất bại: ' + (e.message || ''), 'error');
    } finally {
      if (btn) { btn.disabled = false; btn.innerHTML = btn.dataset.old || '<i class="fa-solid fa-vial"></i> Kiểm tra tuyến'; }
    }
  };

  /* Versioned backups: keep old fields at the root so older restore routines remain readable. */
  async function hvSha256Hex(text) {
    if (!window.crypto || !crypto.subtle) throw new Error('Trình duyệt không hỗ trợ SHA-256. Hãy dùng trình duyệt hiện đại hoặc tải backup không checksum từ bản cũ.');
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(digest)).map(b => b.toString(16).padStart(2, '0')).join('');
  }
  function hvBackupScope() {
    const admin = typeof isSuperAdmin === 'function' && isSuperAdmin();
    const ids = admin ? (classesData || []).map(c => c.id) : (typeof getVisibleClassIds === 'function' ? getVisibleClassIds() : []);
    const code = (typeof currentUser !== 'undefined' && currentUser && currentUser.teacherCode) ? String(currentUser.teacherCode) : '';
    const email = (typeof currentUser !== 'undefined' && currentUser && currentUser.email) ? String(currentUser.email).toLowerCase() : '';
    const name = (typeof currentUser !== 'undefined' && currentUser && currentUser.name) ? String(currentUser.name).toLowerCase() : '';
    const owns = item => {
      if (!item || typeof item !== 'object') return false;
      const cid = item.classId || item.class_id;
      if (cid) return admin || ids.includes(cid);
      const ownerCode = item.teacherCode || item.teacher_code;
      const ownerEmail = String(item.ownerEmail || item.createdByEmail || item.createdBy || '').toLowerCase();
      const ownerName = String(item.teacherName || item.createdByName || '').toLowerCase();
      return admin || (!!code && ownerCode === code) || (!!email && ownerEmail === email) || (!!name && ownerName === name);
    };
    return { admin, ids, code, owns };
  }
  window.backupSystemData = async function () {
    const createBackup = async function () {
      try {
        if (typeof isTeacherRole !== 'function' || !isTeacherRole()) throw new Error('Chỉ tài khoản giáo viên/quản trị mới được sao lưu dữ liệu.');
        const scope = hvBackupScope();
        const inScope = (list) => (Array.isArray(list) ? list.filter(scope.owns) : []);
        const outClasses = (classesData || []).filter(c => scope.admin || scope.ids.includes(c.id));
        const outStudents = (studentsData || []).filter(scope.owns);
        const outSubmissions = (submissionsData || []).filter(scope.owns);
        const outAssignments = inScope(assignmentsData);
        const outAccounts = (getStudentAccounts() || []).filter(scope.owns);
        const outParentCodes = {};
        Object.entries(getParentCodes() || {}).forEach(([key, value]) => { if (scope.owns(value)) outParentCodes[key] = value; });
        const registry = getTeacherRegistry() || {};
        const outTeachers = scope.admin ? registry : (scope.code && registry[scope.code] ? { [scope.code]: registry[scope.code] } : {});
        const payload = {
          format: 'khtn-hub-backup', backupVersion: 3, appVersion: APP_VERSION,
          exportedAt: new Date().toISOString(),
          counts: { students: outStudents.length, submissions: outSubmissions.length, assignments: outAssignments.length, classes: outClasses.length },
          students: outStudents, submissions: outSubmissions, assignments: outAssignments, classes: outClasses,
          teachers: outTeachers, users: scope.admin ? getUsers() : {}, studentAccounts: outAccounts, parentCodes: outParentCodes,
          discussion: inScope(discussionData), chat: inScope(chatData), customRewards: inScope(getCustomRewards()), weeklyMedals: inScope(getWeeklyMedals()),
          schedule: inScope(getSchedule()), khbd: inScope(khbdList), gradeHistory: inScope(gradeHistoryData)
        };
        const canonical = JSON.stringify(payload);
        payload.integrity = { algorithm: 'SHA-256', digest: await hvSha256Hex(canonical) };
        const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
        if (blob.size > 50 * 1024 * 1024) throw new Error('Backup vượt quá 50 MB; hãy sao lưu theo từng phần hoặc giảm dữ liệu đính kèm.');
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = 'KHTN_HUB_BACKUP_' + new Date().toISOString().slice(0, 10) + '.json';
        document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000);
        showToast('Đã tạo backup v3 có SHA-256 và thống kê dữ liệu.', 'success');
      } catch (e) {
        console.error(e);
        showToast('Không thể tạo bản sao lưu an toàn: ' + e.message, 'error');
      }
    };
    const warning = 'File có thể chứa dữ liệu cá nhân, tài khoản học sinh và mã phụ huynh. Không gửi công khai hoặc lưu ở nơi người khác truy cập được. Backup v3 có mã SHA-256 để kiểm tra toàn vẹn khi phục hồi.';
    if (typeof showConfirm === 'function') showConfirm('Tạo bản sao lưu hệ thống?', warning, createBackup);
    else if (window.confirm(warning)) await createBackup();
  };
  const legacyRestore = window.restoreSystemData;
  window.restoreSystemData = function (event) {
    const file = event && event.target && event.target.files && event.target.files[0];
    if (!file) return;
    if (typeof isTeacherRole !== 'function' || !isTeacherRole()) { showToast('Chỉ tài khoản giáo viên/quản trị mới được phục hồi dữ liệu.', 'error'); event.target.value = ''; return; }
    if (file.size > 50 * 1024 * 1024) { showToast('Backup vượt quá 50 MB.', 'error'); event.target.value = ''; return; }
    const reader = new FileReader();
    reader.onerror = function () { showToast('Không đọc được file backup.', 'error'); event.target.value = ''; };
    reader.onload = async function () {
      try {
        const data = JSON.parse(reader.result);
        if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('Cấu trúc JSON không hợp lệ.');
        if (data.format && data.format !== 'khtn-hub-backup') throw new Error('File không phải backup Physics Hub.');
        if (data.integrity) {
          if (data.integrity.algorithm !== 'SHA-256') throw new Error('Thuật toán kiểm tra backup không được hỗ trợ.');
          const expected = String(data.integrity.digest || '');
          const check = { ...data }; delete check.integrity;
          const actual = await hvSha256Hex(JSON.stringify(check));
          if (!expected || actual !== expected) throw new Error('SHA-256 không khớp: file backup đã bị thay đổi hoặc hỏng.');
        }
        const arrayLimits = { students: 20000, submissions: 100000, assignments: 20000, classes: 2000, studentAccounts: 50000,
          discussion: 100000, chat: 100000, khbd: 20000, gradeHistory: 200000, schedule: 20000, customRewards: 20000, weeklyMedals: 50000 };
        Object.keys(arrayLimits).forEach(function (k) {
          if (data[k] != null && !Array.isArray(data[k])) throw new Error('Trường ' + k + ' không đúng kiểu danh sách.');
          if (Array.isArray(data[k]) && data[k].length > arrayLimits[k]) throw new Error('Trường ' + k + ' vượt ngưỡng số dòng an toàn (' + arrayLimits[k] + ').');
          if (Array.isArray(data[k]) && data[k].some(item => !item || typeof item !== 'object' || Array.isArray(item))) throw new Error('Mục ' + k + ' chứa bản ghi không hợp lệ.');
        });
        const requiredFields = { classes: ['id'], students: ['id','classId'], submissions: ['id','classId'], assignments: ['id'], studentAccounts: ['studentId','classId'] };
        Object.entries(requiredFields).forEach(([table, fields]) => {
          if (Array.isArray(data[table]) && data[table].some(row => fields.some(field => row[field] == null || String(row[field]).trim() === ''))) {
            throw new Error('Backup thiếu trường bắt buộc trong mục ' + table + '.');
          }
        });
        ['teachers', 'users', 'parentCodes'].forEach(function (k) {
          if (data[k] != null && (typeof data[k] !== 'object' || Array.isArray(data[k]))) throw new Error('Trường ' + k + ' không đúng kiểu đối tượng.');
        });
        const scope = hvBackupScope();
        if (!scope.admin) {
          const visible = new Set(scope.ids);
          if (Array.isArray(data.classes) && data.classes.some(c => !c || !visible.has(c.id))) throw new Error('Backup chứa lớp ngoài phạm vi được phép. Chỉ quản trị cấp cao mới được khôi phục nhiều lớp/giáo viên.');
          const scopedKeys = ['students','submissions','assignments','studentAccounts','discussion','chat','khbd','gradeHistory','schedule','customRewards','weeklyMedals'];
          scopedKeys.forEach(k => { if (Array.isArray(data[k]) && data[k].some(item => !scope.owns(item))) throw new Error('Backup có dữ liệu ngoài phạm vi được phép trong mục ' + k + '.'); });
          if (data.parentCodes && Object.values(data.parentCodes).some(item => !scope.owns(item))) throw new Error('Backup chứa mã phụ huynh ngoài phạm vi được phép.');
          if (data.teachers && Object.keys(data.teachers).some(code => code !== scope.code)) throw new Error('Giáo viên không được khôi phục hồ sơ giáo viên khác.');
          if (data.users && Object.keys(data.users).length) throw new Error('Chỉ quản trị cấp cao được khôi phục danh sách người dùng toàn hệ thống.');
        }
        if (!data.students && !data.classes && !data.assignments && !data.submissions) throw new Error('Backup không có dữ liệu hệ thống để khôi phục.');
        const info = 'Backup phiên bản ' + (data.backupVersion || 'cũ') + ' · ' + (data.exportedAt || 'không rõ ngày') + '\n' + Object.keys(data.counts || {}).map(k => k + ': ' + data.counts[k]).join(' · ') + '\n' + (data.integrity ? 'Đã xác minh SHA-256.' : 'Backup cũ không có checksum.') + '\n\nDữ liệu sẽ được ghi lên Supabase. Nên tải backup hiện tại trước khi tiếp tục.';
        const doRestore = function () {
          if (typeof legacyRestore === 'function') legacyRestore({ target: { files: [file] } });
          else showToast('Không tìm thấy bộ khôi phục cũ.', 'error');
        };
        if (typeof showConfirm === 'function') showConfirm('Xác nhận khôi phục dữ liệu?', info, doRestore);
        else if (confirm(info)) doRestore();
      } catch (e) { showToast('Backup không hợp lệ: ' + e.message, 'error'); }
      finally { try { event.target.value = ''; } catch (_) {} }
    };
    reader.readAsText(file);
  };


  /* Better exports: class-scoped spreadsheets, real mind-map PDF, and resilient lesson PDF. */
  window.exportDataToCSV = async function () {
    try {
      if (typeof isTeacherRole !== 'function' || !isTeacherRole()) throw new Error('Chỉ giáo viên/quản trị được xuất sổ điểm.');
      if (!window.XLSX && typeof hvEnsure === 'function') await hvEnsure('xlsx');
      if (!window.XLSX) throw new Error('Không tải được thư viện Excel.');
      const visible = (typeof getVisibleClassIds === 'function' && !isSuperAdmin()) ? getVisibleClassIds() : null;
      const rows = (studentsData || []).filter(s => !visible || visible.includes(s.classId)).map(s => ({
        'Mã học sinh': s.id, 'Họ và tên': s.name, 'Lớp': getClassLabel(s.classId),
        'TX1': s.tx1 ?? '', 'TX2': s.tx2 ?? '', 'TX3': s.tx3 ?? '', 'TX4': s.tx4 ?? '',
        'Giữa kỳ': s.gk ?? '', 'Cuối kỳ': s.ck ?? '', 'Trung bình môn': s.tbm ?? '', 'Nhận xét': s.nhanXet || ''
      }));
      const wb = XLSX.utils.book_new();
      wb.Props = { Title: 'Sổ điểm Physics Hub', Subject: 'Kết quả học tập KHTN', Author: 'Physics Hub', CreatedDate: new Date() };
      const ws = XLSX.utils.json_to_sheet(rows);
      ws['!cols'] = [{ wch: 16 }, { wch: 28 }, { wch: 20 }, { wch: 9 }, { wch: 9 }, { wch: 9 }, { wch: 9 }, { wch: 12 }, { wch: 12 }, { wch: 16 }, { wch: 48 }];
      if (rows.length) ws['!autofilter'] = { ref: XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: rows.length, c: 10 } }) };
      XLSX.utils.book_append_sheet(wb, ws, 'So_diem_KHTN');
      const summary = [{ 'Chỉ số': 'Tổng học sinh', 'Giá trị': rows.length }, { 'Chỉ số': 'Ngày xuất', 'Giá trị': new Date().toLocaleString('vi-VN') }, { 'Chỉ số': 'Phiên bản', 'Giá trị': APP_VERSION }];
      XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summary), 'Thong_tin');
      XLSX.writeFile(wb, 'KHTN_HUB_SO_DIEM_' + new Date().toISOString().slice(0, 10) + '.xlsx', { compression: true });
      showToast('Đã xuất ' + rows.length + ' học sinh trong phạm vi được phép.', 'success');
    } catch (e) { console.error(e); showToast('Xuất Excel thất bại: ' + e.message, 'error'); }
  };
  window.exportMindmapPDF = async function () {
    const wrapper = document.getElementById('mindmapWrapper');
    const svg = document.querySelector('#mindmapRender svg');
    if (!wrapper || !svg) { showToast('Hãy mở sơ đồ tư duy trước khi xuất.', 'error'); return; }
    try {
      if (!window.html2pdf && typeof hvEnsure === 'function') { try { await hvEnsure('html2pdf'); } catch (_) {} }
      if (window.html2pdf) {
        const title = document.getElementById('mindmapSelect')?.selectedOptions?.[0]?.textContent || 'So_do_tu_duy_KHTN';
        const clone = wrapper.cloneNode(true);
        clone.style.cssText = 'background:#fff;color:#102b3c;padding:22px;width:100%;';
        const clonedSvg = clone.querySelector('svg');
        if (clonedSvg) { clonedSvg.style.maxWidth = '100%'; clonedSvg.style.height = 'auto'; clonedSvg.style.background = '#fff'; }
        await window.html2pdf().set({ margin: 8, filename: 'KHTN_HUB_' + title.replace(/[^a-z0-9]+/gi, '_') + '.pdf',
          image: { type: 'jpeg', quality: 0.96 }, html2canvas: { scale: 2, useCORS: true, backgroundColor: '#ffffff' },
          jsPDF: { unit: 'mm', format: 'a4', orientation: 'landscape' }, pagebreak: { mode: ['avoid-all', 'css'] } }).from(clone).save();
        showToast('Đã xuất sơ đồ tư duy PDF.', 'success');
      } else {
        const xml = new XMLSerializer().serializeToString(svg);
        const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
        const url = URL.createObjectURL(blob); const a = document.createElement('a');
        a.href = url; a.download = 'KHTN_HUB_SO_DO_TU_DUY.svg'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 10000);
        showToast('Không tải được PDF engine; đã xuất sơ đồ SVG có thể phóng to/in.', 'info');
      }
    } catch (e) { console.error(e); showToast('Xuất sơ đồ thất bại: ' + e.message, 'error'); }
  };
  window.exportKHBD = async function () {
    if (typeof isTeacherRole !== 'function' || !isTeacherRole()) { showToast('Chỉ giáo viên/quản trị được xuất kế hoạch bài dạy.', 'error'); return; }
    const title = document.getElementById('khbdTitle')?.value.trim() || 'Ke_hoach_bai_day_KHTN';
    const el = document.getElementById('khbdEditor');
    if (!el) { showToast('Không tìm thấy nội dung kế hoạch bài dạy.', 'error'); return; }
    try {
      if (!window.html2pdf && typeof hvEnsure === 'function') { try { await hvEnsure('html2pdf'); } catch (_) {} }
      if (!window.html2pdf) { showToast('PDF engine không tải được; đang mở hộp thoại in để lưu PDF.', 'info'); window.print(); return; }
      await window.html2pdf().set({ margin: [10, 10, 12, 10], filename: 'KHTN_HUB_KHBD_' + title.replace(/[^a-z0-9]+/gi, '_') + '.pdf',
        image: { type: 'jpeg', quality: 0.96 }, html2canvas: { scale: 2, useCORS: true, scrollY: 0 },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }, pagebreak: { mode: ['avoid-all', 'css', 'legacy'] } }).from(el).save();
      showToast('Đã xuất kế hoạch bài dạy PDF.', 'success');
    } catch (e) { console.error(e); showToast('Xuất KHBD thất bại: ' + e.message, 'error'); }
  };

  /* System diagnostics for teacher/admin support. */
  window.HVDiagnostics = {
    async run() {
      const checks = [];
      const add = (name, ok, detail) => checks.push({ name, status: ok ? 'OK' : 'CHECK', detail: hvText(detail || '') });
      add('Trình duyệt', !!window.fetch && !!window.Promise, navigator.userAgent);
      add('Lưu trữ cục bộ', (function () { try { const k = '__hv_test'; localStorage.setItem(k, '1'); localStorage.removeItem(k); return true; } catch (_) { return false; } })(), 'localStorage');
      add('IndexedDB', !!window.indexedDB, window.indexedDB ? 'Có hỗ trợ' : 'Không hỗ trợ');
      add('Web Crypto', !!(window.crypto && crypto.subtle), window.crypto && crypto.subtle ? 'Có SHA-256 / kiểm tra toàn vẹn backup' : 'Thiếu Web Crypto');
      add('AbortController', !!window.AbortController, window.AbortController ? 'Có timeout cho request' : 'Không hỗ trợ request timeout');
      add('Service Worker API', 'serviceWorker' in navigator, navigator.serviceWorker && navigator.serviceWorker.controller ? 'Đang điều khiển trang' : 'Được hỗ trợ; controller có thể xuất hiện sau lần tải đầu');
      add('GSAP', !!window.gsap, window.gsap && window.gsap.version);
      add('ScrollTrigger', !!window.ScrollTrigger, window.ScrollTrigger ? 'Đã tải' : 'Chưa tải');
      add('Lenis', !!window.Lenis, window.Lenis ? 'Đã tải' : 'Native scroll fallback');
      add('Supabase client', (typeof SupabaseDB !== 'undefined' && !!SupabaseDB.client), (typeof SupabaseDB !== 'undefined' ? SupabaseDB.connectionState : 'Chưa có'));
      add('Đăng nhập', !!(typeof currentUser !== 'undefined' && currentUser), typeof currentUser !== 'undefined' && currentUser ? currentUser.role : 'Chưa đăng nhập');
      add('AI Router session', HVAIRouter.available(), HVAIRouter.available() ? 'Phiên Supabase và Functions client đã sẵn sàng; provider thực tế cần chạy Kiểm tra tuyến.' : 'Cần đăng nhập / khởi tạo Supabase Functions client');
      add('Excel engine', !!window.XLSX || typeof hvEnsure === 'function', window.XLSX ? 'Đã tải' : 'Sẵn sàng nạp khi cần');
      add('PDF engine', !!window.html2pdf || typeof hvEnsure === 'function', window.html2pdf ? 'Đã tải' : 'Sẵn sàng nạp khi cần');
      add('Mindmap engine', !!window.mermaid || typeof hvEnsure === 'function', window.mermaid ? 'Đã tải' : 'Sẵn sàng nạp khi cần');
      add('Mạng', navigator.onLine !== false, navigator.onLine === false ? 'Offline' : 'Online');
      return { app: 'Physics Hub', version: APP_VERSION, generatedAt: new Date().toISOString(), checks };
    },
    async export() {
      const report = await this.run();
      const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob); const a = document.createElement('a');
      a.href = url; a.download = 'KHTN_HUB_DIAGNOSTICS_' + new Date().toISOString().slice(0, 10) + '.json';
      document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 30000);
      return report;
    }
  };
  window.runHVDiagnostics = async function () {
    const report = await HVDiagnostics.run();
    const ok = report.checks.filter(x => x.status === 'OK').length;
    const out = document.getElementById('hvDiagnosticsStatus');
    if (out) out.textContent = ok + '/' + report.checks.length + ' mục đạt. ' + report.checks.filter(x => x.status !== 'OK').map(x => x.name + ': ' + x.detail).join(' · ');
    showToast('Kiểm tra hệ thống hoàn tất: ' + ok + '/' + report.checks.length + ' mục.', 'info');
    return report;
  };
  window.exportHVDiagnostics = function () { HVDiagnostics.export().then(() => showToast('Đã xuất báo cáo chẩn đoán.', 'success')).catch(e => showToast(e.message, 'error')); };

  /* Ensure settings widgets are populated after the application is ready. */
  document.addEventListener('DOMContentLoaded', function () { refreshHVAIRouterUI(); }, { once: true });
  window.addEventListener('load', function () { refreshHVAIRouterUI(); }, { once: true });
})();
