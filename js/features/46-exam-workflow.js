/* Physics Hub 6.2.5.14 — THPT short-answer bubble grid + full-screen assignment wizard.
 * Keeps the established parser / MathType decoder and stores responses in mcqAnswers for compatibility.
 */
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
    // Decimal strings start in column 1 (e.g. 9,63); a three-digit integer is right-aligned (e.g. _311).
    var aligned = !normalized.includes(',') && /^\d{1,3}$/.test(normalized) ? normalized.padStart(4, ' ') : normalized.padEnd(4, ' ');
    return aligned.slice(0, 4).split('');
  }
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
  var hvOldOpenAdd = window.openAddAssignmentModal;
  var hvOldOpenEdit = window.openEditAssignmentModal;
  var hvOldCloseAssignment = window.closeAssignmentModal;
  if (hvOldOpenAdd) window.openAddAssignmentModal = function () {
    if (!hvWizardShouldOpenHere()) return hvWizardLaunch('new');
    hvShortAnswerList = []; window.hvShortAnswerList = hvShortAnswerList;
    window.hvAssignmentSourceRaw = ''; window.hvAssignmentSourceImages = []; window.hvAssignmentSourceTables = []; window.hvAssignmentSourceWarnings = [];
    var result = hvOldOpenAdd.apply(this, arguments); window.onAssignTypeChange(); window.renderShortAnswerBuilder(); hvWizardMount(); return result;
  };
  if (hvOldOpenEdit) window.openEditAssignmentModal = function (id) {
    if (!hvWizardShouldOpenHere()) return hvWizardLaunch('edit', id);
    var result = hvOldOpenEdit.apply(this, arguments);
    var assignment = (window.assignmentsData || []).find(x => String(x.id) === String(id));
    var hydratedShorts = assignment && typeof window.hvExamHydrateShortAnswerKeys === 'function' ? window.hvExamHydrateShortAnswerKeys(assignment) : (assignment?.shortAnswers || []);
    var packedKey = window.hvExamUnpackShortAnswerKeys ? window.hvExamUnpackShortAnswerKeys(assignment?.answerKey) : null;
    if (packedKey && document.getElementById('assignmentAnswerKey')) document.getElementById('assignmentAnswerKey').value = packedKey.text;
    hvShortAnswerList = (hydratedShorts || []).map(q => Object.assign({}, q)); window.hvShortAnswerList = hvShortAnswerList;
    window.onAssignTypeChange(); window.renderShortAnswerBuilder(); hvWizardMount(); hvWizardHydrateOptions(assignment); return result;
  };

  // Full-page, three-step Azota-like assignment flow.
  var hvWizardParams = new URLSearchParams(window.location.search || '');
  var hvWizardTab = hvWizardParams.get('hvAssignmentWorkspace') === '1';
  var hvWizardBooted = false;
  var hvWizardFallback = false, hvWizardActive = false, hvWizardStep = 1, hvWizardPublishing = false, hvWizardSaved = false;
  function hvWizardShouldOpenHere() { return hvWizardTab || hvWizardFallback; }
  function hvWizardUrl(mode, id) {
    var u = new URL(window.location.href); u.searchParams.set('hvAssignmentWorkspace', '1'); u.searchParams.set('mode', mode || 'new');
    if (id != null) u.searchParams.set('id', String(id)); else u.searchParams.delete('id');
    return u.toString();
  }
  function hvWizardLaunch(mode, id, transfer) {
    if (transfer) { try { sessionStorage.setItem('hv-exam-import-transfer', JSON.stringify(transfer)); } catch (_) {} }
    var tab = null;
    try { tab = window.open(hvWizardUrl(mode, id), '_blank'); } catch (_) {}
    if (tab) { if (transfer) { try { sessionStorage.removeItem('hv-exam-import-transfer'); } catch (_) {} } try { tab.focus(); } catch (_) {} return tab; }
    hvWizardFallback = true;
    if (mode === 'edit' && hvOldOpenEdit) {
      hvOldOpenEdit.call(this, id);
      var fallbackAssignment = (window.assignmentsData || []).find(x => String(x.id) === String(id));
      var fallbackShorts = fallbackAssignment && typeof window.hvExamHydrateShortAnswerKeys === 'function' ? window.hvExamHydrateShortAnswerKeys(fallbackAssignment) : (fallbackAssignment?.shortAnswers || []);
      var fallbackPacked = window.hvExamUnpackShortAnswerKeys ? window.hvExamUnpackShortAnswerKeys(fallbackAssignment?.answerKey) : null;
      if (fallbackPacked && document.getElementById('assignmentAnswerKey')) document.getElementById('assignmentAnswerKey').value = fallbackPacked.text;
      hvShortAnswerList = (fallbackShorts || []).map(q => Object.assign({}, q)); window.hvShortAnswerList = hvShortAnswerList;
    } else {
      hvShortAnswerList = []; window.hvShortAnswerList = hvShortAnswerList;
      window.hvAssignmentSourceRaw = ''; window.hvAssignmentSourceImages = []; window.hvAssignmentSourceTables = []; window.hvAssignmentSourceWarnings = [];
      if (hvOldOpenAdd) hvOldOpenAdd.call(this);
    }
    if (transfer && transfer.parsed && typeof window.hvApplyParsedQuestions === 'function') {
      try { window.hvAssignmentSourceRaw = transfer.source || ''; window.hvAssignmentSourceImages = transfer.images || []; window.hvApplyParsedQuestions(transfer.parsed); } catch (err) { window.showToast?.('Không chuyển được bộ câu hỏi từ trình duyệt đề: ' + err.message, 'error'); }
      try { sessionStorage.removeItem('hv-exam-import-transfer'); } catch (_) {}
    }
    window.onAssignTypeChange?.(); window.renderShortAnswerBuilder?.(); hvWizardMount();
    if (mode === 'edit') window.hvAssignmentWizardHydrateOptions?.((window.assignmentsData || []).find(x => String(x.id) === String(id)));
    window.showToast?.('Trình duyệt chặn tab mới; trình giao bài toàn màn hình đã mở ngay tại đây.', 'warning');
    return null;
  }
  window.hvAssignmentWizardLaunchFromImport = function () {
    var transfer = { parsed: window.hvLastParsedExam || null, source: window.hvAssignmentSourceRaw || '', images: window.hvAssignmentSourceImages || [] };
    if (hvWizardShouldOpenHere()) {
      try {
        window.hvAssignmentSourceRaw = transfer.source; window.hvAssignmentSourceImages = transfer.images;
        if (transfer.parsed && typeof window.hvApplyParsedQuestions === 'function') window.hvApplyParsedQuestions(transfer.parsed);
        window.onAssignTypeChange?.(); window.renderShortAnswerBuilder?.(); window.hvWizardRefreshSourcePreview?.();
        window.hvWizardSetStep?.(1); window.showToast?.('Đã đưa đề và đáp án sang Bước 1 của trình giao bài.', 'success');
        return true;
      } catch (err) { window.showToast?.('Không nạp được đề vào trình giao bài: ' + err.message, 'error'); return false; }
    }
    return hvWizardLaunch('new', null, transfer);
  };

  function hvWizardMount() {
    var modal = document.getElementById('assignmentModal'), card = modal?.firstElementChild, body = card?.querySelector('.overflow-y-auto'), form = document.getElementById('assignmentForm'), footer = card?.lastElementChild;
    if (!modal || !card || !body || !form || modal.dataset.hvWizardMounted === '1') { if (modal?.dataset.hvWizardMounted === '1') hvWizardActive = true; return; }
    modal.dataset.hvWizardMounted = '1'; hvWizardActive = true;
    modal.className = 'fixed inset-0 z-[100150] bg-slate-100 flex items-stretch justify-stretch p-0';
    card.className = 'hv-assignment-wizard-shell';
    card.style.cssText = 'width:100vw;height:100dvh;max-width:none;max-height:none;border-radius:0;padding:0;box-shadow:none;overflow:hidden;display:flex;flex-direction:column;background:#f5f9fb';
    var header = card.querySelector(':scope > div:first-child'); if (header) header.classList.add('hv-assignment-wizard-header');
    var stepper = document.createElement('nav'); stepper.className = 'hv-assignment-wizard-steps'; stepper.id = 'hvAssignmentWizardSteps';
    stepper.innerHTML = '<button type="button" data-wiz-step="1"><b>01</b><span>Bước 1</span><strong>Đề thi & đáp án (Split-Screen Editor)</strong></button><i></i><button type="button" data-wiz-step="2"><b>02</b><span>Bước 2</span><strong>Cấu hình giao bài</strong></button><i></i><button type="button" data-wiz-step="3"><b>03</b><span>Bước 3</span><strong>Xuất bản & lấy link cho học sinh</strong></button>';
    header?.after(stepper);
    body.className = 'hv-assignment-wizard-body';
    form.className = 'hv-assignment-wizard-form';
    var hidden = form.querySelector('#assignmentEditId');
    var step1 = document.createElement('section'); step1.className = 'hv-assignment-wizard-pane'; step1.dataset.wizPane = '1';
    var split = document.createElement('div'); split.className = 'hv-assignment-wizard-split';
    var left = document.createElement('div'); left.className = 'hv-assignment-wizard-column'; left.innerHTML = '<div class="hv-assignment-wizard-column-title">ĐỀ GỐC & NỘI DUNG</div>';
    var right = document.createElement('div'); right.className = 'hv-assignment-wizard-column'; right.innerHTML = '<div class="hv-assignment-wizard-column-title">CÂU HỎI & ĐÁP ÁN</div>';
    split.append(left, right); step1.appendChild(split);
    var sourcePanel = document.createElement('section'); sourcePanel.className = 'hv-wizard-source-panel'; sourcePanel.id = 'hvWizardSourcePanel';
    sourcePanel.innerHTML = '<div class="hv-wizard-source-panel-head"><b>NỘI DUNG TÀI LIỆU GỐC</b><span id="hvWizardSourceMeta">Chưa có nội dung nguồn</span></div><div id="hvWizardSourceBody" class="hv-wizard-source-body">Chọn tệp đề hoặc chuyển đề từ Trình duyệt đề để xem nội dung gốc tại đây.</div>';
    left.appendChild(sourcePanel);
    var step2 = document.createElement('section'); step2.className = 'hv-assignment-wizard-pane'; step2.dataset.wizPane = '2'; step2.innerHTML = '<div class="hv-assignment-wizard-config"><div class="hv-assignment-wizard-column-title">THIẾT LẬP BÀI KIỂM TRA · TÊN BÀI · LỚP · THỜI GIAN · HẠN NỘP · ĐẢO CÂU/ĐÁP ÁN · CHO XEM ĐIỂM</div></div>';
    var config = step2.querySelector('.hv-assignment-wizard-config');
    var step3 = document.createElement('section'); step3.className = 'hv-assignment-wizard-pane'; step3.dataset.wizPane = '3'; step3.innerHTML = '<div class="hv-assignment-wizard-publish" id="hvAssignmentWizardSummary"><div class="hv-wizard-publish-icon">✓</div><h2>Kiểm tra trước khi xuất bản</h2><p>Kiểm tra thông tin đề thi, lớp nhận bài và thời hạn nộp.</p><div class="hv-wizard-summary-grid" id="hvAssignmentWizardSummaryGrid"></div><div id="hvAssignmentWizardSuccess" class="hidden"></div></div>';
    var panes = document.createElement('div'); panes.className = 'hv-assignment-wizard-panes'; panes.append(step1, step2, step3);
    var all = Array.from(form.children).filter(n => n !== hidden);
    all.forEach(function (node) {
      var id = node.id || node.querySelector?.('[id]')?.id || '';
      if (['assignmentTitle','assignmentType','assignmentClass','assignmentTopic','assignmentDate','assignmentTime','assignmentTimeLimit','assignmentNotify'].includes(id)) { config.appendChild(node); return; }
      if (id === 'assignmentSourceFiles' || id === 'assignmentFiles' || id === 'assignmentDescription' || id === 'assignmentContentPreview') { left.appendChild(node); return; }
      if (id === 'assignmentAnswerKey' || id === 'assignmentRubricGuide' || id === 'assignmentReadingPassage' || id === 'mcqBuilder' || id === 'tfBuilder' || id === 'shortAnswerBuilder' || id === 'assignmentParserStatus' || id === 'analyzeAssignmentBtn' || node.textContent?.includes('Thêm câu hỏi có chấm điểm')) { right.appendChild(node); return; }
      var contained = ['assignmentAnswerKey','assignmentRubricGuide','assignmentReadingPassage'].some(x => node.querySelector?.('#' + x));
      if (contained || node.id === 'mcqBuilder' || node.id === 'tfBuilder' || node.id === 'shortAnswerBuilder') right.appendChild(node);
      else if (node.querySelector?.('#assignmentDate') || node.querySelector?.('#assignmentTimeLimit') || node.querySelector?.('#assignmentTitle') || node.querySelector?.('#assignmentType') || node.querySelector?.('#assignmentClass') || node.querySelector?.('#assignmentTopic') || node.querySelector?.('#assignmentNotify')) config.appendChild(node);
      else left.appendChild(node);
    });
    left.appendChild(sourcePanel);
    if (hidden) form.appendChild(hidden);
    form.appendChild(panes);
    var toggles = document.createElement('div'); toggles.className = 'hv-assignment-wizard-options';
    toggles.innerHTML = '<label><input id="assignmentShuffleQuestions" type="checkbox"> Đảo thứ tự câu hỏi</label><label><input id="assignmentShuffleAnswers" type="checkbox"> Đảo thứ tự phương án</label><label><input id="assignmentShowScore" type="checkbox" checked> Cho học sinh xem điểm sau khi chấm</label>';
    config.appendChild(toggles);
    if (footer) {
      footer.className = 'hv-assignment-wizard-footer';
      footer.innerHTML = '<button type="button" class="hv-wizard-cancel" id="hvWizardCancel">Thoát</button><div><button type="button" id="hvWizardBack" class="hv-wizard-secondary">Quay lại</button><button type="button" id="hvWizardNext" class="hv-wizard-primary">Tiếp tục <span>→</span></button><button type="button" id="hvWizardPublish" class="hv-wizard-primary hidden">Xuất bản & lấy link cho học sinh</button></div>';
    }
    function refreshSourcePreview() {
      var body = document.getElementById('hvWizardSourceBody'), meta = document.getElementById('hvWizardSourceMeta'); if (!body) return;
      var raw = String(window.hvAssignmentSourceRaw || document.getElementById('assignmentDescription')?.value || '').trim();
      if (!raw) { body.textContent = 'Chọn tệp đề hoặc chuyển đề từ Trình duyệt đề để xem nội dung gốc tại đây.'; if (meta) meta.textContent = 'Chưa có nội dung nguồn'; return; }
      var images = window.hvAssignmentSourceImages || [];
      body.innerHTML = typeof window.hvExamRichHTML === 'function' ? window.hvExamRichHTML(raw, images) : escapeHtml(raw).replace(/\n/g, '<br>');
      if (meta) meta.textContent = raw.length.toLocaleString('vi-VN') + ' ký tự · ' + (images.length || 0) + ' hình';
      if (typeof window.hvRenderExamMath === 'function') window.hvRenderExamMath(body);
    }
    window.hvWizardRefreshSourcePreview = refreshSourcePreview;
    function updateSummary() {
      var cards = document.getElementById('hvAssignmentWizardSummaryGrid'); if (!cards) return;
      var mc = (typeof mcqList !== 'undefined' ? mcqList.length : (window.mcqList || []).length), tf = (typeof tfList !== 'undefined' ? tfList.length : (window.tfList || []).length), sh = hvShortAnswerList.length;
      cards.innerHTML = [['Tên bài', document.getElementById('assignmentTitle')?.value || '—'], ['Lớp', document.getElementById('assignmentClass')?.selectedOptions?.[0]?.textContent || '—'], ['Dạng', document.getElementById('assignmentType')?.value || '—'], ['Câu hỏi', (mc + tf + sh) + ' câu/ý'], ['Thời gian', (document.getElementById('assignmentTimeLimit')?.value || '0') + ' phút'], ['Hạn nộp', (document.getElementById('assignmentDate')?.value || '—') + ' ' + (document.getElementById('assignmentTime')?.value || '')], ['Trộn đề', (document.getElementById('assignmentShuffleQuestions')?.checked ? 'Đảo câu · ' : '') + (document.getElementById('assignmentShuffleAnswers')?.checked ? 'Đảo đáp án' : 'Giữ thứ tự')], ['Công bố điểm', document.getElementById('assignmentShowScore')?.checked ? 'Cho xem điểm' : 'Ẩn điểm']].map(x => '<div><small>' + escapeHtml(x[0]) + '</small><b>' + escapeHtml(x[1]) + '</b></div>').join('');
    }
    function setStep(n) {
      hvWizardStep = Math.max(1, Math.min(3, n));
      form.querySelectorAll('[data-wiz-pane]').forEach(el => el.classList.toggle('active', Number(el.dataset.wizPane) === hvWizardStep));
      stepper.querySelectorAll('[data-wiz-step]').forEach(el => { var active = Number(el.dataset.wizStep) === hvWizardStep; el.classList.toggle('active', active); el.classList.toggle('done', Number(el.dataset.wizStep) < hvWizardStep); });
      document.getElementById('hvWizardBack').classList.toggle('hidden', hvWizardStep === 1);
      document.getElementById('hvWizardNext').classList.toggle('hidden', hvWizardStep === 3);
      document.getElementById('hvWizardPublish').classList.toggle('hidden', hvWizardStep !== 3);
      if (hvWizardStep === 3) updateSummary();
    }
    stepper.addEventListener('click', e => { var b = e.target.closest('[data-wiz-step]'); if (b) { var target = Number(b.dataset.wizStep); if (target <= hvWizardStep || target === 2 && hvWizardValidConfig()) setStep(target); } });
    document.getElementById('hvWizardNext').onclick = function () { if (hvWizardStep === 1) { setStep(2); return; } if (!hvWizardValidConfig()) return; setStep(3); };
    document.getElementById('hvWizardBack').onclick = function () { setStep(hvWizardStep - 1); };
    document.getElementById('hvWizardCancel').onclick = function () { if (hvWizardTab) window.close(); else if (hvOldCloseAssignment) hvOldCloseAssignment(); };
    document.getElementById('hvWizardPublish').onclick = function () { window.handleSaveAssignment(); };
    ['assignmentTitle','assignmentClass','assignmentType','assignmentTopic','assignmentDate','assignmentTime','assignmentTimeLimit'].forEach(id => document.getElementById(id)?.addEventListener('change', updateSummary));
    document.getElementById('assignmentDescription')?.addEventListener('input', refreshSourcePreview);
    refreshSourcePreview();
    setStep(1);
    window.hvAssignmentWizardSetStep = setStep;
    window.hvWizardSetStep = setStep;
    window.hvAssignmentWizardValidate = hvWizardValidConfig;
  }
  function hvWizardValidConfig() {
    var fields = ['assignmentTitle','assignmentClass','assignmentTopic','assignmentDate'];
    for (var i = 0; i < fields.length; i++) {
      var el = document.getElementById(fields[i]); if (el && !String(el.value || '').trim()) { el.focus(); window.showToast?.('Hãy hoàn thành thông tin ở Bước 2 trước khi tiếp tục.', 'error'); return false; }
    }
    return true;
  }
  function hvWizardHydrateOptions(assignment) {
    var q=document.getElementById('assignmentShuffleQuestions'),a=document.getElementById('assignmentShuffleAnswers'),s=document.getElementById('assignmentShowScore');
    if(q)q.checked=!!assignment?.shuffleQuestions; if(a)a.checked=!!assignment?.shuffleAnswers; if(s)s.checked=assignment?.showScore!==false;
  }
  window.hvAssignmentWizardHydrateOptions = hvWizardHydrateOptions;
  var hvOldHandleSave = window.handleSaveAssignment;
  window.closeAssignmentModal = function () {
    if (hvWizardActive && hvWizardPublishing) return;
    if (hvWizardActive && hvWizardTab) { window.close(); return; }
    if (hvOldCloseAssignment) return hvOldCloseAssignment.apply(this, arguments);
  };
  if (hvOldHandleSave) window.handleSaveAssignment = async function (event) {
    if (!hvWizardActive) return hvOldHandleSave.apply(this, arguments);
    if (!hvWizardValidConfig()) { window.hvAssignmentWizardSetStep?.(2); return; }
    hvWizardPublishing = true; var id = document.getElementById('assignmentEditId')?.value, title = document.getElementById('assignmentTitle')?.value, cls = document.getElementById('assignmentClass')?.value;
    var before = id !== '-1' ? (window.assignmentsData || []).find(a => String(a.id) === String(id)) : null;
    try {
      await hvOldHandleSave.call(this, event);
      var saved = id !== '-1' ? (window.assignmentsData || []).find(a => String(a.id) === String(id)) : (window.assignmentsData || []).filter(a => a.title === title && String(a.classId) === String(cls) && a !== before).sort((a,b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0))[0];
      if (!saved || (id !== '-1' && saved === before)) { hvWizardPublishing = false; return; }
      hvWizardSaved = true; hvWizardPublishing = false; window.hvAssignmentWizardSetStep?.(3);
      var success = document.getElementById('hvAssignmentWizardSuccess'); if (success) {
        var link = window.location.origin + window.location.pathname;
        success.classList.remove('hidden'); success.innerHTML = '<div class="hv-wizard-success"><h3>Đã xuất bản bài tập thành công</h3><p>Học sinh vào Physics Hub, đăng nhập và mở mục Bài tập lớp để làm bài.</p><label>Liên kết truy cập cho học sinh</label><div><input readonly value="' + escapeHtml(link) + '"><button type="button" id="hvWizardCopyLink">Sao chép link</button></div></div>';
        document.getElementById('hvWizardCopyLink')?.addEventListener('click', function () { try { navigator.clipboard.writeText(link); window.showToast?.('Đã sao chép liên kết.', 'success'); } catch (_) { window.showToast?.('Hãy sao chép liên kết đang hiển thị.', 'info'); } });
      }
      document.getElementById('hvWizardPublish')?.classList.add('hidden');
    } finally { hvWizardPublishing = false; }
  };

  // Keep the original document preview in sync when files are parsed after the wizard mounts.
  var hvOldAnalyzeAssignment = window.hvAnalyzeAssignmentSource;
  if (hvOldAnalyzeAssignment) window.hvAnalyzeAssignmentSource = function () {
    var result = hvOldAnalyzeAssignment.apply(this, arguments);
    var body = document.getElementById('hvWizardSourceBody');
    if (body) {
      var raw = String(window.hvAssignmentSourceRaw || document.getElementById('assignmentDescription')?.value || '').trim();
      body.innerHTML = raw && typeof window.hvExamRichHTML === 'function' ? window.hvExamRichHTML(raw, window.hvAssignmentSourceImages || []) : escapeHtml(raw || 'Chưa có nội dung nguồn.');
      if (typeof window.hvRenderExamMath === 'function') window.hvRenderExamMath(body);
      var meta = document.getElementById('hvWizardSourceMeta'); if (meta) meta.textContent = raw.length.toLocaleString('vi-VN') + ' ký tự · ' + ((window.hvAssignmentSourceImages || []).length || 0) + ' hình';
    }
    return result;
  };

  // Add the bridge from the exam-preview workspace to the same full-screen assignment flow.
  var hvOldOpenImport = window.hvOpenExamImportWorkspace;
  if (hvOldOpenImport) window.hvOpenExamImportWorkspace = function (parsed) {
    var result = hvOldOpenImport.apply(this, arguments), root = document.getElementById('hvExamImportWorkspace'), head = root?.querySelector('.hv-import-head');
    if (head && !root.querySelector('#hvImportAssignNew')) {
      var button = document.createElement('button'); button.id = 'hvImportAssignNew'; button.type = 'button'; button.className = 'hv-import-primary'; button.textContent = 'Giao bài theo đề này';
      button.style.marginLeft = '8px'; button.onclick = window.hvAssignmentWizardLaunchFromImport;
      head.appendChild(button);
    }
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

  function hvWizardBootFromQuery() {
    if (!hvWizardTab || hvWizardBooted) return;
    hvWizardBooted = true;
    var tries = 0;
    var tick = function () {
      tries++;
      if (typeof window.isTeacherRole !== 'function' || !window.currentUser || !window.isTeacherRole() || typeof hvOldOpenAdd !== 'function') {
        if (tries < 60) return setTimeout(tick, 250);
        window.showToast?.('Phiên giáo viên chưa sẵn sàng. Hãy đăng nhập lại rồi mở Giao bài mới.', 'error'); return;
      }
      var mode = hvWizardParams.get('mode') || 'new', id = hvWizardParams.get('id');
      if (mode === 'edit' && id && hvOldOpenEdit) hvOldOpenEdit(id);
      else { hvShortAnswerList = []; window.hvShortAnswerList = hvShortAnswerList; hvOldOpenAdd(); }
      try {
        var transfer = JSON.parse(sessionStorage.getItem('hv-exam-import-transfer') || 'null'); sessionStorage.removeItem('hv-exam-import-transfer');
        if (transfer?.parsed && typeof window.hvApplyParsedQuestions === 'function') {
          window.hvAssignmentSourceRaw = transfer.source || ''; window.hvAssignmentSourceImages = transfer.images || [];
          window.hvApplyParsedQuestions(transfer.parsed);
        }
      } catch (err) { window.showToast?.('Không nạp được đề đã chuyển sang tab giao bài: ' + err.message, 'error'); }
      if (mode === 'edit' && id) {
        var assignment = (window.assignmentsData || []).find(x => String(x.id) === String(id));
        var hydratedShorts = assignment && typeof window.hvExamHydrateShortAnswerKeys === 'function' ? window.hvExamHydrateShortAnswerKeys(assignment) : (assignment?.shortAnswers || []);
        var packedKey = window.hvExamUnpackShortAnswerKeys ? window.hvExamUnpackShortAnswerKeys(assignment?.answerKey) : null;
        if (packedKey && document.getElementById('assignmentAnswerKey')) document.getElementById('assignmentAnswerKey').value = packedKey.text;
        hvShortAnswerList = (hydratedShorts || []).map(q => Object.assign({}, q)); window.hvShortAnswerList = hvShortAnswerList;
      }
      window.onAssignTypeChange?.(); window.renderShortAnswerBuilder?.(); hvWizardMount();
      var hydratedAssignment = (window.assignmentsData || []).find(x => String(x.id) === String(id));
      hvWizardHydrateOptions(mode === 'edit' ? hydratedAssignment : null);
      try { var clean = new URL(window.location.href); ['hvAssignmentWorkspace','mode','id'].forEach(k => clean.searchParams.delete(k)); history.replaceState({}, '', clean); } catch (_) {}
    };
    tick();
  }

  // A tiny guarded initializer keeps normal page load unchanged.
  if (hvWizardTab) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hvWizardBootFromQuery, { once: true });
    else setTimeout(hvWizardBootFromQuery, 0);
  }

  // Import workspaces and modals are created only after load; keep an explicit accessible style sheet.
  var style = document.createElement('style'); style.id = 'hv-exam-workflow-style'; style.textContent = `
    .hv-short-grid{margin-top:10px;padding:11px;border:1px solid #d6e5ea;border-radius:12px;background:#f7fbfc;color:#173b4b}
    .hv-wizard-source-panel{min-width:0;border:1px solid #d8e5e9;border-radius:12px;background:#fff;overflow:hidden}.hv-wizard-source-panel-head{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:9px 11px;background:#edf5f7;border-bottom:1px solid #dce8ec}.hv-wizard-source-panel-head b{font-size:10px;font-weight:950;color:#0a7182}.hv-wizard-source-panel-head span{font-size:9px;color:#728792}.hv-wizard-source-body{max-height:58vh;overflow:auto;padding:12px;font-size:11px;line-height:1.65;white-space:normal;overflow-wrap:anywhere;color:#294b5a}.hv-wizard-source-body p{margin:0 0 6px}.hv-wizard-source-body img{max-width:100%;height:auto;display:inline-block;vertical-align:middle;border-radius:7px}
    .hv-short-grid-entry{display:flex;align-items:center;gap:10px;margin-bottom:10px}.hv-short-grid-entry label{font-size:10px;font-weight:900;white-space:nowrap}.hv-short-grid-entry input{min-width:0;max-width:180px;border:1px solid #cbdde4;border-radius:8px;padding:8px 10px;background:white;font-weight:900;letter-spacing:.08em}
    .hv-short-grid-cells{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px;margin-bottom:11px}.hv-short-grid-cell{display:grid;gap:4px;text-align:center}.hv-short-grid-cell>span{font-size:9px;font-weight:800;color:#607986}.hv-short-grid-cell input{width:100%;height:43px;border:2px solid #9db8c5;border-radius:9px;background:#fff;text-align:center;font-size:19px;font-weight:900;color:#123d50}
    .hv-short-grid-bubbles{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.hv-short-bubble-column{display:flex;flex-wrap:wrap;justify-content:center;align-content:start;gap:5px;padding:7px 4px;border:1px solid #e1edf1;border-radius:9px;background:#fff}.hv-short-bubble-heading{width:100%;font-size:9px;text-align:center;font-weight:900;color:#627d89;margin-bottom:2px}.hv-short-bubble{width:27px;height:27px;min-width:27px;border:1px solid #9bb1bc;border-radius:50%;background:#fff;color:#3e5967;font-size:10px;font-weight:800;line-height:1;display:inline-flex;align-items:center;justify-content:center;padding:0}.hv-short-bubble.is-selected{background:#08986b;border:2px solid #067b59;color:#fff;box-shadow:0 0 0 2px #d5f4e7}.hv-short-grid-help{font-size:9px;color:#6a818b;margin:8px 0 0}.hv-short-teacher-card{margin:10px 0;padding:12px;border:1px solid #cddfe5;border-radius:12px;background:#fff}.hv-short-teacher-head{display:flex;justify-content:space-between;align-items:center;font-size:11px;color:#174b5c}.hv-short-teacher-head button{font-size:18px;color:#be3343;padding:0 8px}.hv-short-points{display:inline-flex;align-items:center;gap:6px;font-size:10px;color:#617a86;margin-top:6px}.hv-short-points input{width:70px;border:1px solid #cbdde4;border-radius:7px;padding:5px}.hv-short-context{padding:8px 10px;margin:6px 0;border-left:3px solid #83b2c0;background:#f1f7fa;border-radius:8px;font-size:10px;line-height:1.6}.hv-short-review{font-size:10px;color:#9b6810;font-weight:800;margin-top:5px}
    .hv-assignment-wizard-shell{color:#17384a}.hv-assignment-wizard-header{padding:12px 24px!important;background:#fff}.hv-assignment-wizard-body{overflow:auto;min-height:0;flex:1;padding:14px 18px!important}.hv-assignment-wizard-form{max-width:1500px;margin:0 auto;display:block!important}.hv-assignment-wizard-steps{display:flex;align-items:center;justify-content:center;gap:12px;padding:12px 18px;background:#eaf2f5;border-bottom:1px solid #d4e2e8}.hv-assignment-wizard-steps>i{height:2px;flex:1;max-width:100px;background:#c3d5dd}.hv-assignment-wizard-steps button{display:grid;grid-template-columns:32px auto;grid-template-rows:auto auto;gap:0 8px;text-align:left;align-items:center;border:0;background:transparent;color:#6a808a}.hv-assignment-wizard-steps button b{grid-row:1/3;width:31px;height:31px;border-radius:50%;display:grid;place-items:center;background:#d3e0e5;font-size:11px}.hv-assignment-wizard-steps button span{font-size:9px;font-weight:800}.hv-assignment-wizard-steps button strong{font-size:11px}.hv-assignment-wizard-steps button.active,.hv-assignment-wizard-steps button.done{color:#087e68}.hv-assignment-wizard-steps button.active b,.hv-assignment-wizard-steps button.done b{background:#078b6b;color:#fff}.hv-assignment-wizard-panes{min-height:0}.hv-assignment-wizard-pane{display:none}.hv-assignment-wizard-pane.active{display:block}.hv-assignment-wizard-split{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:14px;align-items:start}.hv-assignment-wizard-column{min-width:0;padding:13px;border:1px solid #d8e5e9;border-radius:14px;background:#fff;display:grid;gap:12px}.hv-assignment-wizard-column-title{font-size:10px;font-weight:950;letter-spacing:.08em;color:#0a7182;border-bottom:1px solid #e0eaee;padding-bottom:8px}.hv-assignment-wizard-config{max-width:900px;margin:0 auto;padding:16px;border:1px solid #d8e5e9;border-radius:15px;background:#fff;display:grid;gap:13px}.hv-assignment-wizard-options{display:grid;gap:9px;padding:13px;border-radius:10px;background:#eef7f8}.hv-assignment-wizard-options label{display:flex;align-items:center;gap:9px;font-size:11px;font-weight:800}.hv-assignment-wizard-options input{accent-color:#078b6b;width:16px;height:16px}.hv-assignment-wizard-publish{max-width:850px;margin:35px auto;padding:28px;border-radius:18px;background:white;box-shadow:0 8px 35px #17384a12;text-align:center}.hv-wizard-publish-icon{width:54px;height:54px;border-radius:50%;display:grid;place-items:center;margin:0 auto 12px;background:#dff7ed;color:#078b6b;font-size:27px;font-weight:900}.hv-assignment-wizard-publish h2{font-size:20px;font-weight:950}.hv-assignment-wizard-publish>p{font-size:12px;color:#627987;margin:5px 0 15px}.hv-wizard-summary-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;text-align:left}.hv-wizard-summary-grid>div{padding:10px;border-radius:9px;background:#f2f7f9}.hv-wizard-summary-grid small,.hv-wizard-summary-grid b{display:block}.hv-wizard-summary-grid small{font-size:9px;color:#738a94}.hv-wizard-summary-grid b{font-size:11px;color:#244b5d;margin-top:3px}.hv-assignment-wizard-footer{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 22px;background:#fff;border-top:1px solid #d9e5e9}.hv-assignment-wizard-footer>div{display:flex;gap:8px}.hv-wizard-cancel,.hv-wizard-secondary,.hv-wizard-primary{padding:11px 17px;border-radius:10px;font-size:11px;font-weight:900}.hv-wizard-cancel{color:#9a4b50;background:#fff0f1}.hv-wizard-secondary{border:1px solid #d2e0e5;background:#fff;color:#46616c}.hv-wizard-primary{background:#07886b;color:#fff}.hv-wizard-primary.hidden{display:none!important}.hv-wizard-success{margin-top:20px;padding:16px;border-radius:12px;background:#edfaf4;border:1px solid #bce8d3;text-align:left}.hv-wizard-success h3{font-size:15px;font-weight:950;color:#08734f}.hv-wizard-success p,.hv-wizard-success label{font-size:10px;color:#557468}.hv-wizard-success>div{display:flex;gap:7px;margin-top:7px}.hv-wizard-success input{flex:1;min-width:0;border:1px solid #c3dfd1;border-radius:8px;padding:8px;font-size:10px;background:white}.hv-wizard-success button{background:#087f61;color:white;border-radius:8px;padding:8px;font-size:10px;font-weight:900}
    @media(max-width:800px){.hv-short-grid-bubbles{gap:4px}.hv-short-bubble{width:23px;height:23px;min-width:23px;font-size:9px}.hv-short-grid{padding:8px}.hv-assignment-wizard-header{padding:9px 12px!important}.hv-assignment-wizard-body{padding:9px!important}.hv-assignment-wizard-split{grid-template-columns:1fr}.hv-assignment-wizard-steps{gap:4px;padding:9px 5px}.hv-assignment-wizard-steps>i{max-width:18px}.hv-assignment-wizard-steps button{grid-template-columns:25px auto;gap:0 5px}.hv-assignment-wizard-steps button b{width:24px;height:24px;font-size:9px}.hv-assignment-wizard-steps button strong{font-size:8px}.hv-assignment-wizard-steps button span{font-size:8px}.hv-assignment-wizard-footer{padding:9px 10px}.hv-wizard-cancel,.hv-wizard-secondary,.hv-wizard-primary{padding:10px 11px;font-size:10px}.hv-wizard-summary-grid{grid-template-columns:1fr}.hv-assignment-wizard-publish{margin:10px auto;padding:18px}}
  `;
  document.head.appendChild(style);
})();
