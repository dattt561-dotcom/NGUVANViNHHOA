/* Physics Hub 6.2.5.29 — secure exam configuration, teacher regrade and CTT tools.
 * Additive module. It does not replace or modify the teacher's parser / question splitter.
 */
(function (window, document) {
  'use strict';
  if (!window || !document) return;

  function byId(id) { return document.getElementById(id); }
  function appDb() { return window.SupabaseDB || (typeof SupabaseDB !== 'undefined' ? SupabaseDB : null); }
  function assignments() {
    try { if (typeof assignmentsData !== 'undefined' && Array.isArray(assignmentsData)) return assignmentsData; } catch (_) {}
    return Array.isArray(window.assignmentsData) ? window.assignmentsData : [];
  }
  function escape(value) {
    if (typeof window.escapeHtml === 'function') return window.escapeHtml(String(value == null ? '' : value));
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) { return ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]; });
  }
  function localInputToIso(value) {
    if (!value) return null;
    var date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
  }
  function isoToLocalInput(value) {
    if (!value) return '';
    var date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    var pad = function (n) { return String(n).padStart(2, '0'); };
    return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) + 'T' + pad(date.getHours()) + ':' + pad(date.getMinutes());
  }

  // Shared four-cell short-answer helpers used by the Exam Runner and legacy input surface.
  window.hvShortGridNormalize = function (value) {
    return String(value == null ? '' : value).trim().replace(/\./g, ',').replace(/[^0-9,\-]/g, '').replace(/(?!^)-/g, '').slice(0, 4);
  };
  window.hvShortGridCellLayout = function (value) {
    return window.hvShortGridNormalize(value).padEnd(4, ' ').slice(0, 4).split('');
  };
  window.hvShortGridCellInput = function (scope, index, column, value) {
    var root = document.querySelector('.hv-short-grid[data-hv-short-scope="' + String(scope || 'student') + '"][data-hv-short-index="' + Number(index) + '"]');
    if (!root) return false;
    var cells = Array.from(root.querySelectorAll('[data-hv-short-cell]'));
    var layout = window.hvShortGridCellLayout(cells.map(function (cell) { return cell.value || ''; }).join(''));
    layout[Number(column)] = String(value || '').slice(-1);
    var normalized = window.hvShortGridNormalize(layout.join(''));
    var next = window.hvShortGridCellLayout(normalized);
    cells.forEach(function (cell, i) { cell.value = next[i] === ' ' ? '' : next[i]; });
    var hidden = root.querySelector('[data-hv-short-value]'); if (hidden) hidden.value = normalized;
    try { root.dataset.hvShortCells = JSON.stringify(next); } catch (_) {}
    if (typeof window.hvQuizUpdateSheet === 'function') window.hvQuizUpdateSheet();
    return normalized;
  };

  window.hvExamWorkflowReadForm = function () {
    var num = function (id, fallback, min, max) {
      var el = byId(id), n = el ? Number(el.value) : fallback;
      return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
    };
    var val = function (id, fallback) { var el = byId(id); return el && el.value != null ? String(el.value) : fallback; };
    var checked = function (id, fallback) { var el = byId(id); return el ? !!el.checked : fallback; };
    return {
      start_time: localInputToIso(val('assignmentStartTime', '')),
      end_time: localInputToIso(val('assignmentEndTime', '')),
      max_attempts: Math.round(num('assignmentMaxAttempts', 1, 0, 20)),
      autoSubmitOnViolations: Math.round(num('assignmentAutoSubmitViolations', 0, 0, 20)),
      attempt_score_mode: val('assignmentAttemptScoreMode', 'highest'),
      show_score_mode: val('assignmentShowScoreMode', 'after_attempt'),
      show_answer_mode: val('assignmentShowAnswerMode', 'never'),
      answer_threshold: num('assignmentAnswerThreshold', 5, 0, 10),
      mcq_scoring_mode: val('assignmentMcqScoringMode', 'all_or_nothing'),
      tf_scoring_mode: val('assignmentTfScoringMode', 'progressive_01_025_05_1'),
      hide_wrong_answer_key: checked('assignmentHideWrongAnswerKey', true),
      shuffle_questions: checked('assignmentShuffleQuestions', false),
      shuffle_options: checked('assignmentShuffleOptions', false),
      tf_progressive: [0,1,2,3,4].map(function (index) { var el = byId('assignmentTfProgressive' + index); var fallback = Array.isArray(window.__hvTFProgressive) && window.__hvTFProgressive.length === 5 ? window.__hvTFProgressive[index] : [0,0.10,0.25,0.50,1.00][index]; var value = el ? Number(el.value) : Number(fallback); return Number.isFinite(value) ? Math.max(0, Math.min(1, value)) : 0; })
    };
  };

  window.hvExamWorkflowApplyForm = function (config) {
    config = config && typeof config === 'object' ? config : {};
    var setValue = function (id, value) { var el = byId(id); if (el && value != null) el.value = String(value); };
    var setCheck = function (id, value) { var el = byId(id); if (el) el.checked = !!value; };
    setValue('assignmentStartTime', isoToLocalInput(config.start_time || config.startTime));
    setValue('assignmentEndTime', isoToLocalInput(config.end_time || config.endTime));
    setValue('assignmentMaxAttempts', config.max_attempts != null ? config.max_attempts : (config.maxAttempts != null ? config.maxAttempts : 0));
    setValue('assignmentAutoSubmitViolations', config.autoSubmitOnViolations != null ? config.autoSubmitOnViolations : (config.auto_submit_on_violations != null ? config.auto_submit_on_violations : 0));
    setValue('assignmentAttemptScoreMode', config.attempt_score_mode || config.attemptScoreMode || 'highest');
    setValue('assignmentShowScoreMode', config.show_score_mode || config.showScoreMode || 'never');
    setValue('assignmentShowAnswerMode', config.show_answer_mode || config.showAnswerMode || 'never');
    setValue('assignmentAnswerThreshold', config.answer_threshold != null ? config.answer_threshold : (config.answerThreshold != null ? config.answerThreshold : 5));
    setValue('assignmentMcqScoringMode', config.mcq_scoring_mode || config.mcqScoringMode || 'all_or_nothing');
    setValue('assignmentTfScoringMode', config.tf_scoring_mode || config.tfScoringMode || 'progressive_01_025_05_1');
    var progressive = Array.isArray(config.tf_progressive) && config.tf_progressive.length === 5 ? config.tf_progressive : [0, 0.10, 0.25, 0.50, 1.00];
    window.__hvTFProgressive = progressive.map(function (value) { var n = Number(value); return Number.isFinite(n) ? Math.max(0, Math.min(1, n)) : 0; });
    window.__hvTFProgressive.forEach(function (value, index) { setValue('assignmentTfProgressive' + index, value); });
    setCheck('assignmentHideWrongAnswerKey', config.hide_wrong_answer_key != null ? config.hide_wrong_answer_key : (config.hideWrongAnswerKey != null ? config.hideWrongAnswerKey : true));
    setCheck('assignmentShuffleQuestions', config.shuffle_questions != null ? config.shuffle_questions : config.shuffleQuestions);
    setCheck('assignmentShuffleOptions', config.shuffle_options != null ? config.shuffle_options : config.shuffleOptions);
  };

  // Compose the additional configuration into the existing builder's examConfig.
  // The parser itself and the AST import adapter are intentionally untouched.
  var oldOpenAdd = window.openAddAssignmentModal;
  if (typeof oldOpenAdd === 'function') {
    window.openAddAssignmentModal = function () {
      var result = oldOpenAdd.apply(this, arguments);
      window.hvExamWorkflowApplyForm({ max_attempts: 1, show_score_mode: 'after_attempt', show_answer_mode: 'never', hide_wrong_answer_key: true, mcq_scoring_mode: 'all_or_nothing', tf_scoring_mode: 'progressive_01_025_05_1', attempt_score_mode: 'highest' });
      return result;
    };
  }
  var oldOpenEdit = window.openEditAssignmentModal;
  if (typeof oldOpenEdit === 'function') {
    window.openEditAssignmentModal = function (id) {
      var result = oldOpenEdit.apply(this, arguments);
      var item = assignments().find(function (a) { return String(a.id) === String(id); });
      window.hvExamWorkflowApplyForm(item && (item.examConfig || item.exam_config) || {});
      return result;
    };
  }

  function selectedAssignmentId() {
    var el = byId('hvExamToolsAssignment');
    return el ? String(el.value || '') : '';
  }
  function requireTeacher() {
    var allowed = false;
    try { allowed = typeof window.isTeacherRole === 'function' && window.isTeacherRole(); } catch (_) {}
    try { allowed = allowed || (typeof window.isSuperAdmin === 'function' && window.isSuperAdmin()); } catch (_) {}
    if (!allowed) { window.showToast && window.showToast('Chức năng này chỉ dành cho giáo viên.', 'error'); return false; }
    var db = appDb();
    if (!db || !db.client || !db.online) { window.showToast && window.showToast('Cần kết nối Supabase để tải kết quả thi.', 'error'); return false; }
    return true;
  }
  function getExamOptions() {
    return assignments().filter(function (a) {
      return a && (Array.isArray(a.questions) && a.questions.length || Array.isArray(a.mcqs) && a.mcqs.length || Array.isArray(a.tfs) && a.tfs.length || Array.isArray(a.shortAnswers) && a.shortAnswers.length);
    });
  }
  window.hvExamWorkflowPopulateTools = function () {
    var select = byId('hvExamToolsAssignment');
    if (!select) return;
    var previous = select.value;
    var rows = getExamOptions();
    select.innerHTML = '<option value="">Chọn bài thi để thống kê</option>' + rows.map(function (a) {
      return '<option value="' + escape(a.id) + '">' + escape(a.title || a.topic || a.id) + '</option>';
    }).join('');
    if (rows.some(function (a) { return String(a.id) === previous; })) select.value = previous;
  };

  function setPrivateRuntimeField(target, key, value) {
    // These values are fetched on demand from the teacher-only RPC. Keep them
    // non-enumerable so saveLocalData()/JSON exports cannot copy private grades.
    try {
      Object.defineProperty(target, key, { value: value, writable: true, configurable: true, enumerable: false });
    } catch (_) { target[key] = value; }
  }

  window.hvTeacherGetAssignmentGrades = async function (assignmentId) {
    if (!requireTeacher()) throw new Error('Không có quyền hoặc chưa kết nối Supabase.');
    var id = String(assignmentId || selectedAssignmentId());
    if (!id) throw new Error('Hãy chọn bài thi trước.');
    var db = appDb();
    var response = await db.client.rpc('hv_teacher_get_assignment_grades', { p_assignment_id: id });
    if (response.error) throw response.error;
    var result = response.data || {};
    var rows = Array.isArray(result.rows) ? result.rows : [];
    var localSubs = window.submissionsData || (typeof submissionsData !== 'undefined' ? submissionsData : []);
    rows.forEach(function (row) {
      var local = localSubs.find(function (sub) { return String(sub.id) === String(row.submission_id); });
      if (!local) return;
      local.status = row.status || local.status;
      setPrivateRuntimeField(local, 'examGradeServer', row.server_graded === true);
      setPrivateRuntimeField(local, 'teacherScore', row.score == null ? null : Number(row.score));
      setPrivateRuntimeField(local, 'examMaxScore', row.max_score == null ? null : Number(row.max_score));
      setPrivateRuntimeField(local, 'examEarnedScore', row.earned_score == null ? null : Number(row.earned_score));
      setPrivateRuntimeField(local, 'essayScore', row.essay_score == null ? null : Number(row.essay_score));
      setPrivateRuntimeField(local, 'teacherComment', row.teacher_comment || local.teacherComment || '');
      setPrivateRuntimeField(local, 'questionResults', Array.isArray(row.question_results) ? row.question_results : []);
      setPrivateRuntimeField(local, 'examGradeLoaded', true);
    });
    return rows;
  };

  window.hvTeacherRegradeAssignment = async function (assignmentId) {
    if (!requireTeacher()) return false;
    var id = String(assignmentId || selectedAssignmentId());
    if (!id) { window.showToast && window.showToast('Hãy chọn bài thi cần chấm lại.', 'info'); return false; }
    if (typeof window.showConfirm === 'function') {
      return new Promise(function (resolve) {
        window.showConfirm('Chấm lại toàn bộ lớp?', 'Hệ thống sẽ tính lại điểm tự động từ đáp án gốc hiện tại cho tất cả bài đã nộp. Điểm được giữ riêng trên máy chủ, không tự công bố cho học sinh.', async function () {
          try { resolve(await runRegrade(id)); } catch (error) { window.showToast && window.showToast('Chấm lại thất bại: ' + String(error.message || error).slice(0, 180), 'error'); resolve(false); }
        });
      });
    }
    return runRegrade(id);
  };
  async function runRegrade(id) {
    var db = appDb();
    var response = await db.client.rpc('hv_teacher_regrade_assignment', { p_assignment_id: id });
    if (response.error) throw response.error;
    var count = Number(response.data && response.data.regraded_count) || 0;
    await window.hvTeacherRefreshAssignmentGrades(id, true);
    window.showToast && window.showToast('Đã chấm lại ' + count + ' bài trên máy chủ.', 'success');
    return true;
  }
  window.hvTeacherRefreshAssignmentGrades = async function (assignmentId, quiet) {
    try {
      var rows = await window.hvTeacherGetAssignmentGrades(assignmentId || selectedAssignmentId());
      if (typeof window.renderSubmissionsTable === 'function') window.renderSubmissionsTable();
      if (!quiet) window.showToast && window.showToast('Đã tải điểm máy chủ cho ' + rows.length + ' bài nộp.', 'success');
      return rows;
    } catch (error) {
      window.showToast && window.showToast('Không tải được điểm máy chủ: ' + String(error.message || error).slice(0, 180), 'error');
      return false;
    }
  };
  window.hvTeacherRefreshSelectedAssignmentGrades = function () { return window.hvTeacherRefreshAssignmentGrades(selectedAssignmentId()); };
  window.hvTeacherRegradeSelectedAssignment = function () { return window.hvTeacherRegradeAssignment(selectedAssignmentId()); };

  window.hvComputeExamCTT = function (rows) {
    rows = Array.isArray(rows) ? rows : [];
    var valid = rows.filter(function (row) { return row && row.status === 'GRADED' && row.score != null && Number.isFinite(Number(row.score)) && Array.isArray(row.question_results); });
    var ordered = valid.slice().sort(function (a, b) { return Number(b.score || 0) - Number(a.score || 0); });
    var band = Math.max(1, Math.ceil(ordered.length * 0.27));
    var high = ordered.slice(0, band), low = ordered.slice(Math.max(0, ordered.length - band));
    var items = new Map();
    valid.forEach(function (row) {
      (row.question_results || []).forEach(function (q) {
        var add = function (key, correct) {
          if (!items.has(key)) items.set(key, { key: key, n: 0, correct: 0, highN: 0, highCorrect: 0, lowN: 0, lowCorrect: 0 });
          var item = items.get(key); item.n++; if (correct) item.correct++;
        };
        if (q.type === 'tf_group' && Array.isArray(q.statements)) {
          q.statements.forEach(function (st) { add('TF-' + st.index, st.correct === true); });
        } else add(String(q.type || 'Q').toUpperCase() + '-' + q.index, q.correct === true);
      });
    });
    function countBand(group, isHigh) {
      group.forEach(function (row) {
        (row.question_results || []).forEach(function (q) {
          var entries = q.type === 'tf_group' && Array.isArray(q.statements)
            ? q.statements.map(function (st) { return { key: 'TF-' + st.index, correct: st.correct === true }; })
            : [{ key: String(q.type || 'Q').toUpperCase() + '-' + q.index, correct: q.correct === true }];
          entries.forEach(function (entry) {
            var item = items.get(entry.key); if (!item) return;
            if (isHigh) { item.highN++; if (entry.correct) item.highCorrect++; }
            else { item.lowN++; if (entry.correct) item.lowCorrect++; }
          });
        });
      });
    }
    countBand(high, true); countBand(low, false);
    return Array.from(items.values()).sort(function (a, b) { return a.key.localeCompare(b.key, 'vi'); }).map(function (item) {
      var p = item.n ? item.correct / item.n : 0;
      var discrimination = (item.highN ? item.highCorrect / item.highN : 0) - (item.lowN ? item.lowCorrect / item.lowN : 0);
      return { question: item.key, attempts: item.n, p_value: Number(p.toFixed(3)), discrimination: Number(discrimination.toFixed(3)), correct_count: item.correct };
    });
  };

  window.hvExportExamCTT = async function (assignmentId) {
    try {
      var rows = await window.hvTeacherGetAssignmentGrades(assignmentId || selectedAssignmentId());
      if (!rows.length) { window.showToast && window.showToast('Chưa có bài nộp đã chấm tự động để phân tích.', 'info'); return false; }
      var stats = window.hvComputeExamCTT(rows);
      if (!stats.length) { window.showToast && window.showToast('Bài thi chưa có dữ liệu phân tích câu hỏi.', 'info'); return false; }
      var csvRows = [['Câu hỏi', 'Số lượt', 'Độ khó p-value', 'Độ phân biệt', 'Số trả lời đúng']].concat(stats.map(function (s) { return [s.question, s.attempts, s.p_value, s.discrimination, s.correct_count]; }));
      var baseName = 'PHYSICS_HUB_CTT_' + String(assignmentId || selectedAssignmentId()).replace(/[^a-z0-9_-]/gi, '_');
      if (!window.XLSX && typeof hvEnsure === 'function') { try { await hvEnsure('xlsx'); } catch (_) {} }
      if (window.XLSX && window.XLSX.utils && typeof window.XLSX.writeFile === 'function') {
        var wb = window.XLSX.utils.book_new();
        var ws = window.XLSX.utils.aoa_to_sheet(csvRows);
        ws['!cols'] = [{ wch: 18 }, { wch: 12 }, { wch: 18 }, { wch: 18 }, { wch: 18 }];
        if (stats.length) ws['!autofilter'] = { ref: window.XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: stats.length, c: 4 } }) };
        window.XLSX.utils.book_append_sheet(wb, ws, 'Thong_ke_CTT');
        window.XLSX.writeFile(wb, baseName + '.xlsx', { compression: true });
        window.showToast && window.showToast('Đã xuất Excel CTT cho ' + stats.length + ' câu.', 'success');
        return stats;
      }
      var csv = '\uFEFF' + csvRows.map(function (row) { return row.map(function (value) { return '"' + String(value == null ? '' : value).replace(/"/g, '""') + '"'; }).join(','); }).join('\r\n');
      var blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      var url = URL.createObjectURL(blob), link = document.createElement('a');
      link.href = url; link.download = baseName + '.csv';
      document.body.appendChild(link); link.click(); link.remove(); URL.revokeObjectURL(url);
      window.showToast && window.showToast('Đã xuất CSV CTT cho ' + stats.length + ' câu (Excel engine chưa khả dụng).', 'success');
      return stats;
    } catch (error) {
      window.showToast && window.showToast('Không xuất được CTT: ' + String(error.message || error).slice(0, 180), 'error');
      return false;
    }
  };
  window.hvExportExamCTTSelectedAssignment = function () { return window.hvExportExamCTT(selectedAssignmentId()); };

  window.hvShowExamPerformanceSummary = async function (assignmentId) {
    try {
      var id = String(assignmentId || selectedAssignmentId());
      if (!id) { window.showToast && window.showToast('Hãy chọn bài thi trước.', 'info'); return false; }
      var rows = await window.hvTeacherGetAssignmentGrades(id);
      var assignment = assignments().find(function (a) { return String(a.id) === id; });
      var valid = rows.filter(function (r) { return r && r.score != null && Number.isFinite(Number(r.score)); });
      var values = valid.map(function (r) { return Number(r.score); });
      var average = values.length ? values.reduce(function (a, b) { return a + b; }, 0) / values.length : null;
      var min = values.length ? Math.min.apply(null, values) : null;
      var max = values.length ? Math.max.apply(null, values) : null;
      var roster = [];
      try { if (typeof window.getStudentsByClass === 'function' && assignment) roster = window.getStudentsByClass(assignment.classId) || []; } catch (_) {}
      if (!roster.length && assignment && Array.isArray(window.studentsData)) roster = window.studentsData.filter(function (s) { return String(s.classId || s.class_id) === String(assignment.classId); });
      var submittedIds = new Set(rows.map(function (r) { return String(r.student_id || r.studentId || ''); }));
      (window.submissionsData || []).filter(function (s) { return String(s.assignmentId || s.assignment_id) === id; }).forEach(function (s) { submittedIds.add(String(s.studentId || s.student_id || '')); });
      var missing = roster.filter(function (st) { return !submittedIds.has(String(st.id || st.studentId || st.student_id || '')); });
      var ctt = window.hvComputeExamCTT ? window.hvComputeExamCTT(rows) : [];
      var hardest = ctt.slice().sort(function (a, b) { return Number(a.p_value) - Number(b.p_value); }).slice(0, 8);
      var root = document.getElementById('hvExamPerformanceSummary');
      if (!root) { root = document.createElement('div'); root.id = 'hvExamPerformanceSummary'; root.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:rgba(10,24,35,.68);display:flex;align-items:center;justify-content:center;padding:12px;'; document.body.appendChild(root); }
      root.innerHTML = '<section style="width:min(850px,100%);max-height:92dvh;overflow:auto;background:#fff;border-radius:16px;padding:16px;color:#173548;box-shadow:0 20px 70px rgba(0,0,0,.3)"><header style="display:flex;justify-content:space-between;gap:10px;align-items:center"><div><b style="font-size:15px">'+escape(assignment && (assignment.title || assignment.topic) || 'Phân tích bài thi')+'</b><p style="font-size:10px;color:#67808d;margin:4px 0 0">Thống kê từ điểm server đã tải · '+valid.length+' bài có điểm</p></div><button type="button" data-hv-close-summary style="border:1px solid #d6e2e8;border-radius:9px;padding:8px 11px">Đóng</button></header><div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:14px 0"><div style="background:#edf8f4;padding:12px;border-radius:10px"><small>Điểm trung bình</small><b style="display:block;font-size:22px">'+(average==null?'—':average.toFixed(2))+'</b></div><div style="background:#eef5fb;padding:12px;border-radius:10px"><small>Điểm cao nhất</small><b style="display:block;font-size:22px">'+(max==null?'—':max.toFixed(2))+'</b></div><div style="background:#fff5ed;padding:12px;border-radius:10px"><small>Điểm thấp nhất</small><b style="display:block;font-size:22px">'+(min==null?'—':min.toFixed(2))+'</b></div></div><h3 style="font-size:12px;font-weight:900;margin:14px 0 7px">Câu có tỷ lệ trả lời đúng thấp nhất</h3><div style="display:grid;gap:5px">'+(hardest.length?hardest.map(function(q){var incorrect=100*(1-Number(q.p_value));return '<div style="display:grid;grid-template-columns:70px 1fr 60px;gap:8px;align-items:center;font-size:10px"><b>'+escape(q.question)+'</b><div style="height:8px;background:#e8eef1;border-radius:99px;overflow:hidden"><span style="display:block;height:100%;width:'+Math.max(0,Math.min(100,incorrect))+'%;background:#d97757"></span></div><span style="text-align:right">Sai '+incorrect.toFixed(1)+'%</span></div>';}).join(''):'<p style="font-size:10px;color:#778b95">Chưa đủ dữ liệu câu hỏi để phân tích.</p>')+'</div><h3 style="font-size:12px;font-weight:900;margin:16px 0 7px">Học sinh chưa nộp ('+missing.length+')</h3><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:6px">'+(missing.length?missing.map(function(st){return '<div style="background:#fff8eb;border:1px solid #f1ddb4;padding:8px;border-radius:8px;font-size:10px"><b>'+escape(st.name||st.student_name||'Học sinh')+'</b><small style="display:block;color:#778b95">'+escape(st.id||st.studentId||st.student_id||'')+'</small></div>';}).join(''):'<p style="font-size:10px;color:#15805d">Không còn học sinh trong roster chưa nộp.</p>')+'</div></section>';
      root.onclick = function (event) { if (event.target === root || event.target.closest('[data-hv-close-summary]')) root.remove(); };
      return { average: average, highest: max, lowest: min, missing: missing, hardest: hardest };
    } catch (error) {
      window.showToast && window.showToast('Không tạo được thống kê: ' + String(error.message || error).slice(0, 180), 'error');
      return false;
    }
  };
  window.hvExportExamResultsSelectedAssignment = async function (assignmentId) {
    try {
      var id = String(assignmentId || selectedAssignmentId());
      if (!id) { window.showToast && window.showToast('Hãy chọn bài thi để xuất bảng điểm.', 'info'); return false; }
      var rows = await window.hvTeacherGetAssignmentGrades(id);
      if (!rows.length) { window.showToast && window.showToast('Bài thi chưa có bài nộp.', 'info'); return false; }
      var gradeRows = [['Họ tên','Mã học sinh','Lớp','Trạng thái','Điểm / 10','Điểm thô','Thời điểm nộp']].concat(rows.map(function(r){return [r.student_name||'',r.student_id||'',r.class_id||'',r.status||'',r.score==null?'':Number(r.score),r.earned_score==null?'':Number(r.earned_score),r.created_at||''];}));
      var assignment = assignments().find(function(a){return String(a.id)===id;});
      var roster = [];try{if(assignment&&typeof window.getStudentsByClass==='function')roster=window.getStudentsByClass(assignment.classId)||[];}catch(_){}
      var submitted = new Set(rows.map(function(r){return String(r.student_id||'');}));
      var missingRows = [['Họ tên','Mã học sinh','Lớp']].concat(roster.filter(function(st){return !submitted.has(String(st.id||st.studentId||st.student_id||''));}).map(function(st){return [st.name||st.student_name||'',st.id||st.studentId||st.student_id||'',st.classId||st.class_id||''];}));
      var base = 'PHYSICS_HUB_BANG_DIEM_'+id.replace(/[^a-z0-9_-]/gi,'_');
      if (!window.XLSX && typeof hvEnsure === 'function') { try { await hvEnsure('xlsx'); } catch (_) {} }
      if (window.XLSX && window.XLSX.utils && typeof window.XLSX.writeFile === 'function') {
        var wb=window.XLSX.utils.book_new(),ws=window.XLSX.utils.aoa_to_sheet(gradeRows),wm=window.XLSX.utils.aoa_to_sheet(missingRows);
        ws['!cols']=[{wch:28},{wch:20},{wch:18},{wch:16},{wch:12},{wch:12},{wch:24}];
        window.XLSX.utils.book_append_sheet(wb,ws,'Bang_diem');window.XLSX.utils.book_append_sheet(wb,wm,'Chua_nop');window.XLSX.writeFile(wb,base+'.xlsx',{compression:true});
        window.showToast&&window.showToast('Đã xuất Excel bảng điểm và danh sách chưa nộp.','success');return true;
      }
      var all=[['DANH SÁCH ĐIỂM'],...gradeRows,[''],['HỌC SINH CHƯA NỘP'],...missingRows];var csv='\uFEFF'+all.map(function(row){return row.map(function(v){return '"'+String(v==null?'':v).replace(/"/g,'""')+'"';}).join(',');}).join('\r\n');var blob=new Blob([csv],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=base+'.csv';document.body.appendChild(link);link.click();link.remove();URL.revokeObjectURL(url);window.showToast&&window.showToast('Đã xuất CSV bảng điểm.','success');return true;
    } catch(error){window.showToast&&window.showToast('Không xuất được bảng điểm: '+String(error.message||error).slice(0,180),'error');return false;}
  };


  // Private server grades must never pass through the legacy grade editor.
  // The old editor writes public.submissions.score and can therefore reveal
  // a score before the assignment's release policy allows it.
  var oldOpenGradeSubmissionModal = window.openGradeSubmissionModal;
  var oldSaveGradeSubmission = window.saveGradeSubmission;
  var oldOpenReadingView = window.openReadingView;

  function currentSubmissionList() {
    try { if (typeof submissionsData !== 'undefined' && Array.isArray(submissionsData)) return submissionsData; } catch (_) {}
    return Array.isArray(window.submissionsData) ? window.submissionsData : [];
  }
  function findSubmission(id) {
    return currentSubmissionList().find(function (row) { return String(row.id) === String(id); }) || null;
  }
  function findAssignment(id) {
    return assignments().find(function (row) { return String(row.id) === String(id); }) || null;
  }
  function isExamSubmission(sub) {
    if (!sub || !sub.assignmentId) return false;
    var assignment = findAssignment(sub.assignmentId);
    if (!assignment) return false;
    if (typeof window.hvIsQuizAssignment === 'function') {
      try { if (window.hvIsQuizAssignment(assignment)) return true; } catch (_) {}
    }
    var kind = String(assignment.assignmentType || assignment.assignment_type || assignment.type || '').toLowerCase();
    var data = assignment.data && typeof assignment.data === 'object' ? assignment.data : {};
    var questions = assignment.questions || data.questions;
    return (Array.isArray(questions) && questions.length > 0) ||
      (Array.isArray(assignment.mcqs) && assignment.mcqs.length > 0) ||
      (Array.isArray(assignment.tfs) && assignment.tfs.length > 0) ||
      (Array.isArray(assignment.shortAnswers) && assignment.shortAnswers.length > 0) ||
      (Array.isArray(data.mcqs) && data.mcqs.length > 0) ||
      (Array.isArray(data.tfs) && data.tfs.length > 0) ||
      (Array.isArray(data.shortAnswers) && data.shortAnswers.length > 0) ||
      ['quiz','exam','test','assessment','trac_nghiem','thi'].indexOf(kind) >= 0 ||
      !!(assignment.examConfig || assignment.exam_config);
  }
  function missingExamRpc(error) {
    var code = String(error && error.code || '');
    var message = String(error && (error.message || error.details) || error || '').toLowerCase();
    return code === 'PGRST202' || code === '42883' ||
      (message.indexOf('could not find the function') >= 0) ||
      (message.indexOf('function') >= 0 && (message.indexOf('does not exist') >= 0 || message.indexOf('schema cache') >= 0));
  }
  function scoreControls() {
    var input = byId('modalGradeScore');
    var save = null;
    try { save = document.querySelector('#gradeSubmissionModal button[onclick="saveGradeSubmission()"]'); } catch (_) {}
    return { input: input, save: save };
  }
  function setGradeModalMessage(message, isError) {
    var box = byId('aiEvaluationResult');
    if (!box) return;
    box.textContent = message;
    box.style.color = isError ? '#b91c1c' : '#0f766e';
  }
  function presentGradeModal(id) {
    if (typeof oldOpenGradeSubmissionModal !== 'function') return false;
    var sub = findSubmission(id);
    if (!sub) return false;
    var result = oldOpenGradeSubmissionModal.call(window, id);
    var controls = scoreControls();
    var input = controls.input;
    var label = input && input.parentElement ? input.parentElement.querySelector('label') : null;
    var isEssay = sub.status === 'PENDING_ESSAY' || sub.essayScore != null;
    if (sub.examGradeServer === true && !isEssay) {
      if (input) { input.value = ''; input.disabled = true; }
      if (controls.save) controls.save.disabled = true;
      if (label) label.textContent = 'Điểm tự động từ máy chủ (chỉ đọc)';
      setGradeModalMessage('Đây là bài thi đã được máy chủ chấm. Không thể ghi đè bằng màn hình chấm bài tự luận cũ. Hãy dùng nút “Chấm lại toàn bộ lớp” sau khi sửa đáp án/thang điểm.', false);
      return result;
    }
    if (isEssay && isExamSubmission(sub)) {
      if (input) {
        input.disabled = false;
        input.value = sub.essayScore == null ? '' : String(sub.essayScore);
        input.placeholder = 'Điểm tự luận 0–10';
      }
      if (controls.save) controls.save.disabled = false;
      if (label) label.textContent = 'Điểm thành phần tự luận (0–10; máy chủ tự cộng điểm khách quan)';
      setGradeModalMessage(sub.essayScore == null
        ? 'Máy chủ đã chấm phần khách quan. Nhập điểm riêng cho phần tự luận; tổng điểm sẽ được tính lại an toàn trên Supabase.'
        : 'Đang sửa điểm thành phần tự luận đã chấm. Máy chủ sẽ thay thế điểm cũ, không cộng trùng lần chấm trước.', false);
    } else {
      if (input) input.disabled = false;
      if (controls.save) controls.save.disabled = false;
      if (label) label.textContent = 'Điểm (0–10)';
    }
    return result;
  }

  if (typeof oldOpenGradeSubmissionModal === 'function') {
    window.openGradeSubmissionModal = async function (id) {
      var sub = findSubmission(id);
      if (!sub || !isExamSubmission(sub)) return oldOpenGradeSubmissionModal.apply(this, arguments);
      if (sub.examGradeLoaded === true) return presentGradeModal(id);
      try {
        await window.hvTeacherGetAssignmentGrades(sub.assignmentId);
      } catch (error) {
        if (missingExamRpc(error)) {
          // Safe legacy compatibility only while the server-grading migration is absent.
          sub.examGradeLoaded = false;
          return oldOpenGradeSubmissionModal.apply(this, arguments);
        }
        window.showToast && window.showToast('Không tải được trạng thái chấm thi từ Supabase: ' + String(error.message || error).slice(0, 180), 'error');
        return false;
      }
      return presentGradeModal(id);
    };
  }

  if (typeof oldSaveGradeSubmission === 'function') {
    window.saveGradeSubmission = async function () {
      var activeId = null;
      try { if (typeof activeSubmissionId !== 'undefined') activeId = activeSubmissionId; } catch (_) {}
      var sub = findSubmission(activeId);
      if (!sub) return oldSaveGradeSubmission.apply(this, arguments);
      var protectedEssay = isExamSubmission(sub) &&
        (sub.examGradeServer === true || sub.status === 'PENDING_ESSAY' || sub.essayScore != null);
      if (!protectedEssay) return oldSaveGradeSubmission.apply(this, arguments);
      if (sub.examGradeServer === true && sub.status !== 'PENDING_ESSAY' && sub.essayScore == null) {
        window.showToast && window.showToast('Bài này đã được chấm tự động. Không được ghi điểm qua biểu mẫu cũ; hãy dùng “Chấm lại toàn bộ lớp”.', 'error');
        return false;
      }
      if (!requireTeacher()) return false;
      var scoreInput = byId('modalGradeScore'), commentInput = byId('modalGradeComment');
      var score = Number(scoreInput && scoreInput.value);
      if (!Number.isFinite(score) || score < 0 || score > 10) {
        window.showToast && window.showToast('Điểm thành phần tự luận phải từ 0 đến 10.', 'error');
        return false;
      }
      try {
        var db = appDb();
        var response = await db.client.rpc('hv_teacher_grade_exam_essay', {
          p_submission_id: String(sub.id), p_score: score,
          p_comment: String(commentInput && commentInput.value || '').trim()
        });
        if (response.error) throw response.error;
        var gradeResult = response.data || {};
        sub.status = 'GRADED';
        setPrivateRuntimeField(sub, 'examGradeServer', true);
        setPrivateRuntimeField(sub, 'teacherScore', gradeResult.score == null ? null : Number(gradeResult.score));
        setPrivateRuntimeField(sub, 'essayScore', gradeResult.essay_score == null ? score : Number(gradeResult.essay_score));
        if (gradeResult.max_score != null) setPrivateRuntimeField(sub, 'examMaxScore', Number(gradeResult.max_score));
        setPrivateRuntimeField(sub, 'teacherComment', String(commentInput && commentInput.value || '').trim());
        // Do not copy a private teacher comment into the enumerable/public submission row.
        // The protected reading view reads teacherComment directly from this runtime-only field.
        sub.score = null;
        sub.gradedAt = new Date().toISOString();
        // Keep private exam grades in memory only; re-fetch from the teacher RPC
        // after reload instead of copying the private grade payload into local storage.
        window.closeGradeSubmissionModal && window.closeGradeSubmissionModal();
        window.renderSubmissionsTable && window.renderSubmissionsTable();
        window.showToast && window.showToast('Đã lưu/sửa điểm tự luận trên máy chủ; điểm công khai vẫn tuân theo chính sách công bố.', 'success');
        return true;
      } catch (error) {
        window.showToast && window.showToast('Chấm/sửa điểm tự luận thất bại: ' + String(error.message || error).slice(0, 180), 'error');
        return false;
      }
    };
  }

  if (typeof oldOpenReadingView === 'function') {
    function renderPrivateReading(sub, args, ctx) {
      var result = oldOpenReadingView.apply(ctx, args);
      if (!sub || sub.examGradeServer !== true) return result;
      var badge = byId('readingViewStatus');
      var content = byId('readingViewContent');
      if (badge) {
        badge.className = 'badge-pill';
        badge.textContent = sub.status === 'PENDING_ESSAY'
          ? 'Đã chấm phần khách quan – chờ chấm tự luận'
          : (sub.teacherScore == null ? 'Đã chấm trên máy chủ' : 'Điểm tổng hợp nội bộ: ' + Number(sub.teacherScore).toFixed(2) + '/10');
      }
      if (content) {
        var note = document.createElement('div');
        note.className = 'glass-card rounded-3xl p-4 mt-3 border-l-4 border-cyan-500';
        if (sub.status === 'PENDING_ESSAY') {
          var earned = sub.examEarnedScore == null ? null : Number(sub.examEarnedScore);
          var max = sub.examMaxScore == null ? null : Number(sub.examMaxScore);
          note.textContent = 'Điểm khách quan tạm thời: ' + (earned == null || max == null ? 'đã lưu trên máy chủ' : earned.toFixed(2) + '/' + max.toFixed(2)) + '. Đang chờ giáo viên chấm phần tự luận.';
        } else {
          note.textContent = 'Điểm tổng hợp riêng trên máy chủ: ' + (sub.teacherScore == null ? 'chưa có' : Number(sub.teacherScore).toFixed(2) + '/10') +
            (sub.essayScore == null ? '' : ' • Điểm thành phần tự luận: ' + Number(sub.essayScore).toFixed(2) + '/10') +
            (sub.teacherComment ? ' • Nhận xét: ' + sub.teacherComment : '');
        }
        content.appendChild(note);
      }
      return result;
    }
    window.openReadingView = async function (id) {
      var sub = findSubmission(id);
      if (sub && isExamSubmission(sub) && sub.examGradeLoaded !== true) {
        try { await window.hvTeacherGetAssignmentGrades(sub.assignmentId); }
        catch (error) {
          if (!missingExamRpc(error)) {
            window.showToast && window.showToast('Không tải được điểm thi riêng từ Supabase: ' + String(error.message || error).slice(0, 180), 'error');
            return false;
          }
        }
      }
      return renderPrivateReading(sub, arguments, this);
    };
  }

  var oldRenderSubmissions = window.renderSubmissionsTable;
  if (typeof oldRenderSubmissions === 'function') {
    window.renderSubmissionsTable = function () {
      var result = oldRenderSubmissions.apply(this, arguments);
      try { window.hvExamWorkflowPopulateTools(); } catch (_) {}
      return result;
    };
  }
  try { window.hvExamWorkflowPopulateTools(); } catch (_) {}
})(window, document);
