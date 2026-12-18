/* =====================================================================
   v4.9.4 · ĐĂNG NHẬP ỔN ĐỊNH MỌI THIẾT BỊ · TỰ CẬP NHẬT PHIÊN BẢN · ĐỒNG BỘ TÀI KHOẢN THEO CLOUD
   ===================================================================== */
function hvCleanCred(t){return String(t==null?'':t).normalize('NFC').replace(/[\u200B-\u200D\u2060\uFEFF]/g,'').replace(/[\u00A0\u2007\u202F]/g,' ');}
function hvCredCandidates(email,pass){
    const es=[],ps=[],seen={};const out=[];
    const addE=function(x){if(x&&es.indexOf(x)===-1)es.push(x);};const addP=function(x){if(x!=null&&ps.indexOf(x)===-1)ps.push(x);};
    const eRaw=String(email||''),eClean=hvCleanCred(eRaw).trim();
    addE(eRaw.trim());addE(eClean);addE(eClean.toLowerCase());
    const pRaw=String(pass==null?'':pass),pClean=hvCleanCred(pRaw);
    addP(pRaw);addP(pClean);addP(pRaw.trim());addP(pClean.trim());
    es.forEach(function(e){ps.forEach(function(p){const k=e+'\u0000'+p;if(!seen[k]){seen[k]=1;out.push({e:e,p:p});}});});
    return out.slice(0,8);
}
async function hvSignInRobust(email,pass){
    const c=hvCredCandidates(email,pass);let last=null;
    for(const x of c){const r=await SupabaseDB.signIn(x.e,x.p);if(r&&r.ok)return r;last=r;}
    return last||{ok:false,error:'Sai thông tin'};
}
/* ----- Kênh cập nhật bắt buộc: tab luôn hiện, probe mạng độc lập, an toàn PWA/subpath ----- */
let hvUpdLast=0,hvUpdShown=false,hvUpdVersion='';
const HV_UPDATE_REQUIRED_KEY='hv_update_required_version';
function hvGetCurrentBuildVersion(){
    const meta=document.querySelector('meta[name="hv-version"]');
    const fromMeta=String(meta&&meta.content||'').trim();
    const fromRoot=String(document.documentElement&&document.documentElement.getAttribute&&document.documentElement.getAttribute('data-hv-version')||'').trim();
    const version=fromMeta||fromRoot||'0.0.0';
    return /^\d+(?:\.\d+){1,5}$/.test(version)?version:'0.0.0';
}
function hvCompareBuildVersions(a,b){
    const aa=String(a||'0').split('.').map(function(x){return parseInt(x,10)||0;});
    const bb=String(b||'0').split('.').map(function(x){return parseInt(x,10)||0;});
    for(let i=0;i<Math.max(aa.length,bb.length,3);i++){
        const av=aa[i]||0,bv=bb[i]||0;
        if(av>bv)return 1;if(av<bv)return -1;
    }
    return 0;
}
function hvGetSiteIndexUrl(){
    // Resolve app root from the loaded updater script first. This survives nested
    // GitHub Pages paths and SPA routes such as /repo/exam/room without probing
    // an accidental /repo/exam/index.html.
    let url=null;
    try{
        const scripts=Array.from(document.scripts||[]);
        const script=scripts.find(function(node){return /(?:^|\/)js\/features\/41-login-sync-password\.js(?:\?|$)/i.test(String(node.src||node.getAttribute&&node.getAttribute('src')||''));});
        if(script){const src=script.src||script.getAttribute('src');if(src)url=new URL('../../index.html',src);}
    }catch(_){}
    if(!url){
        const active=new URL(location.href);active.hash='';active.search='';
        const path=active.pathname||'/';
        if(!/\/index\.html?$/i.test(path)&&!path.endsWith('/'))active.pathname=path.slice(0,path.lastIndexOf('/')+1)||'/';
        else if(/\/index\.html?$/i.test(path))active.pathname=path.replace(/[^/]+$/,'');
        url=new URL('index.html',active);
    }
    url.search='';url.hash='';
    url.searchParams.set('_hv_version_probe',String(Date.now()));
    return url;
}
function hvReadRemoteBuildVersion(html){
    const tags=String(html||'').match(/<meta\b[^>]*>/gi)||[];
    const tag=tags.find(function(item){return /\bname\s*=\s*["']hv-version["']/i.test(item);});
    if(!tag)return '';
    const content=tag.match(/\bcontent\s*=\s*["']([^"']+)["']/i);
    const version=content?content[1].trim():'';
    return /^\d+(?:\.\d+){1,5}$/.test(version)?version:'';
}
function hvUpdateExamActive(){
    const runner=document.getElementById('hvQuizAttempt');
    return !!(document.body&&document.body.classList&&document.body.classList.contains('hv-runner-open'))||!!(runner&&!runner.classList.contains('hidden'));
}
function hvUpdateRemove(id){const node=document.getElementById(id);if(node&&node.parentNode)node.parentNode.removeChild(node);else if(node&&node.remove)node.remove();}
function hvUpdateStoreRequiredVersion(version){try{if(version)localStorage.setItem(HV_UPDATE_REQUIRED_KEY,String(version));else localStorage.removeItem(HV_UPDATE_REQUIRED_KEY);}catch(_){}}
function hvUpdateGetRequiredVersion(){try{return String(localStorage.getItem(HV_UPDATE_REQUIRED_KEY)||'').trim();}catch(_){return '';}}
function hvUpdateEnsureTab(){
    let bar=document.getElementById('hvUpdateBar');
    if(!bar){
        bar=document.createElement('div');bar.id='hvUpdateBar';bar.setAttribute('role','status');bar.setAttribute('aria-live','assertive');bar.setAttribute('aria-atomic','true');
        const label=document.createElement('span');label.setAttribute('data-hv-update-label','');
        const button=document.createElement('button');button.type='button';button.textContent='Kiểm tra';button.setAttribute('aria-label','Kiểm tra và cập nhật Physics Hub');
        button.addEventListener('click',function(){if(hvUpdVersion)hvReloadFresh();else hvCheckUpdate(true);});
        bar.append(label,button);(document.body||document.documentElement).appendChild(bar);
    }
    bar.style.cssText='position:fixed;right:max(9px,env(safe-area-inset-right));top:max(9px,env(safe-area-inset-top));z-index:2147483647;display:flex;align-items:center;gap:8px;max-width:min(96vw,520px);padding:7px 9px 7px 11px;border:1px solid #8ab9c7;border-radius:12px;background:#f1fbff;color:#16465a;box-shadow:0 5px 22px rgba(12,45,60,.22);font:900 10px/1.35 Inter,system-ui,sans-serif;letter-spacing:.015em;pointer-events:auto;';
    return bar;
}
function hvUpdateSetTabState(message,buttonText){
    const bar=hvUpdateEnsureTab(),label=bar&&bar.querySelector('[data-hv-update-label]'),button=bar&&bar.querySelector('button');
    if(label)label.textContent=String(message||'KIỂM TRA CẬP NHẬT');
    if(button){button.textContent=String(buttonText||'Kiểm tra');button.disabled=false;button.style.cssText='border:0;border-radius:8px;background:#087f9c;color:#fff;padding:7px 9px;font:900 10px Inter,system-ui,sans-serif;white-space:nowrap;cursor:pointer';}
    return !!bar;
}
function hvUpdateEnforce(){
    const bar=hvUpdateEnsureTab();
    if(!hvUpdVersion){hvUpdateSetTabState('KIỂM TRA CẬP NHẬT · v'+hvGetCurrentBuildVersion(),'Kiểm tra');return false;}
    const active=hvUpdateExamActive(),label=bar&&bar.querySelector('[data-hv-update-label]'),button=bar&&bar.querySelector('button');
    if(bar){
        bar.style.cssText='position:fixed;'+(active?'right:max(9px,env(safe-area-inset-right));bottom:max(14px,env(safe-area-inset-bottom));':'right:max(9px,env(safe-area-inset-right));top:max(9px,env(safe-area-inset-top));')+'z-index:2147483647;display:flex;align-items:center;gap:8px;max-width:min(96vw,560px);padding:8px 10px;border:1px solid #d59b39;border-radius:12px;background:#fff7e7;color:#74440a;box-shadow:0 8px 28px rgba(28,65,82,.22);font:900 10px/1.35 Inter,system-ui,sans-serif;pointer-events:auto;';
        if(label)label.textContent=active?'CÓ BẢN MỚI '+hvUpdVersion+' · CẬP NHẬT SAU KHI NỘP BÀI':'CÓ BẢN MỚI '+hvUpdVersion+' · CẬP NHẬT BẮT BUỘC';
        if(button){button.textContent=active?'Sau khi nộp bài':'Cập nhật ngay';button.style.cssText='border:0;border-radius:8px;background:#9b620a;color:#fff;padding:7px 9px;font:900 10px Inter,system-ui,sans-serif;white-space:nowrap;cursor:pointer';}
    }
    if(active){hvUpdateRemove('hvMandatoryUpdateOverlay');return true;}
    let overlay=document.getElementById('hvMandatoryUpdateOverlay');
    if(overlay){const detail=overlay.querySelector('[data-hv-update-detail]');if(detail)detail.textContent='Phiên bản đang chạy: '+hvGetCurrentBuildVersion()+' · Phiên bản mới: '+hvUpdVersion+'. Thầy cô và học sinh cần cập nhật để tiếp tục sử dụng hệ thống.';return true;}
    overlay=document.createElement('div');overlay.id='hvMandatoryUpdateOverlay';overlay.setAttribute('role','presentation');
    overlay.style.cssText='position:fixed;inset:0;z-index:2147483646;display:grid;place-items:center;padding:20px;background:rgba(8,20,29,.88);backdrop-filter:blur(7px);font-family:Inter,system-ui,sans-serif;pointer-events:auto';
    const card=document.createElement('section');card.setAttribute('role','dialog');card.setAttribute('aria-modal','true');card.setAttribute('aria-labelledby','hvMandatoryUpdateTitle');
    card.style.cssText='width:min(100%,440px);padding:26px 22px;border-radius:20px;background:#fff;color:#173647;box-shadow:0 24px 80px rgba(0,0,0,.35);text-align:center';
    const tab=document.createElement('div');tab.textContent='CẬP NHẬT BẮT BUỘC';tab.style.cssText='display:inline-flex;padding:7px 11px;border-radius:999px;background:#fff0d5;color:#8a5200;font-size:10px;font-weight:900;letter-spacing:.08em';
    const title=document.createElement('h2');title.id='hvMandatoryUpdateTitle';title.textContent='Đã có phiên bản Physics Hub mới';title.style.cssText='margin:16px 0 8px;font-size:21px;line-height:1.3;font-weight:900';
    const detail=document.createElement('p');detail.setAttribute('data-hv-update-detail','');detail.textContent='Phiên bản đang chạy: '+hvGetCurrentBuildVersion()+' · Phiên bản mới: '+hvUpdVersion+'. Thầy cô và học sinh cần cập nhật để tiếp tục sử dụng hệ thống.';detail.style.cssText='margin:0 0 18px;color:#536d7b;font-size:13px;line-height:1.65';
    const updateButton=document.createElement('button');updateButton.type='button';updateButton.textContent='CẬP NHẬT NGAY';updateButton.style.cssText='width:100%;border:0;border-radius:12px;background:#087f9c;color:#fff;padding:13px 16px;font-size:13px;font-weight:900;letter-spacing:.04em;cursor:pointer';updateButton.addEventListener('click',hvReloadFresh);
    const note=document.createElement('small');note.textContent='Nếu đang làm bài thi, hệ thống sẽ chờ đến khi nộp bài mới cho phép cập nhật.';note.style.cssText='display:block;margin-top:13px;color:#718590;font-size:10px;line-height:1.5';
    card.append(tab,title,detail,updateButton,note);overlay.appendChild(card);(document.body||document.documentElement).appendChild(overlay);
    try{updateButton.focus();}catch(_){}
    return true;
}
function hvUpdateRestorePending(){
    const local=hvGetCurrentBuildVersion(),saved=hvUpdateGetRequiredVersion();
    if(saved&&hvCompareBuildVersions(saved,local)>0){hvUpdVersion=saved;hvUpdateEnforce();return true;}
    if(saved)hvUpdateStoreRequiredVersion('');
    hvUpdateSetTabState('ĐANG KIỂM TRA CẬP NHẬT · v'+local,'Kiểm tra');return false;
}
async function hvCheckUpdate(force){
    const localVersion=hvGetCurrentBuildVersion();
    try{
        if(navigator.onLine===false){if(hvUpdVersion)hvUpdateEnforce();else hvUpdateSetTabState('ĐANG NGOẠI TUYẾN · v'+localVersion,'Thử lại');return {available:!!hvUpdVersion,offline:true};}
        if(!force&&Date.now()-hvUpdLast<30000){if(hvUpdVersion)hvUpdateEnforce();return {available:!!hvUpdVersion,localVersion:localVersion};}
        hvUpdLast=Date.now();
        const updateUrl=hvGetSiteIndexUrl(),opts={cache:'no-store',mode:'same-origin',credentials:'same-origin',redirect:'follow',headers:{'Cache-Control':'no-cache, no-store, max-age=0','Pragma':'no-cache','X-HV-Version-Probe':'1'}};
        if(typeof AbortSignal!=='undefined'&&typeof AbortSignal.timeout==='function')opts.signal=AbortSignal.timeout(12000);
        const response=await fetch(updateUrl.href,opts);
        if(!response||!response.ok)throw new Error('HTTP '+(response&&response.status||'không rõ')+' khi kiểm tra index.html');
        if(response.url){const finalUrl=new URL(response.url,updateUrl.href);if(finalUrl.origin!==updateUrl.origin)throw new Error('Probe phiên bản bị chuyển hướng sang nguồn khác.');}
        const remoteVersion=hvReadRemoteBuildVersion(await response.text());
        if(!remoteVersion)throw new Error('Hosting chưa công bố meta hv-version hợp lệ.');
        if(hvCompareBuildVersions(remoteVersion,localVersion)<=0){
            hvUpdVersion='';hvUpdShown=false;hvUpdateStoreRequiredVersion('');hvUpdateRemove('hvMandatoryUpdateOverlay');
            hvUpdateSetTabState('ĐÃ DÙNG BẢN MỚI NHẤT · v'+localVersion,'Kiểm tra lại');
            return {available:false,localVersion:localVersion,remoteVersion:remoteVersion};
        }
        hvShowUpdateBar(remoteVersion);return {available:true,localVersion:localVersion,remoteVersion:remoteVersion};
    }catch(error){
        if(hvUpdVersion)hvUpdateEnforce();else hvUpdateSetTabState('CHƯA KIỂM TRA ĐƯỢC · v'+localVersion,'Thử lại');
        console.debug('Physics Hub update check skipped:',error&&error.message||error);
        return {available:false,error:error,required:!!hvUpdVersion};
    }
}
async function hvWaitForServiceWorker(registration,worker,timeoutMs){
    if(!worker||worker.state==='activated')return true;
    return new Promise(function(resolve){
        let finished=false;const sw=navigator.serviceWorker,previousController=sw&&sw.controller;
        const timer=setTimeout(function(){finish(worker.state==='activated');},timeoutMs||10000);
        const finish=function(ok){if(finished)return;finished=true;clearTimeout(timer);try{worker.removeEventListener('statechange',onState);}catch(_){}try{sw&&sw.removeEventListener('controllerchange',onControllerChange);}catch(_){}resolve(!!ok);};
        const onState=function(){if(worker.state==='activated')finish(true);else if(worker.state==='redundant')finish(false);};
        const onControllerChange=function(){if(sw&&sw.controller&&sw.controller!==previousController)finish(true);};
        try{worker.addEventListener('statechange',onState);}catch(_){}try{sw&&sw.addEventListener('controllerchange',onControllerChange);}catch(_){}
        if(registration&&registration.waiting===worker||worker.state==='installed'){try{worker.postMessage('SKIP_WAITING');}catch(_){}}
        onState();
    });
}
async function hvReloadFresh(){
    if(hvUpdateExamActive()){try{window.showToast&&window.showToast('Đang làm bài thi. Bản cập nhật sẽ chờ đến khi em nộp bài.','warning');}catch(_){}return false;}
    try{if(typeof hvDraftSave==='function')hvDraftSave();}catch(_){}
    try{if(window.showToast)window.showToast('Đang tải bản Physics Hub mới nhất...','info');}catch(_){}
    try{if(navigator.serviceWorker&&typeof navigator.serviceWorker.getRegistration==='function'){
        const registration=await navigator.serviceWorker.getRegistration();if(registration){try{await registration.update();}catch(_){}const worker=registration.waiting||registration.installing;if(worker)await hvWaitForServiceWorker(registration,worker,12000);}
    }}catch(_){}
    const target=new URL(location.href);target.searchParams.set('_hv_refresh',String(Date.now()));location.replace(target.href);return true;
}
window.hvReloadFresh=hvReloadFresh;window.hvCheckUpdate=hvCheckUpdate;window.hvShowUpdateBar=hvShowUpdateBar;window.hvEnforceRequiredUpdate=hvUpdateEnforce;
function hvShowUpdateBar(version){
    const candidate=String(version||'').trim();if(!/^\d+(?:\.\d+){1,5}$/.test(candidate))return false;
    if(hvCompareBuildVersions(candidate,hvGetCurrentBuildVersion())<=0)return false;
    hvUpdVersion=candidate;hvUpdShown=true;hvUpdateStoreRequiredVersion(candidate);hvUpdateEnforce();return true;
}
// The text tab is created before the network probe. Thus a blocked/slow probe,
// offline boot or a client on a nested path never leaves the user without an
// explicit update entry point; a newer remote build turns it into a forced tab.
hvUpdateEnsureTab();hvUpdateRestorePending();
setTimeout(function(){hvCheckUpdate(true);},1200);
setInterval(function(){if(hvUpdVersion)hvUpdateEnforce();hvCheckUpdate(false);},30000);
document.addEventListener('visibilitychange',function(){if(!document.hidden)hvCheckUpdate(true);});
window.addEventListener('online',function(){hvCheckUpdate(true);});
window.addEventListener('hv-exam-submitted',function(){if(hvUpdVersion)hvUpdateEnforce();});
if(typeof MutationObserver!=='undefined'){
    try{
        let lastExamState=hvUpdateExamActive();const observer=new MutationObserver(function(){
            const active=hvUpdateExamActive();if(active!==lastExamState){lastExamState=active;if(hvUpdVersion)hvUpdateEnforce();}
        });
        if(document.body)observer.observe(document.body,{attributes:true,attributeFilter:['class']});
        const examRunner=document.getElementById('hvQuizAttempt');if(examRunner)observer.observe(examRunner,{attributes:true,attributeFilter:['class','style','hidden']});
    }catch(_){}
}
/* ----- Thuộc tính bàn phím cho ô đăng nhập (không tự viết hoa / sửa chính tả / thêm dấu cách) ----- */
(function(){
    const set=function(id,attrs){const e=document.getElementById(id);if(!e)return;Object.keys(attrs).forEach(function(k){e.setAttribute(k,attrs[k]);});};
    set('loginEmail',{autocapitalize:'none',autocorrect:'off',spellcheck:'false',autocomplete:'username',inputmode:'text'});
    set('loginPassword',{autocapitalize:'off',autocorrect:'off',spellcheck:'false',autocomplete:'current-password'});
    set('loginRoleCode',{autocapitalize:'characters',autocorrect:'off',spellcheck:'false',autocomplete:'off'});
    set('regTeacherCode',{autocapitalize:'off',autocorrect:'off',spellcheck:'false',autocomplete:'off'});
    set('regStudentClassCode',{autocapitalize:'characters',autocorrect:'off',spellcheck:'false',autocomplete:'off'});
})();

/* =====================================================================
   v4.9.5 · CUỘN ẢO THẬT CHO BẢNG RẤT LỚN + DỰ PHÒNG SAO CHÉP
   ===================================================================== */
function hvVirtualTable(id,threshold){
    const tb=document.getElementById(id);if(!tb)return false;
    const rows=Array.from(tb.children);if(rows.length<threshold)return false;
    rows.forEach(function(r){r.remove();});
    const mk=function(){const tr=document.createElement('tr');tr.innerHTML='<td colspan="99" style="padding:0;border:0;height:0"></td>';return tr;};
    const top=mk(),bot=mk();tb.appendChild(top);tb.appendChild(bot);
    const H=new Array(rows.length).fill(0);let avg=48,s=0,e=0,raf=0;
    const hOf=function(i){return H[i]||avg;};
    const prefix=function(n){let t=0;for(let i=0;i<n;i++)t+=hOf(i);return t;};
    function render(){
        raf=0;const r=tb.getBoundingClientRect(),vh=window.innerHeight;
        const y=Math.max(0,-r.top-300);let acc=0,i=0;while(i<rows.length&&acc+hOf(i)<y){acc+=hOf(i);i++;}
        if(i>=rows.length)i=Math.max(0,rows.length-30);let j=i,span=0;const need=vh+600;while(j<rows.length&&span<need){span+=hOf(j);j++;}
        if(i===s&&j===e&&tb.children.length>2)return;
        for(let k=s;k<e;k++)if(rows[k].parentNode===tb)rows[k].remove();
        s=i;e=j;const frag=document.createDocumentFragment();for(let k=s;k<e;k++)frag.appendChild(rows[k]);tb.insertBefore(frag,bot);
        let sum=0,cnt=0;for(let k=s;k<e;k++){const h=rows[k].offsetHeight;if(h){H[k]=h;sum+=h;cnt++;}}if(cnt)avg=Math.round(sum/cnt)||avg;
        top.firstChild.style.height=prefix(s)+'px';bot.firstChild.style.height=(prefix(rows.length)-prefix(e))+'px';
        const tot=prefix(rows.length);if(Math.abs(tot-(render._tot||tot))>40&&(render._n=(render._n||0)+1)<5){render._tot=tot;onScroll();}else{render._tot=tot;render._n=0;}
    }
    const onScroll=function(){if(!raf)raf=requestAnimationFrame(render);};
    window.addEventListener('scroll',onScroll,{passive:true,capture:true});window.addEventListener('resize',onScroll,{passive:true});
    tb.__hvV={destroy:function(){window.removeEventListener('scroll',onScroll,true);window.removeEventListener('resize',onScroll);if(raf)cancelAnimationFrame(raf);}};
    render();return true;
}
function hvCopyFallback(t){return new Promise(function(res,rej){try{const ta=document.createElement('textarea');ta.value=t;ta.setAttribute('readonly','');ta.style.cssText='position:fixed;top:-1000px;opacity:0';document.body.appendChild(ta);ta.select();const ok=document.execCommand('copy');ta.remove();ok?res():rej(new Error('copy failed'));}catch(e){rej(e);}});}
(function(){try{if(!navigator.clipboard||!navigator.clipboard.writeText)return;const w=navigator.clipboard.writeText.bind(navigator.clipboard);navigator.clipboard.writeText=function(t){return w(t).catch(function(){return hvCopyFallback(t);});};}catch(_){}})();

/* =====================================================================
   v4.9.6 · ĐỒNG BỘ TÀI KHOẢN GIÁO VIÊN GIỮA CÁC MÁY (Cloud là gốc)
   ===================================================================== */
function hvCloudErrMsg(e){
    const m=String(e&&e.message||e||'');
    if(/Email not confirmed/i.test(m))return 'Tài khoản đã có trên Cloud nhưng chưa được xác nhận email — quản trị viên cần xác nhận trong Supabase (xem hướng dẫn SQL).';
    if(/Invalid login credentials/i.test(m))return 'Email hoặc mật khẩu không khớp với tài khoản trên Cloud. Nếu tài khoản này chỉ có trên một máy, hãy đăng nhập ở máy đó một lần để hệ thống tự đồng bộ lên Cloud.';
    if(/rate limit|too many/i.test(m))return 'Thử quá nhiều lần — vui lòng chờ ít phút rồi thử lại.';
    if(/fetch|network|timeout/i.test(m))return 'Không kết nối được máy chủ — kiểm tra mạng rồi thử lại.';
    return '';
}
async function hvMigrateLocalTeacher(u,pass,tcode){
    try{
        if(!SupabaseDB.client||!SupabaseDB.online)return {ok:false,why:'offline'};
        const code=(currentUser&&currentUser.teacherCode)||u.teacherCode||(tcode?parseTeacherCode(tcode).teacherCode:'');
        const r=await SupabaseDB.signUpTeacher({email:String(u.email||'').trim().toLowerCase(),password:pass,name:u.name||'Giáo viên',teacherCode:code,school:u.school});
        if(!r||!r.ok){
            const err=String((r&&r.error)||'');
            if(/already (been )?registered|already exists/i.test(err))return {ok:false,why:'exists'};
            return {ok:false,why:'err',msg:err};
        }
        return {ok:true,session:!!(r.data&&r.data.session)||!!r.session};
    }catch(e){return {ok:false,why:'err',msg:String(e&&e.message||e)};}
}
function hvLocalOnlyBar(msg){
    let b=document.getElementById('hvLocalBar');
    if(!b){b=document.createElement('div');b.id='hvLocalBar';b.style.cssText='position:fixed;left:50%;top:8px;transform:translateX(-50%);z-index:100085;background:linear-gradient(135deg,#f59e0b,#0891b2);color:#fff;padding:9px 16px;border-radius:14px;font:800 12px Inter,system-ui,sans-serif;box-shadow:0 10px 28px rgba(0,0,0,.35);max-width:94vw;text-align:center;cursor:pointer';b.title='Bấm để ẩn';b.onclick=function(){b.remove();};document.body.appendChild(b);}
    b.textContent='⚠️ '+msg;
}
function hvMigrateToast(mg){
    if(!mg)return;
    if(mg.ok&&mg.session){showToast('Đã đồng bộ tài khoản lên Cloud ✓ — máy khác đăng nhập được với cùng email & mật khẩu.','success');return;}
    if(mg.ok&&!mg.session){hvLocalOnlyBar('Đã tạo tài khoản Cloud nhưng cần xác nhận email (Supabase → Authentication) thì máy khác mới đăng nhập được. Xem hướng dẫn SQL.');return;}
    if(mg.why==='exists'){hvLocalOnlyBar('Email này đã có trên Cloud với MẬT KHẨU KHÁC máy này. Hãy dùng mật khẩu Cloud hoặc nhờ quản trị viên đặt lại mật khẩu (xem hướng dẫn SQL).');return;}
    hvLocalOnlyBar('Đang dùng tài khoản cục bộ — chưa đăng nhập Cloud nên dữ liệu chưa lưu lên Cloud được.'+(mg.msg?' ('+mg.msg+')':''));
}

/* =====================================================================
   v4.9.7 · ĐỔI MẬT KHẨU THẬT TRÊN CLOUD (tự đổi + quản trị viên đặt lại)
   ===================================================================== */
async function handleChangePassword(e){
    e.preventDefault();
    const o=document.getElementById('oldPass').value,n=document.getElementById('newPass').value;
    if(!currentUser){return;}
    if(currentUser.role==='student'||currentUser.role==='parent'){showToast('Tài khoản học sinh/phụ huynh: nhờ giáo viên đổi mật khẩu giúp.','error');return;}
    if(n.length<6){showToast('Mật khẩu mới tối thiểu 6 ký tự','error');return;}
    if(n===o){showToast('Mật khẩu mới phải khác mật khẩu cũ','error');return;}
    const email=String(currentUser.email||'').trim();let cloudOk=false;
    try{
        if(SupabaseDB.online&&SupabaseDB.client){
            let verified=false;
            for(const c of hvCredCandidates(email,o)){const r=await SupabaseDB.client.auth.signInWithPassword({email:c.e,password:c.p});if(!r.error){verified=true;break;}}
            if(verified){
                const u=await SupabaseDB.client.auth.updateUser({password:n});
                if(u.error){showToast('Không đổi được mật khẩu: '+u.error.message,'error');return;}
                cloudOk=true;
            }
        }
        const users=getUsers();const lu=users.find(function(x){return String(x.email||'').toLowerCase()===email.toLowerCase();});
        const localOk=!!(lu&&(lu.password===o||hvCleanCred(lu.password).trim()===hvCleanCred(o).trim()));
        if(!cloudOk&&!localOk){showToast('MK cũ sai!','error');return;}
        if(lu){lu.password=n;saveUsers(users);}
        if(!cloudOk&&localOk&&SupabaseDB.online){try{hvMigrateToast(await hvMigrateLocalTeacher(lu,n,''));}catch(_){}}
        currentUser.password=n;safeSessionSet('hv_current_user',JSON.stringify(currentUser));
        document.getElementById('oldPass').value='';document.getElementById('newPass').value='';
        showToast(cloudOk?'Đổi MK thành công — áp dụng cho mọi máy ✓':'Đổi MK thành công (chỉ trên máy này)!','success');
    }catch(err){showToast('Lỗi đổi mật khẩu: '+(err&&err.message||err),'error');}
}
async function hvAdminTeacherAuth(o){
    if(!o.password||!SupabaseDB.client||!SupabaseDB.online)return;
    const email=String(o.email||'').trim().toLowerCase();
    if(!email)return;
    if(o.ec&&o.hasAuthUser&&o.password===(o.orig||''))return;
    let shouldSignUp=!o.hasAuthUser;
    if(!shouldSignUp){
        const r=await SupabaseDB.client.rpc('hv_admin_set_password',{p_email:email,p_password:o.password});
        if(!r.error){showToast('Đã đổi mật khẩu giáo viên trên Cloud ✓','success');return;}
        const m=String(r.error.message||'');
        if(/Không tìm thấy tài khoản/i.test(m)){
            shouldSignUp=true;
        }else if(/PGRST202|Could not find the function|does not exist/i.test(m)){
            showToast('Cloud chưa có hàm đặt lại mật khẩu — hãy chạy lại tệp supabase_setup.sql','error');return;
        }else if(/quản trị viên/i.test(m)){
            showToast('Tài khoản admin chưa có quyền "superadmin" trên Cloud — xem hướng dẫn SQL','error');return;
        }else{
            showToast('Không đổi được mật khẩu trên Cloud: '+m,'error');return;
        }
    }
    if(shouldSignUp){
        try{
            const sbUrl=(typeof SupabaseDB.getUrl==='function'?SupabaseDB.getUrl():'')||SupabaseDB.client.supabaseUrl||'';
            const sbKey=(typeof SupabaseDB.getKey==='function'?SupabaseDB.getKey():'')||SupabaseDB.client.supabaseKey||'';
            if(!sbUrl||!sbKey){showToast('Thiếu cấu hình URL/Key Supabase để tạo tài khoản Cloud.','error');return;}
            const mk=window.supabase.createClient(sbUrl,sbKey,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
            const s=await mk.auth.signUp({email,password:o.password,options:{data:{full_name:o.name,role:String(o.code||'').toLowerCase()==='bogiaoduc'?'superadmin':'teacher',teacher_code:o.code,school:o.school}}});
            if(s.error){
                if(/already registered|already exists/i.test(String(s.error.message||''))){
                    const r2=await SupabaseDB.client.rpc('hv_admin_set_password',{p_email:email,p_password:o.password});
                    if(!r2.error){showToast('Tài khoản đã có trên Cloud, đã đồng bộ mật khẩu mới ✓','success');return;}
                }
                showToast('Không tạo được tài khoản Cloud: '+s.error.message,'error');return;
            }
            if(s.data&&s.data.user){
                const teacherRole=String(o.code||'').toLowerCase()==='bogiaoduc'?'superadmin':'teacher';
                const up=await SupabaseDB.client.from('profiles').upsert([{id:s.data.user.id,email,full_name:o.name,role:teacherRole,teacher_code:o.code,school:o.school||'THCS & THPT Vĩnh Hòa'}],{onConflict:'id'});
                if(up.error)console.warn('profiles upsert',up.error);
            }
            showToast('Đã tạo tài khoản Cloud cho giáo viên ✓','success');
        }catch(err){showToast('Không tạo được tài khoản Cloud: '+(err&&err.message||err),'error');}
    }
}
