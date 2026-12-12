/* ===== ĐÁNH GIÁ / BÁO LỖI ===== */
const FB_TYPES=[['bug','🐞','Báo lỗi'],['idea','💡','Góp ý'],['praise','👏','Khen'],['other','❓','Khác']];
const FB_RATE=['','Rất tệ 😞','Chưa tốt 😕','Bình thường 🙂','Tốt 😊','Tuyệt vời 🤩'];
let fbRating=0,fbType='bug',fbLast=0;
window.__hvLastErr=null;window.__hvTab='';
window.addEventListener('error',function(e){window.__hvLastErr=String(e.message||'')+' @'+String((e.filename||'').split('/').pop())+':'+(e.lineno||0);});
window.addEventListener('unhandledrejection',function(e){window.__hvLastErr='Promise: '+(e.reason&&e.reason.message?e.reason.message:String(e.reason));});
function fbRender(){
    document.getElementById('fbStars').innerHTML=[1,2,3,4,5].map(function(i){return '<button type="button" class="fb-star '+(i<=fbRating?'on':'')+'" onclick="fbSetRating('+i+')" aria-label="'+i+' sao">★</button>';}).join('');
    document.getElementById('fbRateText').textContent=FB_RATE[fbRating]||'';
    document.getElementById('fbTypes').innerHTML=FB_TYPES.map(function(t){return '<button type="button" class="cm-chip '+(fbType===t[0]?'on':'')+'" onclick="fbSetType(\''+t[0]+'\')">'+t[1]+' '+t[2]+'</button>';}).join('');
}
function fbSetRating(n){fbRating=n;fbRender();}
function fbSetType(t){fbType=t;fbRender();}
function openFeedback(){
    fbRating=0;fbType='bug';document.getElementById('fbText').value='';document.getElementById('fbCount').textContent='';const consent=document.getElementById('fbPublicConsent');if(consent)consent.checked=false;
    document.getElementById('fbNameWrap').style.display=currentUser?'flex':'none';document.getElementById('fbName').checked=false;
    fbRender();const m=document.getElementById('feedbackModal');m.classList.remove('hidden');m.style.display='flex';
}
function closeFeedback(){const m=document.getElementById('feedbackModal');m.style.display='none';m.classList.add('hidden');}
async function submitFeedback(){
    const text=(document.getElementById('fbText').value||'').trim();
    if(!fbRating){showToast('Em chấm số sao giúp thầy cô nhé ⭐','error');return;}
    if(fbType==='bug'&&text.length<8){showToast('Hãy mô tả lỗi rõ hơn một chút (ít nhất 8 ký tự)','error');return;}
    if(text.length>0&&text.length<3){showToast('Nội dung quá ngắn','error');return;}
    if(Date.now()-fbLast<30000){showToast('Em vừa gửi xong, vui lòng chờ ít giây rồi gửi tiếp nhé','error');return;}
    if(text&&hvBlockIfBad(text))return;
    if(!SupabaseDB.ready())return;
    const tech=document.getElementById('fbTech').checked;
    const share=!!(document.getElementById('fbName').checked&&currentUser);
    const publicConsent=!!document.getElementById('fbPublicConsent').checked;
    if(publicConsent&&text.length<8){showToast('Để xin đăng nhận xét, hãy viết ít nhất 8 ký tự.','error');return;}
    const data={
        id:'fb'+Date.now().toString(36)+Math.random().toString(36).slice(2,6),
        rating:fbRating,type:fbType,text:text.slice(0,5000),ts:Date.now(),
        shareName:share,publicConsent:publicConsent,ver:HV_VERSION
    };
    if(tech){data.tech={tab:window.__hvTab||'',ua:String(navigator.userAgent||'').slice(0,160),view:innerWidth+'x'+innerHeight,online:navigator.onLine,theme:document.documentElement.getAttribute('data-theme'),err:window.__hvLastErr||''};}
    const btn=document.getElementById('fbSubmit');btn.disabled=true;
    try{
        const visitId=hvPublicVisitId();
        const sessionToken=(currentUser&&(currentUser.role==='student'||currentUser.role==='parent'))?(currentUser.sessionToken||safeGetItem('hv_session_token')):null;
        const result=await SupabaseDB.client.rpc('hv_submit_public_feedback',{
            p_visit_id:visitId,p_session_token:sessionToken,p_feedback:data
        });
        if(result.error)throw result.error;
        fbLast=Date.now();closeFeedback();
        showToast('Cảm ơn em! Ý kiến đã được gửi an toàn tới thầy cô.','success');
        if(publicConsent)showToast('Ý kiến chỉ xuất hiện trên trang chủ sau khi quản trị viên duyệt.','info');
        hvRefreshPublicMetrics();
        try{confetti({particleCount:45,spread:55,origin:{y:.6}});}catch(_){}
    }catch(e){
        showCloudStatus('Không gửi được đánh giá: '+(e&&e.message?e.message:String(e)),'error');
    }finally{btn.disabled=false;}
}
async function fbPull(){
    try{
        if(!SupabaseDB.client)SupabaseDB.init();const c=SupabaseDB.client;if(!c)return;
        const r=await Promise.all([c.from('feedback').select('*').limit(1000),c.from('community_posts').select('*').limit(1000)]);
        if(r[0].error)showCloudStatus('Không đọc được đánh giá: '+r[0].error.message,'error');else if(r[0].data)feedbackList=r[0].data.map(function(x){return x.data;}).filter(Boolean);
        if(!r[1].error&&r[1].data){communityPosts=r[1].data.map(function(x){return x.data;}).filter(Boolean);cmPersist();}
    }catch(e){console.warn('fbPull',e);}
}
async function renderFeedbackAdmin(force){
    if(!(typeof isSuperAdmin==='function'&&isSuperAdmin()))return;
    if(force)await fbPull();
    const ft=document.getElementById('fbFilterType'),fs=document.getElementById('fbFilterStatus');if(!ft||!fs)return;
    const all=feedbackList.slice().sort(function(a,b){return (b.ts||0)-(a.ts||0);});
    const avg=all.length?(all.reduce(function(s,x){return s+(x.rating||0);},0)/all.length):0;
    const openBugs=all.filter(function(x){return x.type==='bug'&&x.status!=='done';}).length;
    const stat=function(l,v,c){return '<div class="glass-card p-4 rounded-2xl"><p class="text-[10px] font-black uppercase tracking-widest text-ink-500">'+l+'</p><p class="text-2xl font-black mt-1 '+c+'">'+v+'</p></div>';};
    document.getElementById('fbStats').innerHTML=stat('Tổng ý kiến',all.length,'text-blue-600')+stat('Điểm trung bình',all.length?avg.toFixed(1)+' ★':'—','text-amber-600')+stat('Lỗi chưa xử lý',openBugs,'text-cyan-700')+stat('Đã xử lý',all.filter(function(x){return x.status==='done';}).length,'text-emerald-600');
    const list=all.filter(function(x){return (ft.value==='all'||x.type===ft.value)&&(fs.value==='all'||(x.status||'new')===fs.value);});
    const tmap={bug:'🐞 Báo lỗi',idea:'💡 Góp ý',praise:'👏 Khen',other:'❓ Khác'};
    document.getElementById('fbList').innerHTML=list.length?list.map(function(x){
        const id=cmId(x.id),techInfo=x.tech||(x.ua||x.tab||x.err?x:null);
        const eligible= x.verified===true && ['teacher','student','parent'].includes(x.role) && ['idea','praise','other'].includes(x.type) && String(x.text||'').trim().length>=8;
        const publicLabel=x.published?'ĐANG CÔNG KHAI':(x.publicConsent?(eligible?'CHỜ DUYỆT':'CHƯA ĐỦ ĐIỀU KIỆN'):'KHÔNG ĐỒNG Ý CÔNG KHAI');
        const publicAction=x.published?'<button onclick="fbSetPublished(\''+id+'\',false)" class="btn-ghost text-xs font-bold px-3 py-1.5 rounded-lg">Ẩn khỏi trang chủ</button>':(x.publicConsent&&eligible?'<button onclick="fbSetPublished(\''+id+'\',true)" class="btn-ghost text-xs font-bold px-3 py-1.5 rounded-lg">Duyệt công khai</button>':'<span class="text-[10px] text-ink-400">'+(x.publicConsent?'Chỉ đăng nhận xét ≥8 ký tự từ tài khoản đã xác thực.':'Người gửi không cho phép công khai')+'</span>');
        return '<div class="glass-card p-4 rounded-2xl"><div class="flex flex-wrap items-center gap-2 text-xs"><span class="font-black text-amber-500" style="letter-spacing:2px">'+'★'.repeat(x.rating||0)+'<span style="opacity:.25">'+'★'.repeat(5-(x.rating||0))+'</span></span><span class="font-bold">'+(tmap[x.type]||x.type)+'</span><span class="text-ink-500">· '+escapeHtml(x.name||'Ẩn danh')+' ('+escapeHtml(x.role||'visitor')+') · '+new Date(x.ts||0).toLocaleString('vi-VN')+'</span><span class="ml-auto px-2 py-0.5 rounded-full font-black text-[10px] '+((x.status==='done')?'bg-emerald-100 text-emerald-700':'bg-amber-100 text-amber-700')+'">'+((x.status==='done')?'ĐÃ XỬ LÝ':'MỚI')+'</span><span class="px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 font-black text-[10px]">'+publicLabel+'</span></div>'+(x.text?'<p class="mt-2 text-sm" style="white-space:pre-wrap;word-break:break-word">'+escapeHtml(x.text)+'</p>':'<p class="mt-2 text-xs text-ink-400 italic">(Chỉ chấm sao)</p>')+(techInfo?'<details class="mt-2 text-[11px] text-ink-500"><summary class="cursor-pointer font-bold">Thông tin kỹ thuật</summary><div class="mt-1" style="word-break:break-word">Phiên bản: '+escapeHtml(x.ver||'')+' · Mục: '+escapeHtml(techInfo.tab||'—')+' · Màn hình: '+escapeHtml(techInfo.view||'')+' · Giao diện: '+escapeHtml(techInfo.theme||'')+' · Mạng: '+(techInfo.online===false?'offline':'online')+'<br>Thiết bị: '+escapeHtml(techInfo.ua||'')+(techInfo.err?'<br><b>Lỗi gần nhất:</b> '+escapeHtml(techInfo.err):'')+'</div></details>':'')+'<div class="mt-3 flex flex-wrap items-center gap-2">'+publicAction+'<button onclick="fbSetStatus(\''+id+'\',\''+(x.status==='done'?'new':'done')+'\')" class="btn-ghost text-xs font-bold px-3 py-1.5 rounded-lg">'+(x.status==='done'?'↩ Mở lại':'✅ Đã xử lý')+'</button><button onclick="fbDelete(\''+id+'\')" class="btn-ghost text-xs font-bold px-3 py-1.5 rounded-lg text-cyan-700"><i class="fa-solid fa-trash"></i> Xóa</button></div></div>';
    }).join(''):'<div class="glass-card p-8 rounded-2xl text-center text-sm text-ink-500">Chưa có ý kiến nào phù hợp bộ lọc.</div>';
    const flagged=communityPosts.filter(function(p){return p&&(p.reports||[]).length>0&&!p.deleted;}).sort(function(a,b){return (b.reports||[]).length-(a.reports||[]).length;});
    document.getElementById('fbModList').innerHTML=flagged.length?flagged.map(function(p){const id=cmId(p.id);return '<div class="glass-card p-4 rounded-2xl"><div class="text-xs"><b>'+escapeHtml(p.nick||'')+'</b> · '+new Date(p.ts||0).toLocaleString('vi-VN')+' · <span class="text-cyan-700 font-black">🚩 '+(p.reports||[]).length+' báo cáo</span>'+((p.reports||[]).length>=3?' · <span class="font-black text-amber-600">ĐANG BỊ ẨN</span>':'')+'</div><p class="mt-2 text-sm" style="white-space:pre-wrap;word-break:break-word">'+escapeHtml(p.text||'')+'</p><div class="mt-3 flex gap-2"><button onclick="cmModClear(\''+id+'\')" class="btn-ghost text-xs font-bold px-3 py-1.5 rounded-lg">✅ Giữ lại (xóa báo cáo)</button><button onclick="cmModDelete(\''+id+'\')" class="btn-ghost text-xs font-bold px-3 py-1.5 rounded-lg text-cyan-700"><i class="fa-solid fa-trash"></i> Xóa hẳn</button></div></div>';}).join(''):'<div class="glass-card p-6 rounded-2xl text-center text-sm text-ink-500">Không có bài nào bị báo cáo. 🎉</div>';
}
async function fbSetStatus(id,st){const x=feedbackList.find(function(f){return cmId(f.id)===id;});if(!x)return;const q=cmClone(x);q.status=st;const ok=await SupabaseDB.commit(function(){return SupabaseDB.upsert('feedback',SupabaseDB.row.extra(q));});if(!ok)return;Object.assign(x,q);renderFeedbackAdmin();}
async function fbSetPublished(id,published){const x=feedbackList.find(function(f){return cmId(f.id)===id;});if(!x)return;if(published&&!x.publicConsent){showToast('Người gửi chưa đồng ý công khai ý kiến này.','error');return;}const q=cmClone(x);q.published=!!published;const ok=await SupabaseDB.commit(function(){return SupabaseDB.upsert('feedback',SupabaseDB.row.extra(q));});if(!ok)return;Object.assign(x,q);renderFeedbackAdmin();showToast(published?'Đã duyệt và đăng ý kiến lên trang chủ.':'Đã ẩn ý kiến khỏi trang chủ.','success');}
function fbDelete(id){showConfirm('Xóa ý kiến?','Ý kiến này sẽ bị xóa vĩnh viễn.',async function(){const x=feedbackList.find(function(f){return cmId(f.id)===id;});if(!x)return;const ok=await SupabaseDB.commit(function(){return SupabaseDB.remove('feedback','id',String(x.id));});if(!ok)return;feedbackList=feedbackList.filter(function(f){return f!==x;});renderFeedbackAdmin();showToast('Đã xóa','success');});}
async function cmModClear(id){const p=cmFind(id);if(!p)return;const q=cmClone(p);q.reports=[];if(!(await cmSavePost(q)))return;cmApply(q);renderFeedbackAdmin();showToast('Đã giữ lại bài đăng','success');}
function cmModDelete(id){showConfirm('Xóa bài đăng?','Bài sẽ bị xóa hẳn khỏi cộng đồng.',async function(){const p=cmFind(id);if(!p)return;const ok=await SupabaseDB.commit(function(){return SupabaseDB.remove('community_posts','id',String(p.id));});if(!ok)return;communityPosts=communityPosts.filter(function(x){return x!==p;});cmPersist();renderFeedbackAdmin();showToast('Đã xóa','success');});}

/* ===== LIVE PUBLIC METRICS · DEVICE HEARTBEAT + SUPABASE BROADCAST ===== */
let hvPublicMetricsChannel=null,hvPublicMetricsPoll=null,hvPublicMetricsBusy=false,hvPublicMetricsStarted=false;
let hvPublicVisitIdCache=null,hvPublicMetricsRealtime=false,hvDeviceHeartbeatTimer=null,hvDeviceHeartbeatBusy=false;
function hvUuid(){try{if(window.crypto&&crypto.randomUUID)return crypto.randomUUID();}catch(_){}return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,function(c){const r=Math.random()*16|0;return (c==='x'?r:(r&3|8)).toString(16);});}
function hvPublicVisitId(){
    if(hvPublicVisitIdCache)return hvPublicVisitIdCache;
    try{let id=sessionStorage.getItem('khtn_hub_visit_id');if(!id||!/^[0-9a-f-]{36}$/i.test(id)){id=hvUuid();sessionStorage.setItem('khtn_hub_visit_id',id);}hvPublicVisitIdCache=id;}
    catch(_){hvPublicVisitIdCache=hvUuid();}
    return hvPublicVisitIdCache;
}
// One anonymous device ID per browser profile; tabs share the ID so they are not counted as separate devices.
function hvPublicDeviceId(){
    const key='khtn_hub_device_id';
    try{let id=localStorage.getItem(key);if(!id||!/^[0-9a-f-]{36}$/i.test(id)){id=hvUuid();localStorage.setItem(key,id);}return id;}
    catch(_){return hvUuid();}
}
function hvMetricNumber(value){if(value===null||value===undefined||value==='')return '—';const n=Number(value);return Number.isFinite(n)?new Intl.NumberFormat('vi-VN',{maximumFractionDigits:1}).format(n):'—';}
function hvMetricStatus(text,kind){const el=document.getElementById('hvMetricsLiveStatus');if(!el)return;const c=kind==='live'?'#16a34a':kind==='error'?'#dc6b45':'#d99a2b';el.innerHTML='<span class="w-2 h-2 rounded-full" style="background:'+c+'"></span> '+escapeHtml(text);}
function hvRenderPublicTestimonials(rows){
    const grid=document.getElementById('publicTestimonialsGrid'),meta=document.getElementById('publicTestimonialsMeta');if(!grid)return;
    const safe=Array.isArray(rows)?rows.filter(function(x){return x&&x.verified===true&&['teacher','student','parent'].includes(x.role)&&typeof x.text==='string'&&x.text.trim().length>=8&&Number(x.rating)>=1&&Number(x.rating)<=5;}):[];
    grid.setAttribute('aria-busy','false');
    if(!safe.length){grid.innerHTML='<div class="testimonial-card md:col-span-3 text-center"><div class="text-2xl mb-2">✍️</div><p class="font-bold text-ink-700">Chưa có nhận xét công khai được duyệt</p><p class="text-xs text-ink-500 mt-2">Đánh giá chỉ xuất hiện khi người gửi đồng ý công khai và quản trị viên duyệt.</p><button type="button" onclick="openFeedback()" class="btn-ghost text-xs font-bold px-4 py-2 rounded-xl mt-4">Gửi đánh giá thật</button></div>';if(meta)meta.textContent='Chưa có trích dẫn nào đủ điều kiện công khai.';return;}
    const roles={teacher:'Giáo viên',superadmin:'Quản trị viên',student:'Học sinh',parent:'Phụ huynh',visitor:'Người dùng'};
    grid.innerHTML=safe.slice(0,6).map(function(x){const role=roles[x.role]||'Người dùng',name=(x.name&&String(x.name).trim())?String(x.name):role+' (ẩn danh)';const rating=Math.max(1,Math.min(5,Number(x.rating)||1));const date=x.ts?new Date(Number(x.ts)).toLocaleDateString('vi-VN'):'Đã được duyệt';return '<article class="testimonial-card"><div class="flex items-center justify-between gap-3 mb-3"><span class="text-amber-500 tracking-widest" aria-label="'+rating+' trên 5 sao">'+'★'.repeat(rating)+'<span class="text-ink-200">'+'★'.repeat(5-rating)+'</span></span><time class="text-[10px] text-ink-400">'+escapeHtml(date)+'</time></div><blockquote class="text-sm text-ink-700 italic relative z-10">“'+escapeHtml(x.text)+'”</blockquote><div class="flex items-center gap-3 mt-4 pt-3 border-t border-ink-100"><div class="w-10 h-10 rounded-full flex items-center justify-center bg-sky-100 text-sky-800 font-black text-sm"><i class="fa-solid fa-user"></i></div><div><p class="text-xs font-black">'+escapeHtml(name)+'</p><p class="text-[10px] text-ink-500">'+escapeHtml(role)+'</p></div></div></article>';}).join('');
    if(meta)meta.textContent='Nhận xét từ tài khoản đã xác thực, có đồng ý công khai và được quản trị viên duyệt.';
}
function hvRenderPublicMetrics(m){
    if(!m||typeof m!=='object')throw new Error('Dữ liệu thống kê Cloud không hợp lệ');
    const vals={hvMetricStudents:m.students,hvMetricTeachers:m.teachers,hvMetricVisits:m.visits,hvMetricSubmissions:m.submissions,hvMetricGraded:m.graded};
    Object.keys(vals).forEach(function(id){const el=document.getElementById(id);if(el)el.textContent=hvMetricNumber(vals[id]);});
    const sat=document.getElementById('hvMetricSatisfaction');if(sat)sat.textContent=m.satisfaction_percent===null||m.satisfaction_percent===undefined?'—':hvMetricNumber(m.satisfaction_percent)+'%';
    const sample=document.getElementById('hvMetricRatingSample');if(sample)sample.textContent=Number(m.rating_count)>0?'Từ '+hvMetricNumber(m.rating_count)+' lượt đánh giá đã xác thực':'Chưa có đánh giá';
    const online=document.getElementById('hvMetricsActiveNow');if(online)online.innerHTML='<i class="fa-solid fa-user-group"></i> Đang trực tuyến: '+hvMetricNumber(m.online_devices===undefined?0:m.online_devices);
    const updated=document.getElementById('hvMetricsUpdated');if(updated){const dt=m.updated_at?new Date(m.updated_at):null;updated.textContent='Nguồn: Supabase · Cập nhật '+(dt&&!isNaN(dt.getTime())?dt.toLocaleTimeString('vi-VN'):'vừa xong');}
    hvRenderPublicTestimonials(m.reviews||[]);
}
async function hvRefreshPublicMetrics(){
    if(hvPublicMetricsBusy||!navigator.onLine)return false;
    if(!SupabaseDB.client&&typeof SupabaseDB.init==='function')SupabaseDB.init();
    if(!SupabaseDB.client){hvMetricStatus('Chưa cấu hình Supabase','error');return false;}
    hvPublicMetricsBusy=true;
    try{const result=await SupabaseDB.client.rpc('hv_public_metrics');if(result.error)throw result.error;hvRenderPublicMetrics(result.data);hvMetricStatus(hvPublicMetricsRealtime?'Đang cập nhật thời gian thực':'Cloud · tự đồng bộ 20 giây',hvPublicMetricsRealtime?'live':'idle');return true;}
    catch(e){console.warn('Public metrics:',e);hvMetricStatus('Chưa đọc được số liệu Cloud','error');const updated=document.getElementById('hvMetricsUpdated');if(updated)updated.textContent='Không thể xác minh số liệu. Không hiển thị số dự phòng hoặc số minh họa.';return false;}
    finally{hvPublicMetricsBusy=false;}
}
async function hvSendDeviceHeartbeat(){
    if(hvDeviceHeartbeatBusy||!navigator.onLine||document.visibilityState==='hidden')return false;
    if(!SupabaseDB.client&&typeof SupabaseDB.init==='function')SupabaseDB.init();if(!SupabaseDB.client)return false;
    hvDeviceHeartbeatBusy=true;
    try{
        const r=await SupabaseDB.client.rpc('hv_heartbeat_public_presence',{p_device_id:hvPublicDeviceId()});
        if(r.error)throw r.error;
        const count=r.data&&Number(r.data.online_devices);const el=document.getElementById('hvMetricsActiveNow');
        if(el&&Number.isFinite(count))el.innerHTML='<i class="fa-solid fa-user-group"></i> Đang trực tuyến: '+hvMetricNumber(count);
        return true;
    }catch(e){console.warn('Device heartbeat:',e);return false;}
    finally{hvDeviceHeartbeatBusy=false;}
}
function hvStartDeviceHeartbeat(){
    if(hvDeviceHeartbeatTimer)return;
    hvSendDeviceHeartbeat();
    hvDeviceHeartbeatTimer=setInterval(function(){if(document.visibilityState==='visible')hvSendDeviceHeartbeat();},25000);
    window.addEventListener('focus',hvSendDeviceHeartbeat,{passive:true});
    window.addEventListener('online',hvSendDeviceHeartbeat,{passive:true});
    document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible')hvSendDeviceHeartbeat();});
}
function hvStartPublicMetricsRealtime(){
    try{
        if(!SupabaseDB.client||hvPublicMetricsChannel)return;
        const ch=SupabaseDB.client.channel('khtn-home-metrics',{config:{private:false}});
        ch.on('broadcast',{event:'metrics_changed'},function(){clearTimeout(window.__hvMetricsDebounce);window.__hvMetricsDebounce=setTimeout(hvRefreshPublicMetrics,350);});
        ch.subscribe(function(status){
            if(status==='SUBSCRIBED'){hvPublicMetricsRealtime=true;hvMetricStatus('Đang cập nhật thời gian thực','live');hvRefreshPublicMetrics();}
            else if(status==='CHANNEL_ERROR'||status==='TIMED_OUT'||status==='CLOSED'){hvPublicMetricsRealtime=false;hvMetricStatus('Cloud · tự đồng bộ 20 giây','idle');if(hvPublicMetricsChannel===ch)hvPublicMetricsChannel=null;try{SupabaseDB.client.removeChannel(ch);}catch(_){}setTimeout(function(){if(navigator.onLine)hvStartPublicMetricsRealtime();},5000);}
        });
        hvPublicMetricsChannel=ch;
    }catch(e){console.warn('Metrics realtime channel:',e);hvPublicMetricsRealtime=false;}
}
async function hvInitPublicMetrics(){
    if(!hvPublicMetricsPoll)hvPublicMetricsPoll=setInterval(function(){if(document.visibilityState==='visible'){if(!hvPublicMetricsStarted)hvInitPublicMetrics();else{hvSendDeviceHeartbeat();hvRefreshPublicMetrics();}}},20000);
    if(hvPublicMetricsStarted)return;
    try{
        if(!SupabaseDB.client&&typeof SupabaseDB.init==='function')SupabaseDB.init();
        if(!SupabaseDB.client){hvMetricStatus('Chưa kết nối Supabase','error');return;}
        hvPublicMetricsStarted=true;
        try{const visit=await SupabaseDB.client.rpc('hv_track_public_visit',{p_visit_id:hvPublicVisitId()});if(visit.error)console.warn('Không ghi được phiên truy cập:',visit.error.message);}catch(e){console.warn('Visit tracking:',e);}
        await hvSendDeviceHeartbeat();await hvRefreshPublicMetrics();hvStartPublicMetricsRealtime();hvStartDeviceHeartbeat();
    }catch(e){hvPublicMetricsStarted=false;console.warn('Init public metrics:',e);hvMetricStatus('Không kết nối được thống kê Cloud','error');}
}
window.addEventListener('online',function(){hvSendDeviceHeartbeat();hvRefreshPublicMetrics();});
document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible'){hvSendDeviceHeartbeat();hvRefreshPublicMetrics();}});

/* ===== PWA · mạng · giao diện ===== */
(function(){
    try{
        const icon='data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0891b2"/><stop offset=".5" stop-color="#059669"/><stop offset="1" stop-color="#2563eb"/></linearGradient></defs><rect width="512" height="512" rx="112" fill="url(#g)"/><text x="256" y="350" font-size="300" text-anchor="middle">🔬</text></svg>');
        const base=location.href.split('#')[0].split('?')[0];
        const m={name:'Physics Hub — THCS & THPT Vĩnh Hòa',short_name:'Physics Hub',description:'Hệ thống kết nối, điều phối và theo dõi quá trình học tập môn Vật lí — Trường THCS & THPT Vĩnh Hòa',start_url:base,scope:base.replace(/[^\/]*$/,''),display:'standalone',background_color:'#f4fbff',theme_color:'#0891b2',lang:'vi',icons:[{src:icon,sizes:'512x512',type:'image/svg+xml',purpose:'any'}]};
        const l=document.createElement('link');l.rel='manifest';l.href=URL.createObjectURL(new Blob([JSON.stringify(m)],{type:'application/manifest+json'}));document.head.appendChild(l);
    }catch(_){}
    window.addEventListener('beforeinstallprompt',function(e){e.preventDefault();hvDeferredInstall=e;const b=document.getElementById('cmInstall');if(b)b.style.display='inline-flex';});
    window.addEventListener('appinstalled',function(){hvDeferredInstall=null;const b=document.getElementById('cmInstall');if(b)b.style.display='none';try{showToast('Đã cài ứng dụng Physics Hub 🎉','success');}catch(_){}});
    const bar=document.createElement('div');bar.id='hvOffline';bar.setAttribute('role','status');bar.textContent='📶 Mất kết nối — các thao tác lưu sẽ chưa thực hiện được';document.body.appendChild(bar);
    const upd=function(){bar.classList.toggle('show',navigator.onLine===false);};
    window.addEventListener('offline',upd);
    window.addEventListener('online',function(){upd();try{showToast('Đã kết nối lại — đang đồng bộ…','info');}catch(_){}try{SupabaseDB.syncFromCloud().then(function(){try{SupabaseDB.renderAll();}catch(_){}});SupabaseDB.startRealtime();}catch(_){}});
    upd();
})();
async function hvInstall(){if(!hvDeferredInstall){showToast('Dùng menu trình duyệt → “Thêm vào màn hình chính”','info');return;}hvDeferredInstall.prompt();try{await hvDeferredInstall.userChoice;}catch(_){}hvDeferredInstall=null;const b=document.getElementById('cmInstall');if(b)b.style.display='none';}
function hvApplyThemeColor(){const d=document.documentElement.getAttribute('data-theme')==='dark';const m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content',d?'#0f1420':'#0891b2');}
(function(){
    const _t=toggleTheme;toggleTheme=function(){const r=_t.apply(this,arguments);try{hvApplyThemeColor();}catch(_){}return r;};
    const _l=loadTheme;loadTheme=function(){const r=_l.apply(this,arguments);try{hvApplyThemeColor();}catch(_){}return r;};
    try{hvApplyThemeColor();}catch(_){}
})();

