/* Physics Hub 6.2.5.15 — THPT four-cell short-answer support. No parser or assignment wizard replacement. */
var hvShortAnswerList = Array.isArray(window.hvShortAnswerList) ? window.hvShortAnswerList : [];
window.hvShortAnswerList = hvShortAnswerList;
(function () {
  'use strict';
  if (typeof window === 'undefined' || typeof document === 'undefined') return;


  function hvShortNormalize(value) {
    var s = String(value == null ? '' : value).replace(/[\s\u00a0]/g, '').replace(/\./g, ',');
    s = s.replace(/[^0-9,\-]/g, '');
    s = s.replace(/(?!^)-/g, '');
    var comma = s.indexOf(',');
    if (comma >= 0) s = s.slice(0, comma + 1) + s.slice(comma + 1).replace(/,/g, '');
    return s.slice(-4);
  }
  function hvShortCells(value) {
    var normalized = hvShortNormalize(value);
    // THPT 2025 answer grid is always left-aligned; unused cells remain at the right.
    var aligned = normalized.padEnd(4, ' ');
    return aligned.slice(0, 4).split('');
  }
  window.hvShortGridCellLayout = hvShortCells;
  window.hvShortGridNormalize = hvShortNormalize;
  function hvShortCompose(cells) {
    return hvShortNormalize((cells || []).join('').trim());
  }
  function hvShortAllowed(col) {
    if (col === 0) return ['-'].concat('0123456789'.split(''));
    if (col === 1 || col === 2) return [','].concat('0123456789'.split(''));
    return '0123456789'.split('');
  }
  function hvShortGridHTML(scope, index, value, compact) {
    var cells = hvShortCells(value), isStudent = scope === 'student';
    var quickClass = isStudent ? 'hv-student-short-answer' : 'hv-teacher-short-answer';
    var title = isStudent ? 'Nhập nhanh đáp án' : 'Đáp án đúng';
    var html = '<div class="hv-short-grid" data-hv-short-scope="' + scope + '" data-hv-short-index="' + index + '" data-hv-short-cells="' + escapeHtml(JSON.stringify(cells)) + '">';
    html += '<div class="hv-short-grid-entry"><label>' + title + '</label><input class="' + quickClass + '" data-hv-short-value="1" data-index="' + index + '" type="text" maxlength="4" inputmode="decimal" autocomplete="off" value="' + escapeHtml(hvShortNormalize(value)) + '" placeholder="Ví dụ 9,63" oninput="hvShortGridTextInput(\'' + scope + '\',' + index + ',this.value)"></div>';
    html += '<div class="hv-short-grid-cells">' + cells.map(function (ch, col) {
      return '<label class="hv-short-grid-cell"><span>Ô ' + (col + 1) + '</span><input type="text" maxlength="1" inputmode="text" aria-label="Ký tự ' + (col + 1) + '" data-hv-short-cell="1" data-col="' + col + '" value="' + escapeHtml(ch === ' ' ? '' : ch) + '" placeholder="" oninput="hvShortGridCellInput(\'' + scope + '\',' + index + ',' + col + ',this.value)"></label>';
    }).join('') + '</div>';
    html += '<div class="hv-short-grid-bubbles">' + [0, 1, 2, 3].map(function (col) {
      return '<div class="hv-short-bubble-column"><div class="hv-short-bubble-heading">Cột ' + (col + 1) + '</div>' + hvShortAllowed(col).map(function (ch) {
        var selected = cells[col] === ch;
        return '<button type="button" class="hv-short-bubble ' + (selected ? 'is-selected' : '') + '" data-hv-short-bubble="1" data-col="' + col + '" data-char="' + escapeHtml(ch) + '" aria-pressed="' + (selected ? 'true' : 'false') + '" aria-label="Chọn ' + escapeHtml(ch === ',' ? 'dấu phẩy' : ch === '-' ? 'dấu trừ' : ch) + ' ở cột ' + (col + 1) + '" onclick="hvShortGridSelect(\'' + scope + '\',' + index + ',' + col + ',\'' + ch + '\')">' + escapeHtml(ch) + '</button>';
      }).join('') + '</div>';
    }).join('') + '</div>';
    html += '<p class="hv-short-grid-help">Phiếu tô 4 cột · Dấu chấm được chuẩn hóa thành dấu phẩy.</p></div>';
    return html;
  }
  function hvShortGridRoot(scope, index) {
    return document.querySelector('.hv-short-grid[data-hv-short-scope="' + scope + '"][data-hv-short-index="' + index + '"]');
  }
  function hvShortSetValue(scope, index, value, explicitCells) {
    var normalized = hvShortNormalize(value), root = hvShortGridRoot(scope, index), cells = Array.isArray(explicitCells) ? explicitCells.slice(0, 4) : hvShortCells(normalized);
    while (cells.length < 4) cells.push(' ');
    cells = cells.map(function (ch, col) { ch = String(ch || ' ').replace(/\./g, ',').slice(-1); return ch && hvShortAllowed(col).indexOf(ch) >= 0 ? ch : ' '; });
    if (scope === 'teacher') {
      if (hvShortAnswerList[index]) {
        hvShortAnswerList[index].correctAnswer = normalized;
        var parsedQuestions = window.hvLastParsedExam?.questions || [];
        var parsedQuestion = parsedQuestions.find(function (q, qi) { return (hvShortAnswerList[index].parserCardKey && q.id === hvShortAnswerList[index].parserCardKey) || (Number.isInteger(hvShortAnswerList[index].parserSeq) && (Number.isInteger(q._parserSeq) ? q._parserSeq : qi) === hvShortAnswerList[index].parserSeq); });
        if (parsedQuestion) { parsedQuestion.correct_answer = normalized.replace(/,/g, '.'); parsedQuestion.answer = parsedQuestion.correct_answer; }
      }
    }
    if (!root) return normalized;
    var quick = root.querySelector('[data-hv-short-value]');
    if (quick && quick.value !== normalized) quick.value = normalized;
    root.dataset.hvShortCells = JSON.stringify(cells);
    root.querySelectorAll('[data-hv-short-cell]').forEach(function (input) {
      var col = Number(input.dataset.col), next = cells[col] === ' ' ? '' : cells[col];
      if (input.value !== next) input.value = next;
    });
    root.querySelectorAll('[data-hv-short-bubble]').forEach(function (button) {
      var selected = cells[Number(button.dataset.col)] === button.dataset.char;
      button.classList.toggle('is-selected', selected); button.setAttribute('aria-pressed', selected ? 'true' : 'false');
    });
    if (scope === 'student' && typeof window.hvQuizUpdateSheet === 'function') window.hvQuizUpdateSheet();
    return normalized;
  }
  window.hvShortGridTextInput = function (scope, index, value) { hvShortSetValue(scope, index, value); };
  window.hvShortGridCellInput = function (scope, index, col, value) {
    var root = hvShortGridRoot(scope, index), cells;
    try { cells = JSON.parse(root?.dataset.hvShortCells || 'null'); } catch (_) {}
    if (!Array.isArray(cells) || cells.length !== 4) cells = hvShortCells(scope === 'teacher' ? hvShortAnswerList[index]?.correctAnswer : root?.querySelector('[data-hv-short-value]')?.value);
    var raw = String(value == null ? '' : value).trim().replace(/\./g, ',').slice(-1);
    if (raw && hvShortAllowed(Number(col)).indexOf(raw) < 0) raw = '';
    cells[Number(col)] = raw || ' ';
    var value = hvShortCompose(cells); hvShortSetValue(scope, index, value, cells);
  };
  window.hvShortGridSelect = function (scope, index, col, character) {
    var root = hvShortGridRoot(scope, index), quick = root && root.querySelector('[data-hv-short-value]');
    var cells; try { cells = JSON.parse(root?.dataset.hvShortCells || 'null'); } catch (_) {}
    if (!Array.isArray(cells) || cells.length !== 4) cells = hvShortCells(scope === 'teacher' ? hvShortAnswerList[index]?.correctAnswer : quick?.value);
    var ch = String(character || '').replace(/\./g, ',');
    if (hvShortAllowed(Number(col)).indexOf(ch) < 0) return;
    cells[Number(col)] = ch; hvShortSetValue(scope, index, hvShortCompose(cells), cells);
  };
  window.hvShortAnswerValue = function (index) {
    var root = hvShortGridRoot('student', index), quick = root && root.querySelector('[data-hv-short-value]');
    return hvShortNormalize(quick ? quick.value : '');
  };

  window.addShortAnswer = function () {
    hvShortAnswerList.push({ text: '', correctAnswer: '', points: 1 });
    window.renderShortAnswerBuilder();
  };
  window.renderShortAnswerBuilder = function () {
    var box = document.getElementById('shortAnswerList'); if (!box) return;
    box.innerHTML = hvShortAnswerList.map(function (q, i) {
      return '<article class="hv-short-teacher-card"><div class="hv-short-teacher-head"><b>CÂU TRẢ LỜI NGẮN ' + (i + 1) + '</b><button type="button" onclick="hvShortAnswerList.splice(' + i + ',1);renderShortAnswerBuilder()" aria-label="Xóa câu trả lời ngắn">×</button></div>' +
        (q.sharedContext ? '<div class="hv-short-context">' + hvExamRichHTML(q.sharedContext, hvAssignmentSourceImages) + '</div>' : '') +
        '<textarea rows="2" class="input-editorial w-full px-3 py-2 rounded-lg text-xs" placeholder="Nội dung câu hỏi…" oninput="hvShortAnswerList[' + i + '].text=this.value">' + escapeHtml(hvExamDisplayText(q.text || '')) + '</textarea>' +
        '<label class="hv-short-points">Điểm <input type="number" min="0.25" max="10" step="0.25" value="' + (Number(q.points) || 1) + '" oninput="hvShortAnswerList[' + i + '].points=Number(this.value)"></label>' +
        hvShortGridHTML('teacher', i, q.correctAnswer || '') + (q.parserNeedsReview ? '<p class="hv-short-review">Chưa có khóa đáp án chắc chắn — giáo viên cần kiểm tra.</p>' : '') + '</article>';
    }).join('');
    if (typeof hvRenderExamMath === 'function') hvRenderExamMath(box);
  };

  // Extend the existing student quiz model; old MCQ/TF controls remain unchanged.
  var hvOldIsQuizAssignment = window.hvIsQuizAssignment;
  window.hvIsQuizAssignment = function (a) {
    if (!a) return false;
    return !!((Array.isArray(a.mcqs) && a.mcqs.some(q => q && String(q.text || '').trim())) ||
      (Array.isArray(a.tfs) && a.tfs.some(q => q && String(q.text || '').trim())) ||
      (Array.isArray(a.shortAnswers) && a.shortAnswers.some(q => q && String(q.text || '').trim())));
  };
  var hvOldQuizQuestionRefs = window.hvQuizQuestionRefs;
  var hvQuizOrderCache = new Map();
  window.hvQuizQuestionRefs = function (a) {
    if (!a) return [];
    var base = (typeof hvOldQuizQuestionRefs === 'function' ? hvOldQuizQuestionRefs(a) : []);
    (a.shortAnswers || []).forEach(function (q, i) { if (q && String(q.text || '').trim()) base.push({ kind: 'short', index: i, label: 'Trả lời ngắn ' + (i + 1), text: q.text || '' }); });
    if (!a.shuffleQuestions) return base;
    var student = (window.currentUser && (currentUser.studentId || currentUser.name)) || 'student';
    var key = String(a.id) + '|' + String(student);
    if (!hvQuizOrderCache.has(key)) {
      var order = null;
      try { order = JSON.parse(sessionStorage.getItem('hv_quiz_order_' + key) || 'null'); } catch (_) {}
      if (!Array.isArray(order) || order.length !== base.length) {
        order = base.map((_, i) => i);
        for (var n = order.length - 1; n > 0; n--) { var j = Math.floor(Math.random() * (n + 1)); [order[n], order[j]] = [order[j], order[n]]; }
        try { sessionStorage.setItem('hv_quiz_order_' + key, JSON.stringify(order)); } catch (_) {}
      }
      hvQuizOrderCache.set(key, order);
    }
    return hvQuizOrderCache.get(key).map(i => base[i]).filter(Boolean);
  };
  var hvOldQuizInputName = window.hvQuizInputName;
  window.hvQuizInputName = function (kind, index) { return kind === 'short' ? 'short-' + index : (hvOldQuizInputName ? hvOldQuizInputName(kind, index) : kind + '-' + index); };
  window.hvQuizIsAnswered = function (ref) {
    if (ref && ref.kind === 'short') return !!window.hvShortAnswerValue(ref.index);
    return !!document.querySelector('input[name="' + window.hvQuizInputName(ref.kind, ref.index) + '"]:checked');
  };

  var hvOldRenderQuizQuestion = window.hvRenderQuizQuestion;
  var hvAnswerOrderCache = new Map();
  function hvOptionOrder(a, index, length) {
    if (!a.shuffleAnswers) return Array.from({ length: length }, (_, i) => i);
    var key = String(a.id) + '|answers|' + index, order = hvAnswerOrderCache.get(key);
    if (!order) {
      try { order = JSON.parse(sessionStorage.getItem('hv_quiz_answers_' + key) || 'null'); } catch (_) {}
      if (!Array.isArray(order) || order.length !== length) {
        order = Array.from({ length: length }, (_, i) => i);
        for (var n = order.length - 1; n > 0; n--) { var j = Math.floor(Math.random() * (n + 1)); [order[n], order[j]] = [order[j], order[n]]; }
        try { sessionStorage.setItem('hv_quiz_answers_' + key, JSON.stringify(order)); } catch (_) {}
      }
      hvAnswerOrderCache.set(key, order);
    }
    return order;
  }
  window.hvRenderQuizQuestion = function (ref, displayIndex) {
    var a = (window.assignmentsData || []).find(x => x.id === window.hvQuizCurrentAssignmentId); if (!a) return '';
    if (ref.kind === 'short') {
      var q = (a.shortAnswers || [])[ref.index]; if (!q) return '';
      var context = String(q.sharedContext || q.shared_context || '').trim();
      return '<article id="hvQuizQuestion-' + displayIndex + '" class="hv-quiz-question-card hv-quiz-short-card"><div class="hv-quiz-question-top"><span class="hv-quiz-question-number">Câu ' + (displayIndex + 1) + ' · Trả lời ngắn</span><span class="hv-quiz-points">' + (Number(q.points) || 1) + ' điểm</span></div>' +
        (context ? '<div class="hv-short-context">' + hvQuizRichHTML(context, a) + '</div>' : '') + '<div class="hv-quiz-question-text">' + hvQuizRichHTML(q.text || '', a) + '</div>' +
        hvShortGridHTML('student', ref.index, '', true) + '</article>';
    }
    if (ref.kind === 'mcq' && a.shuffleAnswers) {
      var mcq = (a.mcqs || [])[ref.index]; if (!mcq) return '';
      var name = window.hvQuizInputName('mcq', ref.index), opts = (mcq.options || []).map((x, i) => ({ text: String(x || ''), index: i })).filter(x => x.text.trim());
      var order = hvOptionOrder(a, ref.index, opts.length); opts = order.map(i => opts[i]).filter(Boolean);
      return '<article id="hvQuizQuestion-' + displayIndex + '" class="hv-quiz-question-card"><div class="hv-quiz-question-top"><span class="hv-quiz-question-number">Câu ' + (displayIndex + 1) + '</span><span class="hv-quiz-points">' + (Number(mcq.points) || 1) + ' điểm</span></div><div class="hv-quiz-question-text">' + hvQuizRichHTML(mcq.text || '', a) + '</div><div class="hv-quiz-options">' + opts.map(o => '<label class="hv-quiz-option"><input type="' + (mcq.multipleCorrect ? 'checkbox' : 'radio') + '" name="' + name + '" value="' + o.index + '" onchange="hvQuizUpdateSheet()"><span class="hv-quiz-option-letter">' + String.fromCharCode(65 + o.index) + '</span><span class="hv-quiz-option-content">' + hvQuizRichHTML(o.text, a) + '</span><i class="fa-solid fa-check hv-quiz-option-check"></i></label>').join('') + '</div></article>';
    }
    return hvOldRenderQuizQuestion ? hvOldRenderQuizQuestion(ref, displayIndex) : '';
  };

  // Add short-answer values to the existing submission payload without changing SQL/RPC contracts.
  var hvOldStudentSubmit = window.handleStudentSubmitHomework;
  window.handleStudentSubmitHomework = async function (event) {
    var a = (window.assignmentsData || []).find(x => x.id === window.currentAssignmentContext);
    var values = {};
    (a && a.shortAnswers || []).forEach(function (q, i) { values['short_' + i] = window.hvShortAnswerValue(i) || null; });
    if (!hvOldStudentSubmit) return;
    var db = window.SupabaseDB, oldRow = db && db.row && db.row.submissions, oldRpc = db && db.client && db.client.rpc;
    try {
      if (oldRow) db.row.submissions = function (sub) {
        var next = Object.assign({}, sub, { mcqAnswers: Object.assign({}, sub.mcqAnswers || {}, values) });
        return oldRow.call(this, next);
      };
      if (oldRpc) db.client.rpc = function (name, args) {
        if (name === 'hv_student_submit' && args && args.p_payload) args.p_payload.mcqAnswers = Object.assign({}, args.p_payload.mcqAnswers || {}, values);
        return oldRpc.apply(this, arguments);
      };
      var result = await hvOldStudentSubmit.call(this, event);
      var submissions = window.submissionsData || [];
      var latest = submissions.find(function (sub) { return String(sub.assignmentId || '') === String(a?.id || '') && (String(sub.studentId || '') === String(window.currentUser?.studentId || '') || sub.studentName === window.currentUser?.name); });
      if (latest) { latest.mcqAnswers = Object.assign({}, latest.mcqAnswers || {}, values); window.saveLocalData?.(); }
      return result;
    } finally {
      if (oldRow) db.row.submissions = oldRow;
      if (oldRpc) db.client.rpc = oldRpc;
    }
  };

  // Include short-answer items in automatic teacher score suggestions and review rows.
  window.hvQuizComputeTeacherScore = function (sub, assignment) {
    if (!sub || !assignment || !sub.mcqAnswers) return null;
    var total = 0, earned = 0, items = 0, answered = 0;
    (assignment.mcqs || []).forEach(function (q, i) {
      var p = Math.max(0, Number(q.points) || 1), exp = hvNormalizeChoice(q.correct), act = hvNormalizeChoice(sub.mcqAnswers[i]);
      total += p; items++; if (act.length) answered++;
      if (exp.length && exp.length === act.length && exp.every((v, j) => v === act[j])) earned += p;
    });
    (assignment.tfs || []).forEach(function (q, i) {
      var p = Math.max(0, Number(q.points) || 1), val = sub.mcqAnswers['tf_' + i];
      total += p; items++; if (val === true || val === false) answered++;
      if (typeof q.correct === 'boolean' && val === q.correct) earned += p;
    });
    (assignment.shortAnswers || []).forEach(function (q, i) {
      var p = Math.max(0, Number(q.points) || 1), act = hvShortNormalize(sub.mcqAnswers['short_' + i] ?? sub.shortAnswers?.[i] ?? ''), exp = hvShortNormalize(window.hvExamExpectedShortAnswer ? window.hvExamExpectedShortAnswer(assignment, i) : (q.correctAnswer || q.answer || ''));
      total += p; items++; if (act) answered++;
      if (exp && act && exp === act) earned += p;
    });
    if (!items || !total) return null;
    return { score: Math.round(earned / total * 1000) / 100, earned: earned, total: total, items: items, answered: answered };
  };
  function hvNormalizeChoice(v) { return Array.isArray(v) ? v.map(Number).filter(Number.isInteger).sort((a,b)=>a-b) : v == null ? [] : [Number(v)]; }
  var hvOldTeacherQuizReview = window.hvRenderTeacherQuizReview;
  window.hvRenderTeacherQuizReview = function (sub, assignment) {
    if (hvOldTeacherQuizReview) hvOldTeacherQuizReview(sub, assignment);
    var box = document.getElementById('modalQuizScoreReview'); if (!box || !assignment || !Array.isArray(assignment.shortAnswers) || !assignment.shortAnswers.length) return;
    var rows = assignment.shortAnswers.map(function (q, i) {
      var answer = hvShortNormalize(sub?.mcqAnswers?.['short_' + i] ?? sub?.shortAnswers?.[i] ?? ''), expected = hvShortNormalize(window.hvExamExpectedShortAnswer ? window.hvExamExpectedShortAnswer(assignment, i) : (q.correctAnswer || q.answer || '')), ok = !!answer && !!expected && answer === expected;
      return '<div class="flex justify-between gap-2 border-t border-cyan-100 pt-1.5"><span>Trả lời ngắn ' + (i + 1) + ': ' + escapeHtml(answer || 'Chưa trả lời') + ' · Đáp án ' + escapeHtml(expected || 'Chưa có') + '</span><b class="' + (ok ? 'text-emerald-700' : 'text-rose-700') + '">' + (ok ? 'Đúng' : 'Sai / bỏ trống') + '</b></div>';
    }).join('');
    box.innerHTML += rows;
  };

  // Respect the teacher's showScore setting on the student submission list.
  var hvOldRenderMySubmissionsList = window.renderMySubmissionsList;
  if (hvOldRenderMySubmissionsList) window.renderMySubmissionsList = function () {
    var result = hvOldRenderMySubmissionsList.apply(this, arguments);
    var box = document.getElementById('mySubmissionsList'), subs = (window.submissionsData || []).filter(function (sub) { return sub.studentId ? String(sub.studentId) === String(window.currentUser?.studentId || '') : sub.studentName === window.currentUser?.name && String(sub.classId) === String(window.currentClassIdForUser || ''); });
    if (box) Array.from(box.children).forEach(function (card, i) {
      var sub = subs[i], assignment = sub && (window.assignmentsData || []).find(function (a) { return String(a.id) === String(sub.assignmentId); });
      if (!assignment || assignment.showScore !== false) return;
      var badge = card.querySelector('.bg-emerald-100'); if (badge) badge.textContent = 'Đã chấm';
      card.querySelector('.text-emerald-700.italic')?.remove();
    });
    return result;
  };

  // Teacher builder integration and assignment model hydration.
  var hvOldAssignTypeChange = window.onAssignTypeChange;
  window.onAssignTypeChange = function () {
    if (hvOldAssignTypeChange) hvOldAssignTypeChange();
    var type = document.getElementById('assignmentType')?.value || '';
    document.getElementById('shortAnswerBuilder')?.classList.toggle('hidden', !(type === 'Trả lời ngắn' || type === 'Hỗn hợp'));
    if (type === 'Trả lời ngắn' || type === 'Hỗn hợp') window.renderShortAnswerBuilder();
  };

  // Keep the original 6.2.5.13 assignment modal/edit flow. The parser workspace
  // itself is opened as a separate full-page tab by the adapter in page 12.
  var hvOldOpenAdd = window.openAddAssignmentModal;
  var hvOldOpenEdit = window.openEditAssignmentModal;
  if (hvOldOpenAdd) window.openAddAssignmentModal = function () {
    hvShortAnswerList = []; window.hvShortAnswerList = hvShortAnswerList;
    window.hvAssignmentInlineImages = [];
    var result = hvOldOpenAdd.apply(this, arguments);
    window.onAssignTypeChange?.(); window.renderShortAnswerBuilder?.();
    return result;
  };
  if (hvOldOpenEdit) window.openEditAssignmentModal = function (id) {
    var result = hvOldOpenEdit.apply(this, arguments);
    var assignment = (window.assignmentsData || []).find(x => String(x.id) === String(id));
    var hydrated = assignment && typeof window.hvExamHydrateShortAnswerKeys === 'function' ? window.hvExamHydrateShortAnswerKeys(assignment) : (assignment?.shortAnswers || []);
    var packed = window.hvExamUnpackShortAnswerKeys ? window.hvExamUnpackShortAnswerKeys(assignment?.answerKey) : null;
    if (packed && document.getElementById('assignmentAnswerKey')) document.getElementById('assignmentAnswerKey').value = packed.text;
    hvShortAnswerList = (hydrated || []).map(q => Object.assign({}, q)); window.hvShortAnswerList = hvShortAnswerList;
    window.onAssignTypeChange?.(); window.renderShortAnswerBuilder?.();
    return result;
  };

  // Add the four-cell grid to short-answer cards in the restored two-column parser.
  var hvOldOpenImport = window.hvOpenExamImportWorkspace;
  if (hvOldOpenImport) window.hvOpenExamImportWorkspace = function (parsed) {
    var result = hvOldOpenImport.apply(this, arguments);
    var root = document.getElementById('hvExamImportWorkspace');
    var cards = root?.querySelectorAll('#hvImportQuestionList .hv-import-card') || [];
    (parsed?.questions || []).forEach(function (q, qi) {
      if (!['SHORT_ANSWER','FILL','fill'].includes(String(q.type || q.legacyType || '').toUpperCase())) return;
      var seq = Number.isInteger(q._parserSeq) ? q._parserSeq : qi;
      var index = hvShortAnswerList.findIndex(function (item) { return item.parserSeq === seq || (item.parserCardKey && item.parserCardKey === q.id); });
      var card = cards[qi]; if (index < 0 || !card || card.querySelector('.hv-short-grid[data-hv-short-scope="teacher"]')) return;
      var grid = document.createElement('div'); grid.innerHTML = hvShortGridHTML('teacher', index, hvShortAnswerList[index].correctAnswer || q.correct_answer || q.answer || '');
      card.appendChild(grid.firstElementChild);
      if (!hvShortAnswerList[index].correctAnswer) { var note = document.createElement('p'); note.className = 'hv-short-review'; note.textContent = 'Chưa có đáp án chắc chắn — giáo viên hãy điền hoặc tô 4 ô.'; card.appendChild(note); }
    });
    return result;
  };

  // This feature file adds only bubble-grid styling. It contains no wizard layout,
  // no vertical/mobile pane replacement, and no additional answer-entry workflow.
  var style = document.createElement('style'); style.id = 'hv-exam-workflow-style'; style.textContent = `
    .hv-short-grid{margin-top:10px;padding:11px;border:1px solid #d6e5ea;border-radius:12px;background:#f7fbfc;color:#173b4b}
    .hv-short-grid-entry{display:flex;align-items:center;gap:10px;margin-bottom:10px}.hv-short-grid-entry label{font-size:10px;font-weight:900;white-space:nowrap}.hv-short-grid-entry input{min-width:0;max-width:180px;border:1px solid #cbdde4;border-radius:8px;padding:8px 10px;background:white;font-weight:900;letter-spacing:.08em}
    .hv-short-grid-cells{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;margin-bottom:11px}.hv-short-grid-cell{display:grid;gap:4px;text-align:center}.hv-short-grid-cell>span{font-size:9px;font-weight:800;color:#607986}.hv-short-grid-cell input{width:100%;height:43px;border:2px solid #9db8c5;border-radius:9px;background:#fff;text-align:center;font-size:19px;font-weight:900;color:#123d50}
    .hv-short-grid-bubbles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.hv-short-bubble-column{display:flex;flex-wrap:wrap;justify-content:center;align-content:start;gap:5px;padding:7px 4px;border:1px solid #e1edf1;border-radius:9px;background:#fff}.hv-short-bubble-heading{width:100%;font-size:9px;text-align:center;font-weight:900;color:#627d89;margin-bottom:2px}.hv-short-bubble{width:27px;height:27px;min-width:27px;border:1px solid #9bb1bc;border-radius:50%;background:#fff;color:#3e5967;font-size:10px;font-weight:800;line-height:1;display:inline-flex;align-items:center;justify-content:center;padding:0}.hv-short-bubble.is-selected{background:#08986b;border:2px solid #067b59;color:#fff;box-shadow:0 0 0 2px #d5f4e7}.hv-short-grid-help{font-size:9px;color:#6a818b;margin:8px 0 0}.hv-short-teacher-card{margin:10px 0;padding:12px;border:1px solid #cddfe5;border-radius:12px;background:#fff}.hv-short-teacher-head{display:flex;justify-content:space-between;align-items:center;font-size:11px;color:#174b5c}.hv-short-teacher-head button{font-size:18px;color:#be3343;padding:0 8px}.hv-short-points{display:inline-flex;align-items:center;gap:6px;font-size:10px;color:#617a86;margin-top:6px}.hv-short-points input{width:70px;border:1px solid #cbdde4;border-radius:7px;padding:5px}.hv-short-context{padding:8px 10px;margin:6px 0;border-left:3px solid #83b2c0;background:#f1f7fa;border-radius:8px;font-size:10px;line-height:1.6}.hv-short-review{font-size:10px;color:#9b6810;font-weight:800;margin-top:5px}
    @media(max-width:800px){.hv-short-grid-bubbles{gap:4px}.hv-short-bubble{width:23px;height:23px;min-width:23px;font-size:9px}.hv-short-grid{padding:8px}}
  `;
  document.head.appendChild(style);
})();
