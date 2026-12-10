/* ========== MODAL / TOAST ========== */
function openModalShell(id){const m=document.getElementById(id);if(!m)return;m.classList.remove('hidden');m.setAttribute('data-open','true');m.style.display='flex';document.body.style.overflow='hidden';SoundEngine.play('modal');}
function closeModalShell(id){const m=document.getElementById(id);if(!m)return;m.setAttribute('data-open','false');m.style.display='none';document.body.style.overflow='';setTimeout(()=>{if(m.getAttribute('data-open')==='false')m.classList.add('hidden');},50);SoundEngine.play('modalClose');}
function showToast(msg,type='success'){const t=document.getElementById('toastNotification');const i=document.getElementById('toastIcon');const colors={success:{bg:'linear-gradient(135deg,#10b981,#059669)',icon:'fa-circle-check'},error:{bg:'linear-gradient(135deg,#06b6d4,#0891b2)',icon:'fa-circle-exclamation'},info:{bg:'linear-gradient(135deg,#0891b2,#0e7490)',icon:'fa-circle-info'}};const c=colors[type]||colors.success;t.style.background=c.bg;i.className=`fa-solid ${c.icon} text-white text-base`;document.getElementById('toastMessage').innerText=msg;try{gsap.killTweensOf(t);gsap.fromTo(t,{x:400,opacity:0,scale:.9},{x:0,opacity:1,scale:1,duration:.45,ease:'back.out(1.6)'});setTimeout(()=>gsap.to(t,{x:400,opacity:0,scale:.9,duration:.35}),3200);}catch(e){t.style.transform='translateX(0)';t.style.opacity='1';setTimeout(()=>{t.style.transform='translateX(100%)';t.style.opacity='0';},3200);}}
function showConfirm(title,msg,cb){const m=document.getElementById('confirmModal');document.getElementById('confirmTitle').innerText=title;document.getElementById('confirmMsg').innerText=msg;m.classList.add('show');m._cb=cb;}
function hideConfirm(){document.getElementById('confirmModal').classList.remove('show');}
function confirmLogout(){const m=document.getElementById('confirmModal');m.classList.remove('show');if(m._cb)m._cb();}

/* ========== REALTIME ========== */
let rtChannel=null;try{rtChannel=new BroadcastChannel('hocvan_rt');}catch(e){}
function broadcastRT(type,payload){try{if(rtChannel)rtChannel.postMessage({type,payload,ts:Date.now()});}catch(e){}}
if(rtChannel)rtChannel.onmessage=e=>{if(e.data&&e.data.type)handleRTSignal(e.data.type,e.data.payload);};
function handleRTSignal(type, payload){
    if (type==='portal_taken' && payload) showToast('🎫 Có HS vừa lấy tài khoản','info');
    if (type==='teacher_registered' && payload) showToast('👨‍🏫 GV mới đăng ký: ' + (payload.email||''),'success');
    if (type==='submission_new') { loadLocalCache(); if (isTeacherRole() && !document.getElementById('tab-submissions').classList.contains('hidden')) { renderSubmissionsTable(); showToast('🔔 Bài nộp mới!','success'); } }
    if (type==='grade_saved') { loadLocalCache(); if (isStudentRole()) renderMySubmissionsList(); if (isParentRole() && !document.getElementById('tab-parent-view').classList.contains('hidden')) refreshParentView(); }
    if (type==='discussion_update') { loadDiscussionFromStorage(); if (discTab==='topics') renderDiscussion(); }
    if (type==='live_chat') { loadChatFromStorage(); if (discTab==='livechat') renderLiveChat(); }
    if (type==='student_updated' || type==='class_updated') { loadLocalCache(); if (isTeacherRole() && !document.getElementById('tab-students').classList.contains('hidden')) renderStudentTable(); }
}

/* ========== CANVAS BG ========== */

/* ========== DISCOVERY INTRO · 5.4 ========== */
function hvIntroSetProgress(value,message){
    const n=Math.max(0,Math.min(100,Number(value)||0));
    const previous=Number(window.__hvIntroTarget)||0;window.__hvIntroTarget=Math.max(previous,n);
    const bar=document.querySelector('#introSplash .loader-bar');if(bar)bar.setAttribute('aria-valuenow',String(Math.round(window.__hvIntroTarget)));
    const label=document.getElementById('introLoadingText');if(label&&message&&n>=previous)label.textContent=String(message);
}
function runIntroAnimation(){
    window.__hvIntroTarget=6;
    hvIntroSetProgress(14,'Đang mở không gian khám phá KHTN…');
    const quote=document.querySelector('.intro-cinematic .intro-manifesto');
    if(quote)quote.textContent='Quan sát thế giới. Đặt câu hỏi. Thực nghiệm. Tìm lời giải bằng tư duy khoa học.';
    const prefersReduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    hvIntroSetProgress(26,'Đang nạp công cụ học tập…');
    setTimeout(()=>{if(!window.__hvBootDone)hvIntroSetProgress(42,'Đang kết nối dữ liệu học tập…');},260);
    setTimeout(()=>{if(!window.__hvBootDone&&window.__hvIntroTarget<70)hvIntroSetProgress(68,'Đang kiểm tra dịch vụ Cloud…');},640);
    hvHideIntroWhenReady(prefersReduced?650:1280,prefersReduced?1200:2700);
}
window.addEventListener('error',function(e){console.error('KHTN HUB runtime error:',e.message,'| Line:',e.lineno);const s=document.getElementById('introSplash');if(s&&!s.classList.contains('hide'))s.classList.add('hide');});
window.addEventListener('unhandledrejection',function(e){console.error('KHTN HUB promise rejection:',e.reason);});
setTimeout(function(){const splash=document.getElementById('introSplash');if(splash&&!splash.classList.contains('hide')){console.warn('Intro safety timeout: releasing app shell');hvIntroSetProgress(100,'Không gian học tập đã sẵn sàng · Dịch vụ nền tiếp tục cập nhật');splash.classList.add('hide');const landing=document.getElementById('landingPage');if(landing)landing.style.display='block';}},4200);

/* ========== STATS COUNT-UP ========== */
function initStatsCount(){
    const nums=document.querySelectorAll('#landingPage .stat-num[data-count]');
    const io=new IntersectionObserver(entries=>{
        entries.forEach(en=>{
            if(!en.isIntersecting)return;
            const el=en.target;const target=parseInt(el.dataset.count)||0;
            const start=Date.now();const dur=1800;
            const tick=()=>{const t=Math.min(1,(Date.now()-start)/dur);const ease=1-Math.pow(1-t,4);el.textContent=Math.floor(target*ease).toLocaleString('vi-VN')+'+';if(t<1)requestAnimationFrame(tick);};
            tick();io.unobserve(el);
        });
    },{threshold:0.4});
    nums.forEach(n=>io.observe(n));
}

/* ========== URL PARAMS (Portal link) ========== */
function handleUrlParams(){
    const params = new URLSearchParams(location.search);
    if (params.get('portal') === '1') {
        showPortalPage();
        const clsCode = params.get('class');
        const hsId = params.get('hs');
        if (clsCode) {
            document.getElementById('portalClassCode').value = clsCode;
            setTimeout(() => {
                portalLookup();
                if (hsId) {
                    setTimeout(() => {
                        const cls = getClassByCode(clsCode);
                        if (cls) portalChoose(cls.id, hsId);
                    }, 200);
                }
            }, 300);
        }
    }
}

/* ========== SIDEBAR ========== */
function hvApplySidebarState(sb,collapsed){
    if(!sb)return;
    sb.classList.toggle('collapsed',!!collapsed);
    const toggle=sb.querySelector('.sidebar-toggle');
    if(toggle){
        toggle.setAttribute('aria-expanded',String(!collapsed));
        toggle.setAttribute('aria-label',collapsed?'Mở rộng thanh điều hướng':'Thu gọn thanh điều hướng');
        toggle.title=collapsed?'Mở rộng menu':'Thu gọn menu';
        const icon=toggle.querySelector('i');if(icon)icon.className='fa-solid '+(collapsed?'fa-chevron-right':'fa-chevron-left');
    }
    sb.querySelectorAll('.nav-btn').forEach(function(btn){
        const label=btn.querySelector('span');
        if(label){const name=label.textContent.trim();if(name)btn.setAttribute('aria-label',name);if(collapsed){btn.title=name;btn.setAttribute('data-tip',name);}else{btn.removeAttribute('title');btn.removeAttribute('data-tip');}}
    });
}
function toggleSidebar(){
    const sb=document.getElementById('appSidebar');if(!sb)return;
    const collapsed=!sb.classList.contains('collapsed');
    hvApplySidebarState(sb,collapsed);
    safeSetItem('hv_sidebar_collapsed',collapsed?'1':'0');
    if(window.SoundEngine&&typeof SoundEngine.play==='function')SoundEngine.play('tab');
    requestAnimationFrame(function(){try{if(window.ScrollTrigger)ScrollTrigger.refresh();}catch(_){}});
}
function loadSidebarState(){
    const sb=document.getElementById('appSidebar');if(!sb)return;
    hvApplySidebarState(sb,safeGetItem('hv_sidebar_collapsed')==='1');
}
