/* Physics Hub 6.2.5.44 — student auth, deep links, QR, account controls, attempt UX and AI proxy bridge.
 * Additive compatibility layer: keeps the teacher parser, Supabase RPC contracts and legacy pages intact.
 */
(function () {
  'use strict';
  if (window.__hv62544Installed) return;
  window.__hv62544Installed = true;
  var PREF_KEY = 'hv_assignment_delivery_prefs_v1';
  var EXAM_KEY = 'hv_deeplink_exam_v1';
  var $ = function (id) { return document.getElementById(id); };
  var db = function () { return window.SupabaseDB || null; };
  var toast = function (message, type) { if (typeof window.showToast === 'function') window.showToast(message, type || 'info'); };
  var escape = function (value) { return typeof window.escapeHtml === 'function' ? window.escapeHtml(String(value == null ? '' : value)) : String(value == null ? '' : value).replace(/[&<>"']/g, function (c) { return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]); }); };
  if (typeof window.hvResolveStudentAuthEmail !== 'function') {
    window.hvSlugifyStudentToken = function (value) {
      var s = String(value == null ? '' : value).trim().replace(/[đĐ]/g, function (x) { return x === 'Đ' ? 'D' : 'd'; });
      try { s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (_) {}
      return s.toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/\.{2,}/g, '.').replace(/^\.+|\.+$/g, '');
    };
    window.hvResolveStudentAuthEmail = function (rawInput, classCode) {
      var raw = String(rawInput == null ? '' : rawInput).trim().replace(/\s+/g, ' ');
      if (!raw) return '';
      if (raw.indexOf('@') >= 0) return raw.toLowerCase();
      var nameSlug = window.hvSlugifyStudentToken(raw), classSlug = window.hvSlugifyStudentToken(String(classCode || '').trim());
      if (!nameSlug || !classSlug) return '';
      return 'hs.' + nameSlug + '.' + classSlug + '@student.physicshub.local';
    };
  }

  // Student account form: names are accepted in the same text field as emails.
  function applyAuthForm() {
    var login = $('loginEmail'), reg = $('regStudentEmail'), regPass = $('regStudentPassword');
    if (login) { login.type = 'text'; login.placeholder = 'Tên tài khoản hoặc email cũ'; login.setAttribute('autocomplete', 'username'); login.setAttribute('autocapitalize', 'none'); login.setAttribute('inputmode', 'text'); }
    if (reg) { reg.required = false; reg.removeAttribute('required'); var regWrap = reg.closest('.auth-field'); if (regWrap) { regWrap.style.display = 'none'; regWrap.hidden = true; } }
    if (regPass) { regPass.minLength = 6; regPass.setAttribute('minlength', '6'); }
    var loginLabel = document.querySelector('label[for="loginEmail"]'); if (loginLabel) loginLabel.textContent = 'TÊN TÀI KHOẢN (HOẶC EMAIL CŨ)';
    var regPassLabel = document.querySelector('label[for="regStudentPassword"]'); if (regPassLabel) regPassLabel.textContent = 'MẬT KHẨU RIÊNG (TỐI THIỂU 6 KÝ TỰ)';
    // Both password fields already have native eye toggles; ensure accessible labels remain present.
    ['loginPassword', 'regStudentPassword'].forEach(function (id) { var input = $(id); var btn = input && input.parentElement && input.parentElement.querySelector('.password-toggle'); if (btn) { btn.type = 'button'; btn.setAttribute('aria-label', 'Hiện hoặc ẩn mật khẩu'); } });
  }

  // URL ?class=CODE and ?class=CODE&exam=ID; never put student credentials in URLs.
  function applyDeepLink() {
    try {
      var u = new URL(window.location.href), hash = String(u.hash || '').replace(/^#/, ''), hp = new URLSearchParams(hash.replace(/^\?/, ''));
      var code = String(u.searchParams.get('class') || hp.get('class') || '').trim().toUpperCase().replace(/\s+/g, '');
      var exam = String(u.searchParams.get('exam') || hp.get('exam') || '').trim();
      if (code) {
        try { sessionStorage.setItem('hv_pending_join_class', code); } catch (_) {}
        ['loginRoleCode', 'regStudentClassCode'].forEach(function (id) { var field = $(id); if (field) { field.value = code; field.required = false; } });
        window.__hvPendingLoginCode = code;
      }
      if (exam) { try { sessionStorage.setItem('hv_pending_exam_id', exam); sessionStorage.setItem(EXAM_KEY, exam); } catch (_) {} }
      if (window.currentUser && window.currentUser.role === 'student' && (code || exam)) setTimeout(function () { if (typeof window.hvProcessPendingDeepLinks === 'function') window.hvProcessPendingDeepLinks(); else if (exam) window.hvOpenDeepLinkedExam(); }, 500);
    } catch (e) { console.warn('[PhysicsHub] Deep-link parsing skipped', e); }
  }
  window.hvOpenDeepLinkedExam = function () {
    var id = ''; try { id = sessionStorage.getItem(EXAM_KEY) || ''; } catch (_) {}
    if (!id || !window.currentUser || window.currentUser.role !== 'student') return false;
    var assignments = Array.isArray(window.assignmentsData) ? window.assignmentsData : [];
    if (!assignments.some(function (a) { return String(a.id) === id; })) {
      if (typeof window.hvRefreshStudentAssignmentsFromCloud === 'function') Promise.resolve(window.hvRefreshStudentAssignmentsFromCloud(true)).then(function () { window.hvOpenDeepLinkedExam(); }).catch(function () {});
      return false;
    }
    try { sessionStorage.removeItem(EXAM_KEY); } catch (_) {}
    return window.startSubmitFromAssignment ? window.startSubmitFromAssignment(id) : false;
  };
  applyAuthForm(); applyDeepLink();
  document.addEventListener('DOMContentLoaded', function () { applyAuthForm(); applyDeepLink(); });

  // Continue directly into an exam after successful registration when a deep link was used.
  var oldRegisterAfter = window.handleRegister;
  if (typeof oldRegisterAfter === 'function') window.handleRegister = async function () {
    var result = await oldRegisterAfter.apply(this, arguments);
    setTimeout(function () { if (window.currentUser && window.currentUser.role === 'student') window.hvOpenDeepLinkedExam(); }, 800);
    return result;
  };

  // QR encoder: local byte-mode QR (ECC-L, versions 1–5), with no CDN or network calls.
  // Class/exam invite URLs are compact enough for this range; long URLs receive a clear warning.
  var QR_ECC = { 1:[19,7], 2:[34,10], 3:[55,15], 4:[80,20], 5:[108,26] };
  function gfMul(x, y) { var z = 0; for (var i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); if ((y >>> i) & 1) z ^= x; } return z; }
  function rsDivisor(degree) { var result = new Array(degree).fill(0); result[degree - 1] = 1; var root = 1; for (var i = 0; i < degree; i++) { for (var j = 0; j < degree; j++) { result[j] = gfMul(result[j], root); if (j + 1 < degree) result[j] ^= result[j + 1]; } root = gfMul(root, 2); } return result; }
  function rsRemainder(data, divisor) { var result = new Array(divisor.length).fill(0); data.forEach(function (b) { var factor = b ^ result.shift(); result.push(0); for (var i = 0; i < result.length; i++) result[i] ^= gfMul(divisor[i], factor); }); return result; }
  function bitAppend(bits, value, length) { for (var i = length - 1; i >= 0; i--) bits.push((value >>> i) & 1); }
  function qrMatrix(text) {
    var bytes = Array.from(new TextEncoder().encode(String(text))), version = 0;
    Object.keys(QR_ECC).some(function (k) { var v = Number(k), capacity = QR_ECC[v][0]; if (bytes.length <= Math.floor((capacity * 8 - 12) / 8)) { version = v; return true; } return false; });
    if (!version) throw new Error('Link dài hơn dung lượng QR nội bộ (106 byte).');
    var pair = QR_ECC[version], dataLen = pair[0], eccLen = pair[1], bits = [];
    bitAppend(bits, 4, 4); bitAppend(bits, bytes.length, 8); bytes.forEach(function (b) { bitAppend(bits, b, 8); });
    var capacityBits = dataLen * 8; for (var t = 0; t < 4 && bits.length < capacityBits; t++) bits.push(0); while (bits.length % 8) bits.push(0);
    var data = []; for (var bi = 0; bi < bits.length; bi += 8) { var val = 0; for (var bj = 0; bj < 8; bj++) val = (val << 1) | bits[bi + bj]; data.push(val); }
    for (var pad = 0; data.length < dataLen; pad++) data.push(pad % 2 ? 0x11 : 0xec);
    var ecc = rsRemainder(data, rsDivisor(eccLen)), codewords = data.concat(ecc), size = 17 + version * 4;
    var m = Array.from({length:size}, function(){return new Array(size).fill(null);});
    function set(x,y,v){if(x>=0&&y>=0&&x<size&&y<size)m[y][x]=!!v;}
    function finder(x,y){for(var dy=-1;dy<=7;dy++)for(var dx=-1;dx<=7;dx++){var xx=x+dx,yy=y+dy;if(xx<0||yy<0||xx>=size||yy>=size)continue;var d=Math.max(Math.abs(dx-3),Math.abs(dy-3));set(xx,yy,d<=3&&d!==2);}}
    finder(0,0);finder(size-7,0);finder(0,size-7);
    for(var k=8;k<size-8;k++){set(6,k,k%2===0);set(k,6,k%2===0);}
    var centers=version===1?[]:version===2?[6,18]:version===3?[6,22]:version===4?[6,26]:[6,30];
    centers.forEach(function(y){centers.forEach(function(x){if(m[y][x]!==null)return;for(var dy=-2;dy<=2;dy++)for(var dx=-2;dx<=2;dx++)set(x+dx,y+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1);});});
    // Reserve format bits and the fixed dark module.
    for(var i=0;i<15;i++){var a=i<6?[8,i]:i<8?[8,i+1]:[8,size-15+i];set(a[0],a[1],false);var b=i<8?[size-i-1,8]:i<9?[15-i,8]:[14-i,8];set(b[0],b[1],false);}
    set(8,size-8,true);
    var dataBits=[];codewords.forEach(function(c){bitAppend(dataBits,c,8);});var index=0,up=true;
    for(var right=size-1;right>=1;right-=2){if(right===6)right=5;for(var vert=0;vert<size;vert++){var y=up?size-1-vert:vert;for(var j=0;j<2;j++){var x=right-j;if(m[y][x]!==null)continue;var dark=index<dataBits.length?dataBits[index++]===1:false;if((x+y)%2===0)dark=!dark;set(x,y,dark);}}up=!up;}
    var formatData=(1<<3)|0, rem=formatData;for(var fi=0;fi<10;fi++)rem=(rem<<1)^(((rem>>>9)&1)*0x537);var format=((formatData<<10)|rem)^0x5412;
    for(var f=0;f<15;f++){var v=(format>>>f)&1;var p1=f<6?[8,f]:f<8?[8,f+1]:[8,size-15+f];set(p1[0],p1[1],v);var p2=f<8?[size-f-1,8]:f<9?[15-f,8]:[14-f,8];set(p2[0],p2[1],v);}
    return m;
  }
  function qrSvg(text) { var m=qrMatrix(text), n=m.length, scale=5, path=''; for(var y=0;y<n;y++)for(var x=0;x<n;x++)if(m[y][x])path+='M'+x+' '+y+'h1v1h-1z'; return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-4 -4 '+(n+8)+' '+(n+8)+'" width="280" height="280" role="img" aria-label="Mã QR vào lớp hoặc bài thi"><rect x="-4" y="-4" width="'+(n+8)+'" height="'+(n+8)+'" fill="#fff"/><path d="'+path+'" fill="#111"/></svg>'; }
  function baseUrl(params) { var u=new URL(window.location.origin + window.location.pathname);u.hash='';u.search='';Object.keys(params).forEach(function(k){if(params[k])u.searchParams.set(k,String(params[k]).trim());});return u.toString(); }
  function openQr(title, url) {
    var root=$('hvLocalQrModal'); if(!root){root=document.createElement('div');root.id='hvLocalQrModal';root.className='hv-local-qr-modal';root.innerHTML='<div class="hv-local-qr-card"><header><b data-qr-title></b><button type="button" data-qr-close aria-label="Đóng">×</button></header><div class="hv-local-qr-svg" data-qr-svg></div><code data-qr-url></code><footer><button type="button" data-qr-copy>Copy link</button><button type="button" data-qr-close>Đóng</button></footer></div>';document.body.appendChild(root);root.addEventListener('click',function(e){if(e.target===root||e.target.closest('[data-qr-close]'))root.classList.remove('is-open');if(e.target.closest('[data-qr-copy]')){var u=root.dataset.url||'';navigator.clipboard&&navigator.clipboard.writeText(u).then(function(){toast('Đã copy link.','success');}).catch(function(){toast(u,'info');});}});}
    try{root.querySelector('[data-qr-title]').textContent=title;root.querySelector('[data-qr-svg]').innerHTML=qrSvg(url);root.querySelector('[data-qr-url]').textContent=url;root.dataset.url=url;root.classList.add('is-open');}catch(err){toast(err.message||'Không tạo được mã QR.','error');}
  }
  function copyText(text, success) { if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(String(text)).then(function(){toast(success||'Đã sao chép.','success');}).catch(function(){window.prompt('Sao chép nội dung:',text);});else window.prompt('Sao chép nội dung:',text); }

  // Teacher roster share / identity management.
  function dataList(winKey, lexicalName){var value=window[winKey];if(Array.isArray(value))return value;try{if(lexicalName==='classesData'&&typeof classesData!=='undefined'&&Array.isArray(classesData))return classesData;if(lexicalName==='studentsData'&&typeof studentsData!=='undefined'&&Array.isArray(studentsData))return studentsData;if(lexicalName==='submissionsData'&&typeof submissionsData!=='undefined'&&Array.isArray(submissionsData))return submissionsData;if(lexicalName==='assignmentsData'&&typeof assignmentsData!=='undefined'&&Array.isArray(assignmentsData))return assignmentsData;}catch(_){}return [];}
  function activeClass() { var id=String(($('cmClassSelect')&&$('cmClassSelect').value)||window.cmClassId||(typeof cmClassId!=='undefined'?cmClassId:'')||'');return dataList('classesData','classesData').find(function(c){return String(c.id)===id;}); }
  function inviteUrl(cls) { return baseUrl({class:cls.code}); }
  async function refreshStudentAccounts(classId) {
    var client=db()&&db().client, host=$('cmStudentsView'); if(!client||!host)return;
    try {
      var result=await client.rpc('hv_teacher_list_student_accounts',{p_class_id:String(classId)});
      if(result.error)throw result.error;
      var map=new Map((result.data||[]).map(function(r){return[String(r.student_id),r];}));
      host.querySelectorAll('tbody tr').forEach(function(tr){var cells=tr.querySelectorAll('td');if(cells.length<5)return;var sid=String(cells[0].textContent||'').trim(),r=map.get(sid),target=tr.querySelector('[id^="hv-roster-auth-"]')||cells[2];if(!r)return;
        var email=String(r.email||'').trim(), sName=String(cells[1]?cells[1].textContent:'').trim(), isInternal=/@student\.physicshub\.local$/i.test(email);
        if(r.auth_id){
          target.innerHTML='<div class="hv-roster-account"><span class="is-linked">TK: '+escape(sName||email)+'</span><small>'+(isInternal?'MK: đã thiết lập (ẩn)':'TK cũ: '+escape(email))+'</small></div>';
        }else{
          target.innerHTML='<div class="hv-roster-account"><span>Chưa có TK</span></div>';
        }
        var actions=cells[cells.length-1];if(r.auth_id&&!actions.querySelector('[data-hv-student-reset]')){var reset=document.createElement('button');reset.type='button';reset.className='hv-account-action';reset.dataset.hvStudentReset=sid;reset.textContent='Gỡ liên kết';actions.appendChild(reset);var remove=document.createElement('button');remove.type='button';remove.className='hv-account-action danger';remove.dataset.hvStudentRemove=sid;remove.textContent='Xóa tài khoản';actions.appendChild(remove);}else if(!r.auth_id){actions.querySelectorAll('[data-hv-student-reset],[data-hv-student-remove]').forEach(function(x){x.remove();});}
      });
    } catch(e) { console.warn('[PhysicsHub] Không tải được email liên kết trong roster:',e); }
  }
  async function unlinkAllStudentsInClass(cls, btn) {
    if (!cls || !cls.id) return;
    var client = db() && db().client;
    if (!client) { toast('Chưa kết nối Supabase.', 'error'); return; }
    var linkedIds = [];
    try {
      var res = await client.rpc('hv_teacher_list_student_accounts', { p_class_id: String(cls.id) });
      if (res.error) throw res.error;
      linkedIds = (res.data || []).filter(function (r) { return !!r.auth_id && r.student_id; }).map(function (r) { return String(r.student_id); });
    } catch (err) {
      toast('Không tải được danh sách liên kết: ' + (err && err.message || err), 'error');
      return;
    }
    if (!linkedIds.length) {
      toast('Lớp ' + cls.name + ' chưa có học sinh nào liên kết tài khoản.', 'info');
      return;
    }
    var runAll = async function () {
      var origText = btn ? btn.innerHTML : '';
      if (btn) { btn.disabled = true; btn.style.opacity = '0.65'; btn.textContent = 'Đang gỡ 0/' + linkedIds.length + '...'; }
      var okCount = 0, failCount = 0;
      try {
        for (var i = 0; i < linkedIds.length; i += 5) {
          var chunk = linkedIds.slice(i, i + 5);
          var results = await Promise.all(chunk.map(function (sid) {
            return client.rpc('hv_teacher_reset_student_claim', { p_class_id: String(cls.id), p_student_id: sid });
          }));
          results.forEach(function (r) { if (r && !r.error) okCount++; else failCount++; });
          if (btn) btn.textContent = 'Đang gỡ ' + Math.min(i + chunk.length, linkedIds.length) + '/' + linkedIds.length + '...';
        }
        toast('Đã gỡ liên kết ' + okCount + '/' + linkedIds.length + ' tài khoản; tên và điểm cũ vẫn được giữ.' + (failCount ? ' (' + failCount + ' lỗi)' : ''), failCount ? 'warning' : 'success');
        await refreshStudentAccounts(cls.id);
        if (typeof window.hv47RefreshRosterStatus === 'function') window.hv47RefreshRosterStatus(cls.id);
        if (typeof window.hvLoadRosterStatus === 'function') window.hvLoadRosterStatus(cls.id);
      } finally {
        if (btn) { btn.disabled = false; btn.style.opacity = ''; btn.innerHTML = origText; }
      }
    };
    var title = 'Gỡ tất cả liên kết (' + linkedIds.length + ' HS)';
    var desc = 'Giữ nguyên toàn bộ học sinh và điểm cũ của lớp ' + cls.name + '. Tất cả ' + linkedIds.length + ' học sinh đã liên kết sẽ phải đăng nhập/đăng ký lại để vào lớp.';
    if (window.showConfirm) window.showConfirm(title, desc, runAll);
    else if (confirm(title + '\n' + desc)) runAll();
  }
  function installRosterActions() {
    var host=$('cmStudentsView'); if(!host||host.dataset.hvShareReady)return;host.dataset.hvShareReady='1';
    host.addEventListener('click',function(event){
      var reset=event.target.closest('[data-hv-student-reset]'),remove=event.target.closest('[data-hv-student-remove]');
      if(reset){var cls=activeClass(),sid=reset.dataset.hvStudentReset;if(!cls)return;var run=async function(){var c=db()&&db().client;if(!c)return;var r=await c.rpc('hv_teacher_reset_student_claim',{p_class_id:String(cls.id),p_student_id:String(sid)});if(r.error){toast(r.error.message,'error');return;}toast('Đã gỡ liên kết; tên và điểm cũ vẫn được giữ. Học sinh cần dùng mật khẩu tài khoản cũ để liên kết lại.','success');await refreshStudentAccounts(cls.id);};if(window.showConfirm)window.showConfirm('Gỡ liên kết tài khoản','Giữ nguyên học sinh và điểm cũ. Học sinh có thể đăng ký/đăng nhập lại bằng mật khẩu phù hợp.',run);else if(confirm('Gỡ liên kết tài khoản?'))run();}
      if(remove){var cls2=activeClass(),sid2=remove.dataset.hvStudentRemove;if(!cls2)return;var runRemove=async function(){var client=db()&&db().client;if(!client)return;var deleteRow=!!document.querySelector('#hvRemoveStudentDeleteRow:checked');var r=await client.rpc('hv_teacher_remove_student_account',{p_class_id:String(cls2.id),p_student_id:String(sid2),p_delete_student_row:deleteRow});if(r.error){toast(r.error.message,'error');return;}var data=r.data||{};await window.hvSendAssignmentRealtime?.('student-account-removed',{classId:cls2.id,studentId:sid2,authId:data.auth_id||data.user_id||''});if(deleteRow){var roster=dataList('studentsData','studentsData');for(var ri=roster.length-1;ri>=0;ri--){if(String(roster[ri].id)===String(sid2)&&String(roster[ri].classId||roster[ri].class_id)===String(cls2.id))roster.splice(ri,1);}}toast(deleteRow?'Đã xóa tài khoản và hồ sơ khỏi lớp.':'Đã xóa quyền truy cập; tên học sinh và điểm vẫn được giữ.','success');if(window.renderCmStudents)window.renderCmStudents();};
        if(window.showConfirm){
          window.showConfirm('Xóa tài khoản / Đuổi khỏi lớp','Chọn cách xử lý học sinh. Thao tác này sẽ thu hồi quyền truy cập Auth.',runRemove);
          var msg=$('confirmMsg'),modal=$('confirmModal');
          if(msg&&modal){var choice=document.createElement('div');choice.className='hv-remove-choice-list';choice.innerHTML='<label class="hv-remove-choice"><input type="radio" name="hvRemoveRowChoice" id="hvRemoveStudentKeepRow" checked> Chỉ xóa tài khoản truy cập (giữ tên trong danh sách)</label><label class="hv-remove-choice"><input type="radio" name="hvRemoveRowChoice" id="hvRemoveStudentDeleteRow"> Xóa hẳn cả khỏi danh sách lớp</label>';msg.insertAdjacentElement('afterend',choice);var previous=modal._cb;modal._cb=async function(){try{return await runRemove();}finally{choice.remove();if(previous&&previous!==runRemove){} }};}
        }else if(confirm('Xóa tài khoản học sinh?'))runRemove();
      }
    });
  }
  var oldRenderCmStudents = window.renderCmStudents;
  if(typeof oldRenderCmStudents==='function')window.renderCmStudents=function(){var out=oldRenderCmStudents.apply(this,arguments);var cls=activeClass();if(cls){setTimeout(function(){installRosterActions();refreshStudentAccounts(cls.id);var header=$('cmStudentsView')&&$('cmStudentsView').firstElementChild;if(header&&!header.querySelector('[data-hv-invite-copy]')){var bar=document.createElement('div');bar.className='hv-invite-tools';bar.innerHTML='<button type="button" data-hv-invite-copy>Copy link mời vào lớp</button><button type="button" data-hv-invite-qr>Hiện mã QR</button><button type="button" data-hv-unlink-all style="color:#b91c1c;border-color:#fecaca;background:#fef2f2;"><i class="fa-solid fa-link-slash mr-1"></i>Gỡ tất cả liên kết</button>';header.appendChild(bar);bar.addEventListener('click',function(e){if(e.target.closest('[data-hv-invite-copy]'))copyText(inviteUrl(cls),'Đã copy link mời lớp '+cls.name+'.');if(e.target.closest('[data-hv-invite-qr]'))openQr('Mã QR vào lớp '+cls.name,inviteUrl(cls));var unlinkBtn=e.target.closest('[data-hv-unlink-all]');if(unlinkBtn)unlinkAllStudentsInClass(cls,unlinkBtn);});}} ,0);}return out;};

  // Explicit class/exam links + clone action on each teacher assignment card.
  function assignmentLink(a){var cls=dataList('classesData','classesData').find(function(c){return String(c.id)===String(a.classId||a.class_id);});return baseUrl({class:cls&&cls.code||'',exam:String(a.id||'')});}
  function cloneModal(source) {
    var cls=dataList('classesData','classesData').filter(function(c){return String(c.id)!==String(source.classId||source.class_id);});if(!cls.length){toast('Chưa có lớp khác để nhân bản đề.','info');return;}
    var root=$('hvCloneAssignmentModal');if(!root){root=document.createElement('div');root.id='hvCloneAssignmentModal';root.className='hv-local-qr-modal';root.innerHTML='<div class="hv-local-qr-card hv-clone-card"><header><b>Giao cho lớp khác · Nhân bản đề</b><button type="button" data-clone-close>×</button></header><p>Giữ nguyên cấu trúc câu hỏi, đáp án, thang điểm và cấu hình bài thi.</p><select data-clone-class></select><footer><button type="button" data-clone-confirm>Nhân bản và giao bài</button><button type="button" data-clone-close>Đóng</button></footer></div>';document.body.appendChild(root);root.addEventListener('click',function(e){if(e.target===root||e.target.closest('[data-clone-close]'))root.classList.remove('is-open');if(e.target.closest('[data-clone-confirm]'))doClone(root.__source,root.querySelector('[data-clone-class]').value).catch(function(err){toast(err.message||err,'error');});});}
    root.__source=source;root.querySelector('[data-clone-class]').innerHTML=cls.map(function(c){return '<option value="'+escape(c.id)+'">'+escape(c.name)+' · '+escape(c.code)+'</option>';}).join('');root.classList.add('is-open');
  }
  async function doClone(source,classId) {
    var cls=dataList('classesData','classesData').find(function(c){return String(c.id)===String(classId);});if(!source||!cls)throw new Error('Chọn lớp đích hợp lệ.');
    var copy=JSON.parse(JSON.stringify(source));copy.id=(window.crypto&&crypto.randomUUID?crypto.randomUUID():'ASG_'+Date.now()+'_'+Math.random().toString(36).slice(2));copy.classId=cls.id;copy.class_id=cls.id;copy.createdAt=new Date().toISOString();copy.createdBy=(window.currentUser&&window.currentUser.name)||copy.createdBy;copy.title=String(copy.title||'Bài kiểm tra')+' · '+cls.name;copy.examConfig=Object.assign({},copy.examConfig||copy.exam_config||{});delete copy.exam_config;
    var S=db();if(!S||!S.client)throw new Error('Chưa kết nối Supabase.');var row=S.row&&S.row.assignments?S.row.assignments(copy):copy;var saved=await S.upsert('assignments',row);if(saved===false)throw new Error('Supabase không xác nhận lưu bài nhân bản.');
    if(Array.isArray(window.assignmentsData))window.assignmentsData.unshift(copy);if(window.saveLocalData)window.saveLocalData();if(window.renderAssignments)window.renderAssignments();$('hvCloneAssignmentModal')?.classList.remove('is-open');toast('Đã nhân bản đề sang lớp '+cls.name+'.','success');
  }
  var oldRenderAssignments=window.renderAssignments;
  if(typeof oldRenderAssignments==='function')window.renderAssignments=function(){var r=oldRenderAssignments.apply(this,arguments);setTimeout(function(){var grid=$('assignmentsGrid');if(!grid)return;Array.from(grid.children).forEach(function(card){var edit=card.querySelector('button[onclick*="openEditAssignmentModal"]');if(!edit)return;var m=String(edit.getAttribute('onclick')||'').match(/openEditAssignmentModal\(['"]([^'"]+)/);if(!m)return;var a=(window.assignmentsData||[]).find(function(x){return String(x.id)===m[1];});if(!a)return;var row=card.querySelector('.flex.gap-1\.5.pt-1')||card.lastElementChild;if(!row||row.querySelector('[data-hv-copy-exam]'))return;var copy=document.createElement('button');copy.type='button';copy.className='hv-assignment-quick-action';copy.dataset.hvCopyExam=a.id;copy.textContent='Copy link bài thi';var qr=document.createElement('button');qr.type='button';qr.className='hv-assignment-quick-action';qr.dataset.hvExamQr=a.id;qr.textContent='Hiện mã QR';var clone=document.createElement('button');clone.type='button';clone.className='hv-assignment-quick-action';clone.dataset.hvClone=a.id;clone.textContent='Giao lớp khác';row.append(copy,qr,clone);});},0);return r;};
  document.addEventListener('click',function(e){var c=e.target.closest('[data-hv-copy-exam]'),q=e.target.closest('[data-hv-exam-qr]'),k=e.target.closest('[data-hv-clone]');if(c){var a=(window.assignmentsData||[]).find(function(x){return String(x.id)===c.dataset.hvCopyExam;});if(a)copyText(assignmentLink(a),'Đã copy link bài thi.');}if(q){var aq=(window.assignmentsData||[]).find(function(x){return String(x.id)===q.dataset.hvExamQr;});if(aq)openQr('Mã QR bài thi '+(aq.title||''),assignmentLink(aq));}if(k){var a2=(window.assignmentsData||[]).find(function(x){return String(x.id)===k.dataset.hvClone;});if(a2)cloneModal(a2);}});

  // Save delivery preferences between sessions; existing workflow controls remain authoritative.
  function readPrefs(){try{return JSON.parse(localStorage.getItem(PREF_KEY)||'{}')||{};}catch(_){return {};}}
  function savePrefs(prefs){try{localStorage.setItem(PREF_KEY,JSON.stringify(prefs||{}));}catch(_){}}
  var oldReadWorkflow=window.hvExamWorkflowReadForm;
  if(typeof oldReadWorkflow==='function')window.hvExamWorkflowReadForm=function(){var p=oldReadWorkflow.apply(this,arguments)||{};var t=$('assignmentTimeLimit');if(t)p.timeLimit=Math.max(0,Number(t.value)||0);savePrefs(p);return p;};
  var oldOpenAdd=window.openAddAssignmentModal;
  if(typeof oldOpenAdd==='function')window.openAddAssignmentModal=function(){var r=oldOpenAdd.apply(this,arguments),p=readPrefs();if(p&&Object.keys(p).length&&window.hvExamWorkflowApplyForm)window.hvExamWorkflowApplyForm(p);if($('assignmentTimeLimit')&&p.timeLimit!=null)$('assignmentTimeLimit').value=String(p.timeLimit);return r;};

  // Image lightbox for diagrams and a timestamp after every IndexedDB draft save.
  function ensureExamLightbox(){var root=$('hvExamQuestionLightbox');if(root)return root;root=document.createElement('div');root.id='hvExamQuestionLightbox';root.className='hv-exam-image-lightbox';root.innerHTML='<div class="hv-exam-lightbox-toolbar"><button type="button" data-img-minus>−</button><button type="button" data-img-plus>＋</button><button type="button" data-img-close>Đóng</button></div><div class="hv-exam-lightbox-stage"><img alt="Hình ảnh đề thi phóng to"></div>';document.body.appendChild(root);var scale=1;root.addEventListener('click',function(e){if(e.target===root||e.target.closest('[data-img-close]'))root.classList.remove('is-open');if(e.target.closest('[data-img-plus]')){scale=Math.min(4,scale+.25);root.querySelector('img').style.transform='scale('+scale+')';}if(e.target.closest('[data-img-minus]')){scale=Math.max(.5,scale-.25);root.querySelector('img').style.transform='scale('+scale+')';}});return root;}
  document.addEventListener('click',function(e){var img=e.target.closest('#hvQuizAttempt .hv-runner-question-text img, #hvQuizAttempt .hv-runner-context img, #hvQuizAttempt .hv-runner-global-context img');if(!img)return;e.preventDefault();var root=ensureExamLightbox(),target=root.querySelector('img');target.src=img.currentSrc||img.src;target.style.transform='scale(1)';root.classList.add('is-open');});

  // Student attempt scoring policy: aliases 'last' to the server's already-supported 'latest'.
  var oldReadForm2=window.hvExamWorkflowReadForm;
  if(typeof oldReadForm2==='function')window.hvExamWorkflowReadForm=function(){var p=oldReadForm2.apply(this,arguments)||{};if(p.attempt_score_mode==='last')p.attempt_score_mode='latest';p.max_attempts=Math.max(0,Math.min(20,Number(p.max_attempts)||0));return p;};

  // Workflow controls for submissions, non-submit reminders, and grade export.
  function workflowFilter(){return $('hvSubmissionWorkflowFilter')&&$('hvSubmissionWorkflowFilter').value||'ALL';}
  function selectedExam(){return String(($('hvExamToolsAssignment')&&$('hvExamToolsAssignment').value)||'');}
  function visibleClassIds(){return window.getVisibleClassIds?window.getVisibleClassIds():dataList('classesData','classesData').map(function(c){return c.id;});}
  function missingStudents(){var id=selectedExam(),a=(window.assignmentsData||[]).find(function(x){return String(x.id)===id;});if(!a)return[];var filterClass=$('submissionClassFilter')&&$('submissionClassFilter').value||'ALL';return dataList('studentsData','studentsData').filter(function(s){return String(s.classId)===String(a.classId)&&visibleClassIds().map(String).includes(String(s.classId))&&(filterClass==='ALL'||String(s.classId)===filterClass)&&!dataList('submissionsData','submissionsData').some(function(sub){return String(sub.assignmentId)===id&&String(sub.studentId)===String(s.id);});}).map(function(s){return {student:s,assignment:a};});}
  function hasEssay(a){return !!(a&&((a.questions||[]).some(function(q){return String(q.type||q.question_type||'').toUpperCase()==='ESSAY';})||(a.examConfig&&a.examConfig.grade_level==='THCS')||(a.questions||[]).some(function(q){return /tự luận/i.test(q.section||q.type||'');})));}
  function renderWorkflowRows() {
    var f=workflowFilter(),tb=$('submissionsTableBody');if(!tb||f==='ALL')return false;
    if(f==='NOT_SUBMITTED'){var miss=missingStudents();tb.innerHTML=miss.length?miss.map(function(x,i){return '<tr><td class="p-3">—</td><td class="p-3 font-bold">'+escape(x.student.name)+'</td><td class="p-3">'+escape((window.getClassLabel&&window.getClassLabel(x.student.classId))||x.assignment.classId)+'</td><td class="p-3">'+escape(x.assignment.title||'')+'</td><td class="p-3 text-center">Chưa nộp</td><td class="p-3 text-center">—</td><td class="p-3"></td></tr>';}).join(''):'<tr><td colspan="7" class="p-8 text-center">Không còn học sinh chưa nộp trong bài đã chọn.</td></tr>';return true;}
    var rows=dataList('submissionsData','submissionsData').filter(function(s){var a=(window.assignmentsData||[]).find(function(x){return String(x.id)===String(s.assignmentId);});if(f==='GRADED')return String(s.status).toUpperCase()==='GRADED';if(f==='ESSAY_PENDING')return String(s.status).toUpperCase()!=='GRADED'&&hasEssay(a);return true;});
    if(!window.isSuperAdmin||!window.isSuperAdmin())rows=rows.filter(function(s){return visibleClassIds().map(String).includes(String(s.classId));});var cf=$('submissionClassFilter')&&$('submissionClassFilter').value||'ALL';if(cf!=='ALL')rows=rows.filter(function(s){return String(s.classId)===cf;});
    tb.innerHTML=rows.length?rows.map(function(s){return '<tr><td class="p-3">'+escape(s.time||'—')+'</td><td class="p-3 font-bold">'+escape(s.studentName||s.student_name||'—')+'</td><td class="p-3">'+escape((window.getClassLabel&&window.getClassLabel(s.classId))||s.classId||'—')+'</td><td class="p-3">'+escape(s.topic||'')+'</td><td class="p-3 text-center">'+(String(s.status).toUpperCase()==='GRADED'?'Đã chấm xong':(hasEssay((window.assignmentsData||[]).find(function(a){return String(a.id)===String(s.assignmentId);}))?'Chờ chấm tự luận':'Chưa chấm'))+'</td><td class="p-3 text-center">'+escape(s.score==null?'—':s.score)+'</td><td class="p-3 text-right"><button onclick="openReadingView(\''+escape(s.id)+'\')" class="btn-ghost text-xs">Xem</button> <button onclick="openGradeSubmissionModal(\''+escape(s.id)+'\')" class="btn-primary text-xs">Chấm</button></td></tr>';}).join(''):'<tr><td colspan="7" class="p-8 text-center">Không có bài phù hợp bộ lọc.</td></tr>';
    return true;
  }
  var oldRenderSubs=window.renderSubmissionsTable;
  if(typeof oldRenderSubs==='function')window.renderSubmissionsTable=function(){if(renderWorkflowRows())return;return oldRenderSubs.apply(this,arguments);};
  window.hvCopyUnsubmittedList=function(){var rows=missingStudents();if(!rows.length){toast('Chọn một bài thi và hiện không có học sinh chưa nộp.','info');return;}var a=rows[0].assignment,lines=['NHẮC NỘP BÀI: '+String(a.title||'Bài kiểm tra'),'Lớp: '+String((window.getClassLabel&&window.getClassLabel(a.classId))||a.classId),'Danh sách học sinh chưa nộp:'].concat(rows.map(function(x,i){return (i+1)+'. '+x.student.name+' ('+x.student.id+')';}));copyText(lines.join('\n'),'Đã copy danh sách chưa nộp để gửi Zalo.');};
  window.hvExportExamGradeCsv=function(){var id=selectedExam(),a=(window.assignmentsData||[]).find(function(x){return String(x.id)===id;});if(!a){toast('Chọn bài thi trước khi xuất bảng điểm.','info');return;}var roster=dataList('studentsData','studentsData').filter(function(s){return String(s.classId)===String(a.classId);}),subs=window.submissionsData||[];var rows=[['STT','Họ và tên','Điểm TN','Điểm TL','Tổng điểm','Trạng thái','Số lần chuyển tab']];roster.forEach(function(stu,i){var all=subs.filter(function(x){return String(x.assignmentId)===id&&String(x.studentId)===String(stu.id);}).sort(function(x,y){return new Date(x.createdAt||x.created_at||0)-new Date(y.createdAt||y.created_at||0);});var s=all[all.length-1]||null,server=s&&(s.examGradeServer||s.exam_grade_server||s.data&&s.data.examGradeServer)||{};rows.push([i+1,stu.name||'',server.objective_score??server.objectiveEarned??((s&&s.objectiveScore)??''),server.essay_score??server.essayEarned??((s&&s.essayScore)??''),s&&s.score!=null?s.score:'',s?(String(s.status).toUpperCase()==='GRADED'?'Đã chấm':'Đã nộp'):'Chưa nộp',s?(s.tabSwitchCount??s.tab_switch_count??((s.antiCheat&&s.antiCheat.tabSwitchCount)??0)):0]);});var csv='\ufeff'+rows.map(function(r){return r.map(function(v){return '"'+String(v==null?'':v).replace(/"/g,'""')+'"';}).join(',');}).join('\r\n');var blob=new Blob([csv],{type:'text/csv;charset=utf-8;'}),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='bang-diem-'+String(a.title||'bai-thi').replace(/[^\w-]+/g,'-')+'.csv';link.click();URL.revokeObjectURL(url);};

  // Keep controls available in the dashboard section without editing the legacy renderer.
  function ensureSubmissionTools(){var header=$('tab-submissions')&&$('tab-submissions').querySelector('.pb-4');if(!header||header.querySelector('#hvSubmissionWorkflowFilter'))return;var bar=header.querySelector('.flex.items-center.gap-2.flex-wrap');if(!bar)return;var select=document.createElement('select');select.id='hvSubmissionWorkflowFilter';select.className='input-editorial text-xs rounded-xl px-3 py-2';select.innerHTML='<option value="ALL">Tất cả</option><option value="NOT_SUBMITTED">Chưa nộp</option><option value="ESSAY_PENDING">Chờ chấm tự luận</option><option value="GRADED">Đã chấm xong</option>';select.addEventListener('change',function(){window.renderSubmissionsTable&&window.renderSubmissionsTable();});var reminder=document.createElement('button');reminder.type='button';reminder.className='btn-ghost text-[10px] font-bold px-3 py-2 rounded-lg';reminder.textContent='Copy danh sách chưa nộp';reminder.addEventListener('click',window.hvCopyUnsubmittedList);var csv=document.createElement('button');csv.type='button';csv.className='btn-ghost text-[10px] font-bold px-3 py-2 rounded-lg';csv.textContent='Xuất bảng điểm CSV';csv.addEventListener('click',window.hvExportExamGradeCsv);bar.insertBefore(select,bar.firstChild);bar.append(reminder,csv);}
  setInterval(ensureSubmissionTools,1500);

  // AI tools are suggestions only; teacher/student must review generated content.
  async function callAI(prompt,systemPrompt){var ai=window.GeminiAI||(typeof GeminiAI!=='undefined'?GeminiAI:null);if(!ai||!ai.hasKey())throw new Error('AI Router chưa sẵn sàng. Hãy đăng nhập Supabase hoặc cấu hình khóa Gemini cá nhân.');return ai.generate({prompt:prompt,systemPrompt:systemPrompt||'Trợ lý Vật lí. Trả lời chính xác, nêu giả thiết và không tự bịa dữ kiện.',temperature:0.2,maxTokens:1800});}
  document.addEventListener('click',function(e){
    var qb=e.target.closest('[data-qb-insert]');if(qb){var row=qb.closest('.hv-qb-row');if(row&&!row.querySelector('[data-hv-qb-ai]')){var btn=document.createElement('button');btn.type='button';btn.dataset.hvQbAi=qb.dataset.qbInsert;btn.textContent='AI tạo 3 câu tương tự (đổi số)';row.querySelector('.hv-qb-row-actions')?.appendChild(btn);}}
    var aiQ=e.target.closest('[data-hv-qb-ai]');if(aiQ){var article=aiQ.closest('.hv-qb-row'),content=article?article.innerText:'';aiQ.disabled=true;callAI('Tạo đúng 3 câu Vật lí tương tự dựa trên đề mẫu dưới đây. Chỉ thay số liệu hợp lí, giữ cùng kiến thức và mức độ. Mỗi câu phải kèm đáp án ngắn và lời giải kiểm tra đơn vị. Trả về JSON array gồm question,answer,solution.\nĐỀ MẪU:\n'+content).then(function(r){window.prompt('Ba câu tương tự do AI đề xuất (hãy kiểm tra trước khi đưa vào ngân hàng):',r);}).catch(function(err){toast(err.message,'error');}).finally(function(){aiQ.disabled=false;});}
  });
  // For existing question-bank cards that render later, add the AI button idempotently.
  var qbObserver=new MutationObserver(function(){document.querySelectorAll('#hvQuestionBankList .hv-qb-row').forEach(function(row){var ins=row.querySelector('[data-qb-insert]'),actions=row.querySelector('.hv-qb-row-actions');if(ins&&actions&&!actions.querySelector('[data-hv-qb-ai]')){var b=document.createElement('button');b.type='button';b.dataset.hvQbAi=ins.dataset.qbInsert;b.textContent='AI tạo 3 câu tương tự (đổi số)';actions.appendChild(b);}});});
  qbObserver.observe(document.documentElement,{childList:true,subtree:true});

  // Teacher AI essay suggestion using the per-question inputs already mounted by feature 58.
  function installEssayAiButton(){var panel=$('hvTeacherEssayGradePanel');if(!panel||panel.classList.contains('hidden')||panel.querySelector('[data-hv-ai-essay]'))return;var b=document.createElement('button');b.type='button';b.dataset.hvAiEssay='1';b.className='hv-ai-tool-button';b.textContent='AI gợi ý chấm & nhận xét';panel.insertBefore(b,panel.firstChild);}
  setInterval(installEssayAiButton,900);
  document.addEventListener('click',function(e){var b=e.target.closest('[data-hv-ai-essay]');if(!b)return;var panel=$('hvTeacherEssayGradePanel'),id=(typeof activeSubmissionId!=='undefined'?activeSubmissionId:window.activeSubmissionId),sub=dataList('submissionsData','submissionsData').find(function(s){return String(s.id)===String(id);}),a=sub&&(window.assignmentsData||[]).find(function(x){return String(x.id)===String(sub.assignmentId);});if(!sub||!panel)return;b.disabled=true;var context=panel.innerText;callAI('Đề bài: '+(a&&a.topic||sub.topic||'')+'\nĐáp án mẫu: '+(a&&a.answerKey||'')+'\nHướng dẫn chấm: '+(a&&a.rubricGuide||'')+'\nBài làm và dữ liệu chấm từng câu:\n'+context+'\nHãy đề xuất điểm trong giới hạn từng câu, lời phê ngắn, chỉ trả JSON {"items":[{"index":0,"score":0,"comment":""}]}. Không tự cho điểm ngoài thang.').then(function(raw){var parsed;try{parsed=JSON.parse(raw.replace(/^```json\s*/i,'').replace(/```$/,'').trim());}catch(_){throw new Error('AI không trả JSON hợp lệ.');}(parsed.items||[]).forEach(function(item){var score=panel.querySelector('[data-hv-essay-score="'+Number(item.index)+'"]'),comment=panel.querySelector('[data-hv-essay-comment="'+Number(item.index)+'"]');if(score&&Number.isFinite(Number(item.score)))score.value=String(Math.max(0,Math.min(Number(score.max),Number(item.score))));if(comment)comment.value=String(item.comment||'').slice(0,2000);});panel.dispatchEvent(new Event('input',{bubbles:true}));toast('Đã điền gợi ý AI. Giáo viên cần kiểm tra trước khi lưu.','success');}).catch(function(err){toast(err.message,'error');}).finally(function(){b.disabled=false;});});


  function installEssayNextButton(){var panel=$('hvTeacherEssayGradePanel');if(!panel||panel.classList.contains('hidden')||panel.querySelector('[data-hv-essay-next]'))return;var b=document.createElement('button');b.type='button';b.dataset.hvEssayNext='1';b.className='hv-ai-tool-button';b.textContent='Lưu & Sang em tiếp theo';var ai=panel.querySelector('[data-hv-ai-essay]');if(ai)ai.insertAdjacentElement('afterend',b);else panel.insertBefore(b,panel.firstChild);}
  setInterval(installEssayNextButton,900);
  document.addEventListener('click',async function(e){var b=e.target.closest('[data-hv-essay-next]');if(!b)return;b.disabled=true;try{var panel=$('hvTeacherEssayGradePanel'),current=window.__hvActiveEssayGrading,subId=current&&current.submissionId;if(!subId)throw new Error('Không xác định được bài tự luận đang chấm.');var sub=dataList('submissionsData','submissionsData').find(function(x){return String(x.id)===String(subId);}),classId=sub&&(sub.classId||sub.class_id);var pending=dataList('submissionsData','submissionsData').filter(function(x){return String(x.id)!==String(subId)&&String(x.classId||x.class_id)===String(classId)&&String(x.assignmentId||x.assignment_id)===String(sub.assignmentId||sub.assignment_id)&&String(x.status||'').toUpperCase()!=='GRADED';}).sort(function(a,b){return new Date(a.createdAt||a.created_at||0)-new Date(b.createdAt||b.created_at||0);});var ok=await window.saveGradeSubmission();if(ok&&pending[0]&&typeof window.openGradeSubmissionModal==='function')window.openGradeSubmissionModal(pending[0].id);else if(ok)toast('Đã lưu. Không còn bài chờ chấm tiếp theo trong lớp.','success');}catch(err){toast(err.message||String(err),'error');}finally{b.disabled=false;}});

  // AI explanation is available only in the submitted/review view when assignment policy releases answers.
  function addReviewAi(){var body=$('hvStudentExamReviewBody');if(!body||body.querySelector('[data-hv-ai-explain]'))return;var subId=window.__hvStudentReviewSubmissionId||'';var sub=dataList('submissionsData','submissionsData').find(function(s){return String(s.id)===String(subId);});var a=sub&&(window.assignmentsData||[]).find(function(x){return String(x.id)===String(sub.assignmentId);});var mode=String((a&&(a.examConfig||a.exam_config||{}).show_answer_mode)||'never'),cfg=a&&(a.examConfig||a.exam_config||{}),allowed=mode==='always'||(mode==='after_attempt'&&!!sub)||(mode==='after_grading'&&String(sub&&sub.status).toUpperCase()==='GRADED')||(mode==='after_deadline'&&a&&a.deadline&&new Date(a.deadline).getTime()<=Date.now());if(!sub||!a||!allowed)return;var btn=document.createElement('button');btn.type='button';btn.dataset.hvAiExplain='1';btn.className='hv-ai-tool-button';btn.textContent='AI giải thích câu này';body.prepend(btn);}
  document.addEventListener('click',function(e){var btn=e.target.closest('[data-hv-ai-explain]');if(!btn)return;if(document.getElementById('hvQuizAttempt')&&!document.getElementById('hvQuizAttempt').classList.contains('hidden')){toast('AI bị khóa trong thời gian làm bài.','error');return;}var body=$('hvStudentExamReviewBody'),text=body&&body.innerText||'';btn.disabled=true;callAI('Giải thích bài làm/đáp án Vật lí dưới đây theo từng bước, chỉ giải thích đúng câu được hiển thị.\n'+text).then(function(r){var out=document.createElement('div');out.className='hv-ai-review-answer';out.textContent=r;btn.after(out);}).catch(function(err){toast(err.message,'error');}).finally(function(){btn.disabled=false;});});
  var oldStudentReview=window.hvStudentLoadExamResult;
  if(typeof oldStudentReview==='function')window.hvStudentLoadExamResult=async function(id){window.__hvStudentReviewSubmissionId=String(id);var r=await oldStudentReview.apply(this,arguments);setTimeout(addReviewAi,250);return r;};

  // Expose a compact self-test interface for offline regression tests.
  window.HV62544 = { resolveStudentAuthEmail: window.hvResolveStudentAuthEmail, qrMatrix: qrMatrix, assignmentLink: assignmentLink, deepLinkKey: EXAM_KEY };
})();
