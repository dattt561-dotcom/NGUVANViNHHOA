/* PHYSICS HUB 6.2.5.34 — persistent teacher-owned cloud question bank.
 * Additive editor feature. Student-facing assignment payloads and exam grading stay unchanged.
 */
(function (window, document) {
  'use strict';
  if (!window || !document || window.__HV_TEACHER_QUESTION_BANK_634) return;
  window.__HV_TEACHER_QUESTION_BANK_634 = true;

  var TABLE = 'hv_teacher_question_bank';
  var MAX_ROWS = 3000;
  var MAX_TEXT = 30000;
  var state = { rows: [], filtered: [], loading: false, modal: null, search: '', type: 'all' };
  var $ = function (id) { return document.getElementById(id); };

  function escapeHtml(value) {
    if (typeof window.escapeHtml === 'function') return window.escapeHtml(String(value == null ? '' : value));
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function plainText(value, max) {
    return String(value == null ? '' : value).slice(0, max || MAX_TEXT);
  }
  function clampPoints(value) {
    var n = Number(value);
    return Number.isFinite(n) ? Math.max(0.25, Math.min(10, n)) : 1;
  }
  function normalizeLevel(value) {
    var level = String(value || 'TH').trim().toUpperCase();
    return ['NB', 'TH', 'VD', 'VDC'].indexOf(level) >= 0 ? level : 'TH';
  }
  function clone(value) {
    try { return JSON.parse(JSON.stringify(value)); } catch (_) { return value; }
  }
  function userRole() {
    var user = window.currentUser;
    try { if (typeof currentUser !== 'undefined' && currentUser) user = currentUser; } catch (_) {}
    return String(user && user.role || '').toLowerCase();
  }
  function isTeacher() {
    if (['teacher', 'superadmin'].indexOf(userRole()) >= 0) return true;
    try { return typeof window.isTeacherRole === 'function' && window.isTeacherRole(); } catch (_) { return false; }
  }
  function dbClient() {
    var db = window.SupabaseDB;
    try { if (!db && typeof SupabaseDB !== 'undefined') db = SupabaseDB; } catch (_) {}
    if (!db || !db.client) throw new Error('Chưa có phiên Supabase Auth. Hãy đăng nhập lại.');
    if (db.online === false || (window.navigator && window.navigator.onLine === false)) throw new Error('Thiết bị đang ngoại tuyến. Kho câu hỏi Cloud chưa thể đồng bộ.');
    return db.client;
  }
  async function authenticatedOwner(client) {
    if (!client.auth || typeof client.auth.getUser !== 'function') throw new Error('Không thể xác minh phiên Supabase Auth.');
    var result = await client.auth.getUser();
    if (result.error) throw result.error;
    var user = result.data && result.data.user;
    if (!user || !user.id) throw new Error('Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại.');
    return user.id;
  }

  function safeMcq(item) {
    item = item || {};
    var correct = item.correct;
    if (Array.isArray(correct)) correct = correct.slice(0, 8).map(function (v) { return Math.max(0, Math.min(7, Math.floor(Number(v) || 0))); });
    else if (Number.isInteger(Number(correct)) && Number(correct) >= 0 && Number(correct) <= 7) correct = Number(correct);
    else correct = -1;
    return {
      text: plainText(item.text),
      sharedContext: plainText(item.sharedContext || item.shared_context),
      options: (Array.isArray(item.options) ? item.options : []).slice(0, 8).map(function (option) {
        if (typeof option === 'string' || typeof option === 'number') return plainText(option, 12000);
        return plainText(option && (option.content || option.text || option.label), 12000);
      }),
      correct: correct,
      multipleCorrect: !!item.multipleCorrect || Array.isArray(correct) && correct.length > 1,
      points: clampPoints(item.points),
      explanation: plainText(item.explanation || item.aiExplanation, 12000),
      topic: plainText(item.hvMatrixTopic || item.topic, 300),
      cognitiveLevel: normalizeLevel(item.hvCognitiveLevel || item.cognitiveLevel),
      fixedOrder: !!item.hvFixedOrder
    };
  }
  function safeTfItem(item) {
    item = item || {};
    return {
      text: plainText(item.text),
      parentText: plainText(item.parentText),
      sharedContext: plainText(item.sharedContext || item.shared_context),
      statementLabel: plainText(item.statementLabel, 8),
      correct: typeof item.correct === 'boolean' ? item.correct : null,
      points: clampPoints(item.points),
      topic: plainText(item.hvMatrixTopic || item.topic, 300),
      cognitiveLevel: normalizeLevel(item.hvCognitiveLevel || item.cognitiveLevel),
      fixedOrder: !!item.hvFixedOrder
    };
  }
  function safeShort(item) {
    item = item || {};
    return {
      text: plainText(item.text),
      sharedContext: plainText(item.sharedContext || item.shared_context),
      correctAnswer: plainText(item.correctAnswer || item.answer, 500),
      points: clampPoints(item.points),
      topic: plainText(item.hvMatrixTopic || item.topic, 300),
      cognitiveLevel: normalizeLevel(item.hvCognitiveLevel || item.cognitiveLevel),
      fixedOrder: !!item.hvFixedOrder
    };
  }
  function groupTrueFalse(items) {
    var groups = new Map();
    (Array.isArray(items) ? items : []).forEach(function (item, index) {
      if (!item) return;
      var key = item.parserCardKey ? 'card:' + String(item.parserCardKey)
        : item.parserSeq != null ? 'seq:' + String(item.parserSeq)
        : String(item.parentText || '').trim() ? 'parent:' + String(item.parentText).trim()
        : 'single:' + index;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(item);
    });
    return Array.from(groups.values());
  }
  function readArray(lexicalName, windowName) {
    try { if (typeof mcqList !== 'undefined' && lexicalName === 'mcqList' && Array.isArray(mcqList)) return mcqList; } catch (_) {}
    try { if (typeof tfList !== 'undefined' && lexicalName === 'tfList' && Array.isArray(tfList)) return tfList; } catch (_) {}
    try { if (typeof hvShortAnswerList !== 'undefined' && lexicalName === 'hvShortAnswerList' && Array.isArray(hvShortAnswerList)) return hvShortAnswerList; } catch (_) {}
    return Array.isArray(window[windowName]) ? window[windowName] : [];
  }
  function currentQuestionRows() {
    var topicInput = $('assignmentTopic');
    var defaultTopic = plainText(topicInput && topicInput.value || 'Chưa phân loại', 300);
    var rows = [];
    readArray('mcqList', 'mcqList').forEach(function (item) {
      var safe = safeMcq(item);
      if (!safe.text.trim()) return;
      var topic = safe.topic || defaultTopic;
      safe.topic = topic;
      rows.push({ question_type: 'mcq', topic: topic, cognitive_level: safe.cognitiveLevel, question_payload: { kind: 'mcq', question: safe } });
    });
    groupTrueFalse(readArray('tfList', 'tfList')).forEach(function (items) {
      var safeItems = items.map(safeTfItem).filter(function (item) { return item.text.trim(); });
      if (!safeItems.length) return;
      var first = safeItems[0];
      var topic = first.topic || defaultTopic;
      safeItems.forEach(function (item) { item.topic = item.topic || topic; });
      rows.push({ question_type: 'tf', topic: topic, cognitive_level: first.cognitiveLevel, question_payload: { kind: 'tf', items: safeItems } });
    });
    readArray('hvShortAnswerList', 'hvShortAnswerList').forEach(function (item) {
      var safe = safeShort(item);
      if (!safe.text.trim()) return;
      var topic = safe.topic || defaultTopic;
      safe.topic = topic;
      rows.push({ question_type: 'short', topic: topic, cognitive_level: safe.cognitiveLevel, question_payload: { kind: 'short', question: safe } });
    });
    return rows;
  }
  function stableJson(value) {
    if (value === null || typeof value !== 'object') return JSON.stringify(value);
    if (Array.isArray(value)) return '[' + value.map(stableJson).join(',') + ']';
    return '{' + Object.keys(value).sort().map(function (key) { return JSON.stringify(key) + ':' + stableJson(value[key]); }).join(',') + '}';
  }
  function fallbackHash(value) {
    var input = String(value), a = 0x811c9dc5, b = 0x9e3779b9;
    for (var i = 0; i < input.length; i++) {
      var code = input.charCodeAt(i);
      a = Math.imul(a ^ code, 0x01000193) >>> 0;
      b = Math.imul(b ^ (code + i), 0x85ebca6b) >>> 0;
    }
    return 'fnv2-' + a.toString(16).padStart(8, '0') + b.toString(16).padStart(8, '0');
  }
  async function contentHash(value) {
    var serialized = stableJson(value);
    try {
      var cryptoApi = window.crypto || (typeof crypto !== 'undefined' ? crypto : null);
      if (cryptoApi && cryptoApi.subtle && typeof TextEncoder !== 'undefined') {
        var digest = await cryptoApi.subtle.digest('SHA-256', new TextEncoder().encode(serialized));
        return Array.from(new Uint8Array(digest)).map(function (b) { return b.toString(16).padStart(2, '0'); }).join('');
      }
    } catch (_) {}
    return fallbackHash(serialized);
  }
  function currentAssignmentId() {
    var input = $('assignmentEditId');
    var value = input && input.value;
    return value && value !== '-1' ? String(value) : null;
  }
  function toast(message, kind) {
    try { if (typeof window.showToast === 'function') window.showToast(message, kind || 'info'); } catch (_) {}
  }
  function requireTeacher() {
    if (!isTeacher()) throw new Error('Kho câu hỏi Cloud chỉ dành cho tài khoản giáo viên.');
  }

  async function saveCurrentQuestions() {
    requireTeacher();
    var baseRows = currentQuestionRows();
    if (!baseRows.length) throw new Error('Editor chưa có câu hỏi có cấu trúc để lưu vào kho.');
    if (baseRows.length > 500) throw new Error('Mỗi lần lưu tối đa 500 nhóm câu hỏi.');
    var client = dbClient();
    var ownerId = await authenticatedOwner(client);
    var unique = new Map();
    for (var i = 0; i < baseRows.length; i++) {
      var row = baseRows[i];
      var hash = await contentHash({ question_type: row.question_type, topic: row.topic, cognitive_level: row.cognitive_level, question_payload: row.question_payload });
      unique.set(hash, {
        owner_id: ownerId,
        content_hash: hash,
        question_type: row.question_type,
        topic: row.topic,
        cognitive_level: row.cognitive_level,
        question_payload: row.question_payload,
        tags: [row.topic, row.cognitive_level],
        source_assignment_id: currentAssignmentId(),
        updated_at: new Date().toISOString()
      });
    }
    var records = Array.from(unique.values());
    var savedCount = 0;
    for (var offset = 0; offset < records.length; offset += 100) {
      var batch = records.slice(offset, offset + 100);
      var response = await client.from(TABLE).upsert(batch, { onConflict: 'owner_id,content_hash' }).select('id,content_hash');
      if (response.error) throw response.error;
      if (!Array.isArray(response.data) || response.data.length !== batch.length) {
        throw new Error('Supabase không xác nhận đủ số câu đã lưu (' + (response.data && response.data.length || 0) + '/' + batch.length + ').');
      }
      savedCount += response.data.length;
    }
    await loadCloudRows(false);
    toast('Đã đồng bộ ' + savedCount + ' nhóm câu hỏi lên kho Cloud của giáo viên.', 'success');
    return savedCount;
  }

  async function loadCloudRows(showMessage) {
    requireTeacher();
    var client = dbClient();
    await authenticatedOwner(client);
    state.loading = true;
    renderList();
    try {
      var response = await client.from(TABLE)
        .select('id,content_hash,question_type,topic,cognitive_level,question_payload,tags,source_assignment_id,created_at,updated_at')
        .order('updated_at', { ascending: false })
        .limit(MAX_ROWS);
      if (response.error) throw response.error;
      if (!Array.isArray(response.data)) throw new Error('Supabase không trả về danh sách kho câu hỏi hợp lệ.');
      state.rows = response.data;
      applyFilter();
      if (showMessage) toast('Đã tải ' + state.rows.length + ' nhóm câu hỏi từ Cloud.', 'success');
      return state.rows;
    } finally {
      state.loading = false;
      renderList();
    }
  }

  function freshId() {
    try { if (window.crypto && typeof window.crypto.randomUUID === 'function') return window.crypto.randomUUID(); } catch (_) {}
    return 'qb-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
  }
  function nextParserSeq(items) {
    return (items || []).reduce(function (max, item) { var value = Number(item && item.parserSeq); return Math.max(max, Number.isFinite(value) ? value : -1); }, -1) + 1;
  }
  function writeArray(name, value) {
    if (name === 'mcqList') { try { mcqList = value; } catch (_) {} }
    if (name === 'tfList') { try { tfList = value; } catch (_) {} }
    if (name === 'hvShortAnswerList') { try { hvShortAnswerList = value; } catch (_) {} }
    window[name] = value;
  }
  function insertQuestion(row) {
    requireTeacher();
    var payload = row && row.question_payload || {};
    var kind = String(row && row.question_type || payload.kind || '');
    var inserted = 0, groupKey = 'cloud-bank-' + freshId();
    if (kind === 'mcq' && payload.question) {
      var mcqs = readArray('mcqList', 'mcqList').slice();
      var item = clone(payload.question);
      item.parserCardKey = groupKey;
      item.parserSeq = nextParserSeq(mcqs);
      item.hvMatrixTopic = row.topic || item.topic || 'Chưa phân loại';
      item.hvCognitiveLevel = normalizeLevel(row.cognitive_level || item.cognitiveLevel);
      mcqs.push(item); writeArray('mcqList', mcqs); inserted = 1;
      if (typeof window.renderMCQBuilder === 'function') window.renderMCQBuilder();
    } else if (kind === 'tf' && Array.isArray(payload.items)) {
      var tfs = readArray('tfList', 'tfList').slice();
      var seq = nextParserSeq(tfs);
      payload.items.forEach(function (source, index) {
        var item = clone(source);
        item.parserCardKey = groupKey;
        item.parserSeq = seq;
        item.parserStatementIndex = index;
        item.hvMatrixTopic = row.topic || item.topic || 'Chưa phân loại';
        item.hvCognitiveLevel = normalizeLevel(row.cognitive_level || item.cognitiveLevel);
        tfs.push(item); inserted++;
      });
      writeArray('tfList', tfs);
      if (typeof window.renderTFBuilder === 'function') window.renderTFBuilder();
    } else if (kind === 'short' && payload.question) {
      var shorts = readArray('hvShortAnswerList', 'hvShortAnswerList').slice();
      var shortItem = clone(payload.question);
      shortItem.parserCardKey = groupKey;
      shortItem.parserSeq = nextParserSeq(shorts);
      shortItem.hvMatrixTopic = row.topic || shortItem.topic || 'Chưa phân loại';
      shortItem.hvCognitiveLevel = normalizeLevel(row.cognitive_level || shortItem.cognitiveLevel);
      shorts.push(shortItem); writeArray('hvShortAnswerList', shorts); inserted = 1;
      if (typeof window.renderShortAnswerBuilder === 'function') window.renderShortAnswerBuilder();
    } else {
      throw new Error('Dữ liệu câu hỏi trong kho không đúng định dạng hoặc đã lỗi thời.');
    }
    var topic = $('assignmentTopic');
    if (topic && !String(topic.value || '').trim()) topic.value = row.topic || '';
    var type = $('assignmentType');
    var kinds = [readArray('mcqList', 'mcqList').length, readArray('tfList', 'tfList').length, readArray('hvShortAnswerList', 'hvShortAnswerList').length].filter(Boolean).length;
    if (type && kinds > 1) type.value = 'Hỗn hợp';
    else if (type && kind === 'mcq') type.value = 'Trắc nghiệm';
    else if (type && kind === 'tf') type.value = 'Đúng/Sai';
    else if (type && kind === 'short') type.value = 'Trả lời ngắn';
    if (typeof window.onAssignTypeChange === 'function') window.onAssignTypeChange();
    if (typeof window.hvExamEditorRefresh === 'function') window.hvExamEditorRefresh();
    return inserted;
  }

  async function deleteQuestion(id) {
    requireTeacher();
    var client = dbClient();
    await authenticatedOwner(client);
    var response = await client.from(TABLE).delete().eq('id', String(id)).select('id');
    if (response.error) throw response.error;
    if (!Array.isArray(response.data) || response.data.length !== 1) throw new Error('Không xóa được câu hỏi: bản ghi không tồn tại hoặc tài khoản không sở hữu bản ghi này.');
    state.rows = state.rows.filter(function (row) { return String(row.id) !== String(id); });
    applyFilter();
    toast('Đã xóa câu hỏi khỏi kho Cloud.', 'success');
    return true;
  }

  function titleForRow(row) {
    var payload = row && row.question_payload || {};
    if (payload.kind === 'tf') {
      var first = (payload.items || [])[0] || {};
      return first.parentText || first.text || 'Nhóm Đúng/Sai';
    }
    return payload.question && payload.question.text || 'Câu hỏi';
  }
  function snippetForRow(row) {
    var payload = row && row.question_payload || {};
    if (payload.kind === 'tf') return (payload.items || []).map(function (item) { return item.statementLabel + ') ' + item.text; }).join(' · ');
    var question = payload.question || {};
    if (Array.isArray(question.options) && question.options.length) return question.options.slice(0, 4).map(function (v, i) { return String.fromCharCode(65 + i) + '. ' + v; }).join(' · ');
    return question.correctAnswer ? 'Đáp án lưu trong kho giáo viên' : '';
  }
  function applyFilter() {
    var query = state.search.toLocaleLowerCase('vi').trim();
    state.filtered = state.rows.filter(function (row) {
      if (state.type !== 'all' && row.question_type !== state.type) return false;
      if (!query) return true;
      return [row.topic, row.cognitive_level, titleForRow(row), snippetForRow(row)].join(' ').toLocaleLowerCase('vi').indexOf(query) >= 0;
    });
    renderList();
  }
  function renderList() {
    var host = $('hvQuestionBankList'), count = $('hvQuestionBankCount'), status = $('hvQuestionBankStatus');
    if (!host) return;
    if (count) count.textContent = state.filtered.length + ' / ' + state.rows.length + ' nhóm câu';
    if (state.loading) { host.innerHTML = '<div class="hv-qb-empty">Đang đồng bộ dữ liệu từ Supabase…</div>'; return; }
    if (!state.filtered.length) { host.innerHTML = '<div class="hv-qb-empty">' + (state.rows.length ? 'Không có câu hỏi khớp bộ lọc.' : 'Kho Cloud chưa có câu hỏi. Hãy lưu đề hiện tại vào kho để tái sử dụng trên thiết bị khác.') + '</div>'; return; }
    host.innerHTML = state.filtered.map(function (row) {
      var title = titleForRow(row), typeLabel = row.question_type === 'mcq' ? 'Trắc nghiệm' : row.question_type === 'tf' ? 'Nhóm Đúng/Sai' : 'Trả lời ngắn';
      var snippet = snippetForRow(row);
      return '<article class="hv-qb-row"><div class="hv-qb-row-main"><div class="hv-qb-meta"><span>' + escapeHtml(typeLabel) + '</span><span>' + escapeHtml(row.topic || 'Chưa phân loại') + '</span><span>' + escapeHtml(row.cognitive_level || 'TH') + '</span></div><h4>' + escapeHtml(title) + '</h4><p>' + escapeHtml(snippet).slice(0, 360) + '</p></div><div class="hv-qb-row-actions"><button type="button" data-qb-insert="' + escapeHtml(row.id) + '">Chèn vào đề</button><button type="button" class="danger" data-qb-delete="' + escapeHtml(row.id) + '" aria-label="Xóa câu hỏi">Xóa</button></div></article>';
    }).join('');
    if (status) status.textContent = '';
  }
  function ensureModal() {
    if (state.modal) return state.modal;
    var root = document.createElement('div');
    root.id = 'hvTeacherQuestionBankModal';
    root.className = 'hv-qb-backdrop';
    root.hidden = true;
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-labelledby', 'hvQuestionBankTitle');
    root.innerHTML = '<section class="hv-qb-dialog"><header class="hv-qb-header"><div><span class="hv-qb-eyebrow">PHYSICS HUB · CLOUD-FIRST</span><h2 id="hvQuestionBankTitle">Kho câu hỏi giáo viên</h2><p>Câu hỏi, đáp án và ma trận được lưu riêng theo tài khoản giáo viên trên Supabase.</p></div><button type="button" data-qb-close aria-label="Đóng kho câu hỏi">×</button></header><div class="hv-qb-controls"><input id="hvQuestionBankSearch" type="search" maxlength="180" placeholder="Tìm nội dung, chủ đề…"><select id="hvQuestionBankType"><option value="all">Tất cả dạng câu</option><option value="mcq">Trắc nghiệm</option><option value="tf">Đúng/Sai</option><option value="short">Trả lời ngắn</option></select><button type="button" data-qb-refresh>Đồng bộ</button></div><div class="hv-qb-toolbar"><span id="hvQuestionBankCount">0 nhóm câu</span><button type="button" data-qb-save-current>Lưu câu trong Editor vào kho Cloud</button></div><div id="hvQuestionBankStatus" class="hv-qb-status" aria-live="polite"></div><div id="hvQuestionBankList" class="hv-qb-list"><div class="hv-qb-empty">Đang mở kho câu hỏi…</div></div><footer class="hv-qb-footer"><span>Đáp án chỉ đọc được bởi chủ sở hữu theo chính sách RLS.</span><button type="button" data-qb-close>Đóng</button></footer></section>';
    document.body.appendChild(root);
    root.addEventListener('click', function (event) {
      var close = event.target.closest('[data-qb-close]');
      if (close || event.target === root) { closeModal(); return; }
      var refresh = event.target.closest('[data-qb-refresh]');
      if (refresh) { loadCloudRows(true).catch(showError); return; }
      var save = event.target.closest('[data-qb-save-current]');
      if (save) { save.disabled = true; saveCurrentQuestions().catch(showError).finally(function () { save.disabled = false; }); return; }
      var insert = event.target.closest('[data-qb-insert]');
      if (insert) {
        var row = state.rows.find(function (item) { return String(item.id) === String(insert.getAttribute('data-qb-insert')); });
        try { var count = insertQuestion(row); toast('Đã chèn ' + count + ' ý/câu vào Editor.', 'success'); }
        catch (error) { showError(error); }
        return;
      }
      var del = event.target.closest('[data-qb-delete]');
      if (del) {
        var id = del.getAttribute('data-qb-delete');
        if (typeof window.showConfirm === 'function') window.showConfirm('Xóa khỏi kho câu hỏi?', 'Thao tác này chỉ xóa bản ghi trong kho Cloud của tài khoản hiện tại.', function () { deleteQuestion(id).catch(showError); });
        else if (window.confirm && window.confirm('Xóa câu hỏi này khỏi kho Cloud?')) deleteQuestion(id).catch(showError);
      }
    });
    var search = root.querySelector('#hvQuestionBankSearch');
    if (search) search.addEventListener('input', function () { state.search = search.value; applyFilter(); });
    var type = root.querySelector('#hvQuestionBankType');
    if (type) type.addEventListener('change', function () { state.type = type.value; applyFilter(); });
    root.addEventListener('keydown', function (event) { if (event.key === 'Escape') closeModal(); });
    state.modal = root;
    return root;
  }
  function showError(error) {
    var message = String(error && error.message || error || 'Lỗi không xác định').slice(0, 260);
    var status = $('hvQuestionBankStatus');
    if (status) status.textContent = message;
    toast('Kho câu hỏi Cloud: ' + message, 'error');
  }
  function closeModal() {
    if (!state.modal) return;
    state.modal.hidden = true;
  }
  async function openModal() {
    requireTeacher();
    var root = ensureModal();
    root.hidden = false;
    var status = $('hvQuestionBankStatus');
    if (status) status.textContent = 'Đang xác thực tài khoản và tải dữ liệu…';
    try { await loadCloudRows(false); if (status) status.textContent = ''; }
    catch (error) { showError(error); }
  }
  function installEditorActions() {
    var stage = document.querySelector('[data-hv-editor-stage="1"]');
    if (!stage || stage.querySelector('.hv-qb-editor-actions')) return;
    var intro = stage.querySelector('.hv-editor-stage-intro');
    if (!intro) return;
    var bar = document.createElement('div');
    bar.className = 'hv-qb-editor-actions';
    bar.innerHTML = '<div><b>Ngân hàng câu hỏi dài hạn</b><span>Lưu và tái sử dụng câu hỏi giữa các phiên, máy tính và điện thoại.</span></div><div><button type="button" data-qb-open>Kho câu hỏi Cloud</button><button type="button" class="primary" data-qb-save>＋ Lưu đề hiện tại</button></div>';
    intro.insertAdjacentElement('afterend', bar);
    bar.addEventListener('click', function (event) {
      if (event.target.closest('[data-qb-open]')) openModal().catch(showError);
      if (event.target.closest('[data-qb-save]')) {
        var button = bar.querySelector('[data-qb-save]'); button.disabled = true;
        saveCurrentQuestions().catch(showError).finally(function () { button.disabled = false; });
      }
    });
  }

  var oldOpenAdd = window.openAddAssignmentModal;
  if (typeof oldOpenAdd === 'function') {
    window.openAddAssignmentModal = function () {
      var result = oldOpenAdd.apply(this, arguments);
      window.setTimeout(installEditorActions, 0);
      return result;
    };
  }
  var oldOpenEdit = window.openEditAssignmentModal;
  if (typeof oldOpenEdit === 'function') {
    window.openEditAssignmentModal = function () {
      var result = oldOpenEdit.apply(this, arguments);
      window.setTimeout(installEditorActions, 0);
      return result;
    };
  }

  window.HVTeacherQuestionBankCore = {
    normalizeLevel: normalizeLevel,
    safeMcq: safeMcq,
    safeTfItem: safeTfItem,
    safeShort: safeShort,
    groupTrueFalse: groupTrueFalse,
    stableJson: stableJson,
    fallbackHash: fallbackHash,
    contentHash: contentHash,
    currentQuestionRows: currentQuestionRows
  };
  window.HVTeacherQuestionBank = {
    open: openModal,
    close: closeModal,
    saveCurrent: saveCurrentQuestions,
    refresh: function () { return loadCloudRows(true); },
    insert: insertQuestion,
    remove: deleteQuestion,
    currentRows: currentQuestionRows
  };
  document.addEventListener('DOMContentLoaded', installEditorActions, { once: true });
  window.addEventListener('online', function () {
    if (state.modal && !state.modal.hidden) loadCloudRows(false).catch(showError);
  });
})(window, document);
