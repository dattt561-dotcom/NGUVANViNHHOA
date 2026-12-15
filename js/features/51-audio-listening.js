/* PHYSICS HUB 6.2.5.33 — Exam Runner audio listening with durable per-attempt play limits.
 * Teacher audio is stored with the existing private assessment-files bucket. No schema/RPC changes.
 * The play counter is enforced in IndexedDB on this browser/device; server-side anti-tamper enforcement
 * requires a separate authenticated RPC and is intentionally not claimed by this client module.
 */
(function (window, document) {
  'use strict';
  if (!window || !document || window.__HV_AUDIO_LISTENING_633) return;
  window.__HV_AUDIO_LISTENING_633 = true;

  var state = { file: null, savedRef: null, uploadedFor: '', objectUrl: null, panelReady: false };
  var $ = function (id) { return document.getElementById(id); };

  function text(value, max) { return String(value == null ? '' : value).trim().slice(0, max || 500); }
  function safeAudioUrl(value) {
    var raw = text(value, 2048);
    if (!raw) return '';
    try {
      var url = new URL(raw, window.location && window.location.href || 'https://localhost/');
      if (!/^https?:$/.test(url.protocol)) return '';
      return raw;
    } catch (_) { return ''; }
  }
  function normalizeConfig(value) {
    value = value && typeof value === 'object' ? value : {};
    var bucket = text(value.bucket || value.storage_bucket || 'assessment-files', 80);
    var path = text(value.path || value.storage_path || '', 1024);
    var url = safeAudioUrl(value.url || value.src || value.audio_url || '');
    var max = Number(value.max_plays != null ? value.max_plays : value.maxPlays);
    max = max === 2 ? 2 : 1;
    var enabled = value.enabled !== false && (!!url || !!path);
    return { enabled: enabled, title: text(value.title || 'Audio Listening', 120), url: url, bucket: bucket, path: path, max_plays: max };
  }
  function actorIdentity() {
    var user = null;
    try { if (typeof currentUser !== 'undefined' && currentUser) user = currentUser; } catch (_) {}
    if (!user) user = window.currentUser || {};
    return text(user.studentId || user.student_id || user.id || user.name || 'student', 180);
  }
  function attemptKey(assignmentId, seed) {
    return actorIdentity() + '::' + text(assignmentId, 180) + '::' + text(seed || window.hvExamAttemptSeed || 'attempt', 180);
  }
  function openUsageDb() {
    var idb = window.indexedDB || (typeof indexedDB !== 'undefined' ? indexedDB : null);
    if (!idb) return Promise.reject(new Error('Trình duyệt không hỗ trợ IndexedDB để lưu lượt nghe.'));
    return new Promise(function (resolve, reject) {
      var req = idb.open('hv-exam-audio-limit-v1', 1);
      req.onupgradeneeded = function () {
        var db = req.result;
        if (!db.objectStoreNames.contains('usage')) db.createObjectStore('usage', { keyPath: 'key' });
      };
      req.onsuccess = function () { resolve(req.result); };
      req.onerror = function () { reject(req.error || new Error('Không mở được kho lượt nghe.')); };
      req.onblocked = function () { reject(new Error('Kho lượt nghe đang bị khóa bởi một tab khác.')); };
    });
  }
  async function readUsage(key) {
    var db = await openUsageDb();
    return new Promise(function (resolve, reject) {
      var tx = db.transaction('usage', 'readonly'), req = tx.objectStore('usage').get(key), result = null;
      req.onsuccess = function () { result = req.result || null; };
      req.onerror = function () { reject(req.error || new Error('Không đọc được lượt nghe.')); };
      tx.oncomplete = function () { db.close(); resolve(result); };
      tx.onerror = function () { db.close(); reject(tx.error || new Error('Lỗi đọc kho lượt nghe.')); };
    });
  }
  async function writeUsage(key, plays, maxPlays) {
    var db = await openUsageDb();
    return new Promise(function (resolve, reject) {
      var tx = db.transaction('usage', 'readwrite');
      tx.objectStore('usage').put({ key: key, plays: Math.max(0, Math.min(2, Number(plays) || 0)), max_plays: maxPlays === 2 ? 2 : 1, updated_at: Date.now() });
      tx.oncomplete = function () { db.close(); resolve(true); };
      tx.onerror = function () { db.close(); reject(tx.error || new Error('Không lưu được lượt nghe.')); };
      tx.onabort = function () { db.close(); reject(tx.error || new Error('Giao dịch lưu lượt nghe bị hủy.')); };
    });
  }
  async function consumePlay(key, maxPlays) {
    var db = await openUsageDb(), limit = maxPlays === 2 ? 2 : 1;
    return new Promise(function (resolve, reject) {
      var tx = db.transaction('usage', 'readwrite'), store = tx.objectStore('usage'), receipt = null;
      var request = store.get(key);
      request.onsuccess = function () {
        var current = Math.max(0, Math.min(2, Number(request.result && request.result.plays) || 0));
        if (current >= limit) { receipt = { ok: false, plays: current, max_plays: limit }; return; }
        receipt = { ok: true, plays: current + 1, max_plays: limit };
        store.put({ key: key, plays: receipt.plays, max_plays: limit, updated_at: Date.now() });
      };
      request.onerror = function () { try { tx.abort(); } catch (_) {} reject(request.error || new Error('Không thể khóa lượt nghe.')); };
      tx.oncomplete = function () { db.close(); resolve(receipt || { ok: false, plays: 0, max_plays: limit }); };
      tx.onerror = function () { db.close(); reject(tx.error || new Error('Không thể khóa lượt nghe an toàn.')); };
      tx.onabort = function () { db.close(); reject(tx.error || new Error('Giao dịch khóa lượt nghe bị hủy.')); };
    });
  }
  function audioConfigFromForm() {
    var enabled = !!($('hvAudioEnabled') && $('hvAudioEnabled').checked);
    var url = safeAudioUrl($('hvAudioUrl') && $('hvAudioUrl').value);
    var maxPlays = Number($('hvAudioMaxPlays') && $('hvAudioMaxPlays').value) === 2 ? 2 : 1;
    var title = text($('hvAudioTitle') && $('hvAudioTitle').value || 'Audio Listening', 120);
    var ref = state.savedRef || {};
    if (state.file && !state.uploadedFor) ref = {};
    return {
      enabled: enabled && (!!url || !!ref.path || !!state.file), title: title || 'Audio Listening', url: url,
      bucket: text(ref.bucket || 'assessment-files', 80), path: text(ref.path || '', 1024),
      max_plays: maxPlays
    };
  }
  function applyAudioConfig(value) {
    var config = normalizeConfig(value);
    state.savedRef = config.path ? { bucket: config.bucket, path: config.path, name: text(value && value.name, 180), type: text(value && value.type, 120) } : null;
    if ($('hvAudioEnabled')) $('hvAudioEnabled').checked = config.enabled;
    if ($('hvAudioUrl')) $('hvAudioUrl').value = config.url;
    if ($('hvAudioTitle')) $('hvAudioTitle').value = config.title;
    if ($('hvAudioMaxPlays')) $('hvAudioMaxPlays').value = String(config.max_plays);
    if ($('hvAudioSavedStatus')) $('hvAudioSavedStatus').textContent = config.path ? 'Đã lưu tệp âm thanh riêng tư: ' + (text(value && value.name, 90) || config.path.split('/').pop()) : (config.url ? 'Đang dùng URL âm thanh.' : 'Chưa gắn âm thanh.');
  }
  function ensureTeacherPanel() {
    var stage = document.querySelector('#assignmentModal [data-hv-editor-stage="2"]') || document.querySelector('#assignmentModal #assignmentForm');
    if (!stage) return false;
    if ($('hvAudioTeacherConfig')) return true;
    var panel = document.createElement('section');
    panel.id = 'hvAudioTeacherConfig'; panel.className = 'hv-audio-teacher-panel';
    panel.innerHTML = '<div class="hv-audio-teacher-head"><div><b>Audio Listening</b><p>Gắn một bài nghe chung cho phòng thi. Tệp tải lên dùng kho riêng tư assessment-files.</p></div><label class="hv-audio-switch"><input id="hvAudioEnabled" type="checkbox"><span>Bật nghe</span></label></div>' +
      '<div class="hv-audio-teacher-grid"><label>Tiêu đề audio<input id="hvAudioTitle" type="text" maxlength="120" placeholder="Part 1 · Listening"></label><label>Đường dẫn URL (nếu có)<input id="hvAudioUrl" type="url" maxlength="2048" placeholder="https://…/listening.mp3"></label><label>Tệp âm thanh riêng tư<input id="hvAudioFile" type="file" accept="audio/*,.mp3,.m4a,.wav,.ogg,.aac,.flac"></label><label>Số lượt nghe tối đa<select id="hvAudioMaxPlays"><option value="1">1 lần</option><option value="2">2 lần</option></select></label></div>' +
      '<div class="hv-audio-teacher-foot"><small id="hvAudioSavedStatus">Chưa gắn âm thanh.</small><button type="button" id="hvAudioClear" class="hv-audio-clear">Xóa cấu hình audio</button></div>';
    var intro = stage.querySelector('.hv-editor-stage-intro');
    if (intro && intro.parentNode === stage) intro.insertAdjacentElement('afterend', panel); else stage.appendChild(panel);
    $('hvAudioFile').addEventListener('change', function (event) {
      var file = event.target.files && event.target.files[0];
      if (!file) { state.file = null; return; }
      if (!/^audio\//i.test(file.type || '') && !/\.(?:mp3|m4a|wav|ogg|aac|flac|opus)$/i.test(file.name || '')) {
        window.showToast && window.showToast('Tệp đã chọn không phải định dạng audio được hỗ trợ.', 'error'); event.target.value = ''; return;
      }
      if (file.size > 30 * 1024 * 1024) {
        window.showToast && window.showToast('Tệp audio vượt quá 30 MB. Hãy nén hoặc chọn tệp ngắn hơn.', 'error'); event.target.value = ''; return;
      }
      state.file = file; state.uploadedFor = '';
      if ($('hvAudioEnabled')) $('hvAudioEnabled').checked = true;
      if ($('hvAudioSavedStatus')) $('hvAudioSavedStatus').textContent = 'Sẵn sàng tải lên khi bấm Giao/Cập nhật: ' + file.name;
    });
    $('hvAudioClear').addEventListener('click', function () {
      state.file = null; state.savedRef = null; state.uploadedFor = '';
      if ($('hvAudioFile')) $('hvAudioFile').value = '';
      if ($('hvAudioUrl')) $('hvAudioUrl').value = '';
      if ($('hvAudioEnabled')) $('hvAudioEnabled').checked = false;
      if ($('hvAudioSavedStatus')) $('hvAudioSavedStatus').textContent = 'Đã xóa cấu hình audio khỏi lần lưu tiếp theo.';
    });
    return true;
  }
  function resetAudioForNewAssignment() {
    state.file = null; state.savedRef = null; state.uploadedFor = '';
    if ($('hvAudioFile')) $('hvAudioFile').value = '';
    applyAudioConfig({ enabled: false, max_plays: 1, title: 'Audio Listening' });
  }
  function currentAssignment(id) {
    var list = window.assignmentsData || (typeof assignmentsData !== 'undefined' ? assignmentsData : []);
    return (Array.isArray(list) ? list : []).find(function (item) { return String(item.id) === String(id); }) || null;
  }

  // Add audio fields to the same exam_config object written by the existing assignment save path.
  var oldReadConfig = window.hvExamWorkflowReadForm;
  if (typeof oldReadConfig === 'function') {
    window.hvExamWorkflowReadForm = function () {
      var config = oldReadConfig.apply(this, arguments) || {};
      config.audio_listening = audioConfigFromForm();
      return config;
    };
  }
  var oldApplyConfig = window.hvExamWorkflowApplyForm;
  if (typeof oldApplyConfig === 'function') {
    window.hvExamWorkflowApplyForm = function (config) {
      var result = oldApplyConfig.apply(this, arguments);
      ensureTeacherPanel(); applyAudioConfig(config && (config.audio_listening || config.audioListening));
      return result;
    };
  }

  // Upload the selected audio file through the same private-storage uploader, but keep it out
  // of the ordinary attachment gallery. Its storage reference is written into exam_config.
  var oldPersistAttachments = window.hvPersistAssignmentAttachments;
  if (typeof oldPersistAttachments === 'function') {
    window.hvPersistAssignmentAttachments = async function (items, classId, assignmentId) {
      var configEnabled = !!($('hvAudioEnabled') && $('hvAudioEnabled').checked);
      var shouldUpload = !!(state.file && configEnabled && String(state.uploadedFor) !== String(assignmentId));
      if (!shouldUpload) return oldPersistAttachments.apply(this, arguments);
      var base = Array.isArray(items) ? items.slice() : [];
      base.push({ name: state.file.name, type: state.file.type || 'audio/mpeg', size: state.file.size, rawFile: state.file, __hvAudioUpload: true });
      var rows = await oldPersistAttachments.call(this, base, classId, assignmentId);
      var audioRow = rows && rows[rows.length - 1];
      if (!audioRow || !audioRow.path) throw new Error('Không nhận được đường dẫn audio sau khi tải lên kho riêng tư.');
      state.savedRef = { bucket: audioRow.bucket || 'assessment-files', path: audioRow.path, name: audioRow.name || state.file.name, type: audioRow.type || state.file.type || 'audio/mpeg' };
      state.uploadedFor = String(assignmentId);
      if ($('hvAudioSavedStatus')) $('hvAudioSavedStatus').textContent = 'Đã tải audio lên kho riêng tư. Tệp sẽ không xuất hiện như tệp đính kèm thông thường.';
      return rows.slice(0, -1);
    };
  }

  // Attach the editor section after the existing 3-stage editor is built; keep parser and splitters intact.
  var oldOpenAdd = window.openAddAssignmentModal;
  if (typeof oldOpenAdd === 'function') {
    window.openAddAssignmentModal = function () {
      var result = oldOpenAdd.apply(this, arguments);
      ensureTeacherPanel(); resetAudioForNewAssignment();
      return result;
    };
  }
  var oldOpenEdit = window.openEditAssignmentModal;
  if (typeof oldOpenEdit === 'function') {
    window.openEditAssignmentModal = function (id) {
      var result = oldOpenEdit.apply(this, arguments);
      ensureTeacherPanel();
      var assignment = currentAssignment(id), config = assignment && (assignment.examConfig || assignment.exam_config) || {};
      state.file = null; state.uploadedFor = '';
      if ($('hvAudioFile')) $('hvAudioFile').value = '';
      applyAudioConfig(config.audio_listening || config.audioListening);
      return result;
    };
  }
  if (window.MutationObserver && document.documentElement) {
    var observer = new MutationObserver(function () { if (document.getElementById('assignmentModal')) ensureTeacherPanel(); });
    observer.observe(document.documentElement, { childList: true, subtree: true });
  }

  async function resolveAudioUrl(config) {
    if (config.url) return config.url;
    if (!config.path) throw new Error('Cấu hình audio chưa có URL hoặc đường dẫn lưu trữ.');
    var db = window.SupabaseDB || (typeof SupabaseDB !== 'undefined' ? SupabaseDB : null);
    if (!db || !db.client || !db.client.storage) throw new Error('Chưa kết nối Supabase Storage để tải audio.');
    var response = await db.client.storage.from(config.bucket || 'assessment-files').createSignedUrl(config.path, 60 * 60 * 3);
    if (response.error || !response.data || !response.data.signedUrl) throw (response.error || new Error('Không tạo được URL audio tạm thời.'));
    return response.data.signedUrl;
  }
  function makeNode(tag, className, value) {
    var node = document.createElement(tag); if (className) node.className = className; if (value != null) node.textContent = String(value); return node;
  }
  function formatTime(seconds) {
    if (!Number.isFinite(seconds)) return '--:--';
    var n = Math.max(0, Math.floor(seconds)); return String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
  }
  async function mountRunnerAudio(assignment) {
    var cfgSource = assignment && (assignment.examConfig || assignment.exam_config) || {};
    var cfg = normalizeConfig(cfgSource.audio_listening || cfgSource.audioListening);
    var root = document.getElementById('hvQuizAttempt');
    var intro = root && root.querySelector('.hv-runner-intro');
    if (!cfg.enabled || !intro || root.querySelector('.hv-runner-audio')) return false;
    var panel = makeNode('section', 'hv-runner-audio'); panel.setAttribute('aria-label', 'Audio Listening');
    var heading = makeNode('div', 'hv-runner-audio-heading');
    var title = makeNode('b', '', cfg.title); var policy = makeNode('small', '', 'Tối đa ' + cfg.max_plays + ' lượt nghe trong lượt thi này');
    heading.appendChild(title); heading.appendChild(policy);
    var audio = document.createElement('audio'); audio.preload = 'metadata'; audio.controls = false; audio.playsInline = true;
    var controls = makeNode('div', 'hv-runner-audio-controls');
    var button = makeNode('button', 'hv-runner-audio-play', 'Đang tải audio…'); button.type = 'button'; button.disabled = true;
    var count = makeNode('span', 'hv-runner-audio-count', 'Đã nghe 0/' + cfg.max_plays + ' lượt');
    var track = makeNode('div', 'hv-runner-audio-track'); track.setAttribute('role', 'progressbar'); track.setAttribute('aria-label', 'Tiến trình audio'); track.setAttribute('aria-valuemin', '0'); track.setAttribute('aria-valuemax', '100'); track.setAttribute('aria-valuenow', '0');
    var fill = makeNode('span', 'hv-runner-audio-progress'); track.appendChild(fill);
    var time = makeNode('small', 'hv-runner-audio-time', '00:00 / --:--');
    controls.appendChild(button); controls.appendChild(count); controls.appendChild(track); controls.appendChild(time);
    panel.appendChild(heading); panel.appendChild(controls); panel.appendChild(audio);
    intro.insertAdjacentElement('afterend', panel);

    var key = attemptKey(assignment.id, window.hvExamAttemptSeed), plays = 0, busy = false, activePlay = false;
    try { var record = await readUsage(key); plays = Number(record && record.plays) || 0; }
    catch (error) { panel.appendChild(makeNode('p', 'hv-runner-audio-error', 'Không thể lưu số lượt nghe trên thiết bị này: ' + (error.message || error))); return false; }
    function update() {
      count.textContent = 'Đã nghe ' + plays + '/' + cfg.max_plays + ' lượt';
      if (audio.duration && Number.isFinite(audio.duration)) time.textContent = formatTime(audio.currentTime) + ' / ' + formatTime(audio.duration);
      else time.textContent = formatTime(audio.currentTime || 0) + ' / --:--';
      var pct = audio.duration && Number.isFinite(audio.duration) ? Math.max(0, Math.min(100, audio.currentTime / audio.duration * 100)) : 0;
      fill.style.width = pct + '%'; track.setAttribute('aria-valuenow', String(Math.round(pct)));
      if (plays >= cfg.max_plays && !activePlay) { button.textContent = 'Đã hết lượt nghe'; button.disabled = true; }
      else { button.disabled = busy; button.textContent = audio.paused ? (activePlay ? 'Tiếp tục nghe' : (plays ? 'Nghe lại (dùng lượt tiếp)' : 'Phát audio')) : 'Tạm dừng'; }
    }
    try { audio.src = await resolveAudioUrl(cfg); }
    catch (error) { button.textContent = 'Không tải được audio'; button.disabled = true; panel.appendChild(makeNode('p', 'hv-runner-audio-error', String(error.message || error))); return false; }
    audio.addEventListener('loadedmetadata', update); audio.addEventListener('timeupdate', update);
    audio.addEventListener('play', update); audio.addEventListener('pause', update); audio.addEventListener('ended', function () { activePlay = false; update(); });
    audio.addEventListener('error', function () { button.disabled = true; button.textContent = 'Lỗi tệp audio'; panel.appendChild(makeNode('p', 'hv-runner-audio-error', 'Trình duyệt không phát được tệp này. Hãy báo giáo viên kiểm tra định dạng hoặc đường dẫn.')); });
    button.addEventListener('click', async function () {
      if (busy) return;
      if (!audio.paused) { audio.pause(); update(); return; }
      var isNewPlay = !activePlay;
      if (isNewPlay) {
        if (plays >= cfg.max_plays) { update(); return; }
        busy = true; button.disabled = true;
        try {
          var receipt = await consumePlay(key, cfg.max_plays);
          plays = Number(receipt && receipt.plays) || 0;
          if (!receipt || !receipt.ok) { busy = false; update(); return; }
          activePlay = true;
        } catch (error) { busy = false; button.disabled = false; window.showToast && window.showToast('Không khóa được lượt nghe an toàn trên thiết bị: ' + (error.message || error), 'error'); update(); return; }
      }
      busy = false;
      try { if (audio.ended) audio.currentTime = 0; await audio.play(); }
      catch (error) { window.showToast && window.showToast('Không thể phát audio: ' + (error.message || error), 'error'); }
      update();
    });
    update();
    return true;
  }
  var oldStartRunner = window.hvStartQuizRunner;
  if (typeof oldStartRunner === 'function') {
    window.hvStartQuizRunner = function (id) {
      var result = oldStartRunner.apply(this, arguments);
      if (result === true) {
        var list = window.assignmentsData || (typeof assignmentsData !== 'undefined' ? assignmentsData : []);
        var assignment = (Array.isArray(list) ? list : []).find(function (item) { return String(item.id) === String(id); });
        if (assignment) mountRunnerAudio(assignment).catch(function (error) { console.warn('[PhysicsHub] Audio runner mount failed', error); });
      }
      return result;
    };
  }

  (function installStyles() {
    if (!document.head || document.getElementById('hv-audio-listening-style')) return;
    var style = document.createElement('style'); style.id = 'hv-audio-listening-style';
    style.textContent = '.hv-audio-teacher-panel{margin:12px 0 18px;padding:16px;border:1px solid #b9d8e4;border-radius:16px;background:linear-gradient(145deg,#f0fbff,#fff)}.hv-audio-teacher-head{display:flex;justify-content:space-between;align-items:center;gap:12px}.hv-audio-teacher-head b{font-size:14px;color:#164e63}.hv-audio-teacher-head p{font-size:11px;color:#647b87;margin:4px 0 0}.hv-audio-switch{display:flex;gap:7px;align-items:center;font-size:12px;font-weight:800}.hv-audio-teacher-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:12px}.hv-audio-teacher-grid label{display:flex;flex-direction:column;gap:5px;font-size:11px;font-weight:800;color:#365362}.hv-audio-teacher-grid input,.hv-audio-teacher-grid select{width:100%;min-width:0;padding:9px;border:1px solid #cbdde5;border-radius:9px;background:#fff;color:#173448;font-size:12px}.hv-audio-teacher-foot{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:10px}.hv-audio-teacher-foot small{color:#52717f;font-size:10px}.hv-audio-clear{padding:6px 9px;border:1px solid #f0c5c5;border-radius:8px;background:#fff5f5;color:#a33;font-size:10px;font-weight:800}.hv-runner-audio{margin:0 auto 14px;width:min(100% - 28px,980px);padding:14px 16px;border:1px solid #b7d9e5;border-radius:15px;background:#fff;box-shadow:0 5px 16px rgba(28,68,87,.06)}.hv-runner-audio-heading{display:flex;justify-content:space-between;align-items:center;gap:12px;color:#194e62}.hv-runner-audio-heading b{font-size:14px}.hv-runner-audio-heading small,.hv-runner-audio-count,.hv-runner-audio-time{font-size:11px;color:#5e7785}.hv-runner-audio-controls{display:grid;grid-template-columns:auto auto minmax(80px,1fr) auto;align-items:center;gap:12px;margin-top:12px}.hv-runner-audio-play{border:0;border-radius:10px;background:#0c7992;color:#fff;padding:10px 16px;font-size:12px;font-weight:800;min-width:130px}.hv-runner-audio-play:disabled{opacity:.6;cursor:not-allowed}.hv-runner-audio-track{height:8px;border-radius:99px;background:#e3edf1;overflow:hidden}.hv-runner-audio-progress{display:block;height:100%;width:0;background:#16a085;transition:width .12s linear}.hv-runner-audio-error{font-size:11px;color:#a33;margin:8px 0 0}.hv-runner-audio audio{display:none}@media(max-width:640px){.hv-audio-teacher-grid{grid-template-columns:1fr}.hv-audio-teacher-foot,.hv-audio-teacher-head{align-items:flex-start;flex-direction:column}.hv-runner-audio-controls{grid-template-columns:1fr auto;gap:9px}.hv-runner-audio-track{grid-column:1/-1;grid-row:2}.hv-runner-audio-time{grid-column:2;grid-row:1}}';
    document.head.appendChild(style);
  })();

  window.HVExamAudioListening = {
    normalizeConfig: normalizeConfig, safeAudioUrl: safeAudioUrl, attemptKey: attemptKey,
    readUsage: readUsage, writeUsage: writeUsage, consumePlay: consumePlay, mountRunnerAudio: mountRunnerAudio,
    getTeacherConfig: audioConfigFromForm
  };
})(window, document);
