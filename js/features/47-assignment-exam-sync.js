/* Physics Hub 6.2.5.20 — assignment Exam Runner, Auth linking and Realtime hardening.
   Uses the existing two-column parser, existing quiz UI, current profile/roster RPCs,
   and the existing sanitized student assignment view. No SQL/schema changes. */
(function (window, document) {
  'use strict';
  if (!window || !document) return;

  // Defensive global: page 12 and Realtime 36 can be loaded independently in old open tabs.
  if (!Array.isArray(window.classTeachersData)) window.classTeachersData = [];
  var classTeachersData = window.classTeachersData;
  try { if (typeof window.classTeachersData === 'undefined') window.classTeachersData = classTeachersData; } catch (_) {}

  // Core 03 exposes this singleton on window; retain a lexical fallback for
  // older open tabs where that bridge has not yet been refreshed.
  function hv47GetSupabaseDB() {
    var db = window.SupabaseDB || (typeof SupabaseDB !== 'undefined' ? SupabaseDB : null);
    if (db && !window.SupabaseDB) window.SupabaseDB = db;
    if (db && !db.client && typeof db.init === 'function') {
      try { db.init(); } catch (error) { console.warn('[PhysicsHub] Supabase lazy init failed', error); }
    }
    return db;
  }

  function hv47NormType(value) {
    return String(value || '').trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/gi, 'd').toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  }
  function hv47QuestionKind(q) {
    var t = hv47NormType(q && (q.type || q.legacyType || q.kind));
    if (['SINGLE_CHOICE', 'MULTIPLE_CHOICE', 'MCQ', 'TRAC_NGHIEM', 'TRAC_NGHIEM_1_DAP_AN', 'TRAC_NGHIEM_NHIEU_DAP_AN'].includes(t)) return 'mcq';
    if (['TRUE_FALSE', 'TRUEFALSE', 'TF', 'DUNG_SAI'].includes(t)) return 'tf';
    if (['SHORT_ANSWER', 'SHORTANSWER', 'FILL', 'FILL_IN', 'FILL_IN_THE_BLANK', 'NUMERIC_ANSWER', 'TRA_LOI_NGAN'].includes(t)) return 'short';
    if (['ESSAY', 'TU_LUAN', 'TU_LUAN_KHTN', 'LONG_ANSWER'].includes(t)) return 'essay';
    // Unknown question labels still stay in the runner; infer by their structural shape.
    if (q && (Array.isArray(q.subitems) || Array.isArray(q.statements))) return 'tf';
    if (q && Array.isArray(q.options) && q.options.length) return 'mcq';
    return 'essay';
  }
  function hv47StripKeys(value) {
    if (Array.isArray(value)) return value.map(hv47StripKeys);
    if (!value || typeof value !== 'object') return value;
    var denied = /^(?:correct|correct_answers|correct_answer|correctAnswer|is_correct|isCorrect|answer|answer_key|answerKey|grading|solution|teacherFeedback|explanation|aiAnswer|aiExplanation|key)$/i;
    var out = {};
    Object.keys(value).forEach(function (key) {
      if (denied.test(key)) return;
      var next = hv47StripKeys(value[key]);
      if (next !== undefined) out[key] = next;
    });
    return out;
  }
  function hv47IsMixed(a) {
    var t = hv47NormType(a && a.type);
    return ['HON_HOP', 'MIXED', 'EXAM_3_PART', 'EXAM3PART', 'EXAM_3_PARTS', 'EXAM_3PART'].includes(t);
  }
  function hv47Rich(value, assignment) {
    if (typeof window.hvQuizRichHTML === 'function') return window.hvQuizRichHTML(value || '', assignment);
    return typeof window.escapeHtml === 'function' ? window.escapeHtml(String(value || '')).replace(/\n/g, '<br>') : String(value || '');
  }
  function hv47BuildQuestionModel(assignment) {
    var a = assignment;
    if (!a || typeof a !== 'object') return [];
    if (Array.isArray(a.questions) && a.questions.length) {
      var questions = a.questions;
      // Student-safe client-side guard for older rows whose questions were saved before answer stripping.
      if (window.isStudentRole && window.isStudentRole()) {
        questions = hv47StripKeys(questions);
        a.questions = questions;
      }
      var mcqs = [], tfs = [], shorts = [], cards = [];
      questions.forEach(function (q, qi) {
        if (!q || typeof q !== 'object') return;
        var kind = hv47QuestionKind(q);
        var points = Math.max(.25, Math.min(10, Number(q.points) || 1));
        var parserSeq = Number.isInteger(q._parserSeq) ? q._parserSeq : qi;
        if (kind === 'mcq') {
          var options = (Array.isArray(q.options) ? q.options : []).map(function (option, oi) {
            if (typeof option === 'string') return option;
            return String(option && (option.content || option.text || option.value) || '');
          });
          var index = mcqs.length;
          mcqs.push({ text: String(q.text || q.stem || ''), options: options, multipleCorrect: hv47NormType(q.type) === 'MULTIPLE_CHOICE' || !!q.multipleCorrect, points: points, parserSeq: parserSeq, parserCardKey: q.id || null });
          cards.push({ kind: 'mcq', index: index, label: 'Câu ' + (qi + 1), text: q.text || '', question: q, parserSeq: parserSeq });
        } else if (kind === 'tf') {
          var sourceItems = Array.isArray(q.subitems) ? q.subitems : (Array.isArray(q.statements) ? q.statements : []);
          // Older assignment JSON may have only flattened tfs; match by parserSeq/card key.
          if (!sourceItems.length) {
            sourceItems = (Array.isArray(a.tfs) ? a.tfs : []).filter(function (item) {
              return (Number.isInteger(item.parserSeq) && item.parserSeq === parserSeq) || (q.id && String(item.parserCardKey || '') === String(q.id));
            }).map(function (item) { return { label: item.statementLabel, content: item.text, is_correct: null }; });
          }
          var indices = [];
          sourceItems.forEach(function (item, si) {
            var idx = tfs.length;
            tfs.push({ text: String(item && (item.content || item.text) || ''), parentText: String(q.text || q.stem || ''), sharedContext: String(q.shared_context || q.sharedContext || q.group_context || ''), statementLabel: String(item && item.label || String.fromCharCode(97 + si)), correct: null, points: points, parserSeq: parserSeq, parserStatementIndex: si, parserCardKey: q.id || null });
            indices.push(idx);
          });
          cards.push({ kind: 'tfGroup', indices: indices, label: 'Câu ' + (qi + 1), text: q.text || '', question: q, parserSeq: parserSeq });
        } else if (kind === 'short') {
          var si = shorts.length;
          shorts.push({ text: String(q.text || q.stem || ''), sharedContext: String(q.shared_context || q.sharedContext || q.group_context || ''), points: points, correctAnswer: '', parserSeq: parserSeq, parserCardKey: q.id || null });
          cards.push({ kind: 'short', index: si, label: 'Câu ' + (qi + 1), text: q.text || '', question: q, parserSeq: parserSeq });
        } else if (kind === 'essay') {
          cards.push({ kind: 'essay', index: cards.filter(function (x) { return x.kind === 'essay'; }).length, label: 'Câu ' + (qi + 1), text: q.text || q.stem || '', question: q, parserSeq: parserSeq });
        }
      });
      a.mcqs = mcqs;
      a.tfs = tfs;
      a.shortAnswers = shorts;
      a.__hvRunnerQuestionRefs = cards;
      return cards;
    }
    return null;
  }

  // Every canonical question payload, even a pure essay AST, routes to the Exam Runner.
  var hv47OldIsQuiz = window.hvIsQuizAssignment;
  window.hvIsQuizAssignment = function (assignment) {
    if (!assignment) return false;
    if (Array.isArray(assignment.questions) && assignment.questions.length) return true;
    if (hv47IsMixed(assignment)) return true;
    if ((Array.isArray(assignment.mcqs) && assignment.mcqs.some(function (q) { return q && String(q.text || '').trim(); })) ||
        (Array.isArray(assignment.tfs) && assignment.tfs.some(function (q) { return q && String(q.text || '').trim(); })) ||
        (Array.isArray(assignment.shortAnswers) && assignment.shortAnswers.some(function (q) { return q && String(q.text || '').trim(); }))) return true;
    return typeof hv47OldIsQuiz === 'function' ? !!hv47OldIsQuiz(assignment) : false;
  };

  var hv47OldQuestionRefs = window.hvQuizQuestionRefs;
  window.hvQuizQuestionRefs = function (assignment) {
    if (!assignment) return [];
    var canonical = hv47BuildQuestionModel(assignment);
    if (canonical) return canonical;
    var base = typeof hv47OldQuestionRefs === 'function' ? hv47OldQuestionRefs(assignment) : [];
    if (!hv47IsMixed(assignment)) return base;
    // Compatibility for older MIXED/EXAM_3_PART records that predate the canonical `questions` array.
    var grouped = [], tfGroups = new Map();
    base.forEach(function (ref) {
      if (ref.kind !== 'tf') { grouped.push(ref); return; }
      var item = (assignment.tfs || [])[ref.index] || {};
      var key = Number.isInteger(item.parserSeq) ? 'seq:' + item.parserSeq : (item.parentText ? 'parent:' + item.parentText : 'single:' + ref.index);
      if (!tfGroups.has(key)) {
        var group = { kind: 'tfGroup', indices: [], label: item.parentText || ref.label, text: item.parentText || item.text || '', parserSeq: item.parserSeq };
        tfGroups.set(key, group); grouped.push(group);
      }
      tfGroups.get(key).indices.push(ref.index);
    });
    return grouped;
  };

  var hv47OldInputName = window.hvQuizInputName;
  window.hvQuizInputName = function (kind, index) {
    if (kind === 'essay') return 'essay-' + index;
    return typeof hv47OldInputName === 'function' ? hv47OldInputName(kind, index) : kind + '-' + index;
  };

  var hv47OldIsAnswered = window.hvQuizIsAnswered;
  window.hvQuizIsAnswered = function (ref) {
    if (ref && ref.kind === 'tfGroup') {
      return Array.isArray(ref.indices) && ref.indices.length > 0 && ref.indices.every(function (index) {
        return !!document.querySelector('input[name="tf-' + index + '"]:checked');
      });
    }
    if (ref && ref.kind === 'essay') {
      var essay = document.querySelector('textarea[name="essay-' + ref.index + '"]');
      return !!(essay && String(essay.value || '').trim());
    }
    return typeof hv47OldIsAnswered === 'function' ? hv47OldIsAnswered(ref) : false;
  };

  var hv47OldRenderQuestion = window.hvRenderQuizQuestion;
  window.hvRenderQuizQuestion = function (ref, displayIndex) {
    var assignment = (window.assignmentsData || []).find(function (x) { return String(x.id) === String(window.hvQuizCurrentAssignmentId); });
    if (!assignment) return '';
    if (ref && ref.kind === 'tfGroup') {
      var indices = Array.isArray(ref.indices) ? ref.indices : [];
      var first = indices.length ? (assignment.tfs || [])[indices[0]] : null;
      var q = ref.question || null;
      var parent = String((q && (q.shared_context || q.sharedContext) || first && first.sharedContext) || '').trim();
      var stem = String((q && (q.text || q.stem) || first && first.parentText || ref.text) || '').trim();
      var points = Number(q && q.points || first && first.points) || 1;
      var items = indices.map(function (index) {
        var item = (assignment.tfs || [])[index] || {};
        var name = 'tf-' + index;
        var label = String(item.statementLabel || '');
        return '<div class="hv-quiz-tf-statement" style="border-top:1px solid rgba(127,127,127,.2);padding:10px 0;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:10px;align-items:start">' +
          '<div class="hv-quiz-question-text" style="font-size:13px"><b style="color:#087e83;margin-right:5px">' + (window.escapeHtml ? window.escapeHtml(label) : label) + ')</b>' + hv47Rich(item.text || item.content || '', assignment) + '</div>' +
          '<div class="hv-quiz-options hv-quiz-tf-options" style="display:flex;gap:6px;flex-wrap:wrap"><label class="hv-quiz-option"><input type="radio" name="' + name + '" value="true" onchange="hvQuizUpdateSheet()"><span class="hv-quiz-option-letter">Đ</span><span class="hv-quiz-option-content">Đúng</span><i class="fa-solid fa-check hv-quiz-option-check"></i></label><label class="hv-quiz-option"><input type="radio" name="' + name + '" value="false" onchange="hvQuizUpdateSheet()"><span class="hv-quiz-option-letter">S</span><span class="hv-quiz-option-content">Sai</span><i class="fa-solid fa-check hv-quiz-option-check"></i></label></div></div>';
      }).join('');
      return '<article id="hvQuizQuestion-' + displayIndex + '" class="hv-quiz-question-card hv-quiz-question-tf-group"><div class="hv-quiz-question-top"><span class="hv-quiz-question-number">Câu ' + (displayIndex + 1) + ' · Đúng/Sai</span><span class="hv-quiz-points">' + points + ' điểm</span></div>' +
        (parent ? '<div class="hv-short-context">' + hv47Rich(parent, assignment) + '</div>' : '') +
        '<div class="hv-quiz-question-text">' + hv47Rich(stem, assignment) + '</div><div class="hv-quiz-tf-statements">' + items + '</div></article>';
    }
    if (ref && ref.kind === 'essay') {
      var essayQ = ref.question || {};
      var context = String(essayQ.shared_context || essayQ.sharedContext || '').trim();
      return '<article id="hvQuizQuestion-' + displayIndex + '" class="hv-quiz-question-card hv-quiz-essay-card"><div class="hv-quiz-question-top"><span class="hv-quiz-question-number">Câu ' + (displayIndex + 1) + ' · Tự luận</span><span class="hv-quiz-points">' + (Number(essayQ.points) || 1) + ' điểm</span></div>' +
        (context ? '<div class="hv-short-context">' + hv47Rich(context, assignment) + '</div>' : '') +
        '<div class="hv-quiz-question-text">' + hv47Rich(ref.text || '', assignment) + '</div><textarea name="essay-' + ref.index + '" data-hv-essay-index="' + ref.index + '" rows="5" class="input-editorial w-full rounded-xl p-3 mt-3" placeholder="Trình bày câu trả lời…" oninput="hvQuizUpdateSheet()"></textarea></article>';
    }
    return typeof hv47OldRenderQuestion === 'function' ? hv47OldRenderQuestion(ref, displayIndex) : '';
  };

  // Preserve essay answers in the legacy submission column without touching the RPC contract.
  var hv47OldSubmit = window.handleStudentSubmitHomework;
  if (typeof hv47OldSubmit === 'function') {
    window.handleStudentSubmitHomework = async function (event) {
      var assignment = (window.assignmentsData || []).find(function (x) { return String(x.id) === String(window.currentAssignmentContext); });
      var essayValues = {}, essayLines = [];
      ((assignment && assignment.__hvRunnerQuestionRefs) || []).forEach(function (ref) {
        if (ref.kind !== 'essay') return;
        var field = document.querySelector('textarea[name="essay-' + ref.index + '"]');
        var answer = field ? String(field.value || '').trim() : '';
        essayValues['essay_' + ref.index] = answer || null;
        if (answer) essayLines.push(ref.label + ':\n' + answer);
      });
      var essayText = essayLines.join('\n\n');
      var db = hv47GetSupabaseDB(), originalRow = db && db.row && db.row.submissions, originalRpc = db && db.client && db.client.rpc;
      try {
        if (originalRow) db.row.submissions = function (submission) {
          var content = [String(submission.content || '').trim(), essayText].filter(Boolean).join('\n\n');
          var next = Object.assign({}, submission, { content: content, mcqAnswers: Object.assign({}, submission.mcqAnswers || {}, essayValues) });
          return originalRow.call(this, next);
        };
        if (originalRpc) db.client.rpc = function (name, args) {
          if (name === 'hv_student_submit' && args && args.p_payload) {
            args.p_payload.mcqAnswers = Object.assign({}, args.p_payload.mcqAnswers || {}, essayValues);
            args.p_payload.content = [String(args.p_payload.content || '').trim(), essayText].filter(Boolean).join('\n\n');
          }
          return originalRpc.apply(this, arguments);
        };
        var result = await hv47OldSubmit.call(this, event);
        if (essayText && window.submissionsData) {
          var latest = window.submissionsData.find(function (item) { return String(item.assignmentId || '') === String(assignment && assignment.id || '') && String(item.studentId || '') === String(window.currentUser && window.currentUser.studentId || ''); });
          if (latest) { latest.content = [String(latest.content || '').trim(), essayText].filter(Boolean).join('\n\n'); latest.mcqAnswers = Object.assign({}, latest.mcqAnswers || {}, essayValues); window.saveLocalData && window.saveLocalData(); }
        }
        return result;
      } finally {
        if (originalRow) db.row.submissions = originalRow;
        if (originalRpc) db.client.rpc = originalRpc;
      }
    };
  }

  // Handle the duplicate Auth account case: sign in, then let the existing secure RPC
  // link auth.uid()/email to the exact roster row matched by class code + full name.
  var hv47OldRegister = window.handleRegister;
  window.handleRegister = async function (event) {
    if (event && event.preventDefault) event.preventDefault();
    if (window.__hvRegisterRole !== 'student') {
      if (typeof hv47OldRegister === 'function') return hv47OldRegister.apply(this, arguments);
      return;
    }
    var name = String(document.getElementById('regStudentName') && document.getElementById('regStudentName').value || '').trim().replace(/\s+/g, ' ');
    var email = String(document.getElementById('regStudentEmail') && document.getElementById('regStudentEmail').value || '').trim().toLowerCase();
    var password = String(document.getElementById('regStudentPassword') && document.getElementById('regStudentPassword').value || '');
    var classCode = String(document.getElementById('regStudentClassCode') && document.getElementById('regStudentClassCode').value || '').trim().toUpperCase().replace(/\s+/g, '');
    if (name.length < 2 || name.length > 80 || !email || !classCode || password.length < 8) { window.showToast && window.showToast('Nhập họ tên, email, mật khẩu tối thiểu 8 ký tự và mã lớp.', 'error'); return; }
    var db = hv47GetSupabaseDB();
    if (!db || !db.online || !db.client) { window.showToast && window.showToast('Cần kết nối Supabase để tạo hoặc ghép tài khoản học sinh.', 'error'); return; }
    var duplicateAccount = false;
    try {
      var signup = await db.client.auth.signUp({ email: email, password: password, options: { data: { full_name: name, school: 'THCS & THPT Vĩnh Hòa' } } });
      var signupError = signup && signup.error;
      var identities = signup && signup.data && signup.data.user && signup.data.user.identities;
      if (!signupError && Array.isArray(identities) && identities.length === 0) signupError = { message: 'User already registered' };
      if (signupError) {
        var message = String(signupError.message || signupError);
        if (!/already registered|user already exists|already exists|duplicate user|email.*already/i.test(message)) throw signupError;
        duplicateAccount = true;
      }
      // Always sign in with the supplied password: signup may not return a session when email confirmation is enabled.
      var signed = await db.client.auth.signInWithPassword({ email: email, password: password });
      if (signed.error) throw new Error(duplicateAccount ? 'Email này đã có tài khoản. Mật khẩu không khớp hoặc tài khoản chưa thể đăng nhập: ' + signed.error.message : 'Tài khoản đã tạo nhưng chưa đăng nhập được: ' + signed.error.message);
      var user = signed.data && signed.data.user;
      if (!user || !user.id) throw new Error('Supabase Auth không trả về user hợp lệ.');
      // New cloud-first identity claim: the RPC verifies auth.uid() and auth.users.email
      // server-side, then writes students.user_id/email and profiles atomically.
      var joined = await db.client.rpc('claim_student_account', {
        p_full_name: name, p_class_code: classCode, p_email: String(user.email || email).trim().toLowerCase()
      });
      if (joined.error) throw joined.error;
      var row = joined.data || {};
      if (!row.ok || !row.student_id || !row.class_id) throw new Error('Supabase Auth đã đăng nhập nhưng RPC claim_student_account chưa liên kết thành công. Kiểm tra họ tên, mã lớp và email.');
      var profileCheck = await db.client.from('profiles').select('id,role,email,student_id,class_id,full_name').eq('id', user.id).maybeSingle();
      if (profileCheck.error) throw profileCheck.error;
      if (!profileCheck.data || String(profileCheck.data.role).toLowerCase() !== 'student'
          || String(profileCheck.data.student_id) !== String(row.student_id)
          || String(profileCheck.data.class_id) !== String(row.class_id)
          || String(profileCheck.data.email || '').toLowerCase() !== String(user.email || email).toLowerCase()) {
        throw new Error('RPC đã trả về nhưng hồ sơ profiles trên Supabase chưa xác nhận đúng liên kết học sinh.');
      }
      window.currentUser = { name: row.student_name || name, email: user.email || email, role: 'student', classId: row.class_id, studentId: row.student_id, authId: user.id, teacherCode: '', teachers: Array.isArray(row.teachers) ? row.teachers : [] };
      db.authUser = user;
      window.currentClassIdForUser = row.class_id;
      try { window.safeSetItem && window.safeSetItem('hv_session_token', ''); } catch (_) {}
      try { window.safeSessionSet && window.safeSessionSet('hv_current_user', JSON.stringify(window.currentUser)); } catch (_) {}
      await db.syncFromCloud();
      try { db.startRealtime(); } catch (rtError) { console.warn('[PhysicsHub] Realtime start after student linking failed', rtError); }
      try { window.hvSendAssignmentRealtime && window.hvSendAssignmentRealtime('student-account-linked', { classId: row.class_id, studentId: row.student_id }); } catch (rtError) { console.warn('[PhysicsHub] Student account Realtime broadcast failed', rtError); }
      window.hideAuth && window.hideAuth();
      setTimeout(function () {
        window.showApp && window.showApp(); window.setupNavigationByRole && window.setupNavigationByRole(); window.updateUserUI && window.updateUserUI();
        try { window.hvRefreshStudentAssignmentsFromCloud && window.hvRefreshStudentAssignmentsFromCloud(true); } catch (_) {}
        window.showToast && window.showToast((duplicateAccount ? 'Tài khoản đã tồn tại; đã xác minh và liên kết trên Cloud. ' : 'Đăng ký và liên kết Cloud thành công. ') + 'Chào ' + window.currentUser.name + '!', 'success');
      }, 180);
    } catch (error) {
      console.error('[PhysicsHub] Student signup/login/roster linking failed', error);
      try { await db.client.auth.signOut({ scope: 'local' }); } catch (_) {}
      window.showToast && window.showToast('Chưa thể kích hoạt tài khoản học sinh: ' + String(error && error.message || error).slice(0, 220), 'error');
    }
  };

  // The legacy roster screen reads `student_accounts`, but current Auth linking is stored
  // in `profiles`. Use the existing permission-checked RPC as the source of truth.
  function hv47CurrentRosterClassId() {
    var select = document.getElementById('cmClassSelect');
    return String((select && select.value) || window.cmClassId || '').trim();
  }
  async function hv47RefreshRosterStatus(classId) {
    var db = hv47GetSupabaseDB(), host = document.getElementById('cmStudentsView');
    if (!db || !db.client || !classId || !host) return;
    try {
      var result = await db.client.rpc('hv_teacher_class_roster', { p_class_id: String(classId) });
      if (result.error) throw result.error;
      var rows = Array.isArray(result.data) ? result.data : [];
      var map = new Map(rows.map(function (row) { return [String(row.id), !!row.has_account]; }));
      host.querySelectorAll('tbody tr').forEach(function (tr) {
        var cells = tr.querySelectorAll('td'); if (cells.length < 4) return;
        var studentId = String(cells[0].textContent || '').trim();
        if (!map.has(studentId)) return;
        var active = map.get(studentId), status = cells[3], emailCell = cells[2];
        status.textContent = active ? 'Đã kích hoạt' : 'Chưa có tài khoản';
        status.className = 'p-3';
        status.innerHTML = '<span class="inline-flex px-2 py-1 rounded-full text-[9px] font-bold ' + (active ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700') + '">' + (active ? 'Đã kích hoạt' : 'Chưa có tài khoản') + '</span>';
        if (active && (!String(emailCell.textContent || '').trim() || String(emailCell.textContent || '').trim() === '—')) {
          emailCell.textContent = 'Đã liên kết Supabase Auth';
          emailCell.title = 'Email và user ID được lưu an toàn trong profiles, liên kết bằng student_id.';
        }
      });
    } catch (error) {
      console.warn('[PhysicsHub] Could not refresh Auth-backed roster status', { classId: classId, error: error });
    }
  }
  var hv47OldRenderCmStudents = window.renderCmStudents;
  if (typeof hv47OldRenderCmStudents === 'function') {
    window.renderCmStudents = function () {
      var result = hv47OldRenderCmStudents.apply(this, arguments);
      var classId = hv47CurrentRosterClassId();
      if (classId) setTimeout(function () { hv47RefreshRosterStatus(classId); }, 0);
      return result;
    };
  }
  // Realtime is the fast path; this small authenticated RPC refresh is the
  // recovery path when a device sleeps or misses the account-linked broadcast.
  setInterval(function () {
    var host = document.getElementById('cmStudentsView');
    if (!host || !window.isTeacherRole || !window.isTeacherRole() || document.hidden) return;
    var classId = hv47CurrentRosterClassId();
    if (classId) hv47RefreshRosterStatus(classId);
  }, 12000);

  // Student password login must also claim the Auth identity in the cloud.
  // The teacher/admin branch stays delegated to the existing authentication handler.
  var hv47OldHandleLogin = window.handleLogin;
  window.handleLogin = async function (event) {
    if (window.__hvLoginRole !== 'student') {
      if (typeof hv47OldHandleLogin === 'function') return hv47OldHandleLogin.apply(this, arguments);
      return;
    }
    if (event && event.preventDefault) event.preventDefault();
    var email = String(document.getElementById('loginEmail') && document.getElementById('loginEmail').value || '').trim().toLowerCase();
    var password = String(document.getElementById('loginPassword') && document.getElementById('loginPassword').value || '');
    var classCode = String(document.getElementById('loginRoleCode') && document.getElementById('loginRoleCode').value || window.__hvPendingLoginCode || window.__hvPortalLoginCode || '').trim().toUpperCase().replace(/\\s+/g, '');
    var db = hv47GetSupabaseDB();
    if (db && (!db.client || !db.online) && typeof db.init === 'function' && (typeof navigator==='undefined' || navigator.onLine !== false)) {
      try { db.init(); } catch (initError) { console.warn('[PhysicsHub] Supabase init at student login failed', initError); }
    }
    if (!email || !password || !classCode) {
      window.showToast && window.showToast('Nhập email, mật khẩu và mã lớp để đăng nhập học sinh.', 'error');
      return;
    }
    if (!db || !db.client || !db.online) {
      window.showToast && window.showToast('Cần kết nối Supabase để đăng nhập học sinh.', 'error');
      return;
    }
    try {
      var signed = await db.client.auth.signInWithPassword({ email: email, password: password });
      if (signed.error) throw signed.error;
      var user = signed.data && signed.data.user;
      if (!user || !user.id || !user.email) throw new Error('Supabase Auth không trả về user hợp lệ.');
      var profileBefore = await db.client.from('profiles').select('id,role,full_name').eq('id', user.id).maybeSingle();
      if (profileBefore.error) throw profileBefore.error;
      if (!profileBefore.data || String(profileBefore.data.role || '').toLowerCase() !== 'student') {
        throw new Error('Tài khoản Auth chưa có hồ sơ vai trò học sinh được nhà trường cấp.');
      }
      var fullName = String(profileBefore.data.full_name || (user.user_metadata && user.user_metadata.full_name) || '').trim();
      if (fullName.length < 2) throw new Error('Hồ sơ Auth chưa có họ tên học sinh hợp lệ. Hãy liên hệ giáo viên.');
      var claimed = await db.client.rpc('claim_student_account', {
        p_full_name: fullName, p_class_code: classCode, p_email: String(user.email).trim().toLowerCase()
      });
      if (claimed.error) throw claimed.error;
      var row = claimed.data || {};
      if (!row.ok || !row.student_id || !row.class_id) throw new Error('RPC claim_student_account không xác nhận liên kết roster.');
      var profileAfter = await db.client.from('profiles').select('id,role,email,student_id,class_id,full_name').eq('id', user.id).maybeSingle();
      if (profileAfter.error) throw profileAfter.error;
      if (!profileAfter.data || String(profileAfter.data.role || '').toLowerCase() !== 'student'
          || String(profileAfter.data.student_id) !== String(row.student_id)
          || String(profileAfter.data.class_id) !== String(row.class_id)
          || String(profileAfter.data.email || '').toLowerCase() !== String(user.email).toLowerCase()) {
        throw new Error('Không xác minh được liên kết học sinh trong profiles sau RPC.');
      }
      window.currentUser = { name: row.student_name || profileAfter.data.full_name || fullName, email: user.email, role: 'student', classId: row.class_id, studentId: row.student_id, authId: user.id, teacherCode: '', teachers: Array.isArray(row.teachers) ? row.teachers : [] };
      window.currentClassIdForUser = row.class_id;
      db.authUser = user;
      try { window.safeSetItem && window.safeSetItem('hv_session_token', ''); } catch (_) {}
      try { window.safeSessionSet && window.safeSessionSet('hv_current_user', JSON.stringify(window.currentUser)); } catch (_) {}
      try { await db.syncFromCloud(); } catch (syncError) { console.warn('[PhysicsHub] Post-claim cloud sync incomplete', syncError); }
      try { db.startRealtime(); } catch (rtError) { console.warn('[PhysicsHub] Student Realtime start failed', rtError); }
      try { window.hvSendAssignmentRealtime && await window.hvSendAssignmentRealtime('student-account-linked', { classId: row.class_id, studentId: row.student_id }); } catch (_) {}
      window.hideAuth && window.hideAuth();
      window.showApp && window.showApp();
      window.setupNavigationByRole && window.setupNavigationByRole();
      window.updateUserUI && window.updateUserUI();
      try { if (typeof window.hvRefreshStudentAssignmentsFromCloud === 'function') await window.hvRefreshStudentAssignmentsFromCloud(true); } catch (_) {}
      window.showToast && window.showToast('Đã xác minh tài khoản và liên kết học sinh trên Supabase. Chào ' + window.currentUser.name + '!', 'success');
    } catch (error) {
      console.error('[PhysicsHub] Student Auth login/claim failed', error);
      try { await db.client.auth.signOut({ scope: 'local' }); } catch (_) {}
      window.showToast && window.showToast('Không thể kích hoạt tài khoản học sinh trên Cloud: ' + String(error && error.message || error).slice(0, 220), 'error');
    }
  };

  // A small authenticated-client Broadcast channel complements Postgres Changes and
  // the seven-second safe-view refresh fallback. No student data is broadcast.
  var hv47RealtimeChannel = null, hv47RealtimeStarted = false;
  function hv47ApplyBroadcast(event, packet) {
    var payload = packet && packet.payload ? packet.payload : (packet || {});
    if (event === 'assignment-published') {
      if (window.isStudentRole && window.isStudentRole() && String(window.currentClassIdForUser || '') === String(payload.classId || '')) {
        if (typeof window.hvRefreshStudentAssignmentsFromCloud === 'function') window.hvRefreshStudentAssignmentsFromCloud(true);
        else if (window.SupabaseDB && window.SupabaseDB.syncTable) window.SupabaseDB.syncTable('assignments').then(function () { window.renderStudentAssignmentsFiltered && window.renderStudentAssignmentsFiltered(); });
      }
      return;
    }
    if (event === 'student-account-linked' && window.isTeacherRole && window.isTeacherRole() && hv47CurrentRosterClassId() === String(payload.classId || '')) {
      if (typeof window.renderCmStudents === 'function') window.renderCmStudents();
    }
  }
  function hv47EnsureRealtimeChannel() {
    var db = hv47GetSupabaseDB();
    if (!db || !db.client || !db.online || hv47RealtimeStarted || hv47RealtimeChannel) return hv47RealtimeChannel;
    try {
      var channel = db.client.channel('hv-assignment-sync-62519', { config: { broadcast: { self: false } } });
      channel.on('broadcast', { event: 'assignment-published' }, function (packet) { hv47ApplyBroadcast('assignment-published', packet); });
      channel.on('broadcast', { event: 'student-account-linked' }, function (packet) { hv47ApplyBroadcast('student-account-linked', packet); });
      channel.subscribe(function (status) {
        if (status === 'SUBSCRIBED') hv47RealtimeStarted = true;
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') { hv47RealtimeStarted = false; hv47RealtimeChannel = null; }
      });
      hv47RealtimeChannel = channel;
      return channel;
    } catch (error) {
      console.warn('[PhysicsHub] Assignment Broadcast channel could not start', error);
      return null;
    }
  }
  window.hvSendAssignmentRealtime = function (event, payload) {
    if (event !== 'assignment-published' && event !== 'student-account-linked') return Promise.resolve({ skipped: true });
    var channel = hv47EnsureRealtimeChannel();
    if (!channel || typeof channel.send !== 'function') return Promise.resolve({ skipped: true });
    return Promise.resolve(channel.send({ type: 'broadcast', event: event, payload: Object.assign({ at: Date.now() }, payload || {}) })).catch(function (error) {
      console.warn('[PhysicsHub] Assignment Broadcast send failed; polling fallback remains active', error);
      return { error: error && error.message || String(error) };
    });
  };
  var hv47RealtimeDb = hv47GetSupabaseDB();
  if (hv47RealtimeDb && typeof hv47RealtimeDb.startRealtime === 'function') {
    var hv47OldStartRealtime = hv47RealtimeDb.startRealtime.bind(hv47RealtimeDb);
    hv47RealtimeDb.startRealtime = function () {
      var result = hv47OldStartRealtime.apply(this, arguments);
      hv47EnsureRealtimeChannel();
      return result;
    };
  }
  try { hv47EnsureRealtimeChannel(); } catch (_) {}

})(window, document);
