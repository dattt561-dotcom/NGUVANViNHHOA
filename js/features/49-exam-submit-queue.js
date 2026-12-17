/* PHYSICS HUB 6.2.5.31 — durable offline exam submission queue.
 * Stores only the learner's submission payload (never answer keys or credentials).
 * Flushes through the existing server grading RPC using an idempotent submission id.
 */
(function (window, document) {
  'use strict';
  if (!window || !document || window.__HV_EXAM_SUBMIT_QUEUE_631) return;
  window.__HV_EXAM_SUBMIT_QUEUE_631 = true;

  var DB_NAME = 'hv-student-submit-queue-v2';
  var LEGACY_DB_NAME = 'hv-exam-submit-queue-v1';
  var STORE = 'pending_by_account';
  var dbPromise = null;
  var flushPromise = null;
  var lastForegroundFlushAt = 0;

  function actor() {
    try { if (typeof currentUser !== 'undefined' && currentUser) return currentUser; } catch (_) {}
    return window.currentUser || {};
  }
  function appDb() {
    try { if (typeof SupabaseDB !== 'undefined' && SupabaseDB) return SupabaseDB; } catch (_) {}
    return window.SupabaseDB || null;
  }
  function stableString(value) { return String(value == null ? '' : value).trim(); }


  function safeEssayAttachments(input) {
    var out = {};
    if (!input || typeof input !== 'object' || Array.isArray(input)) return out;
    Object.keys(input).slice(0, 32).forEach(function (key) {
      if (!/^essay_\d{1,3}$/.test(key) || !Array.isArray(input[key])) return;
      out[key] = input[key].slice(0, 8).map(function (item) {
        if (!item || typeof item !== 'object') return null;
        var clean = {
          name: stableString(item.name).slice(0, 160), type: 'image/jpeg',
          size: Math.max(0, Math.min(100 * 1024, Number(item.size) || 0)),
          essayIndex: Math.max(0, Math.min(999, Number(item.essayIndex) || Number(key.slice(6)) || 0))
        };
        if (item.bucket === 'assessment-files' && typeof item.path === 'string' && /^student-essays\/[A-Za-z0-9_-]+\/[A-Za-z0-9_-]+\/[A-Za-z0-9_-]+\/[A-Za-z0-9_-]+\/[A-Za-z0-9_.-]+$/.test(item.path)) {
          clean.bucket = 'assessment-files'; clean.path = item.path;
        } else if (typeof item.dataUrl === 'string' && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(item.dataUrl) && item.dataUrl.length <= 140000) {
          clean.dataUrl = item.dataUrl; clean.offlineFallback = true;
        } else return null;
        return clean;
      }).filter(Boolean);
      if (!out[key].length) delete out[key];
    });
    return out;
  }

  function slimAttachmentsList(list) {
    if (!Array.isArray(list)) return [];
    return list.slice(0, 12).map(function (att) {
      if (!att || typeof att !== 'object') return null;
      var out = { name: stableString(att.name).slice(0, 160), type: stableString(att.type), size: Number(att.size) || 0 };
      if (att.bucket && att.path) { out.bucket = att.bucket; out.path = att.path; }
      else if (att.url) { out.url = att.url; }
      else if (typeof att.dataUrl === 'string' && att.dataUrl.length <= 140000) { out.dataUrl = att.dataUrl; }
      return out;
    }).filter(Boolean);
  }

  function sanitizePayload(payload) {
    payload = payload && typeof payload === 'object' ? payload : {};
    var id = stableString(payload.id);
    var assignmentId = stableString(payload.assignment_id || payload.assignmentId);
    if (!id || !assignmentId) throw new Error('Bài thi ngoại tuyến thiếu mã bài nộp hoặc mã đề.');
    var out = {
      id: id,
      assignment_id: assignmentId,
      student_id: stableString(payload.student_id || payload.studentId) || null,
      class_id: stableString(payload.class_id || payload.classId) || null,
      content: String(payload.content || ''),
      type: String(payload.type || ''),
      topic: String(payload.topic || ''),
      attachments: slimAttachmentsList(payload.attachments),
      mcqAnswers: payload.mcqAnswers && typeof payload.mcqAnswers === 'object' ? payload.mcqAnswers : {},
      // Essay evidence is explicitly allow-listed: only the compressed image
      // metadata/data URL is persisted; no auth/session tokens or answer keys.
      essayAttachments: safeEssayAttachments(payload.essayAttachments)
    };
    if (payload.antiCheat && typeof payload.antiCheat === 'object') out.antiCheat = payload.antiCheat;
    out.idempotency_key = stableString(payload.idempotency_key || id);
    return out;
  }

  function openLegacyDb() {
    return new Promise(function (resolve, reject) {
      var req; try { req = window.indexedDB.open(LEGACY_DB_NAME, 1); } catch (e) { reject(e); return; }
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error || new Error('Không mở được hàng đợi cũ.')); };
    });
  }
  function migrateLegacyQueue(targetDb) {
    return openLegacyDb().then(function (oldDb) {
      if (!oldDb.objectStoreNames.contains('pending')) { oldDb.close(); return; }
      return new Promise(function (resolve, reject) {
        var tx = oldDb.transaction('pending', 'readonly'), req = tx.objectStore('pending').getAll();
        req.onsuccess = async function () {
          var rows = Array.isArray(req.result) ? req.result : [];
          try {
            for (var i = 0; i < rows.length; i++) {
              var row = rows[i];
              if (!row || !row.id) continue;
              var scope = stableString(row.authId) || ('legacy-' + stableString(row.studentId) + '-' + stableString(row.classId));
              row.queueKey = scope + ':' + stableString(row.id);
              await new Promise(function (res, rej) { var putTx = targetDb.transaction(STORE, 'readwrite'); var putReq = putTx.objectStore(STORE).put(row); putTx.oncomplete = res; putTx.onerror = function(){rej(putTx.error);}; putTx.onabort = function(){rej(putTx.error);}; });
            }
            var clearTx = oldDb.transaction('pending', 'readwrite'); clearTx.objectStore('pending').clear();
            clearTx.oncomplete = function(){ oldDb.close(); resolve(); };
            clearTx.onerror = function(){ oldDb.close(); reject(clearTx.error); };
          } catch (e) { oldDb.close(); reject(e); }
        };
        req.onerror = function () { oldDb.close(); reject(req.error); };
      });
    }).catch(function (e) { console.warn('[PhysicsHub] legacy queue migration', e); });
  }
  function openDb() {
    if (!window.indexedDB) return Promise.reject(new Error('Trình duyệt không hỗ trợ IndexedDB; không thể giữ bài ngoại tuyến an toàn.'));
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve, reject) {
      var request;
      try { request = window.indexedDB.open(DB_NAME, 1); } catch (error) { reject(error); return; }
      request.onupgradeneeded = function () {
        var db = request.result;
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: 'queueKey' });
      };
      request.onsuccess = function () { resolve(request.result); };
      request.onerror = function () { dbPromise = null; reject(request.error || new Error('Không mở được kho bài chờ đồng bộ.')); };
      request.onblocked = function () { dbPromise = null; reject(new Error('Kho IndexedDB đang bị tab khác khóa.')); };
    }).then(async function (opened) { await migrateLegacyQueue(opened); return opened; }).catch(function (error) { dbPromise = null; throw error; });
    return dbPromise;
  }

  function transaction(mode, action) {
    return openDb().then(function (db) {
      return new Promise(function (resolve, reject) {
        var tx, request, result;
        try {
          tx = db.transaction(STORE, mode);
          request = action(tx.objectStore(STORE));
        } catch (error) { reject(error); return; }
        if (request) {
          request.onsuccess = function () { result = request.result; };
          request.onerror = function () { reject(request.error || new Error('Không đọc được hàng đợi bài thi.')); };
        }
        tx.oncomplete = function () { resolve(result); };
        tx.onerror = function () { reject(tx.error || new Error('Giao dịch IndexedDB bị lỗi.')); };
        tx.onabort = function () { reject(tx.error || new Error('Giao dịch IndexedDB bị hủy.')); };
      });
    });
  }

  function emitQueueChanged() {
    try { window.dispatchEvent(new CustomEvent('hv-exam-submit-queue-changed')); } catch (_) {}
  }

  window.hvEnqueueExamSubmission = async function (rawPayload, metadata) {
    var payload = sanitizePayload(rawPayload);
    var user = actor();
    var authId = stableString(user.authId || user.auth_id || '');
    var classId = stableString(payload.class_id || payload.classId || '');
    var membership = (user.classMemberships || []).find(function (m) { return stableString(m.class_id || m.classId) === classId && String(m.status || 'active') === 'active'; });
    // Auth-backed queues never trust student_id supplied by a browser payload.
    // The membership/RPC pair is the authority for this class-specific roster id.
    var studentId = authId
      ? stableString(membership && (membership.student_id || membership.studentId))
      : stableString(payload.student_id || payload.studentId || (membership && (membership.student_id || membership.studentId)) || (user.classId === classId ? (user.studentId || user.student_id) : ''));
    if (!studentId || !classId) throw new Error('Không xác định được học sinh/lớp của bài thi này. Bài chưa được đưa vào hàng đợi ngoại tuyến.');
    payload.student_id = studentId; payload.class_id = classId;
    if (!authId && metadata && metadata.kind === 'homework') throw new Error('Bài tập ngoại tuyến cần tài khoản học sinh đã liên kết Supabase.');
    var record = {
      queueKey: (authId || ('legacy-' + studentId + '-' + classId)) + ':' + payload.id,
      id: payload.id,
      kind: metadata && metadata.kind === 'homework' ? 'homework' : 'exam',
      assignmentId: payload.assignment_id,
      authId: authId,
      studentId: studentId,
      classId: classId,
      title: String(metadata && metadata.title || ''),
      payload: payload,
      queuedAt: new Date().toISOString(),
      attempts: 0,
      lastError: ''
    };
    await transaction('readwrite', function (store) { return store.put(record); });
    emitQueueChanged();
    try { if (typeof window.hvStudentBroadcast === 'function') window.hvStudentBroadcast({ type: 'queue-updated', assignmentId: record.assignmentId }); } catch (_) {}
    try {
      if (window.navigator && window.navigator.serviceWorker) {
        window.navigator.serviceWorker.ready.then(function (registration) {
          if (registration && registration.sync && typeof registration.sync.register === 'function') {
            registration.sync.register('hv-exam-submissions').catch(function () {});
          }
        }).catch(function () {});
      }
    } catch (_) {}
    return { ok: true, id: record.id, assignmentId: record.assignmentId, queuedAt: record.queuedAt };
  };

  window.hvGetPendingExamSubmissions = function () {
    return transaction('readonly', function (store) { return store.getAll(); });
  };

  window.hvFlushExamSubmissionQueue = function () {
    if (flushPromise) return flushPromise;
    flushPromise = (async function () {
      if (!window.navigator || window.navigator.onLine === false) return { ok: false, offline: true, flushed: 0 };
      var db = appDb();
      if (!db) return { ok: false, unavailable: true, flushed: 0 };
      if ((!db.client || !db.online) && typeof db.init === 'function') {
        try { db.init(); } catch (_) {}
      }
      if (!db.client) return { ok: false, unavailable: true, flushed: 0 };
      var user = actor();
      var authId = stableString(user.authId || user.auth_id || '');
      var legacyToken = user.sessionToken || user.session_token || null;
      if (typeof window.hvIsStudentSyncLeader === 'function' && !window.hvIsStudentSyncLeader()) return { ok: true, leader: false, flushed: 0, remaining: 0 };
      var rows = await window.hvGetPendingExamSubmissions();
      rows = (Array.isArray(rows) ? rows : []).filter(function (row) {
        if (authId) return stableString(row.authId) === authId;
        return !row.authId && !!legacyToken && stableString(row.studentId) === stableString(user.studentId || user.student_id) && stableString(row.classId) === stableString(user.classId || user.class_id || window.currentClassIdForUser);
      }).sort(function (a, b) { return String(a.queuedAt || '').localeCompare(String(b.queuedAt || '')); });
      if (!rows.length) return { ok: true, flushed: 0, remaining: 0 };
      var flushed = 0;
      for (var i = 0; i < rows.length; i++) {
        var row = rows[i];
        try {
          if (window.navigator.onLine === false) break;
          var token = legacyToken;
          var runSubmitRpc = async function () {
            var rpcPayload = sanitizePayload(row.payload);
            var result;
            if (authId) {
              // Account-bound RPC resolves student_id from auth.uid + active membership.
              result = row.kind === 'homework'
                ? await db.client.rpc('hv_student_save_submission_membership', { p_payload: rpcPayload })
                : await db.client.rpc('hv_grade_and_submit_membership', { p_payload: rpcPayload });
            } else {
              result = await db.client.rpc('hv_grade_and_submit', { p_token: token, p_payload: rpcPayload });
            }
            if (result && result.error) throw result.error;
            return result;
          };
          var response = typeof window.hvWithRetryBackoff === 'function'
            ? await window.hvWithRetryBackoff(runSubmitRpc, { maxRetries: 3, timeoutMs: 10000 })
            : await Promise.race([
                runSubmitRpc(),
                new Promise(function (_, reject) { setTimeout(function () { reject(new Error('Quá thời gian 10s khi đồng bộ bài nộp')); }, 10000); })
              ]);
          var receipt = (response && response.data) || {};
          if (receipt.ok !== true || String(receipt.submission_id || '') !== String(row.id)) {
            throw new Error('Máy chủ chưa xác nhận đúng mã bài nộp ngoại tuyến.');
          }
          await transaction('readwrite', function (store) { return store.delete(row.queueKey || row.id); });
          var submissions = null;
          try { if (typeof submissionsData !== 'undefined' && Array.isArray(submissionsData)) submissions = submissionsData; } catch (_) {}
          if (!Array.isArray(submissions)) submissions = Array.isArray(window.submissionsData) ? window.submissionsData : [];
          var local = submissions.find(function (sub) { return String(sub.id) === String(row.id); });
          // A browser may have cleared localStorage while the durable IndexedDB
          // queue survived. Rehydrate a minimal local card only after the server
          // has confirmed this exact submission id.
          if (!local) {
            local = {
              id: row.id,
              studentId: row.studentId,
              studentName: String(user.name || user.full_name || ''),
              assignmentId: row.assignmentId,
              classId: row.classId,
              content: String(row.payload && row.payload.content || ''),
              type: String(row.payload && row.payload.type || ''),
              topic: String(row.payload && row.payload.topic || ''),
              attachments: Array.isArray(row.payload && row.payload.attachments) ? row.payload.attachments : [],
              essayAttachments: row.payload && row.payload.essayAttachments && typeof row.payload.essayAttachments === 'object' ? row.payload.essayAttachments : {},
              mcqAnswers: row.payload && row.payload.mcqAnswers && typeof row.payload.mcqAnswers === 'object' ? row.payload.mcqAnswers : {},
              createdAt: row.queuedAt,
              time: row.queuedAt ? new Date(row.queuedAt).toLocaleString('vi-VN') : '',
              data: { offlineQueuedAt: row.queuedAt }
            };
            submissions.unshift(local);
          }
          local.pendingSync = false;
          local.pendingSyncAt = null;
          local.status = receipt.status || (row.kind === 'homework' ? 'UNGRADED' : 'GRADED');
          if (row.kind !== 'homework') {
            local.examGradeServer = true;
            local.examScoreVisible = receipt.score_visible === true;
            local.examAnswersVisible = receipt.answers_visible === true;
            local.score = local.examScoreVisible && receipt.score != null ? Number(receipt.score) : null;
            local.questionResults = Array.isArray(receipt.question_results) ? receipt.question_results : [];
            local.gradePending = receipt.status === 'PENDING_ESSAY';
          }
          window.submissionsData = submissions;
          flushed++;
          try { if (typeof window.saveLocalData === 'function') window.saveLocalData(); } catch (_) {}
          try { if (typeof window.broadcastRT === 'function') window.broadcastRT('submission_new', { id: row.id }); } catch (_) {}
        } catch (error) {
          row.attempts = Number(row.attempts || 0) + 1;
          row.lastError = String(error && (error.message || error.details) || error).slice(0, 260);
          try { await transaction('readwrite', function (store) { return store.put(row); }); } catch (_) {}
          // Keep order and stop. Later submissions must not jump ahead of a rejected attempt.
          if (window.showToast) {
            var message = /hv_grade_and_submit|schema cache|could not find the function|PGRST202|42883/i.test(row.lastError)
              ? 'Bài vẫn nằm an toàn trong hàng đợi. Cần áp dụng migration tài khoản đa lớp trước khi đồng bộ.'
              : 'Chưa đồng bộ được bài thi đang chờ: ' + row.lastError;
            window.showToast(message, 'warning');
          }
          var backoff = Math.min(60000, 800 * Math.pow(2, Math.min(6, Number(row.attempts || 1) - 1)));
          window.hvScheduleExamQueueRetry(backoff);
          break;
        }
      }
      if (flushed) {
        var activeRunner = document.getElementById('hvQuizAttempt');
        var examIsOpen = !!(activeRunner && !activeRunner.classList.contains('hidden')) || !!(document.body && document.body.classList.contains('hv-runner-open'));
        if (!examIsOpen) {
          try { if (typeof window.renderMySubmissionsList === 'function') window.renderMySubmissionsList(); } catch (_) {}
          try { if (typeof window.renderStudentAssignmentsFiltered === 'function') window.renderStudentAssignmentsFiltered(); } catch (_) {}
        }
        emitQueueChanged();
        if (window.showToast) window.showToast('Đã đồng bộ ' + flushed + ' bài thi ngoại tuyến lên Supabase.', 'success');
      }
      return { ok: true, flushed: flushed, remaining: Math.max(0, rows.length - flushed) };
    })().catch(function (error) {
      console.warn('[PhysicsHub] Exam submission queue flush failed', error);
      return { ok: false, error: String(error && error.message || error), flushed: 0 };
    }).finally(function () { flushPromise = null; });
    return flushPromise;
  };

  var retryTimer = null;
  window.hvScheduleExamQueueRetry = function (baseDelayMs) {
    if (retryTimer) { clearTimeout(retryTimer); retryTimer = null; }
    var jitter = 300 + Math.floor(Math.random() * 1201); // 300-1500ms random jitter
    var wait = Math.max(0, Number(baseDelayMs) || 0) + jitter;
    retryTimer = setTimeout(function () {
      retryTimer = null;
      if (window.navigator && window.navigator.onLine !== false) {
        window.hvFlushExamSubmissionQueue().then(function (res) {
          if (res && res.remaining > 0) window.hvScheduleExamQueueRetry(2500);
        }).catch(function () {});
      }
    }, wait);
  };

  window.addEventListener('online', function () { window.hvScheduleExamQueueRetry(0); });
  function flushOnForeground() {
    if (document.hidden || Date.now() - lastForegroundFlushAt < 15000) return;
    lastForegroundFlushAt = Date.now();
    window.hvFlushExamSubmissionQueue();
  }
  window.addEventListener('focus', flushOnForeground);
  window.addEventListener('pageshow', flushOnForeground);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) flushOnForeground(); });
  if (window.navigator && window.navigator.serviceWorker) {
    window.navigator.serviceWorker.addEventListener('message', function (event) {
      if (event.data && event.data.t === 'flush-exam-submissions') window.hvFlushExamSubmissionQueue();
    });
  }
  // A saved Auth session may already be restored before this additive module loads.
  if (window.navigator && window.navigator.onLine !== false) {
    Promise.resolve().then(function () { if (actor().authId || actor().auth_id || actor().studentId || actor().student_id) window.hvFlushExamSubmissionQueue(); });
  }

  window.HVExamSubmitQueue = { sanitizePayload: sanitizePayload, safeEssayAttachments: safeEssayAttachments, dbName: DB_NAME, storeName: STORE };
})(window, document);
