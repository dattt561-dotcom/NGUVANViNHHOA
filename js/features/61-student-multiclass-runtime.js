/* Physics Hub 6.2.5.58 — student identity, many-class memberships and concurrency runtime.
 * Pure browser JavaScript + Supabase RPC. Keeps legacy class_id/student_id paths readable.
 */
(function (window, document) {
  'use strict';
  if (!window || !document || window.__HV_STUDENT_MULTICLASS_6254) return;
  window.__HV_STUDENT_MULTICLASS_6254 = true;
  // The multi-class runtime is authoritative for the student assignment cloud state.
  window.__hvMultiClassStudentSyncActive = true;

  var inflight = new Map();
  var controllers = new Map();
  var lastRefreshAt = 0;
  var lastAssignmentRefreshAt = 0;
  var warmedSnapshots = new Set();
  var tabId = (function () { try { return crypto.randomUUID(); } catch (_) { return 'tab-' + Date.now() + '-' + Math.random().toString(36).slice(2); } })();
  var channel = null;
  var leaderTimer = null;
  var leaseKey = '';
  var pendingExamWarned = new Set();
  var remoteExamTabs = new Map();
  var activeExamLockId = '';
  var activeExamLockKey = '';
  var examHeartbeatTimer = null;
  var DEVICE_KEY = 'hv_device_identity_v1';
  var pullSequence = 0;
  var classSavePromise = null;
  var submitPromise = null;

  function actor() { try { if (typeof currentUser !== 'undefined' && currentUser) return currentUser; } catch (_) {} return window.currentUser || null; }
  function db() { try { if (typeof SupabaseDB !== 'undefined' && SupabaseDB) return SupabaseDB; } catch (_) {} return window.SupabaseDB || null; }
  function authId() { var u = actor(); return String(u && (u.authId || u.auth_id || u.id) || ''); }
  function safeGet(k) { try { return localStorage.getItem(k); } catch (_) { return null; } }
  function safeSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (_) { return false; } }
  function safeRemove(k) { try { localStorage.removeItem(k); } catch (_) {} }
  function escapeHtml(v) { try { return window.escapeHtml ? window.escapeHtml(String(v == null ? '' : v)) : String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]); }); } catch (_) { return String(v || ''); } }
  function normalizeCode(v) {
    var s = String(v == null ? '' : v).trim().toUpperCase().replace(/[–—−]/g, '-').replace(/\s+/g, '');
    try { s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/Đ/g, 'D'); } catch (_) {}
    return s.replace(/[^A-Z0-9_-]/g, '');
  }
  window.hvNormalizeClassCode = normalizeCode;

  function rpcOnce(name, args, options) {
    var d = db();
    if (!d) return Promise.reject(new Error('Chưa khởi tạo Supabase.'));
    if (!d.client && typeof d.init === 'function') d.init();
    if (!d.client || !d.online) return Promise.reject(new Error('Supabase hiện chưa kết nối.'));
    var key = name + ':' + JSON.stringify(args || {});
    if (inflight.has(key)) return inflight.get(key);
    var p = Promise.resolve().then(function () { return d.client.rpc(name, args || {}, options || {}); }).then(function (r) {
      if (r && r.error) throw r.error;
      return r ? r.data : null;
    }).finally(function () { inflight.delete(key); });
    inflight.set(key, p);
    return p;
  }
  window.hvRpcDeduplicated = rpcOnce;

  function membershipsFrom(raw) {
    if (Array.isArray(raw)) return raw;
    if (raw && Array.isArray(raw.data)) return raw.data;
    return [];
  }
  function applyMemberships(rows) {
    var list = (rows || []).filter(function (r) { return r && (r.class_id || r.classId); }).map(function (r) {
      return Object.assign({}, r, {
        class_id: String(r.class_id || r.classId),
        student_id: r.student_id || r.studentId || null,
        class_name: r.class_name || r.name || 'Lớp học',
        class_code: normalizeCode(r.class_code || r.code || '')
      });
    });
    var u = actor();
    if (!u) return list;
    u.classMemberships = list;
    u.classIds = list.map(function (x) { return x.class_id; });
    u.studentIds = list.map(function (x) { return x.student_id; }).filter(Boolean);
    if (list.length) {
      var primary = list.find(function (x) { return String(x.class_id) === String(u.classId || ''); }) || list[0];
      u.classId = primary.class_id;
      u.studentId = primary.student_id || u.studentId || null;
      try { currentClassIdForUser = primary.class_id; } catch (_) {}
      window.currentClassIdForUser = primary.class_id;
    } else {
      u.classMemberships = [];
      u.classIds = [];
      u.studentIds = [];
      // Keep legacy pointer if it exists; an account can join its first new class later.
    }
    try { currentUser = u; } catch (_) {}
    window.currentUser = u;
    var uid = authId();
    if (uid) safeSet('hv_mc_' + uid + '_classes', JSON.stringify({ at: Date.now(), rows: list }));
    refreshClassSwitcher();
    return list;
  }

  async function listMyClasses(force) {
    var uid = authId();
    if (!uid) return [];
    var cached = null;
    try { cached = JSON.parse(safeGet('hv_mc_' + uid + '_classes') || 'null'); } catch (_) {}
    if (cached && Array.isArray(cached.rows) && Date.now() - Number(cached.at || 0) < 30000) applyMemberships(cached.rows);
    if (!force && Date.now() - lastRefreshAt < 15000 && actor() && Array.isArray(actor().classMemberships)) return actor().classMemberships;
    var rows = membershipsFrom(await rpcOnce('hv_student_list_my_classes', {}));
    lastRefreshAt = Date.now();
    return applyMemberships(rows);
  }
  window.hvStudentListMyClasses = listMyClasses;

  function cacheKey(name) { var uid = authId(); return uid ? 'hv_mc_' + uid + '_' + name : ''; }
  function classFilter() { return window.hvActiveClassFilter || safeGet(cacheKey('filter')) || 'ALL'; }
  function classRows() { try { if (typeof classesData !== 'undefined' && Array.isArray(classesData)) return classesData; } catch (_) {} return Array.isArray(window.classesData) ? window.classesData : []; }
  function refreshClassSwitcher() {
    var wrap = document.getElementById('hvStudentClassSwitcherWrap');
    var select = document.getElementById('hvStudentClassSwitcher');
    var u = actor();
    if (!wrap || !select) return;
    var isStudent = u && u.role === 'student';
    wrap.classList.toggle('hidden', !isStudent);
    if (!isStudent) return;
    var rows = Array.isArray(u.classMemberships) ? u.classMemberships : [];
    var chosen = classFilter();
    select.innerHTML = '<option value="ALL">Tất cả các lớp</option>' + rows.map(function (r) {
      return '<option value="' + escapeHtml(r.class_id) + '">' + escapeHtml(r.class_name) + ' · ' + escapeHtml(r.class_code || '') + '</option>';
    }).join('');
    select.value = chosen === 'ALL' || rows.some(function (r) { return r.class_id === chosen; }) ? chosen : 'ALL';
  }
  window.hvGetActiveClassId = function () {
    var filter = classFilter();
    if (filter !== 'ALL') return filter;
    var u = actor(); return String(u && u.classId || '');
  };
  window.hvStudentSetClassFilter = function (value) {
    var rows = actor() && actor().classMemberships || [];
    var target = value === 'ALL' || rows.some(function (x) { return x.class_id === String(value); }) ? String(value) : 'ALL';
    window.hvActiveClassFilter = target;
    safeSet(cacheKey('filter'), target);
    pullSequence++;
    var activePull = controllers.get('student-pull'); if (activePull) { try { activePull.abort(); } catch (_) {} controllers.delete('student-pull'); }
    controllers.forEach(function (controller, key) {
      if (key.indexOf('assignment-detail:') !== 0) return;
      if (target !== 'ALL' && controller.__hvClassId && String(controller.__hvClassId) !== target) {
        try { controller.abort(); } catch (_) {}
      }
    });
    if (target !== 'ALL') {
      var row = rows.find(function (x) { return x.class_id === target; });
      if (row) { try { currentClassIdForUser = target; } catch (_) {} window.currentClassIdForUser = target; }
    }
    var currentClass = String(target !== 'ALL' ? target : (window.currentClassIdForUser || (actor() && actor().classId) || (rows[0] && rows[0].class_id) || ''));
    var allAssignments = Array.isArray(window.assignmentsData) ? window.assignmentsData : assignmentRows();
    var classAssignments = currentClass ? allAssignments.filter(function (item) { return String(item.classId || item.class_id || '') === currentClass; }) : [];
    if (typeof window.hvSetStudentAssignmentCloudState === 'function') window.hvSetStudentAssignmentCloudState(currentClass, 'loaded', classAssignments, '');
    try { if (typeof window.renderStudentAssignmentsFiltered === 'function') window.renderStudentAssignmentsFiltered(); } catch (_) {}
    try { if (typeof window.renderMySubmissionsList === 'function') window.renderMySubmissionsList(); } catch (_) {}
    try { if (typeof window.renderStudentAttemptHistory === 'function') window.renderStudentAttemptHistory(); } catch (_) {}
    try { window.dispatchEvent(new CustomEvent('hv-student-class-filter-changed', { detail: { classId: target, authId: authId() } })); } catch (_) {}
    refreshClassSwitcher();
  };
  window.hvSetStudentClassFilter = function (value) { return window.hvStudentSetClassFilter(value); };

  function updateSessionUser(profile, authUser, rows) {
    var mem = rows || [];
    var primary = mem[0] || null;
    var next = {
      name: String(profile && profile.full_name || (authUser.user_metadata && authUser.user_metadata.full_name) || authUser.email || 'Học sinh'),
      email: authUser.email || (profile && profile.email) || '', role: 'student', authId: authUser.id,
      studentUsername: String(profile && profile.student_username || (authUser.user_metadata && authUser.user_metadata.student_username) || ''),
      classId: primary ? primary.class_id : (profile && profile.class_id) || null,
      studentId: primary ? primary.student_id : (profile && profile.student_id) || null,
      classMemberships: mem, classIds: mem.map(function (x) { return x.class_id; }),
      studentIds: mem.map(function (x) { return x.student_id; }).filter(Boolean), teacherCode: '', teachers: []
    };
    try { currentUser = next; } catch (_) {}
    window.currentUser = next;
    try { currentClassIdForUser = next.classId; } catch (_) {}
    window.currentClassIdForUser = next.classId;
    try { window.hvStudentBroadcast && window.hvStudentBroadcast({ type: 'session-updated' }); } catch (_) {}
    try { window.safeSessionSet && window.safeSessionSet('hv_current_user', JSON.stringify(next)); } catch (_) {}
    try { safeSet('hv_mc_' + authUser.id + '_classes', JSON.stringify({ at: Date.now(), rows: mem })); } catch (_) {}
    refreshClassSwitcher();
    return next;
  }

  function authClient() {
    var d = db(); if (d && (!d.client || !d.online) && typeof d.init === 'function') d.init();
    if (!d || !d.client || !d.client.auth) throw new Error('Cần kết nối Supabase để xác thực tài khoản.');
    return d.client;
  }
  function normalizeStudentUsername(value) {
    var slug = String(value == null ? '' : value).trim().toLowerCase();
    try { slug = slug.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd'); } catch (_) { slug = slug.replace(/[đĐ]/g, 'd'); }
    slug = slug.replace(/[\s]+/g, '');
    return /^[a-z0-9]{4,40}$/.test(slug) ? slug : '';
  }
  function internalEmail(value) {
    var slug = normalizeStudentUsername(value);
    return slug ? 'hs.' + slug + '@student.physicshub.local' : '';
  }
  async function resolveLoginEmail(key) {
    var raw = String(key || '').trim();
    if (raw.indexOf('@') > 0) return raw.toLowerCase();
    var found = await rpcOnce('hv_student_lookup_login_email', { p_login_key: raw });
    if (found && found.ok && found.email) return String(found.email).trim().toLowerCase();
    if (found && (found.reason === 'phone_ambiguous' || found.reason === 'username_ambiguous')) throw new Error('Thông tin đăng nhập này khớp với nhiều hồ sơ. Hãy dùng tên tài khoản duy nhất để đăng nhập.');
    throw new Error('Không tìm thấy tên tài khoản. Hãy kiểm tra lại hoặc dùng email đã đăng ký trước đây.');
  }
  function setAuthButtonBusy(btn, busy, label) {
    if (!btn) return;
    if (busy) { if (!btn.dataset.hvOldHtml) btn.dataset.hvOldHtml = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin mr-2"></i>' + escapeHtml(label || 'Đang xử lý…'); }
    else { btn.disabled = false; if (btn.dataset.hvOldHtml) { btn.innerHTML = btn.dataset.hvOldHtml; delete btn.dataset.hvOldHtml; } }
  }
  function finishApp(membershipsLoaded) {
    try { window.hideAuth && window.hideAuth(); } catch (_) {}
    try { window.showApp && window.showApp(); } catch (_) {}
    try { window.setupNavigationByRole && window.setupNavigationByRole(); } catch (_) {}
    try { window.updateUserUI && window.updateUserUI(); } catch (_) {}
    var ready = membershipsLoaded === true ? Promise.resolve(actor() && actor().classMemberships || []) : listMyClasses(true);
    Promise.resolve(ready).then(function (rows) {
      if (actor() && actor().role === 'student') {
        if (Array.isArray(rows) && rows.length) {
          try { db() && db().startRealtime(); } catch (_) {}
        } else {
          // A student without memberships belongs on the join-class screen, never in an endless assignment loader.
          try { window.hvSetStudentAssignmentCloudState && window.hvSetStudentAssignmentCloudState('', 'idle', [], ''); } catch (_) {}
          try { window.switchTab && window.switchTab('my-classes'); } catch (_) {}
          try { window.hvRenderMyClasses && window.hvRenderMyClasses(); } catch (_) {}
        }
      }
      return processPendingDeepLinks();
    }).catch(function (e) { console.warn('[PhysicsHub] student startup sync', e); });
  }

  var oldLogin = window.handleLogin;
  window.handleLogin = async function (event) {
    if (event && event.preventDefault) event.preventDefault();
    if (window.__hvLoginRole !== 'student') return typeof oldLogin === 'function' ? oldLogin.apply(this, arguments) : false;
    var key = String((document.getElementById('loginEmail') || {}).value || '').trim();
    var password = String((document.getElementById('loginPassword') || {}).value || '');
    if (!key || password.length < 6) { window.showToast && window.showToast('Nhập tên tài khoản và mật khẩu hợp lệ.', 'error'); return false; }
    var btn = document.getElementById('loginSubmitBtn');
    if (btn && btn.disabled) return false;
    setAuthButtonBusy(btn, true, 'Đang đăng nhập…');
    try {
      var client = authClient();
      var normalizedKey = key.indexOf('@') > 0 ? key.toLowerCase() : (normalizeStudentUsername(key) || key.trim());
      var email = await resolveLoginEmail(normalizedKey);
      var result = await client.auth.signInWithPassword({ email: email, password: password });
      if (result.error) throw result.error;
      var authUser = result.data && result.data.user;
      if (!authUser || !authUser.id) throw new Error('Supabase không trả về tài khoản hợp lệ.');
      var profileResult = await client.from('profiles').select('id,role,email,full_name,class_id,student_id,student_username,student_phone').eq('id', authUser.id).maybeSingle();
      if (profileResult.error) throw profileResult.error;
      if (!profileResult.data || String(profileResult.data.role || '').toLowerCase() !== 'student') {
        try { await client.auth.signOut({ scope: 'local' }); } catch (_) {}
        throw new Error('Tài khoản này chưa được cấp vai trò học sinh.');
      }
      var rememberedRawUsername = String((profileResult.data && profileResult.data.student_username) || (authUser.user_metadata && authUser.user_metadata.student_username) || '');
      var rememberedUsername = normalizeStudentUsername(rememberedRawUsername) || rememberedRawUsername;
      if (!rememberedUsername && normalizedKey.indexOf('@') < 0 && /^[a-z0-9]{4,40}$/.test(normalizedKey)) rememberedUsername = normalizedKey;
      if (rememberedUsername) safeSet('lastStudentUsername', rememberedUsername);
      updateSessionUser(profileResult.data, authUser, []);
      var rows = await listMyClasses(true);
      updateSessionUser(profileResult.data, authUser, rows);
      var d = db(); if (d) d.authUser = authUser;
      try { window.safeSetItem && window.safeSetItem('hv_session_token', ''); } catch (_) {}
      finishApp(true);
      window.showToast && window.showToast('Đăng nhập thành công. Chào ' + (actor().name || 'em') + '!', 'success');
      return true;
    } catch (err) {
      console.error('[PhysicsHub] student login failed', err);
      var message = String(err && (err.message || err) || 'Đăng nhập thất bại.');
      if (/invalid login credentials/i.test(message)) message = 'Tên tài khoản hoặc mật khẩu không đúng.';
      window.showToast && window.showToast(message, 'error');
      return false;
    } finally { setAuthButtonBusy(btn, false); }
  };

  var oldRegister = window.handleRegister;
  window.handleRegister = async function (event) {
    if (event && event.preventDefault) event.preventDefault();
    if (window.__hvRegisterRole !== 'student') return typeof oldRegister === 'function' ? oldRegister.apply(this, arguments) : false;
    var name = String((document.getElementById('regStudentName') || {}).value || '').trim().replace(/\s+/g, ' ');
    var rawUsername = String((document.getElementById('regStudentUsername') || {}).value || '').trim();
    var username = normalizeStudentUsername(rawUsername);
    var password = String((document.getElementById('regStudentPassword') || {}).value || '');
    var rawPhone = String((document.getElementById('regStudentPhone') || {}).value || '').trim();
    var phone = rawPhone.replace(/[^0-9]/g, '');
    if (name.length < 2 || name.length > 80) { window.showToast && window.showToast('Họ và tên hiển thị phải từ 2 đến 80 ký tự.', 'error'); return false; }
    if (!username) { window.showToast && window.showToast('Tên tài khoản phải có ít nhất 4 ký tự, viết liền không dấu và chỉ gồm chữ cái hoặc số.', 'error'); return false; }
    if (password.length < 6) { window.showToast && window.showToast('Mật khẩu phải có ít nhất 6 ký tự.', 'error'); return false; }
    if (rawPhone && (phone.length < 8 || phone.length > 15)) { window.showToast && window.showToast('Số điện thoại tùy chọn phải có từ 8 đến 15 chữ số.', 'error'); return false; }
    var email = internalEmail(username);
    var btn = document.getElementById('regStudentSubmitBtn');
    if (btn && btn.disabled) return false;
    setAuthButtonBusy(btn, true, 'Đang tạo tài khoản…');
    try {
      var client = authClient();
      // Fast preflight gives a clear message; the unique index/RPC remains the race-safe authority.
      var existing = await rpcOnce('hv_student_lookup_login_email', { p_login_key: username });
      if (existing && existing.ok && existing.match === 'student_username' && existing.email) {
        throw new Error('Tên tài khoản này đã có người dùng, hãy chọn tên khác (ví dụ thêm số phía sau).');
      }
      var signed = await client.auth.signUp({ email: email, password: password, options: { data: {
        full_name: name, role: 'student', student_username: username,
        student_phone: phone || null, school: 'THCS & THPT Vĩnh Hòa'
      } } });
      if (signed && signed.error) {
        if (/already registered|already exists|duplicate user|email address.*taken/i.test(String(signed.error.message || ''))) {
          throw new Error('Tên tài khoản này đã có người dùng, hãy chọn tên khác (ví dụ thêm số phía sau).');
        }
        throw signed.error;
      }
      var authUser = signed && signed.data && signed.data.user;
      var session = signed && signed.data && signed.data.session;
      if (!session) {
        var loginAgain = await client.auth.signInWithPassword({ email: email, password: password });
        if (loginAgain.error) {
          if (/email not confirmed/i.test(String(loginAgain.error.message || ''))) {
            throw new Error('Tài khoản đã được tạo nhưng Supabase đang bật xác nhận email. Hãy tắt Confirm email cho luồng tài khoản nội bộ hoặc xác nhận tài khoản trong Supabase Auth.');
          }
          if (/invalid login credentials/i.test(String(loginAgain.error.message || ''))) {
            throw new Error('Tài khoản đã được tạo nhưng chưa thể mở phiên đăng nhập. Hãy thử đăng nhập lại hoặc kiểm tra cấu hình xác nhận email Supabase.');
          }
          throw loginAgain.error;
        }
        authUser = loginAgain.data && loginAgain.data.user;
        session = loginAgain.data && loginAgain.data.session;
      }
      if (!authUser || !authUser.id || !session) throw new Error('Supabase chưa cấp phiên đăng nhập cho tài khoản mới.');
      var registered = await client.rpc('hv_student_register_identity', {
        p_full_name: name, p_username: username, p_phone: phone || null
      });
      if (registered.error) {
        if (registered.error.code === '23505' || /student_username|Tên tài khoản/i.test(String(registered.error.message || ''))) {
          throw new Error('Tên tài khoản này đã có người dùng, hãy chọn tên khác (ví dụ thêm số phía sau).');
        }
        throw registered.error;
      }
      var metadataUpdate = await client.auth.updateUser({ data: {
        full_name: name, role: 'student', student_username: username,
        student_phone: phone || null, school: 'THCS & THPT Vĩnh Hòa'
      } });
      if (metadataUpdate && metadataUpdate.error) throw metadataUpdate.error;
      var profileResult = await client.from('profiles').select('id,role,email,full_name,class_id,student_id,student_username,student_phone').eq('id', authUser.id).maybeSingle();
      if (profileResult.error) throw profileResult.error;
      var profile = profileResult.data || { role: 'student', full_name: name, student_username: username, student_phone: phone || null };
      safeSet('lastStudentUsername', username);
      updateSessionUser(profile, authUser, []);
      var rows = await listMyClasses(true);
      updateSessionUser(profile, authUser, rows);
      finishApp(true);
      window.showToast && window.showToast('Đã tạo tài khoản. Em có thể nhập mã lớp trong mục Các lớp.', 'success');
      return true;
    } catch (err) {
      console.error('[PhysicsHub] student registration failed', err);
      var message = String(err && (err.message || err) || 'Không thể tạo tài khoản.');
      if (/duplicate key|profiles_student_username_uq|student_username/i.test(message)) {
        message = 'Tên tài khoản này đã có người dùng, hãy chọn tên khác (ví dụ thêm số phía sau).';
      }
      window.showToast && window.showToast(message, 'error');
      return false;
    } finally { setAuthButtonBusy(btn, false); }
  };

  window.hvStartTeacherLogin = function () {
    window.__hvLoginRole = '';
    if (typeof window.hvProceedToLoginRoles === 'function') window.hvProceedToLoginRoles(false);
  };
  // Student role no longer requires a class code on the sign-in screen.
  var oldChooseLoginRole = window.hvChooseLoginRole;
  if (typeof oldChooseLoginRole === 'function') {
    window.hvChooseLoginRole = function (role) {
      var out = oldChooseLoginRole.apply(this, arguments);
      if (role === 'student') {
        var wrap = document.getElementById('loginRoleCodeWrap'); if (wrap) wrap.classList.add('hidden');
        var title = document.getElementById('loginCredentialHeading'); if (title) title.textContent = 'Đăng nhập học sinh';
        var sub = document.getElementById('loginCredentialSubtitle'); if (sub) sub.textContent = 'Không cần mã lớp. Em có thể tham gia lớp sau khi đăng nhập.';
      }
      return out;
    };
  }
  document.addEventListener('DOMContentLoaded', function () {
    var regClass = document.getElementById('regStudentClassCodeField');
    if (regClass) regClass.classList.add('hidden');
    var code = document.getElementById('regStudentClassCode'); if (code) code.required = false;
    var banner = document.getElementById('hvPendingJoinBanner');
    var pending = ''; try { pending = sessionStorage.getItem('hv_pending_join_class') || ''; } catch (_) {}
    if (pending && !actor()) {
      if (!banner) { banner = document.createElement('div'); banner.id = 'hvPendingJoinBanner'; banner.style.cssText = 'margin:10px 0;padding:10px 12px;border:1px solid #a5d8e8;border-radius:12px;background:#ecfbff;color:#15566b;font-size:12px;font-weight:800;line-height:1.5'; }
      banner.textContent = 'Sau khi đăng nhập, bạn sẽ tự động tham gia lớp ' + normalizeCode(pending) + '.';
      var form = document.getElementById('loginForm'); if (form) form.insertBefore(banner, form.firstChild);
      try { window.showAuth && window.showAuth('login'); } catch (_) {}
    }
  });

  window.hvStudentJoinClass = async function (rawCode) {
    var code = normalizeCode(rawCode);
    if (!code) throw new Error('Nhập mã lớp trước khi tham gia.');
    var u = actor(); if (!u || u.role !== 'student' || !authId()) throw new Error('Hãy đăng nhập tài khoản học sinh trước.');
    var res = await rpcOnce('hv_student_join_class', { p_class_code: code });
    if (!res || res.ok !== true || !res.class_id) throw new Error((res && res.message) || 'Không thể tham gia lớp.');
    await listMyClasses(true);
    try { window.hvStudentSetClassFilter && window.hvStudentSetClassFilter(String(res.class_id)); } catch (_) {}
    try { window.hvSetStudentAssignmentCloudState && window.hvSetStudentAssignmentCloudState(String(res.class_id), 'loading', [], ''); } catch (_) {}
    broadcast({ type: 'class-joined', classId: String(res.class_id) });
    return res;
  };
  window.hvStudentJoinClassFromForm = async function (event) {
    if (event && event.preventDefault) event.preventDefault();
    var input = document.getElementById('hvJoinClassCode'), button = document.getElementById('hvJoinClassBtn');
    if (!input || !input.value.trim()) return false;
    if (button && button.disabled) return false;
    var code = normalizeCode(input.value); input.value = code;
    setAuthButtonBusy(button, true, 'Đang tham gia…');
    try {
      var row = await window.hvStudentJoinClass(code);
      window.hvActiveClassFilter = String(row.class_id);
      safeSet(cacheKey('filter'), String(row.class_id));
      window.hvSetStudentAssignmentCloudState && window.hvSetStudentAssignmentCloudState(String(row.class_id), 'loading', [], '');
      window.showToast && window.showToast('Đã tham gia ' + (row.class_name || 'lớp học') + '. Đang mở danh sách bài tập…', 'success');
      input.value = '';
      refreshClassSwitcher();
      window.switchTab && window.switchTab('assignments');
      // The multi-class refresh owns the single authoritative cloud pull and updates
      // hvSetStudentAssignmentCloudState when the sanitized feed has been applied.
      if (typeof window.hvRefreshStudentAssignmentsFromCloud === 'function') await window.hvRefreshStudentAssignmentsFromCloud(true);
      else if (typeof window.renderStudentAssignmentsFiltered === 'function') window.renderStudentAssignmentsFiltered();
      window.hvRenderMyClasses && window.hvRenderMyClasses();
      return true;
    } catch (err) { window.showToast && window.showToast(String(err && (err.message || err) || 'Tham gia lớp thất bại.'), 'error'); return false; }
    finally { setAuthButtonBusy(button, false); }
  };
  window.hvStudentLeaveClass = async function (classId) {
    var row = (actor() && actor().classMemberships || []).find(function (x) { return x.class_id === String(classId); });
    if (!row) return false;
    if (!window.confirm || !window.confirm('Rời lớp ' + row.class_name + '? Lịch sử điểm và bài nộp sẽ được giữ nguyên.')) return false;
    try {
      var r = await rpcOnce('hv_student_leave_class', { p_class_id: String(classId) });
      if (!r || r.ok !== true) throw new Error('Không thể rời lớp.');
      await listMyClasses(true);
      broadcast({ type: 'class-left', classId: String(classId) });
      window.showToast && window.showToast('Đã rời lớp. Lịch sử học tập vẫn được lưu.', 'success');
      window.hvRenderMyClasses && window.hvRenderMyClasses();
      return true;
    } catch (e) { window.showToast && window.showToast(String(e.message || e), 'error'); return false; }
  };

  function classCard(row) {
    var avg = row.average_score == null ? '—' : Number(row.average_score).toFixed(2);
    var count = Number(row.pending_count || 0);
    return '<article class="profile-card p-4 md:p-5 space-y-3"><div class="flex items-start justify-between gap-2"><div class="min-w-0"><p class="text-[10px] font-black uppercase tracking-widest text-cyan-700">' + escapeHtml(row.class_code || '') + '</p><h3 class="font-black text-lg truncate">' + escapeHtml(row.class_name || 'Lớp học') + '</h3><p class="text-[11px] text-ink-500">Khối ' + escapeHtml(row.grade || '—') + ' · ' + escapeHtml(row.subject || 'Chưa cập nhật môn') + '</p></div><span class="text-[10px] font-black rounded-full px-2.5 py-1 ' + (count ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700') + '">' + count + ' bài chưa làm</span></div><div class="text-xs text-ink-600"><i class="fa-solid fa-chalkboard-user text-cyan-700 mr-1"></i>' + escapeHtml(row.teacher_name || 'Chưa có giáo viên') + '</div><div class="grid grid-cols-2 gap-2"><div class="rounded-xl bg-paper-50 p-3"><b class="block text-lg">' + Number(row.assignment_count || 0) + '</b><small class="text-[10px] text-ink-500">Bài tập</small></div><div class="rounded-xl bg-paper-50 p-3"><b class="block text-lg">' + avg + '</b><small class="text-[10px] text-ink-500">Điểm TB</small></div></div><div class="flex gap-2"><button type="button" class="btn-primary flex-1 py-2 rounded-xl text-xs font-black" onclick="hvStudentOpenClass(\'' + escapeHtml(row.class_id) + '\')">Vào lớp</button><button type="button" class="btn-ghost py-2 px-3 rounded-xl text-xs font-bold text-rose-700 border border-rose-100" onclick="hvStudentLeaveClass(\'' + escapeHtml(row.class_id) + '\')">Rời lớp</button></div></article>';
  }
  window.hvStudentOpenClass = function (classId) {
    var targetClassId = String(classId || '');
    window.hvActiveClassFilter = targetClassId;
    safeSet(cacheKey('filter'), targetClassId);
    var row = (actor() && actor().classMemberships || []).find(function (x) { return x.class_id === targetClassId; });
    if (row) targetClassId = String(row.class_id);
    try { currentClassIdForUser = targetClassId; } catch (_) {}
    window.currentClassIdForUser = targetClassId;
    var classAssignments = (Array.isArray(window.assignmentsData) ? window.assignmentsData : assignmentRows()).filter(function (item) { return String(item.classId || item.class_id || '') === targetClassId; });
    if (typeof window.hvSetStudentAssignmentCloudState === 'function') window.hvSetStudentAssignmentCloudState(targetClassId, 'loaded', classAssignments, '');
    window.switchTab && window.switchTab('assignments');
    if (typeof window.hvRefreshStudentAssignmentsFromCloud === 'function') window.hvRefreshStudentAssignmentsFromCloud(true);
    refreshClassSwitcher();
  };
  window.hvRenderMyClasses = async function () {
    var host = document.getElementById('hvMyClassesGrid'); if (!host) return;
    var count = document.getElementById('hvMyClassCount');
    var u = actor(); if (!u || u.role !== 'student') { host.innerHTML = '<p class="col-span-full text-center text-sm text-ink-500 py-8">Đăng nhập học sinh để xem lớp của em.</p>'; return; }
    var cached = null; try { cached = JSON.parse(safeGet(cacheKey('classes')) || 'null'); } catch (_) {}
    var rows = Array.isArray(u.classMemberships) ? u.classMemberships : (cached && cached.rows || []);
    if (rows.length) { host.innerHTML = rows.map(classCard).join(''); if (count) count.textContent = rows.length + ' lớp'; }
    else { host.innerHTML = '<div class="col-span-full rounded-2xl border border-dashed border-cyan-200 p-8 text-center"><i class="fa-solid fa-layer-group text-3xl text-cyan-600"></i><h3 class="font-black mt-3">Nhập mã lớp để tham gia</h3><p class="text-xs text-ink-500 mt-1">Dùng mã lớp do giáo viên cung cấp. Em có thể tham gia nhiều lớp bằng cùng một tài khoản.</p></div>'; if (count) count.textContent = '0 lớp'; }
    try {
      rows = await listMyClasses(true);
      host.innerHTML = rows.length ? rows.map(classCard).join('') : host.innerHTML;
      if (count) count.textContent = rows.length + ' lớp';
    } catch (e) { console.warn('[PhysicsHub] refresh memberships', e); }
    refreshClassSwitcher();
  };

  // Multi-class data pull. Assignment details stay behind the answer-sanitized view.
  var originalPullAll = db() && db().pullAll;
  if (db() && typeof originalPullAll === 'function') {
    db().pullAll = async function (only) {
      var u = actor();
      if (!u || u.role !== 'student' || !authId()) return originalPullAll.apply(this, arguments);
      if (inExamScreen()) return { ok: true, data: {}, errors: [], skipped: 'exam-active' };
      var base = ['classes', 'students', 'assignments', 'submissions'];
      warmStudentSnapshot();
      var names = Array.isArray(only) ? only : base;
      if (only && names.some(function (x) { return base.indexOf(x) < 0; })) return originalPullAll.apply(this, arguments);
      var sequence = ++pullSequence;
      var previous = controllers.get('student-pull'); if (previous) { try { previous.abort(); } catch (_) {} }
      var pullController = typeof AbortController !== 'undefined' ? new AbortController() : null;
      if (pullController) controllers.set('student-pull', pullController);
      var errors = [], out = {};
      function withSignal(query) { try { return pullController && query && typeof query.abortSignal === 'function' ? query.abortSignal(pullController.signal) : query; } catch (_) { return query; } }
      var memberships;
      try { memberships = await listMyClasses(false); }
      catch (e) { errors.push({ table: 'class_memberships', message: e.message || String(e) }); memberships = []; }
      var classIds = (memberships || []).map(function (x) { return String(x.class_id); });
      var studentIds = (memberships || []).map(function (x) { return String(x.student_id || ''); }).filter(Boolean);
      if (!classIds.length && u.classId) classIds.push(String(u.classId));
      await Promise.all(names.map(async function (table) {
        try {
          if (table === 'classes') {
            if (!classIds.length) { out.classes = []; return; }
            var c = await withSignal(db().client.from('classes').select('id,name,code,teacher_code,grade,subject,created_at').in('id', classIds));
            if (c.error) throw c.error; out.classes = c.data || [];
          } else if (table === 'students') {
            if (!classIds.length) { out.students = []; return; }
            var s = await withSignal(db().client.from('students').select('id,name,class_id,tx1,tx2,tx3,tx4,gk,ck,tbm,nhan_xet,rubric_scores,target,b1,b2,b3,b4,b5').in('class_id', classIds));
            if (s.error) throw s.error; out.students = s.data || [];
          } else if (table === 'assignments') {
            if (!classIds.length) { out.assignments = []; return; }
            var a = await withSignal(db().client.from('hv_student_assignments_625').select('id,title,topic,type,class_id,teacher_code,deadline,created_by,created_at,assignment_type').in('class_id', classIds).order('created_at', { ascending: false }));
            if (a.error) throw a.error; out.assignments = a.data || [];
          } else if (table === 'submissions') {
            if (!studentIds.length) { out.submissions = []; return; }
            var q = await withSignal(db().client.from('submissions').select('id,student_id,student_name,assignment_id,class_id,content,type,topic,score,comment,graded_by,graded_at,attachments,status,created_at,data').in('student_id', studentIds));
            if (q.error) throw q.error; out.submissions = q.data || [];
          }
          if (only) db()._lazyLoaded[table] = true;
        } catch (e) { errors.push({ table: table, code: e.code || '', status: e.status || '', message: e.message || String(e) }); }
      }));
      if (sequence !== pullSequence) return { ok: false, aborted: true, stale: true, data: {}, errors: errors };
      if (controllers.get('student-pull') === pullController) controllers.delete('student-pull');
      db().lastPullErrors = errors;
      if (!only && names.every(function (n) { return Object.prototype.hasOwnProperty.call(out, n); }) && !errors.length) saveStudentSnapshot(out);
      return { ok: names.every(function (n) { return Object.prototype.hasOwnProperty.call(out, n); }), data: out, errors: errors };
    };
  }

  // Keep a just-opened assignment's detail in memory across metadata-only background syncs.
  if (db() && typeof db()._applyPulled === 'function' && !db().__hvPreserveStudentDetailWrapped) {
    var baseApplyPulled = db()._applyPulled.bind(db());
    db()._applyPulled = function (payload) {
      if (payload && Array.isArray(payload.assignments)) {
        var current = assignmentRows();
        payload.assignments = payload.assignments.map(function (row) {
          var old = current.find(function (item) { return String(item.id) === String(row.id); });
          if (!old || !old.__hvDetailLoaded) return row;
          return Object.assign({}, row, {
            questions: old.questions || [],
            attachments: old.attachments || row.attachments || [],
            exam_config: old.examConfig || row.exam_config || {},
            data: Object.assign({}, row.data || {}, {
              questions: old.questions || [], examConfig: old.examConfig || {},
              sourceImages: old.sourceImages || [], sourceImageRefs: old.sourceImageRefs || {},
              __hvDetailLoaded: true
            })
          });
        });
      }
      return baseApplyPulled(payload);
    };
    db().__hvPreserveStudentDetailWrapped = true;
  }

  function studentSnapshotKey() { return authId() ? 'hv_mc_' + authId() + '_snapshot' : ''; }
  function inExamScreen() {
    var root = document.getElementById('hvQuizAttempt');
    return !!((root && !root.classList.contains('hidden')) || (document.body && document.body.classList.contains('hv-runner-open')));
  }
  function warmStudentSnapshot() {
    var uid = authId(), d = db();
    if (!uid || !d || typeof d._applyPulled !== 'function' || inExamScreen() || warmedSnapshots.has(uid)) return;
    warmedSnapshots.add(uid);
    try {
      var cached = JSON.parse(safeGet(studentSnapshotKey()) || 'null');
      if (!cached || !cached.data || Date.now() - Number(cached.at || 0) > 7 * 24 * 3600 * 1000) return;
      d._applyPulled(cached.data);
      if (typeof window.renderStudentAssignmentsFiltered === 'function') window.renderStudentAssignmentsFiltered();
      if (typeof window.renderMySubmissionsList === 'function') window.renderMySubmissionsList();
    } catch (e) { console.warn('[PhysicsHub] snapshot cache unavailable', e); }
  }
  function saveStudentSnapshot(payload) {
    var uid = authId(); if (!uid || !payload || !Array.isArray(payload.classes) || !Array.isArray(payload.assignments)) return;
    try {
      var data = {
        classes: payload.classes.slice(0, 80),
        students: (payload.students || []).slice(0, 500),
        assignments: payload.assignments.slice(0, 500).map(function (a) { return { id:a.id,title:a.title,topic:a.topic,type:a.type,class_id:a.class_id,teacher_code:a.teacher_code,deadline:a.deadline,created_by:a.created_by,created_at:a.created_at,assignment_type:a.assignment_type }; }),
        submissions: (payload.submissions || []).slice(0, 500).map(function (r) { return { id:r.id,student_id:r.student_id,student_name:r.student_name,assignment_id:r.assignment_id,class_id:r.class_id,type:r.type,topic:r.topic,score:r.score,comment:r.comment,status:r.status,created_at:r.created_at }; })
      };
      var encoded = JSON.stringify({ at: Date.now(), data: data });
      if (encoded.length > 1400000) {
        data.students = data.students.slice(0, 120);
        data.assignments = data.assignments.slice(0, 200);
        data.submissions = data.submissions.slice(0, 160);
        encoded = JSON.stringify({ at: Date.now(), data: data });
      }
      if (encoded.length <= 1400000) safeSet(studentSnapshotKey(), encoded);
    } catch (e) { console.warn('[PhysicsHub] snapshot cache write skipped', e); }
  }

  // Lazy assignment detail reads: the initial class feed stays small (no AST, base64 or question blobs).
  var detailInflight = new Map();
  function assignmentRows() { try { if (typeof assignmentsData !== 'undefined' && Array.isArray(assignmentsData)) return assignmentsData; } catch (_) {} return Array.isArray(window.assignmentsData) ? window.assignmentsData : []; }
  function mapStudentAssignmentDetail(row) {
    return Object.assign({}, row.data || {}, {
      id: row.id, title: row.title, topic: row.topic, type: row.type,
      assignmentType: row.assignment_type || row.type, classId: row.class_id,
      teacherCode: row.teacher_code, deadline: row.deadline,
      attachments: row.attachments || [], createdBy: row.created_by, createdAt: row.created_at,
      questions: Array.isArray(row.questions) ? row.questions : ((row.data && Array.isArray(row.data.questions)) ? row.data.questions : []),
      examConfig: row.exam_config || (row.data && row.data.examConfig) || {},
      sourceImages: (row.exam_config && Array.isArray(row.exam_config.sourceImages)) ? row.exam_config.sourceImages : ((row.data && Array.isArray(row.data.sourceImages)) ? row.data.sourceImages : []),
      sourceImageRefs: (row.exam_config && row.exam_config.sourceImageRefs) || (row.data && row.data.sourceImageRefs) || {}
    });
  }
  window.hvLoadStudentAssignmentDetail = function (assignmentId) {
    var id = String(assignmentId || ''), u = actor(), d = db();
    if (!id || !u || u.role !== 'student' || !authId() || !d || !d.client) return Promise.reject(new Error('Không đủ thông tin để tải bài tập.'));
    var existing = assignmentRows().find(function (x) { return String(x.id) === id; });
    if (existing && existing.__hvDetailLoaded) return Promise.resolve(existing);
    if (detailInflight.has(id)) return detailInflight.get(id);
    var promise = (async function () {
      var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      if (controller) {
        controller.__hvClassId = String(existing && (existing.classId || existing.class_id) || '');
        controllers.set('assignment-detail:' + id, controller);
      }
      try {
        var query = d.client.from('hv_student_assignments_625').select('id,title,topic,type,class_id,teacher_code,deadline,attachments,created_by,created_at,assignment_type,questions,exam_config,data').eq('id', id).maybeSingle();
        try { if (controller && query && typeof query.abortSignal === 'function') query = query.abortSignal(controller.signal); } catch (_) {}
        var result = await query;
        if (controller && controller.signal.aborted) { var abortError = new Error('Đã hủy tải bài do em chuyển lớp.'); abortError.name = 'AbortError'; throw abortError; }
        if (result.error) throw result.error;
        if (!result.data) throw new Error('Bài tập không còn tồn tại hoặc không thuộc lớp em đã tham gia.');
        if (controller) controller.__hvClassId = String(result.data.class_id || '');
        if (classFilter() !== 'ALL' && String(result.data.class_id) !== String(classFilter())) { var staleError = new Error('Đã bỏ qua dữ liệu cũ sau khi chuyển lớp.'); staleError.name = 'AbortError'; throw staleError; }
        var membership = (actor().classMemberships || []).find(function (m) { return String(m.class_id) === String(result.data.class_id) && m.status !== 'left'; });
        if (!membership) throw new Error('Em không còn quyền truy cập lớp của bài tập này.');
        var detail = mapStudentAssignmentDetail(result.data); detail.__hvDetailLoaded = true;
        var rows = assignmentRows(), index = rows.findIndex(function (x) { return String(x.id) === id; });
        if (index >= 0) rows[index] = Object.assign({}, rows[index], detail); else rows.unshift(detail);
        try { if (typeof assignmentsData !== 'undefined') assignmentsData = rows; } catch (_) {}
        window.assignmentsData = rows;
        return detail;
      } finally { if (controller && controllers.get('assignment-detail:' + id) === controller) controllers.delete('assignment-detail:' + id); }
    })().finally(function () { detailInflight.delete(id); });
    detailInflight.set(id, promise);
    return promise;
  };
  var originalStartSubmit = window.startSubmitFromAssignment;
  if (typeof originalStartSubmit === 'function' && !window.__hvLazyAssignmentOpenWrapped) {
    window.startSubmitFromAssignment = async function (id) {
      var u = actor();
      if (!u || u.role !== 'student' || !authId()) return originalStartSubmit.apply(this, arguments);
      try {
        await window.hvLoadStudentAssignmentDetail(id);
        return originalStartSubmit.apply(this, arguments);
      } catch (e) { window.showToast && window.showToast(String(e && (e.message || e) || 'Không tải được nội dung bài.'), 'error'); return false; }
    };
    window.__hvLazyAssignmentOpenWrapped = true;
  }
  // Replace the legacy one-class refresh timer with the multi-membership pull path.
  window.hvRefreshStudentAssignmentsFromCloud = async function (force) {
    var u = actor(), d = db();
    if (!u || u.role !== 'student' || !authId() || !d || typeof d.syncFromCloud !== 'function') return false;
    var panel = document.getElementById('tab-assignments');
    if (!force && panel && panel.classList.contains('hidden')) return false;
    var memberships = Array.isArray(u.classMemberships) ? u.classMemberships : [];
    if (!memberships.length) {
      try { memberships = await listMyClasses(true); } catch (membershipError) { console.warn('[PhysicsHub] membership refresh', membershipError); }
    }
    if (!memberships.length) {
      if (typeof window.hvSetStudentAssignmentCloudState === 'function') window.hvSetStudentAssignmentCloudState('', 'idle', [], '');
      if (typeof window.switchTab === 'function') window.switchTab('my-classes');
      if (typeof window.hvRenderMyClasses === 'function') window.hvRenderMyClasses();
      return false;
    }
    var currentClassId = String(window.hvGetActiveClassId ? window.hvGetActiveClassId() : (window.currentClassIdForUser || u.classId || '')).trim();
    if (!currentClassId || currentClassId === 'ALL') currentClassId = String(u.classId || memberships[0].class_id || '');
    var now = Date.now();
    if (!force && now - lastAssignmentRefreshAt < 15000) {
      // A recent successful all-membership pull already populated this class slice.
      var throttledRows = assignmentRows().filter(function (row) { return String(row.classId || row.class_id || '') === currentClassId; });
      if (typeof window.hvSetStudentAssignmentCloudState === 'function') window.hvSetStudentAssignmentCloudState(currentClassId, 'loaded', throttledRows, '');
      if (typeof window.renderStudentAssignmentsFiltered === 'function') window.renderStudentAssignmentsFiltered();
      return true;
    }
    var initialRows = assignmentRows().filter(function (row) { return String(row.classId || row.class_id || '') === currentClassId; });
    if (typeof window.hvSetStudentAssignmentCloudState === 'function') window.hvSetStudentAssignmentCloudState(currentClassId, 'loading', initialRows, '');
    try {
      if (typeof window.hvIsStudentSyncLeader === 'function' && !window.hvIsStudentSyncLeader()) {
        var cachedRows = assignmentRows().filter(function (row) { return String(row.classId || row.class_id || '') === currentClassId; });
        if (typeof window.hvSetStudentAssignmentCloudState === 'function') window.hvSetStudentAssignmentCloudState(currentClassId, 'loaded', cachedRows, '');
        if (typeof window.renderStudentAssignmentsFiltered === 'function') window.renderStudentAssignmentsFiltered();
        return true;
      }
      var result = await d.syncFromCloud();
      if (result && result.ok === false && result.aborted) {
        var activeAfterAbort = String(window.hvGetActiveClassId ? window.hvGetActiveClassId() : (window.currentClassIdForUser || u.classId || '')).trim();
        if (!activeAfterAbort || activeAfterAbort === 'ALL') activeAfterAbort = String(u.classId || memberships[0].class_id || '');
        if (activeAfterAbort === currentClassId) {
          var retainedRows = assignmentRows().filter(function (row) { return String(row.classId || row.class_id || '') === currentClassId; });
          if (typeof window.hvSetStudentAssignmentCloudState === 'function') window.hvSetStudentAssignmentCloudState(currentClassId, 'loaded', retainedRows, '');
          if (typeof window.renderStudentAssignmentsFiltered === 'function') window.renderStudentAssignmentsFiltered();
        }
        return false;
      }
      lastAssignmentRefreshAt = Date.now();
      var activeClassId = String(window.hvGetActiveClassId ? window.hvGetActiveClassId() : (window.currentClassIdForUser || u.classId || '')).trim();
      if (!activeClassId || activeClassId === 'ALL') activeClassId = String(u.classId || memberships[0].class_id || '');
      currentClassId = activeClassId;
      var activeRows = assignmentRows().filter(function (row) { return String(row.classId || row.class_id || '') === currentClassId; });
      var ok = result !== false && !(result && result.ok === false);
      var syncError = ok ? '' : (d.getSyncMessage ? d.getSyncMessage() : 'Không thể đồng bộ bài tập từ Supabase.');
      if (typeof window.hvSetStudentAssignmentCloudState === 'function') window.hvSetStudentAssignmentCloudState(currentClassId, ok ? 'loaded' : 'error', activeRows, syncError);
      if (typeof window.renderStudentAssignmentsFiltered === 'function') window.renderStudentAssignmentsFiltered();
      return ok;
    } catch (e) {
      console.warn('[PhysicsHub] multi-class assignment refresh', e);
      var errorClassId = String(window.hvGetActiveClassId ? window.hvGetActiveClassId() : (window.currentClassIdForUser || u.classId || '')).trim();
      if (!errorClassId || errorClassId === 'ALL') errorClassId = String(u.classId || memberships[0].class_id || '');
      if (typeof window.hvSetStudentAssignmentCloudState === 'function') window.hvSetStudentAssignmentCloudState(errorClassId, 'error', [], String(e && e.message || e));
      if (typeof window.renderStudentAssignmentsFiltered === 'function') window.renderStudentAssignmentsFiltered();
      return false;
    }
  };

  // Same-device tabs share a device identity; presence locks still reject a second physical device.
  var deviceId = safeGet(DEVICE_KEY);
  if (!deviceId) { deviceId = 'dev-' + tabId; safeSet(DEVICE_KEY, deviceId); }

  function broadcast(message) {
    var msg = Object.assign({ origin: tabId, authId: authId(), at: Date.now() }, message || {});
    try { if (channel) channel.postMessage(msg); } catch (_) {}
    try { localStorage.setItem('hv_mc_signal_v1', JSON.stringify(msg)); localStorage.removeItem('hv_mc_signal_v1'); } catch (_) {}
  }
  window.hvStudentBroadcast = broadcast;
  try { if (typeof BroadcastChannel !== 'undefined') channel = new BroadcastChannel('hv_physics_hub_sync'); } catch (_) { channel = null; }
  async function onCrossTab(msg) {
    if (!msg || msg.origin === tabId) return;
    if (msg.type === 'session-updated' && msg.authId && !authId()) {
      try {
        var sharedClient = authClient();
        var sessionResult = await sharedClient.auth.getSession();
        var sharedUser = sessionResult && sessionResult.data && sessionResult.data.session && sessionResult.data.session.user;
        if (sharedUser && String(sharedUser.id) === String(msg.authId)) {
          var sharedProfileResult = await sharedClient.from('profiles').select('id,role,email,full_name,class_id,student_id,student_username,student_phone').eq('id', sharedUser.id).maybeSingle();
          if (sharedProfileResult.data && sharedProfileResult.data.role === 'student') {
            updateSessionUser(sharedProfileResult.data, sharedUser, []);
            finishApp();
          }
        }
      } catch (_) {}
      return;
    }
    if (msg.type === 'logout' && msg.authId && msg.authId === authId()) {
      var activeRunner = document.getElementById('hvQuizAttempt');
      var examIsOpen = !!(activeRunner && !activeRunner.classList.contains('hidden')) || !!(document.body && document.body.classList.contains('hv-runner-open'));
      clearAccountTransient(msg.authId, false, { preserveExamDrafts: examIsOpen });
      try { if (db() && db().client && db().client.auth) db().client.auth.signOut({ scope: 'local' }).catch(function () {}); } catch (_) {}
      try { if (db()) db().stopRealtime && db().stopRealtime(); } catch (_) {}
      if (!examIsOpen) {
        try { currentUser = null; currentClassIdForUser = null; } catch (_) {}
        window.currentUser = null; window.currentClassIdForUser = null;
        try { window.safeSessionRemove && window.safeSessionRemove('hv_current_user'); } catch (_) {}
        try { window.showLanding && window.showLanding(); } catch (_) {}
      } else {
        // Keep the in-memory Auth identity only for local draft scoping until the runner closes.
        window.__hvAuthRevokedDuringExam = true;
      }
      try { window.showToast && window.showToast(examIsOpen ? 'Tài khoản đã đăng xuất ở tab khác. Phòng thi hiện tại được giữ nguyên; bài vẫn lưu nháp trên máy. Đăng nhập lại để đồng bộ.' : 'Tài khoản đã đăng xuất ở tab khác.', 'warning'); } catch (_) {}
      return;
    }
    if (msg.authId && msg.authId !== authId()) return;
    if (msg.type === 'class-joined' || msg.type === 'class-left' || msg.type === 'session-updated') {
      var cachedMemberships = null;
      try { cachedMemberships = JSON.parse(safeGet(cacheKey('classes')) || 'null'); } catch (_) {}
      if (cachedMemberships && Array.isArray(cachedMemberships.rows)) applyMemberships(cachedMemberships.rows);
      if (isLeader() && Date.now() - lastRefreshAt > 15000) listMyClasses(true).then(function () { window.hvRenderMyClasses && window.hvRenderMyClasses(); }).catch(function () {});
      else { window.hvRenderMyClasses && window.hvRenderMyClasses(); refreshClassSwitcher(); }
    }
    if (msg.type === 'queue-updated' && typeof window.hvIsStudentSyncLeader === 'function' && window.hvIsStudentSyncLeader() && window.hvFlushExamSubmissionQueue) { window.hvFlushExamSubmissionQueue(); }
    if (msg.type === 'exam-open' && msg.assignmentId) {
      var key = String(msg.assignmentId); remoteExamTabs.set(key, { origin: msg.origin, expires: Date.now() + 30000 });
      if (String(window.hvQuizCurrentAssignmentId || '') === key) lockRunnerForOtherTab(key);
    }
    if (msg.type === 'exam-close' && msg.assignmentId) {
      var closed = remoteExamTabs.get(String(msg.assignmentId));
      if (closed && closed.origin === msg.origin) remoteExamTabs.delete(String(msg.assignmentId));
    }
  }
  if (channel) channel.addEventListener('message', function (e) { onCrossTab(e.data); });
  window.addEventListener('storage', function (e) {
    if (e.key === 'hv_mc_signal_v1' && e.newValue) { try { onCrossTab(JSON.parse(e.newValue)); } catch (_) {} }
  });

  function isLeader() {
    var uid = authId(); if (!uid || !actor() || actor().role !== 'student') return true;
    leaseKey = 'hv_mc_leader_' + uid;
    var now = Date.now(), old = null;
    try { old = JSON.parse(safeGet(leaseKey) || 'null'); } catch (_) {}
    if (old && old.expires > now && old.tabId !== tabId) return false;
    var leaseWritten = safeSet(leaseKey, JSON.stringify({ tabId: tabId, deviceId: deviceId, expires: now + 22000 }));
    if (!leaseWritten) return true;
    try { old = JSON.parse(safeGet(leaseKey) || 'null'); } catch (_) { old = null; }
    return !!(old && old.tabId === tabId);
  }
  var wasLeader = null;
  function stopStudentRealtime() {
    var d = db(); if (!d || !d._rt) return;
    Object.keys(d._rt).forEach(function (key) {
      if (key.indexOf('hv-student-class-') !== 0) return;
      try { d.client && d.client.removeChannel(d._rt[key]); } catch (_) {}
      delete d._rt[key];
    });
    if (d._rtTimers) { clearTimeout(d._rtTimers.assignments); clearTimeout(d._rtTimers.submissions); }
    try { d.stopPresence && d.stopPresence(); } catch (_) {}
  }
  if (db() && !db().__hvMultiClassStopRealtime) {
    db().stopRealtime = function () {
      var d = db(); if (!d) return;
      Object.keys(d._rt || {}).forEach(function (key) { try { d.client && d.client.removeChannel(d._rt[key]); } catch (_) {} delete d._rt[key]; });
      Object.keys(d._rtTimers || {}).forEach(function (key) { try { clearTimeout(d._rtTimers[key]); } catch (_) {} delete d._rtTimers[key]; });
      try { d.stopPresence && d.stopPresence(); } catch (_) {}
    };
    db().__hvMultiClassStopRealtime = true;
  }
  function heartbeatLeader() {
    var leader = isLeader();
    if (leader) safeSet(leaseKey, JSON.stringify({ tabId: tabId, deviceId: deviceId, expires: Date.now() + 22000 }));
    if (wasLeader !== leader) {
      wasLeader = leader;
      if (leader && actor() && actor().role === 'student') { try { db() && db().startRealtime && db().startRealtime(); } catch (_) {} try { window.hvFlushExamSubmissionQueue && window.hvFlushExamSubmissionQueue(); } catch (_) {} }
      else if (!leader) stopStudentRealtime();
    }
  }
  leaderTimer = setInterval(heartbeatLeader, 8000);
  window.addEventListener('pagehide', function () {
    try { var lease = JSON.parse(safeGet(leaseKey) || 'null'); if (lease && lease.tabId === tabId) safeRemove(leaseKey); } catch (_) {}
    releaseExamTabLock();
    if (leaderTimer) { clearInterval(leaderTimer); leaderTimer = null; }
    if (examHeartbeatTimer) { clearInterval(examHeartbeatTimer); examHeartbeatTimer = null; }
    controllers.forEach(function (c) { try { c.abort(); } catch (_) {} }); controllers.clear();
  });

  // Only one student tab owns background Realtime; all tabs keep their local exam state.
  if (db() && typeof db().startRealtime === 'function') {
    var oldRealtime = db().startRealtime.bind(db());
    db().startRealtime = function () {
      if (actor() && actor().role === 'student' && !isLeader()) return false;
      return oldRealtime();
    };
  }
  if (db() && typeof db().syncFromCloud === 'function') {
    var oldSync = db().syncFromCloud.bind(db());
    db().syncFromCloud = function () {
      if (actor() && actor().role === 'student' && (inExamScreen() || !isLeader())) return Promise.resolve(true);
      return oldSync();
    };
  }
  async function refreshWhenStale() {
    if (!actor() || actor().role !== 'student' || !isLeader() || Date.now() - lastAssignmentRefreshAt < 20000 || inExamScreen()) return;
    try { await listMyClasses(false); await db().syncFromCloud(); lastAssignmentRefreshAt = Date.now(); } catch (_) {}
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') refreshWhenStale(); });
  window.addEventListener('pageshow', refreshWhenStale);
  window.addEventListener('focus', refreshWhenStale);
  window.addEventListener('online', function () { refreshWhenStale(); });

  function clearAccountTransient(uid, removeSession, options) {
    if (!uid) return;
    var prefixes = ['hv_mc_' + uid + '_', 'hv_exam_runner_timer:' + uid + ':'];
    if (!(options && options.preserveExamDrafts)) prefixes.push('hv_draft_' + uid + '_');
    try { for (var i = localStorage.length - 1; i >= 0; i--) { var k = localStorage.key(i); if (k && prefixes.some(function (p) { return k.indexOf(p) === 0; })) localStorage.removeItem(k); } } catch (_) {}
    controllers.forEach(function (c) { try { c.abort(); } catch (_) {} }); controllers.clear();
    if (removeSession) { try { sessionStorage.removeItem('hv_pending_join_class'); sessionStorage.removeItem('hv_pending_exam_id'); } catch (_) {} }
  }
  window.hvClearStudentTransient = clearAccountTransient;

  async function processPendingDeepLinksInner() {
    var uid = authId(); if (!uid || !actor() || actor().role !== 'student') return false;
    var pendingClass = '', pendingExam = '';
    try { pendingClass = sessionStorage.getItem('hv_pending_join_class') || ''; pendingExam = sessionStorage.getItem('hv_pending_exam_id') || ''; } catch (_) {}
    if (pendingClass) {
      try {
        var joined = await window.hvStudentJoinClass(pendingClass);
        window.hvActiveClassFilter = String(joined.class_id);
        safeSet(cacheKey('filter'), String(joined.class_id));
        try { sessionStorage.removeItem('hv_pending_join_class'); } catch (_) {}
        window.hvSetStudentAssignmentCloudState && window.hvSetStudentAssignmentCloudState(String(joined.class_id), 'loading', [], '');
        window.switchTab && window.switchTab('assignments');
        if (typeof window.hvRefreshStudentAssignmentsFromCloud === 'function') await window.hvRefreshStudentAssignmentsFromCloud(true);
        window.hvRenderMyClasses && window.hvRenderMyClasses();
      } catch (e) {
        window.showToast && window.showToast('Đã đăng nhập nhưng chưa tự tham gia được lớp ' + normalizeCode(pendingClass) + ': ' + String(e.message || e), 'warning');
      }
    }
    if (pendingExam) {
      try { sessionStorage.setItem('hv_deeplink_exam_v1', pendingExam); } catch (_) {}
      try {
        var assignment = (window.assignmentsData || []).find(function (a) { return String(a.id) === String(pendingExam); });
        if (!assignment && db() && db().syncFromCloud) await db().syncFromCloud();
        assignment = (window.assignmentsData || []).find(function (a) { return String(a.id) === String(pendingExam); });
        if (assignment) {
          window.switchTab && window.switchTab('assignments');
          if (typeof window.hvLoadStudentAssignmentDetail === 'function') await window.hvLoadStudentAssignmentDetail(assignment.id);
          if (typeof window.startSubmitFromAssignment === 'function') await window.startSubmitFromAssignment(assignment.id);
          try { sessionStorage.removeItem('hv_pending_exam_id'); } catch (_) {}
        }
      } catch (e) { console.warn('[PhysicsHub] pending exam link', e); }
    }
    if (pendingClass || pendingExam) {
      try { var u = new URL(location.href); u.searchParams.delete('class'); u.searchParams.delete('exam'); u.hash = ''; history.replaceState(history.state, '', u.pathname + (u.search ? u.search : '')); } catch (_) {}
    }
    return true;
  }
  var pendingLinksPromise = null;
  function processPendingDeepLinks() {
    if (pendingLinksPromise) return pendingLinksPromise;
    pendingLinksPromise = processPendingDeepLinksInner().finally(function () { pendingLinksPromise = null; });
    return pendingLinksPromise;
  }
  window.hvProcessPendingDeepLinks = processPendingDeepLinks;
  async function processSavedDeepLinksWhenReady() {
    if (actor() && actor().role === 'student' && authId()) {
      try { await listMyClasses(false); await processPendingDeepLinks(); } catch (_) {}
    }
  }
  document.addEventListener('DOMContentLoaded', function () {
    var login = document.getElementById('loginEmail');
    if (login && !login.value) login.value = safeGet('lastStudentUsername') || '';
    setTimeout(async function () {
      try {
        var current = actor();
        if (current && current.role && current.role !== 'student') return;
        var client = authClient();
        var sessionResult = await client.auth.getSession();
        var session = sessionResult && sessionResult.data && sessionResult.data.session;
        var authUser = session && session.user;
        if (!authUser || !authUser.id) return;
        if (current && current.role === 'student' && String(current.authId || '') === String(authUser.id)) return;
        var profileResult = await client.from('profiles').select('id,role,email,full_name,class_id,student_id,student_username,student_phone').eq('id', authUser.id).maybeSingle();
        if (profileResult.error) throw profileResult.error;
        if (!profileResult.data || String(profileResult.data.role || '').toLowerCase() !== 'student') return;
        var rows = await listMyClasses(true);
        updateSessionUser(profileResult.data, authUser, rows);
        var remembered = String(profileResult.data.student_username || (authUser.user_metadata && authUser.user_metadata.student_username) || '');
        if (remembered) safeSet('lastStudentUsername', remembered);
        finishApp(true);
      } catch (restoreError) {
        console.warn('[PhysicsHub] persisted student session restore skipped', restoreError);
      }
    }, 250);
  });
  document.addEventListener('DOMContentLoaded', function () { setTimeout(processSavedDeepLinksWhenReady, 800); });

  // Restore selected class filter, but never force a different tab while an exam is active.
  setTimeout(function () {
    var u = actor(); if (!u || u.role !== 'student') return;
    var selected = safeGet(cacheKey('filter')) || 'ALL';
    window.hvActiveClassFilter = selected;
    refreshClassSwitcher();
  }, 0);

  // Account-scoped local cache housekeeping. Never delete drafts for another user.
  function pruneOwnCache() {
    var uid = authId(); if (!uid) return;
    var prefix = 'hv_mc_' + uid + '_';
    try {
      var entries = [];
      for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k && k.indexOf(prefix) === 0) entries.push(k); }
      if (entries.length > 24) entries.slice(0, entries.length - 24).forEach(safeRemove);
    } catch (_) {}
  }
  setTimeout(pruneOwnCache, 2000);

  // Per-account/per-assignment tab lease: a second tab is warned and made read-only.
  var examObserver = null;
  function examLockKey(id) { return 'hv_exam_tab_' + authId() + '_' + String(id); }
  function lockRunnerForOtherTab(id) {
    var root = document.getElementById('hvQuizAttempt'); if (!root) return;
    root.setAttribute('data-hv-locked-other-tab', 'true');
    var banner = root.querySelector('#hvExamTabConflictNotice');
    if (!banner) { banner = document.createElement('div'); banner.id = 'hvExamTabConflictNotice'; banner.style.cssText = 'position:sticky;top:0;z-index:30;padding:10px 12px;margin:8px 0;border:1px solid #f59e0b;border-radius:12px;background:#fffbeb;color:#92400e;font:800 12px/1.5 system-ui'; banner.textContent = 'Bài thi đang mở ở tab khác. Tab này chỉ xem để tránh ghi đè đáp án mới hơn.'; root.insertBefore(banner, root.firstChild); }
    root.querySelectorAll('input:not([type="hidden"]),textarea,select').forEach(function (el) { if (!el.hasAttribute('data-hv-lock-disabled')) el.setAttribute('data-hv-lock-disabled', el.disabled ? '1' : '0'); el.disabled = true; });
    if (!pendingExamWarned.has(String(id))) { pendingExamWarned.add(String(id)); window.showToast && window.showToast('Bài thi đang mở ở tab khác. Hãy tiếp tục ở tab đang làm.', 'warning'); }
  }
  function clearRunnerOtherTabLock(root) {
    if (!root) return;
    root.removeAttribute('data-hv-locked-other-tab');
    var banner = root.querySelector('#hvExamTabConflictNotice'); if (banner) banner.remove();
    root.querySelectorAll('[data-hv-lock-disabled]').forEach(function (el) { el.disabled = el.getAttribute('data-hv-lock-disabled') === '1'; el.removeAttribute('data-hv-lock-disabled'); });
  }
  function claimExamTabLock(id) {
    var uid = authId(); if (!uid || !id) return true;
    var key = examLockKey(id), now = Date.now(), old = null;
    try { old = JSON.parse(safeGet(key) || 'null'); } catch (_) {}
    if (old && old.expires > now && old.tabId !== tabId) { lockRunnerForOtherTab(id); return false; }
    safeSet(key, JSON.stringify({ tabId: tabId, deviceId: deviceId, updatedAt: now, expires: now + 25000 }));
    try { old = JSON.parse(safeGet(key) || 'null'); } catch (_) { old = null; }
    if (old && old.tabId === tabId) { var changed = activeExamLockId !== String(id); activeExamLockId = String(id); activeExamLockKey = key; if (changed) broadcast({ type: 'exam-open', assignmentId: String(id) }); return true; }
    lockRunnerForOtherTab(id); return false;
  }
  function releaseExamTabLock() {
    if (!activeExamLockId || !activeExamLockKey) return;
    try { var lock = JSON.parse(safeGet(activeExamLockKey) || 'null'); if (lock && lock.tabId === tabId) safeRemove(activeExamLockKey); } catch (_) {}
    broadcast({ type: 'exam-close', assignmentId: activeExamLockId });
    activeExamLockId = ''; activeExamLockKey = '';
  }
  function heartbeatExamTabLock() {
    if (!activeExamLockId || !activeExamLockKey) { var root = document.getElementById('hvQuizAttempt'); if (root && !root.classList.contains('hidden')) detectOpenExam(); return; }
    try { var lock = JSON.parse(safeGet(activeExamLockKey) || 'null'); if (lock && lock.tabId === tabId) safeSet(activeExamLockKey, JSON.stringify({ tabId: tabId, deviceId: deviceId, updatedAt: Date.now(), expires: Date.now() + 25000 })); else { var id = activeExamLockId; lockRunnerForOtherTab(id); releaseExamTabLock(); } } catch (_) {}
  }
  window.hvStudentCanWriteExamDraft = function (id) { return claimExamTabLock(String(id || window.hvQuizCurrentAssignmentId || '')); };
  function detectOpenExam() {
    var root = document.getElementById('hvQuizAttempt');
    if (!root || root.classList.contains('hidden')) { if (activeExamLockId) releaseExamTabLock(); return; }
    var id = String(window.hvQuizCurrentAssignmentId || root.getAttribute('data-assignment-id') || '');
    if (!id) return;
    if (!claimExamTabLock(id)) return;
    if (root.hasAttribute('data-hv-locked-other-tab')) clearRunnerOtherTabLock(root);
    pendingExamWarned.delete(id);
  }
  try {
    examObserver = new MutationObserver(detectOpenExam);
    examObserver.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class', 'data-assignment-id'] });
    examHeartbeatTimer = setInterval(heartbeatExamTabLock, 7000);
  } catch (_) {}


  // Teacher class-code generator (LOP{grade}-{subject}-{4 random chars}).
  var subjectCodes = { TOAN: 'TOAN', LI: 'LI', VẬT_LÍ: 'LI', VAT_LI: 'LI', HOA: 'HOA', HÓA_HỌC: 'HOA', HOA_HOC: 'HOA', SINH: 'SINH', SINH_HỌC: 'SINH', SINH_HOC: 'SINH', SU: 'SU', LỊCH_SỬ: 'SU', LICH_SU: 'SU', DIA: 'DIA', ĐỊA_LÍ: 'DIA', DIA_LI: 'DIA', TA: 'TA', TIẾNG_ANH: 'TA', TIENG_ANH: 'TA', VAN: 'VAN', NGỮ_VĂN: 'VAN', NGU_VAN: 'VAN', GDCD: 'GDCD', KTPL: 'GDCD', GDCDKTPL: 'GDCD', GDCD_KTPL: 'GDCD', TIN: 'TIN', TIN_HỌC: 'TIN', TIN_HOC: 'TIN', KHTN: 'KHTN' };
  function gradeFromName(name) { var m = String(name || '').match(/(?:lớp|lop)?\s*(6|7|8|9|10|11|12)(?!\d)/i); return m ? m[1] : '10'; }
  function random4() { var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', out = ''; for (var i = 0; i < 4; i++) out += chars[Math.floor(Math.random() * chars.length)]; return out; }
  function generateClassCode(name, subject) { var grade = gradeFromName(name), raw = String(subject || 'TOAN').trim().toUpperCase(); try { raw = raw.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/Đ/g, 'D').replace(/\s+/g, '_'); } catch (_) {} var sub = subjectCodes[raw] || subjectCodes[raw.replace(/[^A-Z0-9_]/g, '')] || (/^[A-Z]{2,5}$/.test(raw) ? raw : 'TOAN'); return 'LOP' + grade + '-' + sub + '-' + random4(); }
  window.hvGenerateClassCode = generateClassCode;
  window.hvRefreshClassCodePreview = function (force) {
    var name = String((document.getElementById('classModalName') || {}).value || ''), subject = String((document.getElementById('classModalSubject') || {}).value || 'TOAN');
    var codeNode = document.getElementById('classModalCode'); if (!codeNode) return '';
    var current = normalizeCode(codeNode.textContent), desiredPrefix = 'LOP' + gradeFromName(name) + '-' + (subjectCodes[subject] || subject || 'TOAN') + '-';
    var collision = function (code) { return classRows().some(function (c) { return normalizeCode(c.code) === code && String(c.id) !== String((document.getElementById('classModalId') || {}).value || ''); }); };
    if (force || !current.startsWith(desiredPrefix) || !/^LOP\d{1,2}-[A-Z]+-[A-Z0-9]{4}$/.test(current) || collision(current)) {
      var next = generateClassCode(name, subject), tries = 0;
      while (collision(next) && tries++ < 30) next = generateClassCode(name, subject);
      codeNode.textContent = next;
    }
    return codeNode.textContent;
  };
  window.hvCopyClassModalCode = function () {
    var code = String((document.getElementById('classModalCode') || {}).textContent || '').trim();
    if (!code) return;
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(function () { window.showToast && window.showToast('Đã sao chép mã lớp.', 'success'); }).catch(function () { window.prompt('Sao chép mã lớp:', code); });
    else window.prompt('Sao chép mã lớp:', code);
  };
  var oldOpenAddClass = window.openAddClassModal;
  if (typeof oldOpenAddClass === 'function') window.openAddClassModal = function () { oldOpenAddClass.apply(this, arguments); var s = document.getElementById('classModalSubject'); if (s) s.value = 'TOAN'; window.hvRefreshClassCodePreview(true); };
  window.openEditClassModal = function (classId) {
    var row = classRows().find(function (x) { return String(x.id) === String(classId); });
    if (!row) { window.showToast && window.showToast('Không tìm thấy lớp cần sửa.', 'error'); return false; }
    if (!(window.isSuperAdmin && window.isSuperAdmin()) && String(row.teacherCode || row.teacher_code || '') !== String((actor() && actor().teacherCode) || '')) {
      window.showToast && window.showToast('Bạn không có quyền sửa lớp này.', 'error'); return false;
    }
    var title = document.getElementById('classModalTitle'), id = document.getElementById('classModalId'), name = document.getElementById('classModalName'), teacher = document.getElementById('classModalTeacher'), subject = document.getElementById('classModalSubject'), code = document.getElementById('classModalCode');
    if (title) title.textContent = 'Sửa lớp'; if (id) id.value = row.id; if (name) name.value = row.name || '';
    if (teacher) teacher.value = window.getTeacherName ? window.getTeacherName(row.teacherCode || row.teacher_code) : (row.teacherCode || row.teacher_code || '');
    if (subject) subject.value = row.subject || 'TOAN'; if (code) code.textContent = row.code || '';
    try { window.openModalShell ? window.openModalShell('classModal') : document.getElementById('classModal').classList.remove('hidden'); } catch (_) {}
    window.hvRefreshClassCodePreview(false); return true;
  };
  var oldSaveClass = window.handleSaveClass;
  window.handleSaveClass = async function (event) {
    if (event && event.preventDefault) event.preventDefault();
    var id = String((document.getElementById('classModalId') || {}).value || ''), name = String((document.getElementById('classModalName') || {}).value || '').trim();
    var tc = window.isSuperAdmin && window.isSuperAdmin() ? ((actor() && actor().teacherCode) || window.SUPER_ADMIN_CODE) : ((actor() && actor().teacherCode) || '');
    if (!name || !tc) { window.showToast && window.showToast('Thiếu tên lớp hoặc mã giáo viên.', 'error'); return false; }
    var subject = String((document.getElementById('classModalSubject') || {}).value || 'TOAN');
    var existingRow = id ? classRows().find(function (x) { return String(x.id) === id; }) : null;
    if (id && (!existingRow || (!(window.isSuperAdmin && window.isSuperAdmin()) && String(existingRow.teacherCode || '') !== tc))) { window.showToast && window.showToast('Không tìm thấy lớp hoặc bạn không có quyền sửa lớp.', 'error'); return false; }
    var code = String((document.getElementById('classModalCode') || {}).textContent || '').trim();
    var expectedPrefix = 'LOP' + gradeFromName(name) + '-' + (subjectCodes[subject] || subject) + '-';
    if (!code.startsWith(expectedPrefix) || !/^LOP\d{1,2}-[A-Z]+-[A-Z0-9]{4}$/.test(code)) {
      code = generateClassCode(name, subject);
      var attempts = 0; while (classRows().some(function (c) { return String(c.id) !== id && normalizeCode(c.code) === normalizeCode(code); }) && attempts++ < 30) code = generateClassCode(name, subject);
    }
    try {
      var client = db() && db().client; if (!client) throw new Error('Chưa kết nối Supabase.');
      if (existingRow && normalizeCode(existingRow.code) !== normalizeCode(code)) {
        var exists = await client.from('classes').select('id').ilike('code', code).limit(1);
        if (exists.error) throw exists.error;
        if (exists.data && exists.data.some(function (x) { return String(x.id) !== id; })) { window.hvRefreshClassCodePreview(true); window.showToast && window.showToast('Mã lớp bị trùng, hệ thống đã tạo mã khác. Hãy kiểm tra lại.', 'warning'); return false; }
      } else if (!existingRow) {
        var existsNew = await client.from('classes').select('id').ilike('code', code).limit(1);
        if (existsNew.error) throw existsNew.error;
        if (existsNew.data && existsNew.data.length) { window.hvRefreshClassCodePreview(true); window.showToast && window.showToast('Mã lớp bị trùng, hệ thống đã tạo mã khác. Hãy kiểm tra lại.', 'warning'); return false; }
      }
      var grade = Number(gradeFromName(name));
      var row = Object.assign({}, existingRow || {}, { id: id || window.hvClassDraftId || ('C_' + Date.now() + '_' + random4()), name: name, code: code, teacherCode: tc, grade: grade, subject: subject, createdAt: (existingRow && existingRow.createdAt) || new Date().toISOString() });
      var saved = await db().commit(function () { return db().upsert('classes', db().row.classes(row)); });
      if (!saved) return false;
      var targetClasses = classRows();
      var priorIndex = targetClasses.findIndex(function (x) { return String(x.id) === String(row.id); });
      if (priorIndex >= 0) targetClasses[priorIndex] = row; else targetClasses.push(row);
      window.classesData = targetClasses;
      try { if (typeof classesData !== 'undefined') classesData = targetClasses; } catch (_) {}
      window.saveLocalData && window.saveLocalData();
      if (window.hvRosterPreview && window.hvRosterPreview.classId === row.id && typeof window.hvRosterCommitPreview === 'function') await window.hvRosterCommitPreview();
      window.closeClassModal && window.closeClassModal();
      window.showToast && window.showToast((id ? 'Đã cập nhật lớp. Mã lớp: ' : 'Đã tạo lớp. Mã lớp: ') + code, 'success');
      if (typeof window.renderClasses === 'function') window.renderClasses();
      if (typeof window.populateClassFilterDropdowns === 'function') window.populateClassFilterDropdowns();
      if (typeof window.populateClassDropdowns === 'function') window.populateClassDropdowns();
      return true;
    } catch (e) { window.showToast && window.showToast('Không tạo được lớp: ' + String(e.message || e), 'error'); return false; }
  };

  // Never let a logout action tear down an active exam or its in-memory answers.
  var baseLogout = window.handleLogout;
  if (typeof baseLogout === 'function' && !window.__hvExamSafeLogoutWrapped) {
    window.handleLogout = function () {
      var runner = document.getElementById('hvQuizAttempt');
      if ((runner && !runner.classList.contains('hidden')) || (document.body && document.body.classList.contains('hv-runner-open'))) {
        window.showToast && window.showToast('Em đang trong phòng thi. Hãy nộp bài hoặc thoát phòng thi an toàn trước khi đăng xuất.', 'warning');
        return false;
      }
      return baseLogout.apply(this, arguments);
    };
    window.__hvExamSafeLogoutWrapped = true;
  }

  // Cross-tab logout is emitted only after Supabase confirms the local sign-out.
  var authDb = db();
  if (authDb && typeof authDb.signOut === 'function' && !authDb.__hvMultiClassSignOutWrapped) {
    var originalSignOut = authDb.signOut.bind(authDb);
    authDb.signOut = async function () {
      var uid = authId();
      var result = await originalSignOut();
      if (uid) { broadcast({ type: 'logout', authId: uid }); clearAccountTransient(uid, true); }
      controllers.forEach(function (c) { try { c.abort(); } catch (_) {} }); controllers.clear();
      return result;
    };
    authDb.__hvMultiClassSignOutWrapped = true;
  }

  // Expose same-device leader status to background queues and polling modules.
  window.hvIsStudentSyncLeader = isLeader;
  heartbeatLeader();
  window.hvStudentTabId = tabId;

  // One in-flight submit promise per tab prevents double taps from creating duplicate submissions.
  var submitBase = window.handleStudentSubmitHomework;
  if (typeof submitBase === 'function' && !window.__hvSubmitDedupWrapped) {
    window.handleStudentSubmitHomework = function () {
      if (submitPromise) return submitPromise;
      var buttons = Array.from(document.querySelectorAll('[data-hv-submit-action],#studentSubmitBtn,#submitHomeworkBtn'));
      buttons.forEach(function (b) { b.disabled = true; b.setAttribute('aria-busy','true'); });
      var callArgs = arguments, callThis = this;
      submitPromise = Promise.resolve().then(function () { return submitBase.apply(callThis, callArgs); }).finally(function () {
        submitPromise = null; buttons.forEach(function (b) { b.disabled = false; b.removeAttribute('aria-busy'); });
      });
      return submitPromise;
    };
    window.__hvSubmitDedupWrapped = true;
  }

  // Prevent duplicate class creation requests while preserving the existing save flow.
  var classSaveBase = window.handleSaveClass;
  if (typeof classSaveBase === 'function' && !window.__hvClassSaveDedupWrapped) {
    window.handleSaveClass = function () {
      if (classSavePromise) return classSavePromise;
      var form = document.getElementById('classForm'), button = form && form.querySelector('button[type=submit]');
      if (button) button.disabled = true;
      var callArgs = arguments, callThis = this;
      classSavePromise = Promise.resolve().then(function () { return classSaveBase.apply(callThis, callArgs); }).finally(function () {
        classSavePromise = null; if (button) button.disabled = false;
      });
      return classSavePromise;
    };
    window.__hvClassSaveDedupWrapped = true;
  }

  // Update auth session/device key so several tabs from the same browser are not treated as another device.
  window.hvStudentDeviceId = deviceId;
  try { if (actor() && actor().role === 'student') refreshClassSwitcher(); } catch (_) {}
})(window, document);
