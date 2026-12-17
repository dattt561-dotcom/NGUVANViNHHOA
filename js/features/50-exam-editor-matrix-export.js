/* PHYSICS HUB 6.2.5.32 — three-step teacher editor, matrix sampling and multi-format exam bundle.
 * Additive module: keeps the existing parser, assignment submit pipeline and server grader intact.
 */
(function (window, document) {
  'use strict';
  if (!window || !document || window.__HV_EXAM_EDITOR_632) return;
  window.__HV_EXAM_EDITOR_632 = true;

  var state = {
    ready: false,
    active: false,
    step: 1,
    sourceArrays: null,
    sourceParsedQuestions: null,
    appliedMatrix: null,
    sample: null,
    lastRows: []
  };
  var LEVELS = ['NB', 'TH', 'VD', 'VDC'];
  var LEVEL_LABELS = { NB: 'Nhận biết', TH: 'Thông hiểu', VD: 'Vận dụng', VDC: 'Vận dụng cao' };
  var $ = function (id) { return document.getElementById(id); };

  function escapeHtml(value) {
    if (typeof window.escapeHtml === 'function') return window.escapeHtml(String(value == null ? '' : value));
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function textOf(value) { return String(value == null ? '' : value).replace(/\s+/g, ' ').trim(); }
  function readMcq() {
    try { if (typeof mcqList !== 'undefined' && Array.isArray(mcqList)) return mcqList; } catch (_) {}
    return Array.isArray(window.mcqList) ? window.mcqList : [];
  }
  function writeMcq(value) {
    var next = Array.isArray(value) ? value : [];
    try { mcqList = next; } catch (_) {}
    window.mcqList = next;
    return next;
  }
  function readTf() {
    try { if (typeof tfList !== 'undefined' && Array.isArray(tfList)) return tfList; } catch (_) {}
    return Array.isArray(window.tfList) ? window.tfList : [];
  }
  function writeTf(value) {
    var next = Array.isArray(value) ? value : [];
    try { tfList = next; } catch (_) {}
    window.tfList = next;
    return next;
  }
  function readShort() {
    try { if (typeof hvShortAnswerList !== 'undefined' && Array.isArray(hvShortAnswerList)) return hvShortAnswerList; } catch (_) {}
    return Array.isArray(window.hvShortAnswerList) ? window.hvShortAnswerList : [];
  }
  function writeShort(value) {
    var next = Array.isArray(value) ? value : [];
    window.hvShortAnswerList = next;
    try { hvShortAnswerList = next; } catch (_) {}
    return next;
  }
  function hasRawSource() {
    try { return typeof hvAssignmentSourceRaw !== 'undefined' && !!String(hvAssignmentSourceRaw || '').trim(); }
    catch (_) { return false; }
  }
  function parsedExam() {
    // The parser AST is authoritative only for the source currently loaded in this form.
    // Editing an older assignment must not import ESSAY questions from a previous parse.
    return hasRawSource() && window.hvLastParsedExam && Array.isArray(window.hvLastParsedExam.questions)
      ? window.hvLastParsedExam : null;
  }
  function clonePlain(value) {
    try { return JSON.parse(JSON.stringify(value)); }
    catch (_) { return Array.isArray(value) ? value.slice() : value; }
  }
  function activeTopic() {
    var input = $('assignmentTopic');
    return textOf(input && input.value) || 'Chưa phân loại';
  }
  function normalLevel(value) {
    var level = String(value || '').toUpperCase().trim();
    return LEVELS.indexOf(level) >= 0 ? level : 'TH';
  }
  function questionId(item, kind, index) {
    var id = item && (item.parserCardKey || item.id || item.questionId);
    if (id != null && String(id)) return String(id);
    if (item && Number.isInteger(item.parserSeq)) return 'seq-' + item.parserSeq;
    return 'manual-' + kind + '-' + index;
  }

  function groupTrueFalse(items) {
    var groups = new Map();
    (Array.isArray(items) ? items : []).forEach(function (item, index) {
      var key = item && item.parserCardKey ? 'card:' + item.parserCardKey
        : item && Number.isInteger(item.parserSeq) ? 'seq:' + item.parserSeq
        : item && textOf(item.parentText) ? 'parent:' + textOf(item.parentText)
        : 'single:' + index;
      if (!groups.has(key)) groups.set(key, { key: key, items: [], firstIndex: index });
      groups.get(key).items.push({ item: item, index: index });
    });
    return Array.from(groups.values());
  }

  function buildBank(source) {
    source = source || {};
    var mcqs = Array.isArray(source.mcqs) ? source.mcqs : readMcq();
    var tfs = Array.isArray(source.tfs) ? source.tfs : readTf();
    var shorts = Array.isArray(source.shorts) ? source.shorts : readShort();
    var rows = [];
    mcqs.forEach(function (item, index) {
      if (!item || !textOf(item.text)) return;
      var id = questionId(item, 'mcq', index);
      if (!item.hvMatrixTopic) item.hvMatrixTopic = item.topic || activeTopic();
      if (!item.hvCognitiveLevel) item.hvCognitiveLevel = normalLevel(item.cognitiveLevel);
      rows.push({ key: 'mcq:' + id, id: id, kind: 'mcq', label: 'Trắc nghiệm', item: item, items: [item], topic: textOf(item.hvMatrixTopic) || activeTopic(), level: normalLevel(item.hvCognitiveLevel), fixed: !!item.hvFixedOrder, title: textOf(item.text), points: Number(item.points) || 1 });
    });
    groupTrueFalse(tfs).forEach(function (group, groupIndex) {
      var items = group.items.map(function (entry) { return entry.item; });
      if (!items.some(function (item) { return textOf(item && item.text); })) return;
      var first = items[0] || {};
      var id = questionId(first, 'tf', groupIndex);
      var topic = textOf(first.hvMatrixTopic) || textOf(first.topic) || activeTopic();
      var level = normalLevel(first.hvCognitiveLevel || first.cognitiveLevel);
      items.forEach(function (item) {
        if (!item.hvMatrixTopic) item.hvMatrixTopic = topic;
        if (!item.hvCognitiveLevel) item.hvCognitiveLevel = level;
      });
      rows.push({ key: 'tf:' + id, id: id, kind: 'tf', label: 'Nhóm Đúng/Sai (' + items.length + ' ý)', item: first, items: items, topic: topic, level: level, fixed: items.some(function (item) { return !!item.hvFixedOrder; }), title: textOf(first.parentText || first.text), points: items.reduce(function (sum, item) { return sum + (Number(item.points) || 1); }, 0) });
    });
    shorts.forEach(function (item, index) {
      if (!item || !textOf(item.text)) return;
      var id = questionId(item, 'short', index);
      if (!item.hvMatrixTopic) item.hvMatrixTopic = item.topic || activeTopic();
      if (!item.hvCognitiveLevel) item.hvCognitiveLevel = normalLevel(item.cognitiveLevel);
      rows.push({ key: 'short:' + id, id: id, kind: 'short', label: 'Trả lời ngắn', item: item, items: [item], topic: textOf(item.hvMatrixTopic) || activeTopic(), level: normalLevel(item.hvCognitiveLevel), fixed: !!item.hvFixedOrder, title: textOf(item.text), points: Number(item.points) || 1 });
    });
    state.lastRows = rows;
    return rows;
  }

  function sampleByMatrix(rows, matrix, random) {
    rows = Array.isArray(rows) ? rows.slice() : [];
    matrix = Array.isArray(matrix) ? matrix : [];
    random = typeof random === 'function' ? random : Math.random;
    var selected = [], missing = [], used = new Set();
    matrix.forEach(function (line) {
      var topic = textOf(line.topic) || 'Chưa phân loại';
      LEVELS.forEach(function (level) {
        var count = Math.max(0, Math.min(100, Math.floor(Number(line[level]) || 0)));
        if (!count) return;
        var pool = rows.filter(function (row) {
          return !used.has(row.key) && row.topic.toLowerCase() === topic.toLowerCase() && row.level === level;
        });
        if (pool.length < count) {
          missing.push({ topic: topic, level: level, requested: count, available: pool.length });
          return;
        }
        for (var i = pool.length - 1; i > 0; i--) {
          var j = Math.floor(random() * (i + 1));
          var temp = pool[i]; pool[i] = pool[j]; pool[j] = temp;
        }
        pool.slice(0, count).forEach(function (row) { selected.push(row); used.add(row.key); });
      });
    });
    return { selected: selected, missing: missing, total: selected.length };
  }

  function matrixFromUI() {
    var panel = $('hvMatrixRequests');
    if (!panel) return [];
    return Array.from(panel.querySelectorAll('[data-hv-matrix-row]')).map(function (row) {
      var result = { topic: row.getAttribute('data-topic') || 'Chưa phân loại' };
      LEVELS.forEach(function (level) {
        var input = row.querySelector('[data-level="' + level + '"]');
        result[level] = Math.max(0, Math.min(100, Math.floor(Number(input && input.value) || 0)));
      });
      return result;
    });
  }

  function currentArraysSnapshot() {
    return { mcqs: clonePlain(readMcq()), tfs: clonePlain(readTf()), shorts: clonePlain(readShort()) };
  }
  function ensureSourceSnapshot() {
    if (state.sourceArrays) return;
    state.sourceArrays = currentArraysSnapshot();
    var parsed = parsedExam();
    state.sourceParsedQuestions = parsed ? clonePlain(parsed.questions) : null;
  }
  function restoreSourceSnapshot() {
    if (!state.sourceArrays) return false;
    writeMcq(clonePlain(state.sourceArrays.mcqs));
    writeTf(clonePlain(state.sourceArrays.tfs));
    writeShort(clonePlain(state.sourceArrays.shorts));
    var parsed = parsedExam();
    if (parsed && state.sourceParsedQuestions) parsed.questions = clonePlain(state.sourceParsedQuestions);
    state.sourceArrays = null;
    state.sourceParsedQuestions = null;
    state.sample = null;
    state.appliedMatrix = null;
    if (typeof window.renderMCQBuilder === 'function') window.renderMCQBuilder();
    if (typeof window.renderTFBuilder === 'function') window.renderTFBuilder();
    window.renderShortAnswerBuilder && window.renderShortAnswerBuilder();
    renderMatrixBank(); renderPreview(); renderPublishSummary();
    return true;
  }

  function applySample(result, matrix) {
    if (!result || !Array.isArray(result.selected) || !result.selected.length) return false;
    ensureSourceSnapshot();
    var pickedMcq = [], pickedTf = [], pickedShort = [], allowedParsedIds = new Set();
    result.selected.forEach(function (row) {
      if (row.kind === 'mcq') pickedMcq.push(row.item);
      else if (row.kind === 'tf') pickedTf = pickedTf.concat(row.items);
      else if (row.kind === 'short') pickedShort.push(row.item);
      if (row.id && row.id.indexOf('manual-') !== 0 && row.id.indexOf('seq-') !== 0) allowedParsedIds.add(row.id);
    });
    writeMcq(pickedMcq);
    writeTf(pickedTf);
    writeShort(pickedShort);
    var parsed = parsedExam();
    if (parsed) {
      parsed.questions = parsed.questions.filter(function (q) {
        var type = String(q && (q.type || q.legacyType) || '').toUpperCase();
        if (['SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'MCQ', 'TRUE_FALSE', 'TF', 'SHORT_ANSWER', 'FILL'].indexOf(type) < 0) return true;
        return allowedParsedIds.has(String(q.id || ''));
      });
    }
    state.sample = result;
    state.appliedMatrix = { rows: matrix, selected: result.selected.map(function (row) { return row.key; }), total: result.total, appliedAt: new Date().toISOString() };
    if (typeof window.renderMCQBuilder === 'function') window.renderMCQBuilder();
    if (typeof window.renderTFBuilder === 'function') window.renderTFBuilder();
    window.renderShortAnswerBuilder && window.renderShortAnswerBuilder();
    renderMatrixBank(); renderPreview(); renderPublishSummary();
    return true;
  }

  function renderMatrixBank() {
    var panel = $('hvMatrixBankPanel');
    if (!panel) return;
    // Keep the complete source bank visible after applying a sample; the live editor
    // itself continues to contain only the selected questions.
    var rows = buildBank(state.sourceArrays || undefined);
    var topicGroups = new Map();
    rows.forEach(function (row) {
      var key = row.topic || 'Chưa phân loại';
      if (!topicGroups.has(key)) topicGroups.set(key, { topic: key, counts: { NB: 0, TH: 0, VD: 0, VDC: 0 }, available: { NB: 0, TH: 0, VD: 0, VDC: 0 } });
      topicGroups.get(key).available[row.level]++;
    });
    var countsByTopic = new Map();
    var existing = matrixFromUI();
    if (!existing.length && state.appliedMatrix && Array.isArray(state.appliedMatrix.rows)) existing = state.appliedMatrix.rows;
    existing.forEach(function (line) { countsByTopic.set(String(line.topic || '').toLowerCase(), line); });
    var topicHtml = Array.from(topicGroups.values()).map(function (group) {
      var saved = countsByTopic.get(group.topic.toLowerCase()) || {};
      return '<div class="hv-matrix-request" data-hv-matrix-row data-topic="' + escapeHtml(group.topic) + '">' +
        '<div class="hv-matrix-topic"><b>' + escapeHtml(group.topic) + '</b><small>' + rows.filter(function (r) { return r.topic === group.topic; }).length + ' câu/nhóm trong ngân hàng</small></div>' +
        LEVELS.map(function (level) { return '<label><span>' + level + '<small>/' + group.available[level] + '</small></span><input type="number" min="0" max="100" step="1" value="' + Math.max(0, Number(saved[level]) || 0) + '" data-level="' + level + '" aria-label="Số câu ' + level + ' cho ' + escapeHtml(group.topic) + '"></label>'; }).join('') +
        '</div>';
    }).join('');
    var bankHtml = rows.length ? rows.map(function (row, index) {
      var current = row.item || {};
      var topic = textOf(current.hvMatrixTopic || row.topic);
      var level = normalLevel(current.hvCognitiveLevel || row.level);
      var fixed = !!current.hvFixedOrder;
      return '<tr data-hv-bank-row data-key="' + escapeHtml(row.key) + '"><td><span class="hv-bank-kind">' + escapeHtml(row.label) + '</span><b>' + escapeHtml('Câu ' + (index + 1) + ' · ' + row.title.slice(0, 125)) + '</b></td>' +
        '<td><input type="text" data-bank-field="topic" value="' + escapeHtml(topic) + '" maxlength="100" aria-label="Chủ đề câu ' + (index + 1) + '"></td>' +
        '<td><select data-bank-field="level" aria-label="Mức độ câu ' + (index + 1) + '">' + LEVELS.map(function (key) { return '<option value="' + key + '" ' + (key === level ? 'selected' : '') + '>' + key + ' · ' + LEVEL_LABELS[key] + '</option>'; }).join('') + '</select></td>' +
        '<td><label class="hv-bank-pin"><input type="checkbox" data-bank-field="fixed" ' + (fixed ? 'checked' : '') + '> Ghim</label></td></tr>';
    }).join('') : '<tr><td colspan="4" class="hv-bank-empty">Chưa có câu hỏi có cấu trúc. Hãy phân tích file đề hoặc thêm câu trong Builder.</td></tr>';
    var sampleInfo = state.sample ? '<div class="hv-matrix-result ' + (state.sample.missing.length ? 'is-warning' : 'is-ready') + '"><b>Đã rút ' + state.sample.total + ' câu/nhóm.</b>' + (state.sample.missing.length ? '<p>Thiếu chỉ tiêu: ' + state.sample.missing.map(function (m) { return escapeHtml(m.topic + ' · ' + m.level + ': cần ' + m.requested + ', hiện có ' + m.available); }).join('; ') + '</p>' : '<p>Đã đủ số lượng theo ma trận. Hãy xem preview trước khi áp dụng.</p>') + '</div>' : '';
    panel.innerHTML = '<div class="hv-matrix-head"><div><h3><i class="fa-solid fa-table-cells-large"></i> Ngân hàng câu hỏi & ma trận NB/TH/VD/VDC</h3><p>Gắn chủ đề và mức độ cho từng câu. Nhóm Đúng/Sai được rút theo cả nhóm, không tách lẻ các mệnh đề.</p></div><button type="button" class="hv-editor-small-btn" data-hv-bank-refresh>Làm mới danh sách</button></div>' +
      '<div class="hv-matrix-table-wrap"><table class="hv-matrix-bank"><thead><tr><th>Câu hỏi</th><th>Chủ đề</th><th>Mức độ</th><th>Ghim thứ tự</th></tr></thead><tbody>' + bankHtml + '</tbody></table></div>' +
      '<div class="hv-matrix-requests"><div class="hv-matrix-subtitle"><b>Chỉ tiêu đề theo chủ đề × mức độ</b><span>Nhập số câu cần rút ở từng ô.</span></div>' + (topicHtml || '<p class="hv-bank-empty">Chưa có chủ đề trong ngân hàng.</p>') + '</div>' +
      '<div class="hv-matrix-actions"><button type="button" class="hv-editor-small-btn" data-hv-matrix-generate><i class="fa-solid fa-shuffle"></i> Rút câu ngẫu nhiên</button><button type="button" class="hv-editor-small-btn" data-hv-matrix-apply ' + (!state.sample || state.sample.missing.length || !state.sample.total ? 'disabled' : '') + '>Áp dụng bộ câu đã rút</button><button type="button" class="hv-editor-small-btn is-muted" data-hv-matrix-reset ' + (!state.sourceArrays ? 'disabled' : '') + '>Khôi phục ngân hàng</button></div>' + sampleInfo;
    updateStats();
  }

  function updateStats() {
    var counts = { mcq: readMcq().length, tf: groupTrueFalse(readTf()).length, short: readShort().length };
    var total = counts.mcq + counts.tf + counts.short;
    var target = $('hvEditorQuestionStats');
    if (target) target.innerHTML = '<b>' + total + '</b> câu/nhóm <span>· ' + counts.mcq + ' trắc nghiệm · ' + counts.tf + ' nhóm Đ/S · ' + counts.short + ' trả lời ngắn</span>';
  }

  function richPreview(value) {
    var text = String(value == null ? '' : value);
    if (typeof window.hvExamRichHTML === 'function') {
      try { return window.hvExamRichHTML(text, window.hvAssignmentSourceImages || []); } catch (_) {}
    }
    return escapeHtml(text).replace(/\n/g, '<br>');
  }
  function syncRawLineNumbers() {
    var desc = $('assignmentDescription');
    var gutter = desc && desc.parentNode && desc.parentNode.querySelector('.hv-raw-line-numbers');
    if (!desc || !gutter) return;
    var count = Math.max(1, String(desc.value || '').split('\n').length);
    gutter.textContent = Array.from({ length: count }, function (_, index) { return String(index + 1); }).join('\n');
    gutter.scrollTop = desc.scrollTop;
  }

  function previewAnswerHtml(row) {
    var q = row.item || {};
    if (row.kind === 'mcq') {
      var correct = Array.isArray(q.correct) ? q.correct : [q.correct];
      var good = correct.filter(function (value) { return Number.isInteger(value) && value >= 0 && value < (q.options || []).length; });
      var options = (q.options || []).map(function (option, index) {
        var isCorrect = good.indexOf(index) >= 0;
        return '<div class="hv-preview-option ' + (isCorrect ? 'is-correct' : '') + '"><b>' + String.fromCharCode(65 + index) + '.</b><span>' + richPreview(option) + '</span>' + (isCorrect ? '<small>ĐÁP ÁN</small>' : '') + '</div>';
      }).join('');
      return options + (!good.length ? '<div class="hv-preview-warning">Chưa xác định đáp án đúng — cần kiểm tra trước khi giao.</div>' : '');
    }
    if (row.kind === 'tf') {
      return row.items.map(function (item, index) {
        var answer = typeof item.correct === 'boolean' ? (item.correct ? 'ĐÚNG' : 'SAI') : 'CHƯA CÓ ĐÁP ÁN';
        return '<div class="hv-preview-tf-row"><span><b>' + escapeHtml(item.statementLabel || String.fromCharCode(97 + index)) + ')</b> ' + richPreview(item.text || '') + '</span><small class="' + (typeof item.correct === 'boolean' ? 'is-correct' : 'is-warning') + '">' + answer + '</small></div>';
      }).join('');
    }
    var accepted = String(q.correctAnswer || q.answer || '').split('|').map(function (value) { return value.trim(); }).filter(Boolean);
    return '<div class="hv-preview-short-answer">Phiếu 4 ô: □ □ □ □</div>' + (accepted.length ? '<div class="hv-preview-key">Đáp án chấp nhận: <b>' + escapeHtml(accepted.join(' / ')) + '</b></div>' : '<div class="hv-preview-warning">Chưa nhập đáp án chấp nhận.</div>');
  }

  function renderPreview() {
    syncRawLineNumbers();
    var root = $('hvEditorLivePreview');
    if (!root) return;
    var rows = buildBank();
    var assignmentTitle = textOf($('assignmentTitle') && $('assignmentTitle').value) || 'Đề chưa đặt tên';
    var topic = textOf($('assignmentTopic') && $('assignmentTopic').value) || 'Chưa có chủ đề';
    var intro = $('assignmentDescription') && $('assignmentDescription').value || '';
    var cards = rows.slice(0, 12).map(function (row, index) {
      var q = row.item || {};
      var fixed = row.fixed;
      return '<article class="hv-preview-question" data-preview-key="' + escapeHtml(row.key) + '"><div class="hv-preview-qhead"><b>Câu ' + (index + 1) + ' · ' + escapeHtml(row.label) + '</b><span>' + row.points.toFixed(2) + ' điểm</span></div>' +
        '<div class="hv-preview-stem">' + richPreview(row.kind === 'tf' ? (q.parentText || q.sharedContext || q.text) : q.text) + '</div>' +
        '<div class="hv-preview-options">' + previewAnswerHtml(row) + '</div>' +
        '<div class="hv-preview-tools"><label>Điểm ' + (row.kind === 'tf' ? 'cả nhóm' : 'câu') + '<input type="number" min="0.25" max="20" step="0.25" value="' + row.points.toFixed(2) + '" data-preview-field="points"></label><label class="hv-preview-pin"><input type="checkbox" data-preview-field="fixed" ' + (fixed ? 'checked' : '') + '> Cố định vị trí</label></div></article>';
    }).join('');
    root.innerHTML = '<div class="hv-preview-top"><span>LIVE PREVIEW · BẢN GIÁO VIÊN</span><b>' + escapeHtml(assignmentTitle) + '</b><small>' + escapeHtml(topic) + ' · ' + rows.length + ' câu/nhóm</small></div>' +
      (intro.trim() ? '<div class="hv-preview-instruction"><b>Hướng dẫn / nội dung đề</b><div>' + richPreview(intro.slice(0, 1400)) + '</div></div>' : '') +
      (cards || '<p class="hv-bank-empty">Các câu hỏi sẽ xuất hiện ở đây khi được thêm hoặc phân tích.</p>') +
      (rows.length > 12 ? '<p class="hv-preview-more">Còn ' + (rows.length - 12) + ' câu/nhóm chưa hiển thị trong preview.</p>' : '');
    updateStats();
    renderPublishSummary();
  }

  function updatePreviewQuestion(event) {
    var field = event.target && event.target.getAttribute('data-preview-field');
    if (!field) return;
    var card = event.target.closest('[data-preview-key]');
    if (!card) return;
    var row = buildBank(state.sourceArrays || undefined).find(function (item) { return item.key === card.getAttribute('data-preview-key'); });
    if (!row) return;
    if (field === 'fixed') {
      row.items.forEach(function (item) { item.hvFixedOrder = !!event.target.checked; });
    } else if (field === 'points') {
      var total = Math.max(0.25, Math.min(20, Number(event.target.value) || 0.25));
      if (row.kind === 'tf') {
        var cents = Math.round(total * 100), baseCents = Math.floor(cents / row.items.length), extraCents = cents - baseCents * row.items.length;
        row.items.forEach(function (item, index) { item.points = (baseCents + (index < extraCents ? 1 : 0)) / 100; });
      } else row.item.points = total;
    }
    renderPreview();
    renderMatrixBank();
  }

  function renderPublishSummary() {
    var root = $('hvEditorPublishSummary');
    if (!root) return;
    var rows = buildBank();
    var title = textOf($('assignmentTitle') && $('assignmentTitle').value) || 'Chưa đặt tiêu đề';
    var classSelect = $('assignmentClass');
    var classLabel = classSelect && classSelect.selectedOptions && classSelect.selectedOptions[0] ? classSelect.selectedOptions[0].textContent : 'Chưa chọn lớp';
    var date = $('assignmentDate') && $('assignmentDate').value || 'Chưa có hạn nộp';
    var totalPoints = rows.reduce(function (sum, row) { return sum + (Number(row.points) || 0); }, 0);
    root.innerHTML = '<div class="hv-publish-card"><b>' + escapeHtml(title) + '</b><p>' + escapeHtml(classLabel) + ' · ' + escapeHtml(date) + '</p><div class="hv-publish-stats"><span><b>' + rows.length + '</b> câu/nhóm</span><span><b>' + totalPoints.toFixed(2) + '</b> điểm thô</span><span><b>' + readMcq().length + '</b> trắc nghiệm</span><span><b>' + groupTrueFalse(readTf()).length + '</b> nhóm Đ/S</span></div></div>' +
      (state.appliedMatrix ? '<p class="hv-publish-note">Bộ đề hiện tại được rút theo ma trận: ' + state.appliedMatrix.total + ' câu/nhóm. Mã ma trận sẽ được lưu cùng cấu hình đề.</p>' : '<p class="hv-publish-note">Chưa áp dụng rút câu theo ma trận. Đề sẽ sử dụng các câu hiện có trong Builder.</p>');
  }

  function renderShortAnswerBuilder() {
    var host = $('shortAnswerList');
    if (!host) return;
    var rows = readShort();
    host.innerHTML = rows.map(function (q, index) {
      q = q || {};
      var answer = String(q.correctAnswer || q.answer || '');
      var firstAccepted = answer.split('|')[0].trim();
      var cells = typeof window.hvShortGridCellLayout === 'function' ? window.hvShortGridCellLayout(firstAccepted) : firstAccepted.padEnd(4, ' ').slice(0, 4).split('');
      return '<article class="hv-short-builder-card" data-short-index="' + index + '"><div class="hv-short-builder-top"><b>CÂU TRẢ LỜI NGẮN ' + (index + 1) + '</b><label>Điểm <input type="number" min="0.25" max="10" step="0.25" value="' + (Number(q.points) || 1) + '" data-short-field="points"></label><button type="button" onclick="hvInsertBuilderTable(&quot;short&quot;,' + index + ')" title="Chèn bảng số liệu">▦</button><button type="button" onclick="hvInsertBuilderImage(&quot;short&quot;,' + index + ')" title="Chèn ảnh">▧</button><button type="button" onclick="hvDuplicateExamBuilder(&quot;short&quot;,' + index + ')" title="Nhân bản câu">⧉</button><button type="button" onclick="hvMoveExamBuilder(&quot;short&quot;,' + index + ',-1)" title="Di chuyển lên">↑</button><button type="button" onclick="hvMoveExamBuilder(&quot;short&quot;,' + index + ',1)" title="Di chuyển xuống">↓</button><select onchange="hvConvertExamBuilder(&quot;short&quot;,' + index + ',this.value);this.value=&quot;&quot;" aria-label="Đổi dạng câu"><option value="">Đổi dạng</option><option value="SINGLE_CHOICE">TN</option><option value="ESSAY">Tự luận</option></select><button type="button" data-short-remove aria-label="Xóa câu ' + (index + 1) + '"><i class="fa-solid fa-trash"></i></button></div>' +
        (typeof hvExamTableHTML === 'function' ? hvExamTableHTML(q.tables, window.hvAssignmentSourceImages || []) : '') + '<div class="hv-short-builder-media">' + (String(q.text || '').match(/\[img:\$[^$]+\$\]/i) && typeof hvExamRichHTML === 'function' ? hvExamRichHTML(q.text, window.hvAssignmentSourceImages || []) : '') + '</div>' + '<label>Nội dung câu hỏi<textarea rows="2" data-short-field="text" placeholder="Nhập nội dung câu trả lời ngắn">' + escapeHtml(q.text || '') + '</textarea></label>' +
        '<label>Đáp án chấp nhận <small>Nhập tối đa 4 ký tự mỗi đáp án; dùng | để phân cách nhiều cách viết, ví dụ 2,4|2,40.</small><input type="text" data-short-field="answer" value="' + escapeHtml(answer) + '" placeholder="Ví dụ: 2,4|2,40"></label>' +
        '<div class="hv-short-grid-preview">' + cells.map(function (cell) { return '<span>' + (cell === ' ' ? '·' : escapeHtml(cell)) + '</span>'; }).join('') + '<small>Phiếu tô 4 ô · căn trái</small></div></article>';
    }).join('');
  }
  window.renderShortAnswerBuilder = renderShortAnswerBuilder;
  window.addShortAnswer = function () {
    var rows = readShort().slice();
    rows.push({ text: '', correctAnswer: '', points: 1, sharedContext: '' });
    writeShort(rows);
    var type = $('assignmentType');
    if (type && type.value !== 'Hỗn hợp') type.value = 'Trả lời ngắn';
    var builder = $('shortAnswerBuilder'); if (builder) builder.classList.remove('hidden');
    renderShortAnswerBuilder(); renderMatrixBank(); renderPreview();
  };

  function setStep(step) {
    state.step = Math.max(1, Math.min(3, Number(step) || 1));
    document.querySelectorAll('[data-hv-editor-stage]').forEach(function (panel) {
      var visible = Number(panel.getAttribute('data-hv-editor-stage')) === state.step;
      panel.style.display = visible ? '' : 'none';
      panel.setAttribute('aria-hidden', visible ? 'false' : 'true');
    });
    document.querySelectorAll('[data-hv-editor-step]').forEach(function (button) {
      var active = Number(button.getAttribute('data-hv-editor-step')) === state.step;
      button.classList.toggle('is-current', active);
      button.setAttribute('aria-current', active ? 'step' : 'false');
    });
    var prev = $('hvEditorPrev'), next = $('hvEditorNext'), publish = $('hvEditorPublish');
    if (prev) prev.disabled = state.step === 1;
    if (next) next.style.display = state.step === 3 ? 'none' : '';
    if (publish) publish.style.display = state.step === 3 ? '' : 'none';
    var scroll = document.querySelector('#assignmentModal .hv-editor-workarea');
    if (scroll) scroll.scrollTop = 0;
    renderPreview();
    renderPublishSummary();
  }
  window.hvExamEditorSetStep = setStep;

  function ensureEditorLayout() {
    if (state.ready) return true;
    var modal = $('assignmentModal'), form = $('assignmentForm');
    if (!modal || !form) return false;
    var shell = form.closest('.bg-white');
    var scroller = form.parentElement;
    if (!shell || !scroller) return false;
    state.ready = true;
    modal.classList.add('hv-exam-editor-modal');
    shell.classList.add('hv-editor-shell');
    shell.querySelector('.flex.justify-between.items-center.pb-4')?.classList.add('hv-editor-header');
    scroller.classList.add('hv-editor-workarea');
    var nav = document.createElement('nav');
    nav.className = 'hv-editor-stepbar';
    nav.setAttribute('aria-label', 'Các bước biên tập đề');
    nav.innerHTML = '<button type="button" data-hv-editor-step="1"><span>01</span><b>Đề thi & đáp án</b><small>Biên tập câu hỏi</small></button><i></i><button type="button" data-hv-editor-step="2"><span>02</span><b>Cấu hình giao bài</b><small>Thời gian & công bố</small></button><i></i><button type="button" data-hv-editor-step="3"><span>03</span><b>Xuất bản & chia sẻ</b><small>Kiểm tra & xuất đề</small></button>';
    shell.insertBefore(nav, scroller);

    var stage1 = document.createElement('section'); stage1.className = 'hv-editor-stage'; stage1.dataset.hvEditorStage = '1';
    var stage2 = document.createElement('section'); stage2.className = 'hv-editor-stage'; stage2.dataset.hvEditorStage = '2'; stage2.style.display = 'none';
    var stage3 = document.createElement('section'); stage3.className = 'hv-editor-stage hv-editor-stage-publish'; stage3.dataset.hvEditorStage = '3'; stage3.style.display = 'none';
    var all = Array.from(form.children);
    var stage1Indexes = new Set([0, 1, 2, 3, 4, 5, 6, 10, 11, 12, 13, 14, 15]);
    all.forEach(function (child, index) { (stage1Indexes.has(index) ? stage1 : stage2).appendChild(child); });
    form.classList.add('hv-editor-stage-form');
    form.appendChild(stage1); form.appendChild(stage2); form.appendChild(stage3);
    stage1.insertAdjacentHTML('afterbegin', '<div class="hv-editor-stage-intro"><b>Bước 1 · Biên tập đề thi</b><p>Nhập nội dung, phân tích tài liệu, kiểm tra đáp án và xem trước đề ngay cạnh vùng biên tập. Parser gốc không bị thay thế.</p></div>');
    stage2.insertAdjacentHTML('afterbegin', '<div class="hv-editor-stage-intro"><b>Bước 2 · Cấu hình giao bài</b><p>Thiết lập lịch mở/đóng đề, thời lượng, số lượt thi và chính sách công bố kết quả.</p></div>');
    stage3.innerHTML = '<div class="hv-editor-stage-intro"><b>Bước 3 · Kiểm tra & xuất bản</b><p>Rà soát thông tin trước khi ghi lên Supabase. Các tệp xuất chứa đáp án là tài liệu dành cho giáo viên.</p></div><div id="hvEditorPublishSummary"></div><div class="hv-editor-export-box"><h3><i class="fa-solid fa-file-export"></i> Xuất bộ đề nhiều mã</h3><p>Tạo các mã đề có thứ tự câu và phương án được trộn; khóa đáp án được cập nhật theo hoán vị. Mỗi mã gồm DOCX, gói QTI 2.1 và cấu hình Google Apps Script để tạo Google Forms.</p><label>Số mã đề <select id="hvEditorVariantCount"><option value="1">1 mã</option><option value="2" selected>2 mã</option><option value="3">3 mã</option><option value="4">4 mã</option><option value="5">5 mã</option><option value="6">6 mã</option><option value="8">8 mã</option><option value="10">10 mã</option><option value="12">12 mã</option><option value="15">15 mã</option><option value="20">20 mã</option></select></label><div class="hv-editor-export-actions"><button type="button" id="hvEditorExportBundle" class="hv-editor-primary"><i class="fa-solid fa-file-zipper"></i> Xuất bộ đề nhiều mã (.ZIP)</button><button type="button" id="hvEditorExportGoogleScript" class="hv-editor-secondary"><i class="fa-brands fa-google"></i> Xuất riêng Google Forms (.GS)</button></div><p id="hvEditorExportStatus" aria-live="polite"></p></div><div class="hv-editor-final-note"><i class="fa-solid fa-cloud-arrow-up"></i><span>Nút <b>Giao / Cập nhật</b> bên dưới chỉ hoạt động ở bước này và vẫn dùng quy trình xác nhận ghi Supabase hiện có.</span></div>';

    var layout = document.createElement('div'); layout.className = 'hv-editor-layout';
    var main = document.createElement('div'); main.className = 'hv-editor-main';
    var preview = document.createElement('aside'); preview.className = 'hv-editor-preview-pane';
    preview.innerHTML = '<div class="hv-preview-sticky"><div id="hvEditorQuestionStats" class="hv-editor-question-stats"></div><div id="hvEditorLivePreview" class="hv-editor-live-preview"></div><div class="hv-preview-caption">Preview cập nhật theo nội dung và câu hỏi hiện có. Đáp án đúng không hiển thị ở cột xem trước.</div></div>';
    main.appendChild(form);
    layout.appendChild(preview); layout.appendChild(main);
    scroller.innerHTML = ''; scroller.appendChild(layout);

    var matrix = document.createElement('section');
    matrix.id = 'hvMatrixBankPanel'; matrix.className = 'hv-matrix-panel';
    stage1.appendChild(matrix);
    var desc = $('assignmentDescription');
    var descWrap = desc && desc.closest('div');
    if (descWrap && !descWrap.querySelector('.hv-editor-raw-hint')) {
      var hint = document.createElement('p'); hint.className = 'hv-editor-raw-hint'; hint.textContent = 'RAW / TEXT EDITOR · sửa nội dung tại đây, Live Preview bên trái cập nhật đồng thời.';
      descWrap.insertBefore(hint, descWrap.firstChild);
      if (desc.parentNode && !desc.parentNode.classList.contains('hv-raw-editor')) {
        var editor = document.createElement('div'); editor.className = 'hv-raw-editor';
        var gutter = document.createElement('pre'); gutter.className = 'hv-raw-line-numbers'; gutter.setAttribute('aria-hidden', 'true');
        desc.parentNode.insertBefore(editor, desc);
        editor.appendChild(gutter); editor.appendChild(desc);
        desc.setAttribute('spellcheck', 'false');
        var updateLines = function () {
          var count = Math.max(1, String(desc.value || '').split('\n').length);
          gutter.textContent = Array.from({ length: count }, function (_, index) { return String(index + 1); }).join('\n');
          gutter.scrollTop = desc.scrollTop;
        };
        desc.addEventListener('input', updateLines);
        desc.addEventListener('scroll', function () { gutter.scrollTop = desc.scrollTop; });
        updateLines();
      }
    }

    var footer = shell.lastElementChild;
    if (footer && footer !== nav && footer.classList.contains('pt-3')) {
      footer.classList.add('hv-editor-footer');
      var prev = document.createElement('button'); prev.type = 'button'; prev.id = 'hvEditorPrev'; prev.className = 'hv-editor-secondary'; prev.textContent = '← Quay lại'; prev.onclick = function () { setStep(state.step - 1); };
      var next = document.createElement('button'); next.type = 'button'; next.id = 'hvEditorNext'; next.className = 'hv-editor-primary'; next.textContent = 'Tiếp tục →'; next.onclick = function () { setStep(state.step + 1); };
      var save = $('assignmentSaveBtnText');
      var saveButton = save && save.closest('button');
      if (saveButton) { saveButton.id = 'hvEditorPublish'; saveButton.style.display = 'none'; saveButton.innerHTML = '<i class="fa-solid fa-paper-plane mr-1"></i><span id="assignmentSaveBtnText">Giao / Cập nhật</span>'; }
      footer.insertBefore(prev, footer.firstChild);
      footer.insertBefore(next, saveButton || null);
    }

    // Keep all legacy controls in the form; only route navigation and layout are additive.
    var titleInput = $('assignmentTitle');
    if (titleInput) titleInput.addEventListener('input', function () { renderPreview(); });
    ['assignmentTopic', 'assignmentDescription', 'assignmentClass', 'assignmentDate', 'assignmentTime'].forEach(function (id) {
      var input = $(id); if (input) input.addEventListener('input', function () { renderPreview(); });
      if (input) input.addEventListener('change', function () { renderPreview(); });
    });
    document.addEventListener('input', function (event) {
      if (event.target && event.target.matches('#assignmentTitle,#assignmentTopic,#assignmentDescription')) renderPreview();
    });
    document.addEventListener('change', function (event) {
      if (event.target && event.target.matches('#assignmentClass,#assignmentDate,#assignmentTime')) renderPreview();
    });
    nav.addEventListener('click', function (event) {
      var button = event.target.closest('[data-hv-editor-step]');
      if (button) setStep(Number(button.dataset.hvEditorStep));
    });
    matrix.addEventListener('change', function (event) {
      if (event.target && event.target.matches('[data-level]')) {
        state.sample = null;
        if (state.appliedMatrix) state.appliedMatrix = null;
        renderMatrixBank();
        renderPublishSummary();
        return;
      }
      onMatrixInput(event);
    });
    matrix.addEventListener('click', onMatrixClick);
    preview.addEventListener('change', updatePreviewQuestion);
    stage3.addEventListener('click', function (event) {
      if (event.target.closest('#hvEditorExportBundle')) exportBundle();
      if (event.target.closest('#hvEditorExportGoogleScript')) exportGoogleScriptOnly();
    });
    return true;
  }

  function onMatrixInput(event) {
    var field = event.target && event.target.getAttribute('data-bank-field');
    if (!field) return;
    var row = event.target.closest('[data-hv-bank-row]');
    if (!row) return;
    var source = state.sourceArrays || undefined;
    var record = buildBank(source).find(function (item) { return item.key === row.getAttribute('data-key'); });
    if (!record) return;
    var value = event.target.type === 'checkbox' ? !!event.target.checked : event.target.value;
    if (field === 'topic') record.topic = textOf(value) || 'Chưa phân loại';
    if (field === 'level') record.level = normalLevel(value);
    if (field === 'fixed') record.fixed = !!value;
    record.items.forEach(function (item) {
      if (field === 'topic') { item.hvMatrixTopic = record.topic; item.topic = item.topic || record.topic; }
      if (field === 'level') item.hvCognitiveLevel = record.level;
      if (field === 'fixed') item.hvFixedOrder = record.fixed;
    });
    var parsed = parsedExam();
    if (parsed && record.id) {
      parsed.questions.forEach(function (q) {
        if (String(q.id || '') === record.id) {
          if (field === 'topic') q.hvMatrixTopic = record.topic;
          if (field === 'level') q.hvCognitiveLevel = record.level;
          if (field === 'fixed') q.hvFixedOrder = record.fixed;
        }
      });
    }
    // A previously sampled set is stale after its bank metadata changes.
    state.sample = null;
    if (field !== 'fixed' && state.appliedMatrix) state.appliedMatrix = null;
    renderMatrixBank();
    renderPreview();
  }

  function onMatrixClick(event) {
    var button = event.target.closest('button');
    if (!button) return;
    if (button.hasAttribute('data-hv-bank-refresh')) { renderMatrixBank(); return; }
    if (button.hasAttribute('data-hv-matrix-generate')) {
      ensureSourceSnapshot();
      var rows = buildBank(state.sourceArrays);
      var matrix = matrixFromUI();
      var result = sampleByMatrix(rows, matrix);
      state.sample = result;
      renderMatrixBank();
      if (result.missing.length) toast('Ma trận chưa đủ ngân hàng ở một số ô. Hãy giảm chỉ tiêu hoặc bổ sung câu đúng chủ đề/mức độ.', 'warning');
      else toast('Đã rút ngẫu nhiên ' + result.total + ' câu/nhóm. Kiểm tra rồi bấm Áp dụng.', 'success');
      return;
    }
    if (button.hasAttribute('data-hv-matrix-apply')) {
      if (!state.sample || state.sample.missing.length) return;
      var applied = applySample(state.sample, matrixFromUI());
      if (applied) toast('Đã áp dụng bộ câu hỏi theo ma trận vào đề hiện tại.', 'success');
      return;
    }
    if (button.hasAttribute('data-hv-matrix-reset')) {
      if (restoreSourceSnapshot()) toast('Đã khôi phục ngân hàng trước khi rút câu.', 'success');
    }
  }

  function toast(message, type) {
    if (typeof window.showToast === 'function') window.showToast(message, type || 'info');
  }

  function buildQuestionsFromEditor() {
    var questions = [];
    readMcq().filter(function (q) { return q && textOf(q.text); }).forEach(function (q, index) {
      var indices = Array.isArray(q.correct) ? q.correct : [q.correct];
      var correct = indices.filter(function (n) { return Number.isInteger(n) && n >= 0 && n < (q.options || []).length; }).map(function (n) { return String.fromCharCode(65 + n); });
      questions.push({ id: questionId(q, 'mcq', index), type: correct.length > 1 || q.multipleCorrect ? 'MULTIPLE_CHOICE' : 'SINGLE_CHOICE', text: q.text, shared_context: q.sharedContext || '', options: (q.options || []).map(function (content, oi) { return { label: String.fromCharCode(65 + oi), content: String(content || '') }; }), correct_answers: correct, points: Number(q.points) || 1, topic: q.hvMatrixTopic || q.topic || activeTopic(), cognitive_level: normalLevel(q.hvCognitiveLevel || q.cognitiveLevel), fixed_order: !!q.hvFixedOrder });
    });
    groupTrueFalse(readTf()).forEach(function (group, index) {
      var first = group.items[0] && group.items[0].item || {};
      var id = questionId(first, 'tf', index);
      questions.push({ id: id, type: 'TRUE_FALSE', text: first.parentText || first.sharedContext || first.text || 'Nhóm Đúng/Sai', shared_context: first.sharedContext || '', subitems: group.items.map(function (entry, si) { return { label: entry.item.statementLabel || String.fromCharCode(97 + si), content: String(entry.item.text || ''), is_correct: typeof entry.item.correct === 'boolean' ? entry.item.correct : null, points: Number(entry.item.points) || 1 }; }), points: group.items.reduce(function (sum, entry) { return sum + (Number(entry.item.points) || 1); }, 0), topic: first.hvMatrixTopic || first.topic || activeTopic(), cognitive_level: normalLevel(first.hvCognitiveLevel || first.cognitiveLevel), fixed_order: group.items.some(function (entry) { return !!entry.item.hvFixedOrder; }) });
    });
    readShort().filter(function (q) { return q && textOf(q.text); }).forEach(function (q, index) {
      questions.push({ id: questionId(q, 'short', index), type: 'SHORT_ANSWER', text: q.text, shared_context: q.sharedContext || '', correct_answer: String(q.correctAnswer || q.answer || ''), points: Number(q.points) || 1, topic: q.hvMatrixTopic || q.topic || activeTopic(), cognitive_level: normalLevel(q.hvCognitiveLevel || q.cognitiveLevel), fixed_order: !!q.hvFixedOrder });
    });
    var parsed = parsedExam();
    if (parsed) {
      parsed.questions.filter(function (q) { return String(q && (q.type || q.legacyType) || '').toUpperCase() === 'ESSAY'; }).forEach(function (q, index) {
        questions.push({ id: q.id || 'essay-' + index, type: 'ESSAY', text: q.text || '', shared_context: q.shared_context || '', points: Number(q.points) || 1, topic: q.hvMatrixTopic || activeTopic(), cognitive_level: normalLevel(q.hvCognitiveLevel), fixed_order: !!q.hvFixedOrder });
      });
    }
    return questions;
  }

  function seededRandom(seed) {
    var value = (Number(seed) >>> 0) || 1;
    return function () { value = (value * 1664525 + 1013904223) >>> 0; return value / 4294967296; };
  }
  function shuffle(list, random) {
    var arr = list.slice();
    for (var i = arr.length - 1; i > 0; i--) { var j = Math.floor(random() * (i + 1)); var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp; }
    return arr;
  }
  function shuffleKeepingFixed(questions, random) {
    var movable = shuffle(questions.filter(function (q) { return !q.fixed_order; }), random), cursor = 0;
    return questions.map(function (q) { return q.fixed_order ? q : movable[cursor++]; });
  }
  function mixVariants(questions, count, seedBase) {
    var total = Math.max(1, Math.min(20, Math.floor(Number(count) || 1)));
    var variants = [];
    for (var v = 0; v < total; v++) {
      var random = seededRandom((Number(seedBase) || 32531) + v * 7919);
      var copied = JSON.parse(JSON.stringify(Array.isArray(questions) ? questions : []));
      copied = shuffleKeepingFixed(copied, random).map(function (q) {
        if (q.type === 'TRUE_FALSE') {
          q.subitems = shuffle(q.subitems || [], random).map(function (statement, index) {
            return Object.assign({}, statement, { label: String.fromCharCode(97 + index) });
          });
          return q;
        }
        if (q.type !== 'SINGLE_CHOICE' && q.type !== 'MULTIPLE_CHOICE') return q;
        var correct = new Set(q.correct_answers || []);
        var source = (q.options || []).map(function (option) { return { content: option.content, original: option.label }; });
        var fixed = [], movable = [];
        source.forEach(function (option) {
          if (/(?:tất cả|cả\s+[A-H](?:\s*và\s*[A-H])?|all of the above|none of the above)/i.test(textOf(option.content))) fixed.push(option);
          else movable.push(option);
        });
        var ordered = shuffle(movable, random).concat(fixed);
        q.correct_answers = [];
        q.options = ordered.map(function (option, index) {
          var label = String.fromCharCode(65 + index);
          if (correct.has(option.original)) q.correct_answers.push(label);
          return { label: label, content: option.content, is_correct: correct.has(option.original) };
        });
        return q;
      });
      variants.push({ code: String(101 + v), title: 'Mã đề ' + String(101 + v), questions: copied });
    }
    return variants;
  }

  function xmlEscape(value) {
    return String(value == null ? '' : value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
  }
  function qtiItemXml(question, identifier) {
    var title = xmlEscape(textOf(question.text) || 'Câu hỏi');
    var type = question.type;
    var declaration = '';
    var interaction = '';
    var responseProcessing = '';
    if (type === 'SINGLE_CHOICE' || type === 'MULTIPLE_CHOICE') {
      var multiple = type === 'MULTIPLE_CHOICE';
      var correctAnswers = (question.correct_answers || []).filter(Boolean);
      var values = correctAnswers.map(function (answer) { return '<value>' + xmlEscape(answer) + '</value>'; }).join('');
      declaration = '<responseDeclaration identifier="RESPONSE" cardinality="' + (multiple ? 'multiple' : 'single') + '" baseType="identifier">' + (values ? '<correctResponse>' + values + '</correctResponse>' : '') + '</responseDeclaration>';
      interaction = '<choiceInteraction responseIdentifier="RESPONSE" shuffle="false" maxChoices="' + (multiple ? Math.max(1, correctAnswers.length || 8) : '1') + '">' +
        (question.options || []).map(function (option) { return '<simpleChoice identifier="' + xmlEscape(option.label) + '">' + xmlEscape(option.content) + '</simpleChoice>'; }).join('') + '</choiceInteraction>';
      if (correctAnswers.length) responseProcessing = '<responseProcessing><responseCondition><responseIf><match><variable identifier="RESPONSE"/><correct identifier="RESPONSE"/></match><setOutcomeValue identifier="SCORE"><baseValue baseType="float">' + (Number(question.points) || 1) + '</baseValue></setOutcomeValue></responseIf></responseCondition></responseProcessing>';
    } else if (type === 'TRUE_FALSE') {
      var statements = (question.subitems || []).map(function (statement, index) {
        var responseId = 'R' + (index + 1);
        var correct = typeof statement.is_correct === 'boolean' ? (statement.is_correct ? 'TRUE' : 'FALSE') : '';
        return (correct ? '<responseDeclaration identifier="' + responseId + '" cardinality="single" baseType="identifier"><correctResponse><value>' + correct + '</value></correctResponse></responseDeclaration>' : '<responseDeclaration identifier="' + responseId + '" cardinality="single" baseType="identifier"/>') +
          '<p><b>' + xmlEscape(statement.label || String.fromCharCode(97 + index)) + ')</b> ' + xmlEscape(statement.content) + '</p>' +
          '<choiceInteraction responseIdentifier="' + responseId + '" shuffle="false" maxChoices="1"><simpleChoice identifier="TRUE">Đúng</simpleChoice><simpleChoice identifier="FALSE">Sai</simpleChoice></choiceInteraction>';
      }).join('');
      declaration = '';
      interaction = '<div>' + statements + '</div>';
    } else if (type === 'SHORT_ANSWER') {
      var accepted = String(question.correct_answer || '').split('|').map(function (x) { return x.trim(); }).filter(Boolean);
      declaration = '<responseDeclaration identifier="RESPONSE" cardinality="single" baseType="string">' + (accepted.length === 1 ? '<correctResponse><value>' + xmlEscape(accepted[0]) + '</value></correctResponse>' : '') + '</responseDeclaration>';
      interaction = '<textEntryInteraction responseIdentifier="RESPONSE" expectedLength="4"/>';
      if (accepted.length) {
        var acceptedCondition = accepted.map(function (value) { return '<match><variable identifier="RESPONSE"/><baseValue baseType="string">' + xmlEscape(value) + '</baseValue></match>'; }).join('');
        responseProcessing = '<responseProcessing><responseCondition><responseIf>' + (accepted.length > 1 ? '<or>' + acceptedCondition + '</or>' : acceptedCondition) + '<setOutcomeValue identifier="SCORE"><baseValue baseType="float">' + (Number(question.points) || 1) + '</baseValue></setOutcomeValue></responseIf></responseCondition></responseProcessing>';
      }
    } else {
      declaration = '<responseDeclaration identifier="RESPONSE" cardinality="single" baseType="string"/>';
      interaction = '<extendedTextInteraction responseIdentifier="RESPONSE" expectedLines="5"/>';
    }
    var maxScore = Math.max(0, Number(question.points) || 1);
    var score = '<outcomeDeclaration identifier="SCORE" cardinality="single" baseType="float"><defaultValue><value>0</value></defaultValue><normalMaximum><value>' + maxScore + '</value></normalMaximum></outcomeDeclaration>';
    var shared = String(question.shared_context || '').trim();
    var body = '<itemBody><p>' + title + '</p>' + (shared ? '<p>' + xmlEscape(shared).replace(/\n/g, '<br/>') + '</p>' : '') + interaction + '</itemBody>';
    return '<?xml version="1.0" encoding="UTF-8"?><assessmentItem xmlns="http://www.imsglobal.org/xsd/imsqti_v2p1" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://www.imsglobal.org/xsd/imsqti_v2p1 http://www.imsglobal.org/xsd/imsqti_v2p1.xsd" identifier="' + xmlEscape(identifier) + '" title="' + title + '" adaptive="false" timeDependent="false">' + score + declaration + body + responseProcessing + '</assessmentItem>';
  }
  function buildQtiPackage(variant) {
    var entries = [], resources = [], refs = [];
    var questions = variant.questions || [];
    questions.forEach(function (q, index) {
      var pieces = q.type === 'TRUE_FALSE' ? (q.subitems || []).map(function (statement, si) {
        return { type: 'TRUE_FALSE_SINGLE', text: (q.text || '') + ' · ' + (statement.label || String.fromCharCode(97 + si)) + ') ' + statement.content, shared_context: q.shared_context || '', correct_answers: typeof statement.is_correct === 'boolean' ? [statement.is_correct ? 'TRUE' : 'FALSE'] : [], points: Number(statement.points) || ((Number(q.points) || 1) / Math.max(1, (q.subitems || []).length)), options: [] };
      }) : [q];
      pieces.forEach(function (piece, subIndex) {
        if (piece.type === 'TRUE_FALSE_SINGLE') { piece.type = 'SINGLE_CHOICE'; piece.options = [{ label: 'TRUE', content: 'Đúng' }, { label: 'FALSE', content: 'Sai' }]; }
        var id = 'ITEM_' + String(index + 1).padStart(3, '0') + (pieces.length > 1 ? '_' + (subIndex + 1) : '');
        var path = 'items/' + id + '.xml';
        entries.push({ name: path, data: qtiItemXml(piece, id) });
        refs.push('<assessmentItemRef identifier="REF_' + id + '" href="' + path + '"/>');
        resources.push('<resource identifier="RES_' + id + '" type="imsqti_item_xmlv2p1" href="' + path + '"><file href="' + path + '"/></resource>');
      });
    });
    // Include a single test that references every item; item-level answer processing stays with QTI.
    var test = '<?xml version="1.0" encoding="UTF-8"?><assessmentTest xmlns="http://www.imsglobal.org/xsd/imsqti_v2p1" identifier="TEST_' + xmlEscape(variant.code) + '" title="' + xmlEscape(variant.title) + '"><testPart identifier="PART1" navigationMode="linear" submissionMode="individual"><assessmentSection identifier="SECTION1" title="' + xmlEscape(variant.title) + '" visible="true">' + refs.join('') + '</assessmentSection></testPart></assessmentTest>';
    entries.push({ name: 'test.xml', data: test });
    resources.unshift('<resource identifier="RES_TEST" type="imsqti_test_xmlv2p1" href="test.xml"><file href="test.xml"/></resource>');
    var manifest = '<?xml version="1.0" encoding="UTF-8"?><manifest xmlns="http://www.imsglobal.org/xsd/imscp_v1p1" xmlns:imsqti="http://www.imsglobal.org/xsd/imsqti_v2p1" identifier="MANIFEST_' + xmlEscape(variant.code) + '"><organizations/><resources>' + resources.join('') + '</resources></manifest>';
    entries.push({ name: 'imsmanifest.xml', data: manifest });
    return createZip(entries);
  }

  function docxParagraph(text, style) {
    var lines = String(text == null ? '' : text).split('\n');
    var runs = lines.map(function (line, index) {
      return (index ? '<w:r><w:br/></w:r>' : '') + '<w:r><w:t xml:space="preserve">' + xmlEscape(line) + '</w:t></w:r>';
    }).join('');
    return '<w:p>' + (style ? '<w:pPr><w:pStyle w:val="' + style + '"/></w:pPr>' : '') + runs + '</w:p>';
  }
  function buildDocx(variant) {
    var body = [];
    body.push(docxParagraph(textOf(variant.title) + ' — MÃ ĐỀ ' + variant.code, 'Title'));
    body.push(docxParagraph('Họ và tên: ........................................................................    Lớp: ....................'));
    body.push(docxParagraph('Thời gian làm bài: ........ phút. Không sử dụng tài liệu.'));
    variant.questions.forEach(function (q, index) {
      body.push(docxParagraph('Câu ' + (index + 1) + '. ' + String(q.shared_context || '') + (q.shared_context ? '\n' : '') + String(q.text || '')));
      if (q.type === 'SINGLE_CHOICE' || q.type === 'MULTIPLE_CHOICE') {
        (q.options || []).forEach(function (option) { body.push(docxParagraph(option.label + '. ' + option.content)); });
      } else if (q.type === 'TRUE_FALSE') {
        (q.subitems || []).forEach(function (st) { body.push(docxParagraph((st.label || '') + ') ' + st.content + '     □ Đúng     □ Sai')); });
      } else if (q.type === 'SHORT_ANSWER') {
        body.push(docxParagraph('Trả lời:   □  □  □  □'));
      } else {
        body.push(docxParagraph('........................................................................................................................'));
        body.push(docxParagraph('........................................................................................................................'));
      }
      body.push(docxParagraph(''));
    });
    body.push(docxParagraph('HẾT'));
    var documentXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' + body.join('') + '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1701" w:header="708" w:footer="708" w:gutter="0"/></w:sectPr></w:body></w:document>';
    var styles = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman"/><w:sz w:val="24"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Title"><w:name w:val="Title"/><w:pPr><w:jc w:val="center"/><w:spacing w:after="240"/></w:pPr><w:rPr><w:b/><w:sz w:val="30"/></w:rPr></w:style></w:styles>';
    return createZip([
      { name: '[Content_Types].xml', data: '<?xml version="1.0" encoding="UTF-8"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>' },
      { name: '_rels/.rels', data: '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>' },
      { name: 'word/document.xml', data: documentXml },
      { name: 'word/styles.xml', data: styles },
      { name: 'word/_rels/document.xml.rels', data: '<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' }
    ]);
  }

  function buildGoogleAppsScript(variants) {
    var payload = JSON.stringify(variants.map(function (variant) { return { code: variant.code, title: variant.title, questions: variant.questions }; })).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');
    return [
      '/** PHYSICS HUB — Google Forms quiz generator. Run createPhysicsHubForms() in Google Apps Script. */',
      'function createPhysicsHubForms() {',
      '  var variants = JSON.parse(' + JSON.stringify(payload) + ');',
      '  var links = [];',
      '  variants.forEach(function(v) {',
      '    var form = FormApp.create(v.title + " — Mã đề " + v.code);',
      '    form.setIsQuiz(true);',
      '    form.setDescription("Đề được xuất từ PHYSICS HUB. Mã đề: " + v.code);',
      '    v.questions.forEach(function(q, index) {',
      '      var title = "Câu " + (index + 1) + ". " + (q.shared_context ? q.shared_context + "\\n" : "") + (q.text || "");',
      '      if (q.type === "SINGLE_CHOICE" || q.type === "MULTIPLE_CHOICE") {',
      '        var multi = q.type === "MULTIPLE_CHOICE";',
      '        var item = multi ? form.addCheckboxItem() : form.addMultipleChoiceItem();',
      '        item.setTitle(title).setRequired(true);',
      '        item.setChoices((q.options || []).map(function(o) { return item.createChoice(o.content, (q.correct_answers || []).indexOf(o.label) >= 0); }));',
      '        item.setPoints(Number(q.points) || 1);',
      '      } else if (q.type === "TRUE_FALSE") {',
      '        (q.subitems || []).forEach(function(st) {',
      '          var item = form.addMultipleChoiceItem();',
      '          item.setTitle(title + "\\n" + st.label + ") " + st.content).setRequired(true);',
      '          item.setChoices([item.createChoice("Đúng", st.is_correct === true), item.createChoice("Sai", st.is_correct === false)]);',
      '          item.setPoints(Number(st.points) || ((Number(q.points) || 1) / Math.max(1, (q.subitems || []).length)));',
      '        });',
      '      } else if (q.type === "SHORT_ANSWER") {',
      '        form.addTextItem().setTitle(title).setRequired(true).setHelpText("Câu trả lời ngắn — giáo viên kiểm tra đáp án sau khi nhận bài.");',
      '      } else {',
      '        form.addParagraphTextItem().setTitle(title).setRequired(true);',
      '      }',
      '    });',
      '    links.push({ code: v.code, editUrl: form.getEditUrl(), publishedUrl: form.getPublishedUrl() });',
      '  });',
      '  Logger.log(JSON.stringify(links, null, 2));',
      '  return links;',
      '}'
    ].join('\n');
  }

  function utf8(value) { return new TextEncoder().encode(String(value == null ? '' : value)); }
  function crc32(data) {
    var crc = -1;
    for (var i = 0; i < data.length; i++) {
      crc ^= data[i];
      for (var j = 0; j < 8; j++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
    return (crc ^ -1) >>> 0;
  }
  function u16(value) { return [value & 255, (value >>> 8) & 255]; }
  function u32(value) { return [value & 255, (value >>> 8) & 255, (value >>> 16) & 255, (value >>> 24) & 255]; }
  function concatBytes(chunks) {
    var length = chunks.reduce(function (sum, chunk) { return sum + chunk.length; }, 0);
    var output = new Uint8Array(length), offset = 0;
    chunks.forEach(function (chunk) { output.set(chunk, offset); offset += chunk.length; });
    return output;
  }
  function createZip(entries) {
    var local = [], central = [], offset = 0;
    (entries || []).forEach(function (entry) {
      var name = utf8(entry.name), data = entry.data instanceof Uint8Array ? entry.data : (typeof entry.data === 'string' ? utf8(entry.data) : new Uint8Array(entry.data || []));
      var crc = crc32(data), flags = 0x0800, method = 0, time = 0, date = 0x582e;
      var localHeader = new Uint8Array([].concat(u32(0x04034b50), u16(20), u16(flags), u16(method), u16(time), u16(date), u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0)));
      local.push(localHeader, name, data);
      var centralHeader = new Uint8Array([].concat(u32(0x02014b50), u16(0x0314), u16(20), u16(flags), u16(method), u16(time), u16(date), u32(crc), u32(data.length), u32(data.length), u16(name.length), u16(0), u16(0), u16(0), u16(0), u32(0), u32(offset)));
      central.push(centralHeader, name);
      offset += localHeader.length + name.length + data.length;
    });
    var centralSize = central.reduce(function (sum, part) { return sum + part.length; }, 0);
    var end = new Uint8Array([].concat(u32(0x06054b50), u16(0), u16(0), u16(entries.length), u16(entries.length), u32(centralSize), u32(offset), u16(0)));
    return concatBytes(local.concat(central, [end]));
  }

  function answerKeyText(variants) {
    return variants.map(function (variant) {
      var lines = ['MÃ ĐỀ ' + variant.code + ' — ' + variant.title];
      variant.questions.forEach(function (q, index) {
        if (q.type === 'SINGLE_CHOICE' || q.type === 'MULTIPLE_CHOICE') lines.push('Câu ' + (index + 1) + ': ' + (q.correct_answers || []).join(', '));
        else if (q.type === 'TRUE_FALSE') lines.push('Câu ' + (index + 1) + ': ' + (q.subitems || []).map(function (st) { return st.label + '=' + (st.is_correct === true ? 'Đ' : st.is_correct === false ? 'S' : '?'); }).join(' · '));
        else if (q.type === 'SHORT_ANSWER') lines.push('Câu ' + (index + 1) + ': ' + (q.correct_answer || '(chấm thủ công)'));
        else lines.push('Câu ' + (index + 1) + ': (chấm thủ công)');
      });
      return lines.join('\n');
    }).join('\n\n----------------------------------------\n\n');
  }
  function createExportEntries(variants) {
    var entries = [];
    variants.forEach(function (variant) {
      entries.push({ name: 'DOCX/PHYSICS_HUB_' + variant.code + '.docx', data: buildDocx(variant) });
      entries.push({ name: 'QTI/PHYSICS_HUB_QTI_' + variant.code + '.zip', data: buildQtiPackage(variant) });
    });
    entries.push({ name: 'GOOGLE_FORMS/PHYSICS_HUB_CREATE_FORMS.gs', data: buildGoogleAppsScript(variants) });
    entries.push({ name: 'TEACHER_ONLY/ANSWER_KEYS.txt', data: answerKeyText(variants) });
    entries.push({ name: 'README_EXPORT.txt', data: 'PHYSICS HUB — BỘ ĐỀ NHIỀU MÃ\n\nDOCX/: đề thi cho học sinh, không kèm đáp án.\nQTI/: mỗi mã là một gói QTI 2.1 riêng, chứa imsmanifest.xml và assessment items.\nGOOGLE_FORMS/: Apps Script. Mở script.google.com, tạo dự án, dán tệp .gs và chạy createPhysicsHubForms() để tạo các Google Forms trong tài khoản Google đang đăng nhập.\nTEACHER_ONLY/: đáp án giáo viên — không gửi thư mục này cho học sinh.\n\nCâu tự luận và trả lời ngắn được tạo dưới dạng trả lời văn bản để giáo viên chấm; lựa chọn trắc nghiệm được cấu hình quiz key. Hãy mở thử từng mã đề trước khi phát hành.' });
    return entries;
  }
  function downloadBytes(bytes, filename, mime) {
    var blob = new Blob([bytes], { type: mime || 'application/octet-stream' });
    var url = URL.createObjectURL(blob), link = document.createElement('a');
    link.href = url; link.download = filename; link.style.display = 'none';
    document.body.appendChild(link); link.click(); link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 30000);
  }
  function setExportStatus(message, isError) {
    var node = $('hvEditorExportStatus');
    if (node) { node.textContent = message; node.classList.toggle('is-error', !!isError); }
  }
  function createVariants() {
    var questions = buildQuestionsFromEditor();
    if (!questions.length) throw new Error('Chưa có câu hỏi có cấu trúc để xuất mã đề.');
    var count = Number($('hvEditorVariantCount') && $('hvEditorVariantCount').value) || 2;
    return mixVariants(questions, count, Date.now() >>> 0);
  }
  function exportBundle() {
    try {
      var variants = createVariants();
      var entries = createExportEntries(variants);
      var zip = createZip(entries);
      downloadBytes(zip, 'PHYSICS_HUB_MULTI_CODE_' + new Date().toISOString().slice(0, 10) + '.zip', 'application/zip');
      setExportStatus('Đã tạo ' + variants.length + ' mã đề: ' + variants.length + ' DOCX, ' + variants.length + ' gói QTI 2.1 và 1 Apps Script Google Forms.', false);
      toast('Đã xuất bộ đề nhiều mã thành công.', 'success');
    } catch (error) {
      setExportStatus('Không thể xuất: ' + String(error && error.message || error), true);
      toast('Xuất bộ đề thất bại: ' + String(error && error.message || error), 'error');
    }
  }
  function exportGoogleScriptOnly() {
    try {
      var variants = createVariants();
      downloadBytes(utf8(buildGoogleAppsScript(variants)), 'PHYSICS_HUB_GOOGLE_FORMS_' + variants.length + '_CODES.gs', 'text/plain;charset=utf-8');
      setExportStatus('Đã xuất Apps Script tạo ' + variants.length + ' Google Forms.', false);
      toast('Đã xuất kịch bản tạo Google Forms.', 'success');
    } catch (error) {
      setExportStatus('Không thể xuất Google Forms: ' + String(error && error.message || error), true);
      toast('Xuất Google Forms thất bại: ' + String(error && error.message || error), 'error');
    }
  }

  // Persist only matrix criteria and selected IDs in the assignment configuration; never persist an unused question bank in the student-visible payload.
  var oldReadConfig = window.hvExamWorkflowReadForm;
  if (typeof oldReadConfig === 'function') {
    window.hvExamWorkflowReadForm = function () {
      var config = oldReadConfig.apply(this, arguments) || {};
      if (state.appliedMatrix) config.question_matrix = JSON.parse(JSON.stringify(state.appliedMatrix));
      return config;
    };
  }

  // Complete the short-answer builder without changing the legacy parser/splitter.
  var oldApplyParsed = window.hvApplyParsedQuestions;
  if (typeof oldApplyParsed === 'function') {
    window.hvApplyParsedQuestions = function () {
      var result = oldApplyParsed.apply(this, arguments);
      renderShortAnswerBuilder();
      if (state.active) { renderMatrixBank(); renderPreview(); }
      return result;
    };
  }
  var oldTypeChange = window.onAssignTypeChange;
  if (typeof oldTypeChange === 'function') {
    window.onAssignTypeChange = function () {
      var result = oldTypeChange.apply(this, arguments);
      var type = String($('assignmentType') && $('assignmentType').value || '').toLowerCase();
      var visible = /trả lời ngắn|hỗn hợp/.test(type);
      var builder = $('shortAnswerBuilder'); if (builder) builder.classList.toggle('hidden', !visible);
      return result;
    };
  }
  var oldOpenAdd = window.openAddAssignmentModal;
  if (typeof oldOpenAdd === 'function') {
    window.openAddAssignmentModal = function () {
      var result = oldOpenAdd.apply(this, arguments);
      writeShort([]);
      renderShortAnswerBuilder();
      state.sourceArrays = null; state.sourceParsedQuestions = null; state.sample = null; state.appliedMatrix = null;
      if (ensureEditorLayout()) {
        state.active = true; document.body.classList.add('hv-assignment-editor-open');
        setStep(1); renderMatrixBank(); renderPreview();
        window.hvInstallAssignmentPointsTools && window.hvInstallAssignmentPointsTools();
        window.hvOfferAssignmentDraftRestore && window.hvOfferAssignmentDraftRestore('new');
      }
      return result;
    };
  }
  var oldOpenEdit = window.openEditAssignmentModal;
  if (typeof oldOpenEdit === 'function') {
    window.openEditAssignmentModal = function (id) {
      var result = oldOpenEdit.apply(this, arguments);
      var assignments = [];
      try { if (typeof assignmentsData !== 'undefined' && Array.isArray(assignmentsData)) assignments = assignmentsData; } catch (_) {}
      if (!assignments.length && Array.isArray(window.assignmentsData)) assignments = window.assignmentsData;
      var assignment = assignments.find(function (row) { return String(row.id) === String(id); });
      writeShort((assignment && Array.isArray(assignment.shortAnswers) ? assignment.shortAnswers : []).map(function (q) { return Object.assign({}, q); }));
      renderShortAnswerBuilder();
      state.sourceArrays = null; state.sourceParsedQuestions = null; state.sample = null;
      var savedConfig = assignment && (assignment.examConfig || assignment.exam_config) || {};
      state.appliedMatrix = savedConfig.question_matrix || savedConfig.questionMatrix || null;
      if (ensureEditorLayout()) {
        state.active = true; document.body.classList.add('hv-assignment-editor-open');
        setStep(1); renderMatrixBank(); renderPreview();
        window.hvInstallAssignmentPointsTools && window.hvInstallAssignmentPointsTools();
        window.hvOfferAssignmentDraftRestore && window.hvOfferAssignmentDraftRestore(id);
      }
      return result;
    };
  }
  var oldClose = window.closeAssignmentModal;
  if (typeof oldClose === 'function') {
    window.closeAssignmentModal = function () {
      state.active = false;
      document.body.classList.remove('hv-assignment-editor-open');
      return oldClose.apply(this, arguments);
    };
  }

  // Refresh preview after the legacy parser and builder controls change data.
  document.addEventListener('click', function (event) {
    if (!state.active) return;
    if (event.target.closest('#analyzeAssignmentBtn,[onclick*="addMCQ"],[onclick*="addTF"],[onclick*="addShortAnswer"]')) {
      setTimeout(function () { renderShortAnswerBuilder(); renderMatrixBank(); renderPreview(); }, 0);
    }
  });
  document.addEventListener('input', function (event) {
    if (!state.active) return;
    if (event.target.closest('#mcqList,#tfList,#shortAnswerList')) setTimeout(renderPreview, 0);
    var shortCard = event.target.closest('[data-short-index]');
    if (shortCard) {
      var index = Number(shortCard.dataset.shortIndex), q = readShort()[index];
      if (!q) return;
      var field = event.target.getAttribute('data-short-field');
      if (field === 'text') q.text = event.target.value;
      if (field === 'answer') q.correctAnswer = event.target.value;
      if (field === 'points') q.points = Number(event.target.value) || 1;
      renderPreview();
    }
  });
  document.addEventListener('change', function (event) {
    var shortCard = event.target.closest('[data-short-index]');
    if (shortCard && event.target.hasAttribute('data-short-remove')) {
      if (typeof window.hvRemoveExamBuilder === 'function') { window.hvRemoveExamBuilder('short', Number(shortCard.dataset.shortIndex)); } else { var next = readShort().slice(); next.splice(Number(shortCard.dataset.shortIndex), 1); writeShort(next); renderShortAnswerBuilder(); renderMatrixBank(); renderPreview(); }
    }
    if (state.active && event.target.closest('#mcqList,#tfList')) setTimeout(function () { renderMatrixBank(); renderPreview(); }, 0);
  });

  window.hvExamEditorRefresh = function () {
    renderShortAnswerBuilder();
    renderMatrixBank();
    renderPreview();
    renderPublishSummary();
    return true;
  };

  window.HVExamEditorCore = {
    levels: LEVELS.slice(),
    groupTrueFalse: groupTrueFalse,
    sampleByMatrix: sampleByMatrix,
    mixVariants: mixVariants,
    buildQuestionsFromEditor: buildQuestionsFromEditor,
    buildQtiPackage: buildQtiPackage,
    buildDocx: buildDocx,
    buildGoogleAppsScript: buildGoogleAppsScript,
    createExportEntries: createExportEntries,
    createZip: createZip,
    crc32: crc32,
    xmlEscape: xmlEscape
  };
})(window, document);
