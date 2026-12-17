/* =====================================================================
   v4.4.1 · XUẤT TÀI KHOẢN THEO LỚP · XÓA DS LỚP · 1 TÀI KHOẢN = 1 THIẾT BỊ
   ===================================================================== */
function hvSlug(t){return removeDiacritics(String(t||'')).replace(/[^A-Za-z0-9]+/g,'_').replace(/^_+|_+$/g,'')||'Lop';}
function hvAccRows(){throw new Error('Tài khoản mật khẩu cấp sẵn đã ngừng trong 6.2.5.');}
function hvSelectedClassName(cf){if(!cf||cf==='ALL')return 'TatCaLop';const c=getClassById(cf);return hvSlug(c?c.name:'Lop');}
function exportAccountsExcel(){showToast('Đã ngừng xuất tài khoản/mật khẩu cấp sẵn. Học sinh dùng Supabase Auth cá nhân.','info');}
function exportAccountsCSV(){showToast('Đã ngừng xuất tài khoản/mật khẩu cấp sẵn. Học sinh dùng Supabase Auth cá nhân.','info');}
function exportAccountsPrint(){showToast('Đã ngừng xuất tài khoản/mật khẩu cấp sẵn. Học sinh dùng Supabase Auth cá nhân.','info');}
function deleteClassStudents(){showToast('Bản 6.2.5 khóa xóa hàng loạt roster để bảo toàn toàn bộ hồ sơ học sinh và dữ liệu học tập.','warning');}

/* ----- Mỗi tài khoản chỉ đăng nhập trên 1 thiết bị ----- */
const HV_SESS={ch:null,acct:null};
function hvSid(){let v=safeSessionGet('hv_sid');if(!v){v='sid'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);safeSessionSet('hv_sid',v);}return v;}
function hvDeviceId(){try{let v=localStorage.getItem('hv_device_identity_v1');if(!v){v='dev'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);localStorage.setItem('hv_device_identity_v1',v);}return v;}catch(_){return 'device-unknown';}}
function hvAcctKey(u){if(!u)return '';const auth=String(u.authId||u.auth_id||'');if(auth)return String(u.role||'u')+':auth:'+auth;return String(u.role||'u')+':'+String(u.studentId||u.teacherCode||u.email||u.name||'');}
function hvSleep(ms){return new Promise(function(r){setTimeout(r,ms);});}
function hvOthers(acct,sid){
    const out=[];if(!HV_SESS.ch)return out;
    const st=HV_SESS.ch.presenceState();
    Object.keys(st).forEach(function(k){(st[k]||[]).forEach(function(m){if(m&&m.acct===acct&&m.sid!==sid&&String(m.deviceId||'')!==hvDeviceId())out.push(m);});});
    return out;
}
async function hvClaimSession(){
    try{
        if(!currentUser)return true;
        if(!SupabaseDB.client)SupabaseDB.init();const c=SupabaseDB.client;
        if(!c||!SupabaseDB.online||navigator.onLine===false)return true;
        const acct=hvAcctKey(currentUser),sid=hvSid(),t0=Date.now();
        if(!HV_SESS.ch){
            const ch=c.channel('hv-sessions',{config:{presence:{key:sid}}});HV_SESS.ch=ch;
            const ready=new Promise(function(res){let done=false;const fin=function(v){if(!done){done=true;res(v);}};ch.subscribe(function(s){if(s==='SUBSCRIBED')fin(true);else if(s==='CHANNEL_ERROR'||s==='TIMED_OUT'||s==='CLOSED')fin(false);});setTimeout(function(){fin(false);},4500);});
            if(!(await ready)){try{c.removeChannel(ch);}catch(_){}HV_SESS.ch=null;return true;}
        }
        await HV_SESS.ch.track({acct:acct,sid:sid,deviceId:hvDeviceId(),ts:t0,name:currentUser.name||''});
        await hvSleep(900);
        const earlier=hvOthers(acct,sid).filter(function(m){return (m.ts||0)<t0||((m.ts||0)===t0&&String(m.sid)<sid);});
        if(earlier.length){try{await HV_SESS.ch.untrack();}catch(_){}return false;}
        HV_SESS.acct=acct;return true;
    }catch(e){console.warn('claim session',e);return true;}
}
function hvReleaseSession(){try{if(HV_SESS.ch)HV_SESS.ch.untrack();}catch(_){}HV_SESS.acct=null;}
function hvSessionBlocked(){
    const who=currentUser?currentUser.name:'';
    currentUser=null;currentClassIdForUser=null;safeSessionRemove('hv_current_user');
    try{if(SupabaseDB.client)SupabaseDB.client.auth.signOut({scope:'local'});}catch(_){}
    try{const sh=document.getElementById('appShell');if(sh){sh.classList.add('hidden');sh.classList.remove('flex');}}catch(_){}
    try{showLanding();}catch(_){}
    const o=document.createElement('div');o.style.cssText='position:fixed;inset:0;z-index:100066;display:flex;align-items:center;justify-content:center;padding:18px;background:rgba(15,17,23,.7);backdrop-filter:blur(8px)';
    o.innerHTML='<div style="max-width:420px;width:100%;background:#fff;color:#111;border-radius:24px;padding:26px;text-align:center;box-shadow:0 30px 80px rgba(0,0,0,.45)"><div style="font-size:46px">🔒</div><h3 style="font-family:Outfit,sans-serif;font-weight:900;font-size:20px;margin:8px 0">Tài khoản đang được đăng nhập</h3><p style="font-size:13px;line-height:1.7;color:#555">Tài khoản'+(who?' <b>'+escapeHtml(who)+'</b>':'')+' hiện đang đăng nhập trên một thiết bị khác. Mỗi tài khoản chỉ dùng được trên <b>1 thiết bị</b> tại một thời điểm.<br><br>Hãy đăng xuất ở thiết bị đó rồi thử lại. Nếu vừa đóng trình duyệt, chờ khoảng 30 giây. Nếu không phải em đăng nhập, hãy báo giáo viên để đổi mật khẩu.</p><button style="margin-top:16px;padding:12px 26px;border:0;border-radius:14px;background:linear-gradient(135deg,#0891b2,#0e7490);color:#fff;font-weight:900;cursor:pointer" onclick="this.closest(\'div[style*=fixed]\').remove()">Đã hiểu</button></div>';
    document.body.appendChild(o);
}
(function(){
    const _s=showApp;
    showApp=function(){
        const self=this,args=arguments;
        hvClaimSession().then(function(ok){if(!ok){hvSessionBlocked();return;}_s.apply(self,args);});
    };
    window.addEventListener('pagehide',hvReleaseSession);
})();

function hvPruneOrphanSubs(){
    if(typeof currentUser==='undefined'||!currentUser||!isTeacherRole()||!SupabaseDB._full)return;
    const vis=isSuperAdmin()?null:getVisibleClassIds();
    submissionsData=submissionsData.filter(function(s){
        if(vis&&vis.indexOf(s.classId)===-1)return true;
        return studentsData.some(function(st){return st.classId===s.classId&&((s.studentId&&st.id===s.studentId)||st.name===s.studentName);});
    });
}

