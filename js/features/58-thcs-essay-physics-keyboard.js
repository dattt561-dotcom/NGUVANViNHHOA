/* PHYSICS HUB 6.2.5.44 — THPT/THCS dual-level runner, Physics keyboard and essay workflow.
 * Additive compatibility layer. The teacher parser/splitter (page 12) and existing
 * Exam Runner/grading RPC signatures are intentionally left untouched.
 */
(function (window, document) {
  'use strict';
  if (!window || !document || window.__HV_PHYSICS_ESSAY_62543) return;
  window.__HV_PHYSICS_ESSAY_62543 = true;

  var APP_VERSION = '6.2.5.44';
  var $ = function (id) { return document.getElementById(id); };
  var editor = { level: 'THPT', manual: false, gradeSelect: null, essays: [], overrides: Object.create(null), points: Object.create(null), openedId: null };
  var imageState = Object.create(null), imageDbPromise = null, activeGrading = null, viewerState = { rotation: 0, zoom: 1, url: '' };

  function esc(value) {
    if (typeof window.escapeHtml === 'function') return window.escapeHtml(String(value == null ? '' : value));
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function actor() {
    try { if (typeof currentUser !== 'undefined' && currentUser) return currentUser; } catch (_) {}
    return window.currentUser || {};
  }
  function dbRef() {
    try { if (typeof SupabaseDB !== 'undefined' && SupabaseDB) return SupabaseDB; } catch (_) {}
    return window.SupabaseDB || null;
  }
  function assignmentsRef() {
    try { if (typeof assignmentsData !== 'undefined' && Array.isArray(assignmentsData)) return assignmentsData; } catch (_) {}
    return Array.isArray(window.assignmentsData) ? window.assignmentsData : [];
  }
  function submissionsRef() {
    try { if (typeof submissionsData !== 'undefined' && Array.isArray(submissionsData)) return submissionsData; } catch (_) {}
    return Array.isArray(window.submissionsData) ? window.submissionsData : [];
  }
  function setActorIdentity(studentId, classId) {
    var a = actor();
    if (studentId) { a.studentId = studentId; a.student_id = studentId; }
    if (classId) { a.classId = classId; a.class_id = classId; }
    window.currentUser = a;
    try { if (typeof currentUser !== 'undefined') currentUser = a; } catch (_) {}
    if (classId) {
      window.currentClassIdForUser = classId;
      try { if (typeof currentClassIdForUser !== 'undefined') currentClassIdForUser = classId; } catch (_) {}
    }
    return a;
  }
  function currentClassId() {
    var a = actor();
    try { if (typeof currentClassIdForUser !== 'undefined' && currentClassIdForUser) return String(currentClassIdForUser); } catch (_) {}
    return String(a.classId || a.class_id || window.currentClassIdForUser || '');
  }
  function activeAssignmentId() {
    return String(window.hvQuizCurrentAssignmentId || window.currentAssignmentContext || '');
  }
  function activeAssignment() {
    var id = activeAssignmentId();
    return assignmentsRef().find(function (a) { return String(a.id) === id; }) || null;
  }
  function normText(value) {
    return String(value || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();
  }
  function inferGradeLevel() {
    var classSelect = $('assignmentClass');
    var classText = classSelect && classSelect.selectedOptions && classSelect.selectedOptions[0]
      ? classSelect.selectedOptions[0].textContent + ' ' + classSelect.value : (classSelect && classSelect.value || '');
    var title = $('assignmentTitle') && $('assignmentTitle').value || '';
    var topic = $('assignmentTopic') && $('assignmentTopic').value || '';
    var description = $('assignmentDescription') && $('assignmentDescription').value || '';
    var raw = '';
    try { if (typeof hvAssignmentSourceRaw !== 'undefined') raw = String(hvAssignmentSourceRaw || ''); } catch (_) {}
    var all = normText([classText, title, topic, description, raw].join(' '));
    var cls = normText(classText);
    var clsLow = /(?:^|\b)(?:lop\s*)?(?:6|7|8|9)\s*[a-z]?\d*(?:\b|$)/i.test(cls);
    var clsHigh = /(?:^|\b)(?:lop\s*)?(?:10|11|12)\s*[a-z]?\d*(?:\b|$)/i.test(cls);
    var textLow = /(?:^|\b)lop\s*(?:6|7|8|9)\s*[a-z]?\d*(?:\b|$)/i.test(all);
    var textHigh = /(?:^|\b)lop\s*(?:10|11|12)\s*[a-z]?\d*(?:\b|$)/i.test(all);
    if (clsLow) return 'THCS';
    if (clsHigh) return 'THPT';
    if (textLow) return 'THCS';
    if (textHigh) return 'THPT';
    // An explicit "TỰ LUẬN" assessment title is the requested THCS default.
    if (/tu luan/.test(normText(title))) return 'THCS';
    if (/\bthcs\b|khtn|khoa hoc tu nhien/.test(all)) return 'THCS';
    if (/\bthpt\b/.test(all)) return 'THPT';
    if (/tra loi ngan|bang dap an.{0,90}(?:\d|so)|dap an.{0,40}(?:\d+[.,]?\d*)/.test(all)) return 'THPT';
    if (/tu luan/.test(all) && !/thpt|lop\s*(?:10|11|12)/.test(all)) return 'THCS';
    return 'THPT';
  }
  function setGradeLevel(level, manual) {
    editor.level = level === 'THCS' ? 'THCS' : 'THPT';
    if (manual !== false) editor.manual = true;
    window.hvPhysicsGradeLevel = editor.level;
    window.hvPhysicsGradeLevelSource = editor.manual ? 'manual' : 'auto';
    updateGradeToggle();
    renderEssayEditor();
    renderAllQuestionControls();
    return editor.level;
  }
  function updateGradeToggle() {
    var node = $('hvPhysicsGradeLevelToggle');
    if (!node) return;
    node.setAttribute('data-grade-level', editor.level);
    node.innerHTML = '<span class="hv-grade-level-label">Cấp học</span>' +
      '<button type="button" data-hv-grade="THPT" aria-pressed="' + (editor.level === 'THPT') + '">THPT · 4 ô</button>' +
      '<button type="button" data-hv-grade="THCS" aria-pressed="' + (editor.level === 'THCS') + '">THCS · Tự luận</button>' +
      '<small>' + (editor.manual ? 'Giáo viên đã chọn' : 'Tự nhận diện') + '</small>';
  }

  var originalBuildQuestions = window.hvExamBuildAssignmentQuestions || (typeof hvExamBuildAssignmentQuestions === 'function' ? hvExamBuildAssignmentQuestions : null);
  function stableQuestionId(q, index) {
    return String(q && (q.id || q.parserCardKey || q.questionId) || ('q-' + index));
  }
  function questionKind(type) {
    var t = String(type || '').toUpperCase();
    if (['SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'MCQ'].includes(t)) return 'mcq';
    if (['TRUE_FALSE', 'TF', 'TRUEFALSE'].includes(t)) return 'tf';
    if (['SHORT_ANSWER', 'FILL', 'NUMERIC_ANSWER'].includes(t)) return 'short';
    return 'essay';
  }
  function rawQuestionType(q) { return String(q && (q.type || q.legacyType || q.kind) || '').toUpperCase(); }
  function sectionRank(q) {
    if (!q || typeof q !== 'object') return null;
    var raw = q.section_index != null ? q.section_index : q.sectionIndex != null ? q.sectionIndex : q.part_index != null ? q.part_index : q.partIndex != null ? q.partIndex : q.sectionNumber != null ? q.sectionNumber : q.section != null ? q.section : q.part != null ? q.part : null;
    if (raw == null || raw === '') return null;
    if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
    var text = normText(raw);
    var match = text.match(/(?:phan|part|section)?\s*(\d{1,2})/i);
    if (match) return Number(match[1]);
    var roman = text.match(/\b(?:phan|part|section)\s*(i{1,3}|iv|v|vi{0,3}|ix|x)\b/i) || text.match(/^(i{1,3}|iv|v|vi{0,3}|ix|x)$/i);
    if (roman) {
      var value = String(roman[1]).toUpperCase(), total = 0, prev = 0, values = { I:1, V:5, X:10 };
      for (var i = value.length - 1; i >= 0; i--) { var n = values[value[i]] || 0; total += n < prev ? -n : n; prev = Math.max(prev, n); }
      return total;
    }
    return null;
  }
  function isFinalSectionQuestion(question, index, questions) {
    questions = Array.isArray(questions) ? questions : [];
    if (!questions.length) return true;
    var ranks = questions.map(sectionRank), explicit = ranks.some(function (r) { return r != null; });
    if (explicit) {
      if (String(question && question.id || '').indexOf('manual-essay-') === 0) return true;
      var max = Math.max.apply(Math, ranks.filter(function (r) { return r != null; }));
      return ranks[index] === max;
    }
    // Legacy parser rows without section metadata are ordered by source position.
    // Treat only the suffix after the last MCQ/TF row as the final response section.
    var lastObjective = -1;
    questions.forEach(function (q, i) {
      var type = rawQuestionType(q);
      if (['SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'MCQ', 'TRUE_FALSE', 'TF', 'TRUEFALSE'].includes(type)) lastObjective = i;
    });
    return index > lastObjective;
  }
  function defaultTypeForQuestion(q, index, questions) {
    var t = rawQuestionType(q);
    if (!isFinalSectionQuestion(q, index, questions)) return t;
    if (editor.level === 'THCS' && ['SHORT_ANSWER', 'FILL', 'NUMERIC_ANSWER'].includes(t)) return 'ESSAY';
    if (editor.level === 'THPT' && ['ESSAY', 'ESSAY_QUESTION', 'LONG_ANSWER', 'TU_LUAN', 'TU_LUAN_KHTN', 'TU_LUAN_VAT_LI'].includes(t)) return 'SHORT_ANSWER';
    return t;
  }
  function defaultTypeForGrade(type) {
    // Kept as a narrow type-only helper for old callers; full editor flows use
    // defaultTypeForQuestion so earlier sections are not converted accidentally.
    var t = String(type || '').toUpperCase();
    if (editor.level === 'THCS' && ['SHORT_ANSWER', 'FILL', 'NUMERIC_ANSWER'].includes(t)) return 'ESSAY';
    if (editor.level === 'THPT' && ['ESSAY', 'ESSAY_QUESTION', 'LONG_ANSWER', 'TU_LUAN', 'TU_LUAN_KHTN', 'TU_LUAN_VAT_LI'].includes(t)) return 'SHORT_ANSWER';
    return t;
  }
  function normalizeTargetType(q, type) {
    var next = Object.assign({}, q || {}), t = String(type || 'ESSAY').toUpperCase();
    next.type = t;
    if (['SINGLE_CHOICE', 'MULTIPLE_CHOICE'].includes(t)) {
      if (!Array.isArray(next.options) || !next.options.length) next.options = ['', '', '', ''].map(function (content, i) { return { label: String.fromCharCode(65 + i), content: content }; });
      next.options = next.options.map(function (o, i) { return typeof o === 'string' ? { label: String.fromCharCode(65 + i), content: o } : Object.assign({ label: String.fromCharCode(65 + i), content: '' }, o || {}); });
      if (!Array.isArray(next.correct_answers)) next.correct_answers = [];
    } else if (t === 'TRUE_FALSE') {
      if (!Array.isArray(next.subitems) || !next.subitems.length) next.subitems = ['a', 'b', 'c', 'd'].map(function (label) { return { label: label, content: '', is_correct: null, points: 0.25 }; });
    } else if (t === 'SHORT_ANSWER') {
      next.correct_answer = String(next.correct_answer || next.answer || '');
    } else if (t === 'ESSAY') {
      // The old short-answer key is retained only in the teacher-side AST, but is not exposed by the student view.
      next.response_mode = 'LONG_FORM';
    }
    var pointValue = Number(editor.points[next.id] != null ? editor.points[next.id] : next.points);
    next.points = Number.isFinite(pointValue) && pointValue > 0 ? Math.min(10, Math.round(pointValue * 100) / 100) : 1;
    return next;
  }
  function buildQuestionsForSave() {
    var base = originalBuildQuestions ? originalBuildQuestions.call(window) : [];
    base = Array.isArray(base) ? base.map(function (q) { return Object.assign({}, q); }) : [];
    editor.essays.filter(function (q) { return String(q.text || '').trim(); }).forEach(function (q) {
      if (!base.some(function (x) { return String(x.id || x.parserCardKey || '') === String(q.id); })) base.push(Object.assign({}, q));
    });
    var seen = Object.create(null);
    return base.map(function (q, index) {
      var id = stableQuestionId(q, index), type = defaultTypeForQuestion(q, index, base);
      if (editor.overrides[id]) type = editor.overrides[id];
      if (editor.points[id] != null) q.points = Number(editor.points[id]);
      q.id = id;
      seen[id] = true;
      return normalizeTargetType(q, type);
    });
  }
  if (originalBuildQuestions && !window.__hvPhysicsQuestionBuilderWrapped) {
    window.__hvPhysicsQuestionBuilderWrapped = true;
    window.hvExamBuildAssignmentQuestions = buildQuestionsForSave;
  }

  function addEditorGradeControl() {
    var nav = document.querySelector('#assignmentModal .hv-editor-stepbar');
    if (!nav || $('hvPhysicsGradeLevelToggle')) return false;
    var toggle = document.createElement('div');
    toggle.id = 'hvPhysicsGradeLevelToggle';
    toggle.className = 'hv-grade-level-switch';
    toggle.setAttribute('aria-label', 'Chuyển cấp học và dạng câu cuối');
    nav.appendChild(toggle);
    updateGradeToggle();
    return true;
  }
  function rawQuestionsForEditor() {
    if (originalBuildQuestions) {
      try { return originalBuildQuestions.call(window) || []; } catch (_) {}
    }
    return [];
  }
  function renderEssayEditor() {
    var preview = $('hvEditorLivePreview');
    if (!preview) return;
    var host = $('hvPhysicsEssayEditor');
    if (!host) {
      host = document.createElement('section'); host.id = 'hvPhysicsEssayEditor'; host.className = 'hv-essay-editor-panel';
      preview.parentNode.insertBefore(host, preview.nextSibling);
    }
    var raw = rawQuestionsForEditor();
    var essays = raw.filter(function (q, index) { var id = stableQuestionId(q, index); return String(editor.overrides[id] || defaultTypeForQuestion(q, index, raw)).toUpperCase() === 'ESSAY'; });
    var manual = editor.essays.slice();
    var all = essays.concat(manual);
    host.innerHTML = '<div class="hv-essay-editor-head"><div><b>Phần cuối · ' + (editor.level === 'THCS' ? 'Tự luận THCS' : 'Trả lời ngắn THPT') + '</b><small>' + all.length + ' câu · giữ nguyên Trắc nghiệm và Đúng/Sai</small></div><button type="button" data-hv-add-essay>＋ Thêm câu cuối</button></div>' +
      (all.length ? all.map(function (q, index) {
        var id = stableQuestionId(q, index), isManual = String(id).indexOf('manual-essay-') === 0;
        var sourceIndex = raw.indexOf(q), type = editor.overrides[id] || defaultTypeForQuestion(q, sourceIndex, raw) || (editor.level === 'THCS' ? 'ESSAY' : 'SHORT_ANSWER');
        return '<article class="hv-essay-editor-card" data-hv-essay-editor-card data-question-id="' + esc(id) + '"><div class="hv-essay-editor-card-head"><b>Câu cuối ' + (index + 1) + '</b><label>Loại câu<select data-hv-question-type="' + esc(id) + '"><option value="SINGLE_CHOICE" ' + (type === 'SINGLE_CHOICE' ? 'selected' : '') + '>Trắc nghiệm</option><option value="TRUE_FALSE" ' + (type === 'TRUE_FALSE' ? 'selected' : '') + '>Đúng-Sai</option><option value="SHORT_ANSWER" ' + (type === 'SHORT_ANSWER' ? 'selected' : '') + '>Trả lời ngắn</option><option value="ESSAY" ' + (type === 'ESSAY' ? 'selected' : '') + '>Tự luận</option></select></label><label>Điểm<input type="number" min="0.01" max="10" step="0.01" data-hv-question-points="' + esc(id) + '" value="' + (Number(editor.points[id] != null ? editor.points[id] : q.points) || 1) + '"></label>' + (isManual ? '<button type="button" data-hv-remove-essay="' + esc(id) + '" aria-label="Xóa câu tự luận">✕</button>' : '') + '</div><textarea rows="3" data-hv-essay-text="' + esc(id) + '" ' + (isManual ? '' : 'readonly') + ' placeholder="Nội dung câu hỏi">' + esc(q.text || q.stem || '') + '</textarea>' + (isManual ? '' : '<small>Nội dung từ parser gốc; sửa nguồn hoặc chọn loại câu ở dropdown. Parser/tách đề không bị thay đổi.</small>') + '</article>';
      }).join('') : '<p class="hv-essay-editor-empty">Chưa có câu tự luận/trả lời ngắn trong nguồn. Bấm “Thêm câu cuối” để tạo câu.</p>');
  }
  function renderAllQuestionControls() {
    var root = $('hvEditorLivePreview'); if (!root) return;
    Array.from(root.querySelectorAll('[data-preview-key]')).forEach(function (card) {
      var key = String(card.getAttribute('data-preview-key') || ''), id = key.slice(key.indexOf(':') + 1);
      var question = rawQuestionsForEditor().find(function (q) { return stableQuestionId(q, 0) === id || String(q.id || '') === id; });
      var rowType = key.indexOf('mcq:') === 0 ? 'SINGLE_CHOICE' : key.indexOf('tf:') === 0 ? 'TRUE_FALSE' : 'SHORT_ANSWER';
      var currentQuestions = rawQuestionsForEditor(), questionIndex = question ? currentQuestions.indexOf(question) : -1;
      var type = editor.overrides[id] || (question ? defaultTypeForQuestion(question, questionIndex, currentQuestions) : rowType) || rowType;
      var tools = card.querySelector('.hv-preview-tools'); if (!tools) return;
      var typeSelect = tools.querySelector('[data-hv-preview-type]');
      if (!typeSelect) {
        var typeLabel = document.createElement('label'); typeLabel.className = 'hv-preview-kind-control'; typeLabel.innerHTML = 'Loại câu<select data-hv-preview-type="' + esc(id) + '"><option value="SINGLE_CHOICE">Trắc nghiệm</option><option value="TRUE_FALSE">Đúng-Sai</option><option value="SHORT_ANSWER">Trả lời ngắn</option><option value="ESSAY">Tự luận</option></select>';
        typeSelect = typeLabel.querySelector('select'); tools.insertBefore(typeLabel, tools.firstChild);
      }
      typeSelect.value = type;
      card.classList.toggle('hv-preview-hidden-by-type', type === 'ESSAY' && rowType !== 'ESSAY');
      var point = tools.querySelector('[data-preview-field="points"]');
      if (point) { point.step = '0.01'; point.min = '0.01'; point.max = '10'; point.value = Number(editor.points[id] != null ? editor.points[id] : point.value).toFixed(2); point.setAttribute('data-hv-question-points', id); }
    });
  }
  function refreshEditor() {
    addEditorGradeControl();
    renderEssayEditor();
    renderAllQuestionControls();
  }

  var oldOpenAdd = window.openAddAssignmentModal;
  if (typeof oldOpenAdd === 'function') {
    window.openAddAssignmentModal = function () {
      var result = oldOpenAdd.apply(this, arguments);
      editor.essays = []; editor.overrides = Object.create(null); editor.points = Object.create(null); editor.manual = false; editor.openedId = '-1';
      setGradeLevel(inferGradeLevel(), false);
      refreshEditor();
      return result;
    };
  }
  var oldOpenEdit = window.openEditAssignmentModal;
  if (typeof oldOpenEdit === 'function') {
    window.openEditAssignmentModal = function (id) {
      var result = oldOpenEdit.apply(this, arguments);
      var a = assignmentsRef().find(function (x) { return String(x.id) === String(id); }) || {};
      var cfg = a.examConfig || a.exam_config || {};
      editor.essays = [];
      editor.overrides = Object.create(null); editor.points = Object.create(null); editor.openedId = String(id);
      // Canonical essay rows are rehydrated from the saved assignment JSON; the
      // legacy parser builder remains untouched and continues to own MCQ/TF/short.
      (Array.isArray(a.questions) ? a.questions : []).forEach(function (q, qi) {
        var type = String(q && (q.type || q.legacyType || q.kind) || '').toUpperCase();
        if (!['ESSAY','ESSAY_QUESTION','LONG_ANSWER','TU_LUAN','TU_LUAN_KHTN','TU_LUAN_VAT_LI'].includes(type)) return;
        var copy = Object.assign({}, q, { id: stableQuestionId(q, qi), type: 'ESSAY', text: String(q.text || q.stem || q.question || '') });
        editor.essays.push(copy);
        if (copy.points != null) editor.points[copy.id] = Number(copy.points);
      });
      var persisted = String(cfg.grade_level || cfg.gradeLevel || a.gradeLevel || '').toUpperCase();
      editor.manual = persisted === 'THPT' || persisted === 'THCS';
      setGradeLevel(editor.manual ? persisted : inferGradeLevel(), false);
      refreshEditor();
      return result;
    };
  }
  var oldCloseAssignment = window.closeAssignmentModal;
  if (typeof oldCloseAssignment === 'function') {
    window.closeAssignmentModal = function () { editor.essays = []; return oldCloseAssignment.apply(this, arguments); };
  }

  document.addEventListener('click', function (event) {
    var gradeButton = event.target.closest('[data-hv-grade]');
    if (gradeButton && $('hvPhysicsGradeLevelToggle')) { setGradeLevel(gradeButton.getAttribute('data-hv-grade'), true); return; }
    if (event.target.closest('[data-hv-add-essay]')) {
      editor.essays.push({ id: 'manual-essay-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6), type: 'ESSAY', text: '', points: 1 });
      renderEssayEditor(); return;
    }
    var remove = event.target.closest('[data-hv-remove-essay]');
    if (remove) { editor.essays = editor.essays.filter(function (q) { return q.id !== remove.getAttribute('data-hv-remove-essay'); }); renderEssayEditor(); return; }
  });
  document.addEventListener('change', function (event) {
    var typeSelect = event.target.closest('[data-hv-preview-type],[data-hv-question-type]');
    if (typeSelect) {
      var id = typeSelect.getAttribute('data-hv-preview-type') || typeSelect.getAttribute('data-hv-question-type');
      editor.overrides[id] = typeSelect.value;
      renderEssayEditor();
      return;
    }
    var point = event.target.closest('[data-hv-question-points]');
    if (point) { var id = point.getAttribute('data-hv-question-points'), n = Number(point.value); if (!Number.isFinite(n) || n <= 0 || n > 10) { window.showToast && window.showToast('Điểm mỗi câu phải từ 0,01 đến 10.', 'error'); return; } editor.points[id] = n; if (point.value !== n.toFixed(2)) point.value = n.toFixed(2); }
  });
  document.addEventListener('input', function (event) {
    var text = event.target.closest('[data-hv-essay-text]');
    if (text) { var q = editor.essays.find(function (x) { return x.id === text.getAttribute('data-hv-essay-text'); }); if (q) q.text = text.value; }
    if (event.target.matches('#assignmentClass,#assignmentTitle,#assignmentDescription')) {
      if (!editor.manual) { clearTimeout(window.__hvGradeLevelDetectTimer); window.__hvGradeLevelDetectTimer = setTimeout(function () { setGradeLevel(inferGradeLevel(), false); }, 120); }
    }
  });
  document.addEventListener('change', function (event) {
    if (event.target && event.target.id === 'assignmentClass') {
      if (!editor.manual) setGradeLevel(inferGradeLevel(), false);
    }
  });
  var editorObserver = new MutationObserver(function () {
    var modal = $('assignmentModal');
    if (!modal || modal.classList.contains('hidden') || !modal.classList.contains('hv-exam-editor-modal')) return;
    if (!$('hvPhysicsGradeLevelToggle')) addEditorGradeControl();
    if ($('hvEditorLivePreview') && !$('hvPhysicsEssayEditor')) renderEssayEditor();
    // Existing controls are left untouched. This makes the observer idempotent
    // when its own inserted controls trigger another MutationObserver callback.
    renderAllQuestionControls();
  });
  editorObserver.observe(document.documentElement, { childList: true, subtree: true });

  // Store the selected grade level in JSONB without changing the assignments schema.
  (function wrapAssignmentRow() {
    var db = dbRef(), row = db && db.row;
    if (!row || typeof row.assignments !== 'function' || row.__hvPhysicsGradeLevelWrapped) return;
    var original = row.assignments;
    function matchQuestion(item, questions) {
      var key = String(item && (item.parserCardKey || item.id || item.questionId) || '');
      var seq = Number.isInteger(item && item.parserSeq) ? item.parserSeq : null;
      return questions.find(function (q) {
        return (key && String(q.id || q.parserCardKey || q.questionId || '') === key) ||
          (seq !== null && Number.isInteger(q._parserSeq) && q._parserSeq === seq);
      }) || null;
    }
    function filterByKind(items, questions, accepted) {
      return (Array.isArray(items) ? items : []).filter(function (item) {
        var q = matchQuestion(item, questions);
        return !q || accepted.indexOf(questionKind(q.type || q.legacyType || q.kind)) >= 0;
      });
    }
    row.assignments = function (assignment) {
      if (!assignment || typeof assignment !== 'object') return original.apply(this, arguments);
      var level = editor.level || 'THPT';
      var clone = Object.assign({}, assignment);
      var questions = Array.isArray(clone.questions) ? clone.questions.map(function (q) { return Object.assign({}, q); }) : [];
      // Synchronize legacy grade arrays with the canonical question type selected
      // in the Editor. This prevents an item converted to ESSAY from being graded
      // a second time through stale MCQ/TF/short-answer arrays.
      clone.mcqs = filterByKind(clone.mcqs, questions, ['mcq']);
      clone.tfs = filterByKind(clone.tfs, questions, ['tf']);
      clone.shortAnswers = filterByKind(clone.shortAnswers, questions, ['short']);

      questions.forEach(function (q) {
        var kind = questionKind(q.type || q.legacyType || q.kind);
        var key = String(q.id || q.parserCardKey || '');
        var seq = Number.isInteger(q._parserSeq) ? q._parserSeq : null;
        function exists(items) { return (items || []).some(function (item) { return (key && String(item.parserCardKey || item.id || '') === key) || (seq !== null && item.parserSeq === seq); }); }
        if (kind === 'short' && !exists(clone.shortAnswers)) {
          clone.shortAnswers.push({ id: key, parserCardKey: key || null, parserSeq: seq, text: String(q.text || q.stem || ''), points: Number(q.points) || 1, sharedContext: q.shared_context || q.sharedContext || '', correctAnswer: String(q.correct_answer || q.correctAnswer || '') });
        } else if (kind === 'mcq' && !exists(clone.mcqs)) {
          clone.mcqs.push({ id: key, parserCardKey: key || null, parserSeq: seq, text: String(q.text || q.stem || ''), points: Number(q.points) || 1, multipleCorrect: String(q.type).toUpperCase() === 'MULTIPLE_CHOICE', options: (q.options || []).map(function (o) { return typeof o === 'string' ? o : String(o.content || o.text || ''); }), correct: q.correct });
        } else if (kind === 'tf' && !exists(clone.tfs)) {
          (Array.isArray(q.subitems) ? q.subitems : []).forEach(function (item, index) {
            clone.tfs.push({ parserCardKey: key || null, parserSeq: seq, parentText: String(q.text || q.stem || ''), text: String(item.content || item.text || ''), statementLabel: String(item.label || String.fromCharCode(97 + index)), correct: typeof item.is_correct === 'boolean' ? item.is_correct : null, points: Number(q.points) || 1 });
          });
        }
      });
      clone.gradeLevel = level;
      clone.examConfig = Object.assign({}, clone.examConfig || clone.exam_config || {}, { grade_level: level });
      return original.call(this, clone);
    };
    row.__hvPhysicsGradeLevelWrapped = true;
  })();

  // -------------------------------------------------------------------------
  // Student essay response UI: Physics keyboard, quick formulas, photo evidence.
  // -------------------------------------------------------------------------
  var KEY_GROUPS = {
    math: ['+', '−', '×', '÷', '=', '≈', '≠', '<', '>', '≤', '≥', '±', '(', ')', '/', '√', '→', '⇒', '⇔', '⊥', '∥', '∠', '∝'],
    indices: ['⁰', '¹', '²', '³', '⁴', '⁵', '⁶', '⁷', '⁸', '⁹', '⁻', '⁺', '₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉', '10⁻³', '10⁻⁶', 'm/s²', 'kg/m³'],
    greek: ['α', 'β', 'γ', 'Δ', 'δ', 'ε', 'η', 'θ', 'λ', 'μ', 'π', 'ρ', 'σ', 'τ', 'φ', 'Φ', 'ω', 'Ω', 'ℓ'],
    units: ['°', '°C', 'Ω', 'kΩ', 'MΩ', 'μF', 'μC', 'μm', 'F⃗', 'v⃗', 'a⃗', 'B⃗', 'E⃗', 'I', 'U', 'R', 'P = U·I', 'I = U/R', 'F = m·a', 'Q = I²Rt', 'λ = v/f']
  };
  var QUICK = ['v = s/t', 'a = Δv/Δt', 'F = m·a', 'P = U·I', 'I = U/R', 'Q = I²Rt', 'W = F·s', 'λ = v/f'];
  var QWERTY = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
  function keyButton(label, value, cls) {
    return '<button type="button" class="hv-kb-key ' + (cls || '') + '" data-hv-kb-insert="' + esc(value) + '" onpointerdown="event.preventDefault()">' + esc(label) + '</button>';
  }
  function keyboardHtml(index) {
    var quick = '<div class="hv-physics-quickbar" aria-label="Công thức nhanh">' + QUICK.map(function (x) { return keyButton(x, x, 'hv-kb-quick'); }).join('') +
      '<button type="button" class="hv-kb-mode" data-hv-typing-mode onpointerdown="event.preventDefault()">🌐 Gõ tiếng Việt</button>' +
      '<button type="button" class="hv-kb-open" data-hv-full-keyboard onpointerdown="event.preventDefault()">⌨ Bàn phím Vật lí</button></div>';
    var tabs = '<div class="hv-kb-tabs">' + [['math', 'Phép tính'], ['indices', 'Chỉ số'], ['greek', 'Hy Lạp'], ['units', 'Đơn vị & mẫu']].map(function (pair, i) { return '<button type="button" data-hv-kb-tab="' + pair[0] + '" class="' + (i === 0 ? 'is-active' : '') + '" onpointerdown="event.preventDefault()">' + pair[1] + '</button>'; }).join('') + '</div>';
    var symbolPanels = Object.keys(KEY_GROUPS).map(function (group, i) { return '<div class="hv-kb-symbol-panel" data-hv-kb-panel="' + group + '" ' + (i ? 'hidden' : '') + '>' + KEY_GROUPS[group].map(function (x) { return keyButton(x, x); }).join('') + '</div>'; }).join('');
    var numbers = '0123456789'.split('').map(function (x) { return keyButton(x, x); }).join('');
    var rows = QWERTY.map(function (row) { return '<div class="hv-kb-row">' + row.split('').map(function (x) { return keyButton(x, x, 'hv-kb-letter'); }).join('') + '</div>'; }).join('');
    var basic = '<div class="hv-kb-basic"><div class="hv-kb-row hv-kb-numbers">' + numbers + '</div>' + rows + '<div class="hv-kb-row hv-kb-actions">' +
      '<button type="button" data-hv-kb-shift onpointerdown="event.preventDefault()">⇧</button>' + keyButton('Cách', ' ', 'hv-kb-wide') + keyButton('↵', '\n', 'hv-kb-wide') +
      '<button type="button" data-hv-kb-backspace onpointerdown="event.preventDefault()">⌫</button><button type="button" data-hv-kb-left onpointerdown="event.preventDefault()">←</button><button type="button" data-hv-kb-right onpointerdown="event.preventDefault()">→</button></div></div>';
    return '<div class="hv-physics-keyboard-wrap" data-hv-essay-keyboard="' + index + '">' + quick + '<div class="hv-physics-full-keyboard" data-hv-full-panel hidden>' + tabs + symbolPanels + basic + '</div></div>';
  }
  function photoPanelHtml(index) {
    return '<div class="hv-essay-photo-panel" data-hv-essay-photos="' + index + '"><div class="hv-essay-photo-actions"><label class="hv-essay-photo-pick">📷 Chụp / Đính kèm ảnh bài làm<input type="file" accept="image/*" capture="environment" multiple data-hv-essay-photo-input="' + index + '"></label><small>Ảnh tự nén · tối đa 1400 px · lưu nháp khi mất mạng</small></div><div class="hv-essay-photo-list" data-hv-essay-photo-list="' + index + '"></div></div>';
  }
  var oldRenderQuestion = window.hvRenderQuizQuestion;
  if (typeof oldRenderQuestion === 'function' && !window.__hvEssayQuestionRendererWrapped) {
    window.__hvEssayQuestionRendererWrapped = true;
    window.hvRenderQuizQuestion = function (ref, displayIndex) {
      var html = oldRenderQuestion.apply(this, arguments);
      if (!ref || ref.kind !== 'essay') return html;
      var field = 'textarea[name="essay-' + Number(ref.index) + '"]';
      var keyboard = keyboardHtml(Number(ref.index));
      var photos = photoPanelHtml(Number(ref.index));
      return String(html).replace(/(<\/textarea>)/i, '$1' + keyboard + photos);
    };
  }

  function essayImageDb() {
    if (imageDbPromise) return imageDbPromise;
    imageDbPromise = new Promise(function (resolve, reject) {
      if (!window.indexedDB) { reject(new Error('Trình duyệt không hỗ trợ lưu ảnh nháp.')); return; }
      var request = indexedDB.open('hv-exam-essay-images-v1', 1);
      request.onupgradeneeded = function () { if (!request.result.objectStoreNames.contains('images')) request.result.createObjectStore('images', { keyPath: 'key' }); };
      request.onsuccess = function () { resolve(request.result); };
      request.onerror = function () { reject(request.error || new Error('Không mở được kho ảnh nháp.')); };
    });
    return imageDbPromise;
  }
  async function imageDbPut(record) {
    var db = await essayImageDb();
    return new Promise(function (resolve, reject) { var tx = db.transaction('images', 'readwrite'); tx.objectStore('images').put(record); tx.oncomplete = resolve; tx.onerror = function () { reject(tx.error); }; tx.onabort = function () { reject(tx.error); }; });
  }
  async function imageDbGet(key) {
    var db = await essayImageDb();
    return new Promise(function (resolve, reject) { var tx = db.transaction('images', 'readonly'), req = tx.objectStore('images').get(key); req.onsuccess = function () { resolve(req.result || null); }; req.onerror = function () { reject(req.error); }; });
  }
  async function imageDbDelete(key) {
    try { var db = await essayImageDb(); return await new Promise(function (resolve) { var tx = db.transaction('images', 'readwrite'); tx.objectStore('images').delete(key); tx.oncomplete = resolve; tx.onerror = resolve; }); } catch (_) { return false; }
  }
  function imageDraftKey(assignmentId) {
    var a = actor(), sid = String(a.studentId || a.student_id || a.id || a.name || 'anonymous');
    return sid + '::' + String(assignmentId || activeAssignmentId());
  }
  function updateImageList(index) {
    var host = document.querySelector('[data-hv-essay-photo-list="' + index + '"]');
    if (!host) return;
    var list = imageState[String(index)] || [];
    host.innerHTML = list.map(function (item, i) {
      return '<div class="hv-essay-photo-thumb"><img src="' + esc(item.dataUrl) + '" alt="Ảnh bài làm ' + (i + 1) + '"><div><b>' + esc(item.name || ('Ảnh ' + (i + 1))) + '</b><small>' + Math.round((item.size || 0) / 1024) + ' KB</small></div><button type="button" data-hv-essay-photo-remove="' + index + '" data-photo-index="' + i + '" aria-label="Xóa ảnh">✕</button><button type="button" data-hv-essay-photo-preview="' + index + '" data-photo-index="' + i + '">Xem</button></div>';
    }).join('');
  }
  function imageFromFile(file) {
    return new Promise(function (resolve, reject) {
      if (window.createImageBitmap) { createImageBitmap(file).then(resolve).catch(function () { loadImageElement(file, resolve, reject); }); }
      else loadImageElement(file, resolve, reject);
    });
  }
  function loadImageElement(file, resolve, reject) {
    var url = URL.createObjectURL(file), img = new Image();
    img.onload = function () { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('Không đọc được ảnh ' + file.name)); };
    img.src = url;
  }
  async function compressImage(file, limitBytes) {
    var image = await imageFromFile(file), width = image.width || image.naturalWidth, height = image.height || image.naturalHeight;
    if (!width || !height) throw new Error('Ảnh không có kích thước hợp lệ.');
    var maxEdge = 1400, ratio = Math.min(1, maxEdge / Math.max(width, height));
    var canvas = document.createElement('canvas'), ctx = canvas.getContext('2d');
    function encode(w, q) {
      canvas.width = w; canvas.height = Math.max(1, Math.round(w * height / width));
      ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/jpeg', q);
    }
    var w = Math.max(1, Math.round(width * ratio)), dataUrl = encode(w, 0.78);
    if (limitBytes) {
      var attempts = [0.66, 0.55, 0.45, 0.35, 0.28, 0.22, 0.18, 0.14, 0.10, 0.07, 0.05];
      for (var i = 0; i < attempts.length && dataUrl.length * 0.75 > limitBytes; i++) dataUrl = encode(w, attempts[i]);
      while (dataUrl.length * 0.75 > limitBytes && w > 48) { w = Math.max(48, Math.round(w * 0.70)); dataUrl = encode(w, 0.05); }
      if (dataUrl.length * 0.75 > limitBytes) dataUrl = encode(32, 0.03);
    }
    if (image.close) image.close();
    var bytes = Math.ceil((dataUrl.split(',')[1] || '').length * 0.75);
    if (limitBytes && bytes > limitBytes) throw new Error('Không thể nén ảnh xuống dưới 100 KB trên thiết bị này.');
    return { dataUrl: dataUrl, size: bytes, type: 'image/jpeg', name: String(file.name || 'anh-bai-lam.jpg').replace(/\.[^.]+$/, '') + '.jpg', width: canvas.width, height: canvas.height };
  }
  async function saveImageDraft() {
    var key = imageDraftKey(activeAssignmentId());
    var record = { key: key, assignmentId: activeAssignmentId(), images: JSON.parse(JSON.stringify(imageState)), updatedAt: Date.now() };
    try { await imageDbPut(record); return true; } catch (error) { console.warn('[PhysicsHub] Essay photo draft save failed', error); window.showToast && window.showToast('Không lưu được ảnh nháp trên thiết bị: ' + error.message, 'warning'); return false; }
  }
  async function restoreImageDraft() {
    var record;
    try { record = await imageDbGet(imageDraftKey(activeAssignmentId())); } catch (_) { return false; }
    if (!record || String(record.assignmentId) !== activeAssignmentId()) return false;
    imageState = record.images && typeof record.images === 'object' ? record.images : Object.create(null);
    Object.keys(imageState).forEach(function (index) { updateImageList(index); });
    return true;
  }
  async function clearImageDraft(assignmentId) { return imageDbDelete(imageDraftKey(assignmentId)); }

  function insertAtCaret(textarea, text) {
    if (!textarea) return;
    textarea.focus();
    var start = Number.isInteger(textarea.selectionStart) ? textarea.selectionStart : textarea.value.length;
    var end = Number.isInteger(textarea.selectionEnd) ? textarea.selectionEnd : start;
    var value = textarea.value || '';
    textarea.value = value.slice(0, start) + text + value.slice(end);
    var cursor = start + text.length;
    textarea.setSelectionRange(cursor, cursor);
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
    if (typeof window.hvQuizUpdateSheet === 'function') window.hvQuizUpdateSheet();
  }
  function targetTextarea(keyboard) {
    var index = keyboard && keyboard.getAttribute('data-hv-essay-keyboard');
    return document.querySelector('#hvQuizAttempt textarea[name="essay-' + index + '"]');
  }
  function applyKeyboardAction(button, keyboard) {
    var textarea = targetTextarea(keyboard); if (!textarea) return;
    if (button.hasAttribute('data-hv-kb-shift')) { keyboard.classList.toggle('is-shift'); return; }
    if (button.hasAttribute('data-hv-kb-left') || button.hasAttribute('data-hv-kb-right')) {
      textarea.focus(); var p = textarea.selectionStart || 0; p += button.hasAttribute('data-hv-kb-left') ? -1 : 1; p = Math.max(0, Math.min(textarea.value.length, p)); textarea.setSelectionRange(p, p); return;
    }
    if (button.hasAttribute('data-hv-kb-backspace')) {
      textarea.focus(); var s = textarea.selectionStart || 0, e = textarea.selectionEnd || 0;
      if (s === e && s > 0) s--;
      textarea.value = textarea.value.slice(0, s) + textarea.value.slice(e); textarea.setSelectionRange(s, s);
      textarea.dispatchEvent(new Event('input', { bubbles: true })); window.hvQuizUpdateSheet && window.hvQuizUpdateSheet(); return;
    }
    var text = button.getAttribute('data-hv-kb-insert');
    if (text == null) return;
    if (keyboard.classList.contains('is-shift') && /^[a-z]$/.test(text)) text = text.toUpperCase();
    keyboard.classList.remove('is-shift');
    insertAtCaret(textarea, text);
  }

  document.addEventListener('click', function (event) {
    var full = event.target.closest('[data-hv-full-keyboard]');
    if (full) {
      var wrap = full.closest('[data-hv-essay-keyboard]'), panel = wrap && wrap.querySelector('[data-hv-full-panel]'), ta = targetTextarea(wrap);
      if (!panel || !ta) return;
      var open = panel.hidden; panel.hidden = !open; ta.setAttribute('inputmode', open ? 'none' : 'text'); full.textContent = open ? 'Đóng bàn phím Vật lí' : '⌨ Bàn phím Vật lí';
      ta.focus(); return;
    }
    var typing = event.target.closest('[data-hv-typing-mode]');
    if (typing) { var wrap2 = typing.closest('[data-hv-essay-keyboard]'), ta2 = targetTextarea(wrap2); if (ta2) { ta2.setAttribute('inputmode', 'text'); ta2.focus(); } if (wrap2) { var p = wrap2.querySelector('[data-hv-full-panel]'); if (p) p.hidden = true; } var b = wrap2 && wrap2.querySelector('[data-hv-full-keyboard]'); if (b) b.textContent = '⌨ Bàn phím Vật lí'; return; }
    var tab = event.target.closest('[data-hv-kb-tab]');
    if (tab) { var wrap3 = tab.closest('[data-hv-essay-keyboard]'), name = tab.getAttribute('data-hv-kb-tab'); wrap3.querySelectorAll('[data-hv-kb-tab]').forEach(function (x) { x.classList.toggle('is-active', x === tab); }); wrap3.querySelectorAll('[data-hv-kb-panel]').forEach(function (x) { x.hidden = x.getAttribute('data-hv-kb-panel') !== name; }); return; }
    var insert = event.target.closest('[data-hv-kb-insert],[data-hv-kb-shift],[data-hv-kb-left],[data-hv-kb-right],[data-hv-kb-backspace]');
    if (insert) { var keyboard = insert.closest('[data-hv-essay-keyboard]'); applyKeyboardAction(insert, keyboard); return; }
    var remove = event.target.closest('[data-hv-essay-photo-remove]');
    if (remove) { var key = String(remove.getAttribute('data-hv-essay-photo-remove')), idx = Number(remove.getAttribute('data-photo-index')); (imageState[key] || []).splice(idx, 1); updateImageList(key); saveImageDraft(); window.hvQuizUpdateSheet && window.hvQuizUpdateSheet(); return; }
    var preview = event.target.closest('[data-hv-essay-photo-preview]');
    if (preview) { var list = imageState[String(preview.getAttribute('data-hv-essay-photo-preview'))] || [], item = list[Number(preview.getAttribute('data-photo-index'))]; if (item) openPhotoViewer(item.dataUrl, item.name); return; }
  });
  document.addEventListener('change', async function (event) {
    var input = event.target.closest('[data-hv-essay-photo-input]');
    if (!input || !input.files || !input.files.length) return;
    var index = String(input.getAttribute('data-hv-essay-photo-input'));
    try {
      for (var i = 0; i < input.files.length; i++) {
        var compressed = await compressImage(input.files[i], null);
        var list = imageState[index] || (imageState[index] = []);
        if (list.length >= 8) { window.showToast && window.showToast('Mỗi câu tối đa 8 ảnh.', 'warning'); break; }
        list.push(compressed);
      }
      updateImageList(index); await saveImageDraft(); window.hvQuizUpdateSheet && window.hvQuizUpdateSheet();
    } catch (error) { window.showToast && window.showToast('Không xử lý được ảnh: ' + error.message, 'warning'); }
    input.value = '';
  });

  var oldIsAnswered = window.hvQuizIsAnswered;
  if (typeof oldIsAnswered === 'function' && !window.__hvEssayAnsweredWrapped) {
    window.__hvEssayAnsweredWrapped = true;
    window.hvQuizIsAnswered = function (ref) {
      var answered = oldIsAnswered.apply(this, arguments);
      if (answered) return true;
      if (ref && ref.kind === 'essay') return (imageState[String(ref.index)] || []).length > 0;
      return answered;
    };
  }
  var oldStartRunner = window.hvStartQuizRunner;
  if (typeof oldStartRunner === 'function' && !window.__hvEssayRunnerRestoreWrapped) {
    window.__hvEssayRunnerRestoreWrapped = true;
    window.hvStartQuizRunner = function () {
      var result = oldStartRunner.apply(this, arguments);
      window.setTimeout(function () { restoreImageDraft(); }, 90);
      return result;
    };
  }
  var oldExitRunner = window.hvExitQuizRunner;
  if (typeof oldExitRunner === 'function' && !window.__hvEssayExitWrapped) {
    window.__hvEssayExitWrapped = true;
    window.hvExitQuizRunner = function () { saveImageDraft(); return oldExitRunner.apply(this, arguments); };
  }

  function safeNameSegment(value) { return String(value || '').replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 80) || 'unknown'; }
  async function resolveAuthProfile(db) {
    var a = actor(), studentId = String(a.studentId || a.student_id || ''), classId = currentClassId();
    if (studentId && classId) return { studentId: studentId, classId: classId };
    if (!db || !db.client || !db.client.auth) return { studentId: studentId, classId: classId };
    try {
      var authResult = await db.client.auth.getUser(), user = authResult && authResult.data && authResult.data.user;
      if (!user || !user.id) return { studentId: studentId, classId: classId };
      var profile = await db.client.from('profiles').select('student_id,class_id,role').eq('id', user.id).maybeSingle();
      if (!profile.error && profile.data && profile.data.role === 'student') {
        studentId = String(profile.data.student_id || studentId); classId = String(profile.data.class_id || classId);
        setActorIdentity(studentId, classId);
      }
    } catch (error) { console.warn('[PhysicsHub] Essay Auth profile fallback failed', error); }
    return { studentId: studentId, classId: classId };
  }
  async function uploadEssayImages(assignment, submissionId) {
    var db = dbRef(), identity = await resolveAuthProfile(db), result = Object.create(null);
    var assignmentId = String(assignment && assignment.id || activeAssignmentId());
    var classId = identity.classId || currentClassId();
    var studentId = identity.studentId || actor().studentId || actor().student_id || '';
    var keys = Object.keys(imageState);
    for (var k = 0; k < keys.length; k++) {
      var index = keys[k], list = imageState[index] || [];
      if (!list.length) continue;
      result['essay_' + index] = [];
      for (var i = 0; i < list.length; i++) {
        var item = list[i], record = { name: item.name || 'Bài làm.jpg', type: 'image/jpeg', size: Number(item.size) || 0, essayIndex: Number(index) };
        var uploaded = false;
        if (db && db.client && db.client.storage && navigator.onLine !== false && studentId && classId) {
          var path = 'student-essays/' + safeNameSegment(classId) + '/' + safeNameSegment(studentId) + '/' + safeNameSegment(assignmentId) + '/' + safeNameSegment(submissionId) + '/essay_' + index + '_' + (Date.now() + i) + '.jpg';
          try {
            var blob = await (await fetch(item.dataUrl)).blob();
            var up = await Promise.race([db.client.storage.from('assessment-files').upload(path, blob, { contentType: 'image/jpeg', upsert: false, cacheControl: '3600' }), new Promise(function (_, reject) { setTimeout(function () { reject(new Error('Storage upload timeout')); }, 10000); })]);
            if (!up.error) { record.bucket = 'assessment-files'; record.path = path; uploaded = true; }
          } catch (uploadError) { console.warn('[PhysicsHub] Essay photo Storage upload denied; use compressed JSON fallback', uploadError); }
        }
        if (!uploaded) {
          var fallback = item.dataUrl;
          if (fallback.length * 0.75 > 100 * 1024) {
            try { var deep = await compressImage(await dataUrlToFile(fallback, item.name), 100 * 1024); fallback = deep.dataUrl; record.size = deep.size; } catch (compressError) { console.warn('[PhysicsHub] Deep essay photo compression failed; keep local evidence without blocking submit', compressError); fallback = ''; }
          }
          if (fallback) { record.dataUrl = fallback; record.offlineFallback = true; }
          else { record.localOnly = true; record.unavailableReason = 'Ảnh quá phức tạp để nén dưới 100 KB'; }
        }
        result['essay_' + index].push(record);
      }
    }
    return result;
  }
  function dataUrlToFile(dataUrl, name) {
    return fetch(dataUrl).then(function (r) { return r.blob(); }).then(function (b) { return new File([b], name || 'essay.jpg', { type: 'image/jpeg' }); });
  }

  var oldStudentSubmit = window.handleStudentSubmitHomework;
  if (typeof oldStudentSubmit === 'function' && !window.__hvEssaySubmitWrapped) {
    window.__hvEssaySubmitWrapped = true;
    window.handleStudentSubmitHomework = async function (event) {
      var assignment = activeAssignment();
      var db = dbRef();
      var submissionId = String(window.__hvExamSubmissionId || 'SUB_' + Date.now());
      var essayAttachments = Object.create(null);
      var oldRow = db && db.row && db.row.submissions, oldRpc = db && db.client && db.client.rpc, oldQueue = window.hvEnqueueExamSubmission;
      try {
        if (assignment) essayAttachments = await uploadEssayImages(assignment, submissionId);
        var identity = await resolveAuthProfile(db);
        if (oldRow) db.row.submissions = function (submission) {
          var next = Object.assign({}, submission, { studentId: submission.studentId || identity.studentId, classId: submission.classId || identity.classId, essayAttachments: essayAttachments });
          return oldRow.call(this, next);
        };
        if (oldRpc) db.client.rpc = function (name, args) {
          if ((name === 'hv_grade_and_submit' || name === 'hv_student_submit') && args && args.p_payload) {
            args.p_payload.essayAttachments = essayAttachments;
            if (!args.p_payload.student_id && identity.studentId) args.p_payload.student_id = identity.studentId;
            if (!args.p_payload.class_id && identity.classId) args.p_payload.class_id = identity.classId;
          }
          return oldRpc.apply(this, arguments);
        };
        if (typeof oldQueue === 'function') window.hvEnqueueExamSubmission = function (payload, metadata) {
          return oldQueue.call(this, Object.assign({}, payload, { essayAttachments: essayAttachments, student_id: identity.studentId, class_id: identity.classId }), metadata);
        };
        var result = await oldStudentSubmit.call(this, event);
        if (result && result.ok && result.submission) {
          result.submission.essayAttachments = essayAttachments;
          result.submission.studentId = result.submission.studentId || identity.studentId;
          result.submission.classId = result.submission.classId || identity.classId;
          var list = submissionsRef(), local = list.find(function (x) { return String(x.id) === String(result.submission.id); });
          if (local) Object.assign(local, { essayAttachments: essayAttachments, studentId: result.submission.studentId, classId: result.submission.classId });
          if (typeof window.saveLocalData === 'function') window.saveLocalData();
          // Online submissions are committed in submissions.data; offline ones are
          // durably copied into the IndexedDB submit queue before the original call returns.
          var hasLocalOnly = Object.keys(essayAttachments).some(function (key) {
            return Array.isArray(essayAttachments[key]) && essayAttachments[key].some(function (item) { return item && item.localOnly; });
          });
          if (hasLocalOnly) {
            window.showToast && window.showToast('Bài đã nộp. Một ảnh không thể nén đủ nhỏ nên vẫn được giữ trong nháp trên thiết bị; hãy đính kèm lại ảnh nhẹ hơn nếu cần.', 'warning');
          } else {
            imageState = Object.create(null); await clearImageDraft(result.assignmentId);
          }
        }
        return result;
      } finally {
        if (oldRow) db.row.submissions = oldRow;
        if (oldRpc) db.client.rpc = oldRpc;
        if (typeof oldQueue === 'function') window.hvEnqueueExamSubmission = oldQueue;
      }
    };
  }

  // Result-card attachment and provisional score hydration. Old result RPC signature stays intact.
  var oldStudentResult = window.hvStudentLoadExamResult;
  if (typeof oldStudentResult === 'function' && !window.__hvStudentEssayResultWrapped) {
    window.__hvStudentEssayResultWrapped = true;
    window.hvStudentLoadExamResult = async function (submissionId) {
      var ok = await oldStudentResult.apply(this, arguments);
      var db = dbRef(); if (!db || !db.client || !db.online) return ok;
      try {
        var response = await db.client.rpc('hv_student_get_exam_essay_detail', { p_token: actor().sessionToken || actor().session_token || null, p_submission_id: String(submissionId) });
        if (response.error || !response.data || response.data.ok !== true) return ok;
        renderStudentEssayDetail(response.data, submissionId);
      } catch (error) { console.warn('[PhysicsHub] Student essay attachment detail unavailable', error); }
      return ok;
    };
  }
  async function resolveAttachment(item) {
    if (item && /^data:image\//i.test(String(item.dataUrl || ''))) return String(item.dataUrl);
    if (item && item.url && /^https?:\/\//i.test(item.url)) return item.url;
    if (item && item.path) {
      var db = dbRef(), bucket = String(item.bucket || 'assessment-files');
      if (db && db.client && db.client.storage) {
        try { var signed = await db.client.storage.from(bucket).createSignedUrl(item.path, 3600); if (!signed.error) return signed.data.signedUrl; } catch (_) {}
      }
    }
    return '';
  }
  async function renderStudentEssayDetail(data, submissionId) {
    var body = $('hvStudentExamReviewBody'); if (!body) return;
    var mount = body.querySelector('.hv-review-inner') || body;
    var host = document.createElement('section'); host.className = 'hv-essay-student-detail';
    var rows = Array.isArray(data.responses) ? data.responses : [];
    var provisional = 'Điểm trắc nghiệm tạm tính: ' + Number(data.objective_earned || 0).toFixed(2) + ' / ' + Number(data.objective_max || 0).toFixed(2) + 'đ';
    host.innerHTML = '<div class="hv-essay-provisional"><b>' + esc(provisional) + '</b><span>Phần Tự luận: ' + (data.status === 'GRADED' ? 'Đã chấm' : 'Chờ giáo viên chấm') + '</span></div>' + rows.map(function (q) {
      return '<article class="hv-essay-student-card"><h4>Câu tự luận ' + (Number(q.index) + 1) + ' · ' + Number(q.points || 0).toFixed(2) + ' điểm</h4><p>' + esc(q.questionText || '') + '</p><div class="hv-essay-student-answer">' + esc(q.studentAnswer || 'Chưa nhập lời giải') + '</div><div class="hv-essay-student-images" data-student-essay-images="' + Number(q.index) + '"></div>' + (q.teacherScore != null ? '<b>Điểm: ' + Number(q.teacherScore).toFixed(2) + ' / ' + Number(q.points || 0).toFixed(2) + '</b>' : '') + (q.teacherComment ? '<p class="hv-essay-teacher-comment">' + esc(q.teacherComment) + '</p>' : '') + '</article>';
    }).join('');
    var old = mount.querySelector('.hv-essay-student-detail'); if (old) old.remove();
    mount.appendChild(host);
    for (var i = 0; i < rows.length; i++) {
      var images = Array.isArray(rows[i].attachments) ? rows[i].attachments : [];
      var list = host.querySelector('[data-student-essay-images="' + Number(rows[i].index) + '"]');
      for (var j = 0; j < images.length; j++) {
        var src = await resolveAttachment(images[j]); if (!src || !list) continue;
        var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'hv-essay-view-image'; btn.innerHTML = '<img src="' + esc(src) + '" alt="Ảnh bài làm" loading="lazy"><span>Phóng to / xoay</span>';
        btn.addEventListener('click', function (url, name) { return function () { openPhotoViewer(url, name); }; }(src, images[j].name || 'Ảnh bài làm'));
        list.appendChild(btn);
      }
    }
  }

  // -------------------------------------------------------------------------
  // Teacher: fetch each essay response/image and grade every ESSAY item separately.
  // -------------------------------------------------------------------------
  function ensureTeacherEssayPanel() {
    var modal = $('gradeSubmissionModal'), body = modal && modal.querySelector('.py-4.overflow-y-auto');
    if (!body) return null;
    var panel = $('hvTeacherEssayGradePanel');
    if (!panel) { panel = document.createElement('section'); panel.id = 'hvTeacherEssayGradePanel'; panel.className = 'hv-teacher-essay-panel'; body.insertBefore(panel, body.querySelector('.grid.grid-cols-1.md\\:grid-cols-3') || body.lastElementChild); }
    return panel;
  }
  var oldOpenGrade = window.openGradeSubmissionModal;
  if (typeof oldOpenGrade === 'function' && !window.__hvTeacherEssayOpenWrapped) {
    window.__hvTeacherEssayOpenWrapped = true;
    window.openGradeSubmissionModal = function (id) {
      var result = oldOpenGrade.apply(this, arguments);
      loadTeacherEssayDetail(String(id));
      return result;
    };
  }
  async function loadTeacherEssayDetail(submissionId) {
    var panel = ensureTeacherEssayPanel(); if (!panel) return;
    panel.innerHTML = '<div class="hv-essay-panel-loading">Đang tải bài tự luận và ảnh từ Supabase…</div>';
    var db = dbRef(); if (!db || !db.client) { panel.innerHTML = '<p>Chưa kết nối Supabase.</p>'; return; }
    try {
      var response = await db.client.rpc('hv_teacher_get_exam_essay_detail', { p_submission_id: submissionId });
      if (response.error) throw response.error;
      if (!response.data || response.data.ok !== true) throw new Error('Máy chủ chưa trả chi tiết tự luận.');
      activeGrading = { submissionId: submissionId, detail: response.data };
      window.__hvActiveEssayGrading = activeGrading;
      renderTeacherEssayDetail(response.data);
    } catch (error) {
      panel.innerHTML = '<div class="hv-essay-panel-warning">Không tải được phần tự luận: ' + esc(error.message || error) + '<small>Kiểm tra migration 6.2.5.44 và quyền giáo viên.</small></div>';
    }
  }
  async function renderTeacherEssayDetail(data) {
    var panel = ensureTeacherEssayPanel(); if (!panel) return;
    var rows = Array.isArray(data.responses) ? data.responses : [];
    if (!rows.length) { panel.innerHTML = ''; panel.classList.add('hidden'); return; }
    panel.classList.remove('hidden');
    panel.innerHTML = '<div class="hv-teacher-essay-heading"><div><b>CHẤM PHẦN TỰ LUẬN</b><small>Chấm theo từng câu · điểm lẻ đến 0,01</small></div><span>' + rows.length + ' câu</span></div>' + rows.map(function (q) {
      var saved = q.grade || {};
      return '<article class="hv-teacher-essay-item" data-hv-teacher-essay-item="' + Number(q.index) + '"><header><b>Câu tự luận ' + (Number(q.index) + 1) + ' <small class="hv-essay-original-index">Gốc: Câu ' + (Number(q.index) + 1) + '</small></b><span>Tối đa ' + Number(q.points || 0).toFixed(2) + ' điểm</span></header><div class="hv-teacher-essay-prompt">' + esc(q.sharedContext || '') + '<p>' + esc(q.questionText || '') + '</p></div><div class="hv-teacher-essay-answer"><b>Bài làm đã nhập</b><pre>' + esc(q.studentAnswer || 'Học sinh chưa nhập lời giải bằng chữ.') + '</pre></div><div class="hv-teacher-essay-images" data-teacher-essay-images="' + Number(q.index) + '"></div><div class="hv-teacher-essay-score-row"><label>Điểm câu<input type="number" min="0" max="' + Number(q.points || 0) + '" step="0.01" value="' + (saved.score != null ? Number(saved.score).toFixed(2) : '') + '" data-hv-essay-score="' + Number(q.index) + '"></label><label>Lời phê<textarea rows="2" data-hv-essay-comment="' + Number(q.index) + '">' + esc(saved.comment || '') + '</textarea></label></div></article>';
    }).join('') + '<div class="hv-teacher-essay-total">Tổng điểm tự luận: <b data-hv-essay-total>0.00</b> / ' + rows.reduce(function (s, q) { return s + Number(q.points || 0); }, 0).toFixed(2) + ' điểm <small>Nhập đủ điểm từng câu trước khi lưu.</small></div>';
    panel.querySelectorAll('[data-teacher-essay-images]').forEach(function (host) {
      var q = rows.find(function (item) { return String(item.index) === host.getAttribute('data-teacher-essay-images'); });
      (async function () {
        var attachments = Array.isArray(q && q.attachments) ? q.attachments : [];
        for (var i = 0; i < attachments.length; i++) {
          var src = await resolveAttachment(attachments[i]); if (!src) continue;
          var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'hv-essay-view-image'; btn.innerHTML = '<img src="' + esc(src) + '" alt="Ảnh bài làm học sinh" loading="lazy"><span>Phóng to / xoay ảnh</span>';
          btn.addEventListener('click', function (url, name) { return function () { openPhotoViewer(url, name); }; }(src, attachments[i].name || 'Ảnh bài làm'));
          host.appendChild(btn);
        }
      })();
    });
    updateTeacherEssayTotal();
  }
  function updateTeacherEssayTotal() {
    var panel = $('hvTeacherEssayGradePanel'); if (!panel) return;
    var total = Array.from(panel.querySelectorAll('[data-hv-essay-score]')).reduce(function (sum, input) { return sum + (Number(input.value) || 0); }, 0);
    var node = panel.querySelector('[data-hv-essay-total]'); if (node) node.textContent = total.toFixed(2);
  }
  document.addEventListener('input', function (event) { if (event.target && event.target.matches('[data-hv-essay-score]')) updateTeacherEssayTotal(); });
  var oldSaveGrade = window.saveGradeSubmission;
  if (typeof oldSaveGrade === 'function' && !window.__hvTeacherEssaySaveWrapped) {
    window.__hvTeacherEssaySaveWrapped = true;
    window.saveGradeSubmission = async function () {
      var panel = $('hvTeacherEssayGradePanel');
      if (!panel || panel.classList.contains('hidden') || !activeGrading || !activeGrading.detail || !activeGrading.detail.responses || !activeGrading.detail.responses.length) return oldSaveGrade.apply(this, arguments);
      if (!window.isTeacherRole || !window.isTeacherRole()) { window.showToast && window.showToast('Chỉ giáo viên được chấm tự luận.', 'error'); return; }
      var scores = Object.create(null), invalid = false;
      panel.querySelectorAll('[data-hv-essay-score]').forEach(function (input) {
        var index = input.getAttribute('data-hv-essay-score'), q = activeGrading.detail.responses.find(function (item) { return String(item.index) === String(index); });
        var value = Number(input.value), max = Number(q && q.points);
        if (input.value === '' || !Number.isFinite(value) || value < 0 || value > max) invalid = true;
        scores[index] = { score: value, comment: String(panel.querySelector('[data-hv-essay-comment="' + index + '"]') && panel.querySelector('[data-hv-essay-comment="' + index + '"]').value || '').slice(0, 4000) };
      });
      if (invalid) { window.showToast && window.showToast('Nhập điểm hợp lệ cho từng câu Tự luận trước khi lưu.', 'error'); return; }
      var db = dbRef(); if (!db || !db.client) return;
      var submit = await db.client.rpc('hv_teacher_grade_exam_essay_items', { p_submission_id: activeGrading.submissionId, p_scores: scores });
      if (submit.error) { window.showToast && window.showToast('Không lưu được điểm tự luận: ' + submit.error.message, 'error'); return; }
      var data = submit.data || {}, sub = submissionsRef().find(function (x) { return String(x.id) === activeGrading.submissionId; });
      if (sub) { sub.status = 'GRADED'; sub.score = Number(data.score); sub.essayQuestionResults = data.essay_question_results || Object.keys(scores).map(function (k) { return Object.assign({ index: Number(k) }, scores[k]); }); sub.comment = Object.keys(scores).map(function (k) { return scores[k].comment; }).filter(Boolean).join('\n'); }
      if (typeof window.saveLocalData === 'function') window.saveLocalData();
      if (typeof window.broadcastRT === 'function') window.broadcastRT('grade_saved', { id: activeGrading.submissionId });
      if (typeof window.closeGradeSubmissionModal === 'function') window.closeGradeSubmissionModal();
      if (typeof window.renderSubmissionsTable === 'function') window.renderSubmissionsTable();
      window.showToast && window.showToast('Đã lưu điểm từng câu Tự luận và cộng vào điểm trắc nghiệm.', 'success');
      return true;
    };
  }

  // Accessible photo viewer above every modal and runner layer.
  function ensurePhotoViewer() {
    var root = $('hvEssayPhotoViewer'); if (root) return root;
    root = document.createElement('div'); root.id = 'hvEssayPhotoViewer'; root.className = 'hv-essay-photo-viewer'; root.innerHTML = '<div class="hv-essay-photo-viewer-top"><b data-photo-viewer-title>Ảnh bài làm</b><button type="button" data-photo-viewer-zoom-out>− Thu nhỏ</button><button type="button" data-photo-viewer-zoom-in>＋ Phóng to</button><button type="button" data-photo-viewer-rotate>↻ Xoay 90°</button><button type="button" data-photo-viewer-close>✕ Đóng</button></div><div class="hv-essay-photo-viewer-stage"><img data-photo-viewer-image alt="Ảnh bài làm phóng to"></div>';
    document.body.appendChild(root); return root;
  }
  function openPhotoViewer(url, name) {
    var root = ensurePhotoViewer(), img = root.querySelector('[data-photo-viewer-image]');
    viewerState.rotation = 0; viewerState.zoom = 1; viewerState.url = String(url || ''); img.src = viewerState.url; img.style.transform = 'rotate(0deg) scale(1)';
    root.querySelector('[data-photo-viewer-title]').textContent = name || 'Ảnh bài làm';
    root.classList.add('is-open'); document.body.classList.add('hv-essay-photo-viewer-open');
  }
  function closePhotoViewer() { var root = $('hvEssayPhotoViewer'); if (root) root.classList.remove('is-open'); document.body.classList.remove('hv-essay-photo-viewer-open'); viewerState.url = ''; }
  document.addEventListener('click', function (event) {
    var viewer = event.target.closest('#hvEssayPhotoViewer'); if (!viewer) return;
    if (event.target.closest('[data-photo-viewer-close]') || event.target === viewer) closePhotoViewer();
    if (event.target.closest('[data-photo-viewer-rotate]')) { viewerState.rotation = (viewerState.rotation + 90) % 360; viewer.querySelector('[data-photo-viewer-image]').style.transform = 'rotate(' + viewerState.rotation + 'deg) scale(' + viewerState.zoom + ')'; }
    if (event.target.closest('[data-photo-viewer-zoom-in]')) { viewerState.zoom = Math.min(3, viewerState.zoom + 0.25); viewer.querySelector('[data-photo-viewer-image]').style.transform = 'rotate(' + viewerState.rotation + 'deg) scale(' + viewerState.zoom + ')'; }
    if (event.target.closest('[data-photo-viewer-zoom-out]')) { viewerState.zoom = Math.max(0.5, viewerState.zoom - 0.25); viewer.querySelector('[data-photo-viewer-image]').style.transform = 'rotate(' + viewerState.rotation + 'deg) scale(' + viewerState.zoom + ')'; }
  });
  document.addEventListener('keydown', function (event) { if (event.key === 'Escape') closePhotoViewer(); });

  // Export narrow test hooks; these helpers do not expose student identities or payloads.
  window.HVPhysicsEssay43 = {
    inferGradeLevel: inferGradeLevel,
    setGradeLevel: setGradeLevel,
    buildQuestionsForSave: buildQuestionsForSave,
    compressImage: compressImage,
    insertAtCaret: insertAtCaret,
    questionKind: questionKind,
    isFinalSectionQuestion: isFinalSectionQuestion,
    defaultTypeForQuestion: defaultTypeForQuestion,
    keyboardGroups: KEY_GROUPS,
    imageDraftKey: imageDraftKey,
    normalizeText: normText
  };
  console.info('[PhysicsHub] THCS/THPT essay workflow and Physics keyboard loaded', APP_VERSION);
})(window, document);
