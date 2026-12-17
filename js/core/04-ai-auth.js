/* ========== GEMINI AI ========== */
const GeminiAI = {
    LS_KEY:'hv_gemini_api_key', LS_MODEL:'hv_gemini_model', DEFAULT_MODEL:'gemini-4-hydrogen', ENDPOINT:'https://generativelanguage.googleapis.com/v1beta/models',
    getApiKey(){return safeGetItem(this.LS_KEY,'');}, setApiKey(k){safeSetItem(this.LS_KEY,(k||'').trim());},
    getModel(){return safeGetItem(this.LS_MODEL,this.DEFAULT_MODEL)||this.DEFAULT_MODEL;}, setModel(m){safeSetItem(this.LS_MODEL,(m||'').trim()||this.DEFAULT_MODEL);},
    _db(){try{return window.SupabaseDB||(typeof SupabaseDB!=='undefined'?SupabaseDB:null);}catch(_){return null;}},
    async _session(){var db=this._db();if(!db||!db.client||!db.client.auth||!db.client.auth.getSession)return null;try{var r=await db.client.auth.getSession();return r&&r.data&&r.data.session||null;}catch(_){return null;}},
    async _proxy(body){var db=this._db(),session=await this._session();if(!db||!session||!session.access_token||typeof db.getUrl!=='function')return {available:false};var url=String(db.getUrl()||'').replace(/\/$/,'')+'/functions/v1/gemini-proxy';var response;try{response=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+session.access_token,'apikey':String(typeof db.getKey==='function'?db.getKey():(db.anonKey||db.anon_key||''))},body:JSON.stringify(body)});}catch(error){return {available:false,error:error};}if(response.status===404||response.status===405||response.status===501)return {available:false};var data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||data.message||('Gemini Proxy HTTP '+response.status));var textValue=String(data.text||data.output||((data.candidates&&data.candidates[0]&&data.candidates[0].content&&data.candidates[0].content.parts||[]).map(x=>x.text||'').join(''))||'').trim();if(!textValue)throw new Error('Gemini Proxy trả về nội dung rỗng.');return {available:true,text:textValue,model:data.model||this.getModel()};},
    async _request({contents,systemPrompt='',temperature=0.7,maxTokens=2048}){var model=this.getModel(),limit=model==='gemini-4-hydrogen'?Math.max(32768,Math.min(65536,Number(maxTokens)||32768)):Math.max(1,Math.min(8192,Number(maxTokens)||2048));var generationConfig={maxOutputTokens:limit};if(model==='gemini-4-hydrogen')generationConfig.thinkingConfig={thinkingLevel:'LOW'};var body={model:model,contents:contents,generationConfig:generationConfig};if(systemPrompt)body.systemInstruction={parts:[{text:String(systemPrompt)}]};var proxied=await this._proxy(body);if(proxied.available)return proxied.text;var key=this.getApiKey();if(!key){var session=await this._session();if(session)throw new Error('Gemini Proxy chưa được triển khai hoặc không truy cập được.');throw new Error('Chưa có AI Router khả dụng hoặc khóa Gemini cá nhân.');}var url=`${this.ENDPOINT}/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`;var directBody={contents:contents,generationConfig:generationConfig};if(systemPrompt)directBody.systemInstruction={parts:[{text:String(systemPrompt)}]};var res=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(directBody)});var data=await res.json().catch(()=>({}));if(!res.ok)throw new Error(data.error&&data.error.message||`Gemini HTTP ${res.status}`);return (data?.candidates?.[0]?.content?.parts||[]).map(p=>p.text||'').join('').trim();},
    hasKey(){var db=this._db();return !!this.getApiKey()||!!(db&&db.authUser&&db.authUser.id);},
    async generate({prompt,systemPrompt='',temperature=0.7,maxTokens=2048}){return this._request({contents:[{role:'user',parts:[{text:String(prompt||'')}]}],systemPrompt,temperature,maxTokens});},
    async chat({history=[],userMessage,systemPrompt='',temperature=0.75}){var contents=(Array.isArray(history)?history:[]).filter(h=>h&&typeof h.text==='string').map(h=>({role:h.role==='assistant'||h.role==='model'?'model':'user',parts:[{text:h.text}]}));contents.push({role:'user',parts:[{text:String(userMessage||'')} ]});return this._request({contents,systemPrompt,temperature,maxTokens:2500});}
};
try { window.GeminiAI = GeminiAI; } catch (_) {}
const AIChatState = { history: [] };
const CHATBOT_SYSTEM_PROMPT = `Bạn là trợ lý giáo viên Vật lí THPT của trường THCS & THPT Vĩnh Hòa. Phong cách: chính xác, thân thiện, khoa học và sư phạm. Khi giải bài: tóm tắt dữ kiện, xác định đại lượng cần tìm, đổi về đơn vị SI, chọn định luật/công thức phù hợp, trình bày phép biến đổi, thay số, ghi đơn vị và kết luận. Không tự bịa dữ kiện; nếu đề thiếu thông tin hãy chỉ rõ. Giải thích bản chất hiện tượng, nêu giả thiết và kiểm tra tính hợp lí của kết quả. Không làm hộ bài kiểm tra đang diễn ra; hãy gợi mở để học sinh tự tư duy. Trả lời Markdown có cấu trúc, xưng Cô và gọi học sinh là em.`;
async function geminiScoreRubric({topic, answerKey, rubricGuide, essay, rubric}) {
    const sys = `Bạn là giáo viên Vật lí THPT có kinh nghiệm chấm lời giải. NHIỆM VỤ: Đánh giá bài làm theo đáp án và hướng dẫn chấm của giáo viên. Chú ý tóm tắt dữ kiện, chọn định luật, lập công thức, biến đổi, thay số, phép tính, đơn vị SI, chiều/dấu và kết luận. Chỉ cho điểm phần học sinh thể hiện; không tự thêm dữ kiện hoặc tự suy diễn đáp án ngoài hướng dẫn chấm.
Trả về DUY NHẤT object JSON: {"totalScore":number,"criteria":[{"name":"","score":0,"max":4,"comment":"","matchedAnswer":"yes|partial|no"}],"strengths":[],"improvements":[],"overallFeedback":"","matchWithAnswer":number}`;
    const user = `ĐỀ BÀI: ${topic}\n\n📌 ĐÁP ÁN MẪU / TIÊU CHÍ CỦA GV:\n"""\n${answerKey || '(GV chưa cung cấp đáp án)'}\n"""\n\n📌 HƯỚNG DẪN CHẤM CHI TIẾT:\n"""\n${rubricGuide || '(Chưa có)'}\n"""\n\n📌 RUBRIC 8 TIÊU CHÍ:\n${JSON.stringify(rubric)}\n\n📌 BÀI LÀM HS:\n"""\n${essay}\n"""\n\nHãy chấm THEO ĐÁP ÁN TRÊN. Trả về JSON.`;
    const raw = await GeminiAI.generate({prompt:user,systemPrompt:sys,temperature:0.3,maxTokens:3000,task:'grading'});
    const cleaned = raw.replace(/^```json\s*/i,'').replace(/^```\s*/,'').replace(/```\s*$/i,'').trim();
    try{return JSON.parse(cleaned);}catch(e){const m=cleaned.match(/\{[\s\S]*\}/);if(m)return JSON.parse(m[0]);throw new Error('AI trả về không đúng JSON');}
}
function refreshGeminiUI(){ const inp=document.getElementById('geminiApiKeyInput'),mdl=document.getElementById('geminiModelInput'),st=document.getElementById('geminiStatus'); if(inp)inp.value=GeminiAI.getApiKey(); if(mdl)mdl.value=GeminiAI.getModel(); if(st){ if(GeminiAI.hasKey())st.innerHTML=`<span class="text-emerald-700 font-bold"><i class="fa-solid fa-check-circle"></i> Sẵn sàng • ${escapeHtml(GeminiAI.getModel())}</span>`; else st.innerHTML=`<span class="text-amber-700 font-bold"><i class="fa-solid fa-triangle-exclamation"></i> Chưa có Key</span>`; } }
function saveGeminiConfig(){ const k=document.getElementById('geminiApiKeyInput')?.value||''; const m=document.getElementById('geminiModelInput')?.value||''; GeminiAI.setApiKey(k); GeminiAI.setModel(m); refreshGeminiUI(); showToast(k?'Đã lưu Gemini Key!':'Đã xoá Key',k?'success':'error'); }
async function testGeminiConfig(){ const st=document.getElementById('geminiStatus'); st.innerHTML='<span class="text-cyan-700"><i class="fa-solid fa-circle-notch fa-spin"></i> Đang test...</span>'; try{ const r=await GeminiAI.generate({prompt:'Trả lời đúng 1 từ: OK',temperature:0,maxTokens:5}); st.innerHTML=`<span class="text-emerald-700 font-bold"><i class="fa-solid fa-check-circle"></i> OK! "${escapeHtml(r.substring(0,30))}"</span>`; SoundEngine.play('success'); }catch(e){ st.innerHTML=`<span class="text-rose-600 font-bold">${escapeHtml(e.message)}</span>`; SoundEngine.play('error'); } }

/* ========== AUTH HELPERS ========== */
function hvAuthCurrentUser(){return (typeof currentUser!=='undefined'&&currentUser)||window.currentUser||null;}
function isSuperAdmin(){const u=hvAuthCurrentUser();return !!(u&&u.role==='superadmin');}
function isTeacherRole(){const u=hvAuthCurrentUser();return !!(u&&(u.role==='teacher'||u.role==='superadmin'));}
function isStudentRole(){const u=hvAuthCurrentUser();return !!(u&&u.role==='student');}
function isParentRole(){const u=hvAuthCurrentUser();return !!(u&&u.role==='parent');}
function parseTeacherCode(code){code=String(code||'').toLowerCase().trim();if(!code)return{valid:false};if(code===SUPER_ADMIN_CODE)return{valid:true,role:'superadmin',teacherCode:'bogiaoduc'};const m=code.match(/^bogiaoduc(\d+)$/);if(m)return{valid:true,role:'teacher',teacherCode:code};return{valid:false};}
function getTeacherByCode(code){if(!code)return null;const r=getTeacherRegistry();return r[code]||DEFAULT_TEACHERS[code]||null;}
function getTeacherName(code){const t=getTeacherByCode(code);return t?t.name:'Giáo viên';}
function getClassById(id){return classesData.find(c=>c.id===id);}
function getClassByCode(code){return classesData.find(c=>c.code===code);}
function getVisibleClasses(){if(isSuperAdmin())return classesData;if(isTeacherRole())return classesData.filter(c=>c.teacherCode===currentUser.teacherCode);if(isStudentRole()&&currentClassIdForUser)return classesData.filter(c=>c.id===currentClassIdForUser);return[];}
function getVisibleClassIds(){return getVisibleClasses().map(c=>c.id);}
function getClassLabel(id){const c=getClassById(id);if(!c)return'—';return `${c.name} — ${getTeacherName(c.teacherCode)}`;}
function getStudentsByClass(id){return studentsData.filter(s=>s.classId===id);}
function computeTBM(tx1,tx2,tx3,tx4,gk,ck){let s=0,w=0;const add=(v,k)=>{if(v!=null&&!isNaN(v)){s+=v*k;w+=k;}};add(tx1,1);add(tx2,1);add(tx3,1);add(tx4,1);add(gk,2);add(ck,3);if(w===0)return null;return Math.round((s/w)*10)/10;}
function getUniqueClasses(){ const seen={}; return classesData.filter(function(c){ const k=String(c.teacherCode||'')+'|'+String(c.name||'').trim().toLowerCase(); if(seen[k])return false; seen[k]=1; return true; }); }
function getAllTeachers(){ const m={}; const reg=Object.assign({},DEFAULT_TEACHERS,getTeacherRegistry()); getUniqueClasses().forEach(c=>{if(!m[c.teacherCode])m[c.teacherCode]={code:c.teacherCode,name:reg[c.teacherCode]?.name||'GV',classCount:0,studentCount:0};m[c.teacherCode].classCount++;}); Object.keys(reg).forEach(code=>{if(!m[code])m[code]={code,name:reg[code].name,classCount:0,studentCount:0};}); Object.values(m).forEach(t=>{const ids=classesData.filter(c=>c.teacherCode===t.code).map(c=>c.id);t.studentCount=studentsData.filter(s=>ids.includes(s.classId)).length;}); if(isSuperAdmin())return Object.values(m); if(isTeacherRole())return Object.values(m).filter(t=>t.code===currentUser.teacherCode); return[]; }

/* ========== SINH TÀI KHOẢN HS ========== */
function generateStudentAccount(sid, name, classId, tc, extraTaken, skipExisting) {
    const cls = getClassById(classId);
    const className = cls ? removeDiacritics(String(cls.name||'')).replace(/[^A-Za-z0-9]/g,'') : 'Lop';
    const parts = (name||'').trim().split(/\s+/).filter(Boolean);
    const clean = function(p){ return removeDiacritics(p).replace(/[^A-Za-z0-9]/g,''); };
    const cap = function(p){ const c = clean(p); return c ? c.charAt(0).toUpperCase() + c.slice(1).toLowerCase() : ''; };
    const last = parts[parts.length-1] || 'HS';
    const lastSlug = clean(last).toLowerCase() || 'hs';
    const middle = parts.length > 2 ? parts.slice(1,-1) : [];
    const midLast = middle.length ? clean(middle[middle.length-1]).toLowerCase() : '';
    const midAll = middle.map(function(p){ return clean(p).toLowerCase(); }).join('');
    const hoInit = parts.length > 1 ? clean(parts[0]).toLowerCase().charAt(0) : '';
    const taken = new Set(skipExisting ? [] : getStudentAccounts().map(function(a){ return String(a.email||'').toLowerCase(); }));
    (extraTaken||[]).forEach(function(e){ taken.add(String(e||'').toLowerCase()); });
    const cands = [lastSlug, midLast+lastSlug, midAll+lastSlug, hoInit+midAll+lastSlug].filter(function(x,i,arr){ return x && arr.indexOf(x)===i; });
    let local = cands.find(function(c){ return !taken.has(c+'@edu.vn'); });
    if (!local) { const base = cands[cands.length-1]; let n = 2; while (taken.has(base+n+'@edu.vn')) n++; local = base+n; }
    const given = parts.length > 1 ? parts.slice(1) : parts;
    const pass = (given.map(cap).join('') + className).replace(/[^A-Za-z0-9]/g,'') || randPass(8);
    const pc = 'PH-' + String(sid).replace(/[^A-Z0-9]/gi,'').toUpperCase().slice(0,6) + '-' + randCode(4);
    return { studentId: sid, classId, teacherCode: tc, email: local + '@edu.vn', password: pass, parentCode: pc, parentPassword: randPass(6) };
}
async function normalizeClassAccounts(cidArg){
    if(!isTeacherRole()){showToast('Chỉ giáo viên','error');return;}
    const cid=cidArg||document.getElementById('exportClassSelect')?.value||'ALL';
    if(!cid||cid==='ALL'){showToast('Hãy chọn một lớp cụ thể','error');return;}
    if(!getVisibleClassIds().includes(cid)){showToast('Bạn không có quyền với lớp này','error');return;}
    const studs=studentsData.filter(function(s){return s.classId===cid;});
    if(!studs.length){showToast('Lớp chưa có học sinh','info');return;}
    showConfirm('Chuẩn hóa tài khoản lớp này?','Email và mật khẩu của '+studs.length+' học sinh sẽ được tạo lại theo quy tắc: email theo tên (vd thanhdat@edu.vn), mật khẩu dạng ThanhDat12B. Học sinh phải dùng thông tin mới — hãy xuất lại file gửi các em.',async function(){
        const old=getStudentAccounts();const other=old.filter(function(a){return a.classId!==cid;}).map(function(a){return String(a.email||'').toLowerCase();});
        const last=function(n){const p=String(n||'').trim().split(/\s+/);return p[p.length-1]||'';};
        const ordered=studs.slice().sort(function(a,b){return last(a.name).localeCompare(last(b.name),'vi')||a.name.localeCompare(b.name,'vi');});
        const tc=(getClassById(cid)||{}).teacherCode||'';const used=other.slice();const fresh=[];
        ordered.forEach(function(st){
            const prev=old.find(function(a){return a.studentId===st.id&&a.classId===cid;});
            const a=generateStudentAccount(st.id,st.name,cid,tc,used,true);used.push(a.email);
            if(prev){a.parentCode=prev.parentCode||a.parentCode;a.parentPassword=prev.parentPassword||a.parentPassword;}
            fresh.push(a);
        });
        const ok=await SupabaseDB.commit(async function(){
            await SupabaseDB.upsertAccounts(fresh.map(function(a){return Object.assign({},a,{email:'tmp'+Math.random().toString(36).slice(2,9)+'@tmp.edu.vn'});}));
            await SupabaseDB.upsertAccounts(fresh);
        });
        if(!ok)return;
        const keep=old.filter(function(a){return a.classId!==cid;});saveStudentAccounts(keep.concat(fresh));
        const pc=getParentCodes();Object.keys(pc).forEach(function(k){if(pc[k].classId===cid)delete pc[k];});fresh.forEach(function(a){pc[a.parentCode]={studentId:a.studentId,classId:a.classId,password:a.parentPassword};});saveParentCodes(pc);
        saveLocalData();try{renderStudentTable();}catch(_){}try{renderExportAccounts();}catch(_){}
        showToast('Đã chuẩn hóa '+fresh.length+' tài khoản — hãy xuất lại file gửi học sinh','success');
    });
}

/* ========== PORTAL HS ========== */
function showPortalLink(){ showPortalPage(); }
function showPortalPage(){ showCommunityPage(); }
function showAccountPortal(){
    document.getElementById('landingPage').style.display='none';
    document.getElementById('appShell').classList.add('hidden');
    document.getElementById('appShell').classList.remove('flex');
    const pp = document.getElementById('portalPage');
    pp.classList.remove('hidden');
    pp.style.display='flex';
    portalReset();
}
function portalReset(){
    document.getElementById('portalStep1').classList.remove('hidden');
    document.getElementById('portalStep2').classList.add('hidden');
    document.getElementById('portalStep3').classList.add('hidden');
    document.getElementById('portalErr').innerText='';
    document.getElementById('portalClassCode').value='';
}
function portalExit(){
    document.getElementById('portalPage').style.display='none';
    document.getElementById('portalPage').classList.add('hidden');
    showCommunityPage();
}
function portalLookup(){
    const code = (document.getElementById('portalClassCode').value||'').trim().toUpperCase();
    const err = document.getElementById('portalErr');
    if (!code) { err.innerText = '⚠️ Nhập mã lớp!'; return; }
    const cls = getClassByCode(code);
    if (!cls) { err.innerText = '❌ Không tìm thấy lớp với mã này!'; SoundEngine.play('error'); return; }
    err.innerText = '';
    document.getElementById('portalStep1').classList.add('hidden');
    document.getElementById('portalStep2').classList.remove('hidden');
    document.getElementById('portalClassName').innerText = cls.name + ' — ' + getTeacherName(cls.teacherCode);
    const students = getStudentsByClass(cls.id);
    const accounts = getStudentAccounts();
    const takenBy = {};
    try { const map = JSON.parse(safeGetItem('hv_portal_taken')||'{}'); Object.assign(takenBy, map); } catch(e){}
    const takenList = takenBy[cls.id] || [];
    const list = document.getElementById('portalStudentList');
    if (!students.length) { list.innerHTML = '<p style="color:rgba(255,255,255,.5); font-size:12px; text-align:center; padding:20px;">Lớp chưa có học sinh.</p>'; return; }
    list.innerHTML = students.map(s => {
        const acc = accounts.find(a => a.studentId===s.id && a.classId===cls.id);
        const isTaken = takenList.includes(s.id);
        const canTake = acc && !isTaken;
        return `<button class="portal-student-btn ${isTaken?'chosen':''}" onclick="${canTake?`portalChoose('${cls.id}','${s.id}')`:''}" ${canTake?'':'disabled'}>
            <div style="display:flex; justify-content:space-between; align-items:center; gap:12px;">
                <div style="display:flex; align-items:center; gap:10px;">
                    <div style="width:32px; height:32px; border-radius:50%; background:linear-gradient(135deg,#0891b2,#059669); display:flex; align-items:center; justify-content:center; font-size:12px; font-weight:900;">${(s.name||'').split(' ').map(n=>n[0]).slice(-2).join('').toUpperCase()}</div>
                    <div style="text-align:left;">
                        <div style="font-size:13px; font-weight:800;">${escapeHtml(s.name)}</div>
                        <div style="font-size:10px; color:rgba(255,255,255,.5); font-family:monospace;">${s.id}</div>
                    </div>
                </div>
                ${isTaken?'<span style="font-size:10px; color:#10b981; font-weight:900;">✓ Đã lấy</span>':(acc?'<span style="font-size:10px; color:#fbbf24; font-weight:900;">Còn trống</span>':'<span style="font-size:10px; color:#f87171;">Chưa có TK</span>')}
            </div>
        </button>`;
    }).join('');
}
function portalChoose(classId, studentId) {
    const cls = getClassById(classId);
    const stu = studentsData.find(s => s.id===studentId && s.classId===classId);
    const acc = getStudentAccounts().find(a => a.studentId===studentId && a.classId===classId);
    if (!cls || !stu || !acc) { showToast('Lỗi dữ liệu!','error'); return; }
    let takenBy = {};
    try { takenBy = JSON.parse(safeGetItem('hv_portal_taken')||'{}'); } catch(e){}
    if (!takenBy[classId]) takenBy[classId] = [];
    if (takenBy[classId].includes(studentId)) { showToast('Tài khoản này đã bị lấy!','error'); return; }
    takenBy[classId].push(studentId);
    safeSetItem('hv_portal_taken', JSON.stringify(takenBy));
    document.getElementById('portalStep2').classList.add('hidden');
    document.getElementById('portalStep3').classList.remove('hidden');
    document.getElementById('portalStudentName').innerText = stu.name;
    document.getElementById('portalEmail').innerText = acc.email;
    document.getElementById('portalPass').innerText = acc.password;
    document.getElementById('portalClassCodeShow').innerText = cls.code;
    SoundEngine.play('achievement');
    if (window.confetti) confetti({particleCount:80,spread:80,origin:{y:.7}});
    broadcastRT('portal_taken', {classId, studentId});
}
function portalGoLogin(){
    const email=document.getElementById('portalEmail').innerText;
    const clsCode=document.getElementById('portalClassCodeShow').innerText;
    try{showLanding();}catch(_){const pp=document.getElementById('portalPage');if(pp){pp.style.display='none';pp.classList.add('hidden');}}
    showAuth('login');
    setTimeout(()=>{
        const e=document.getElementById('loginEmail');if(e)e.value=email;
        window.__hvPortalLoginCode=String(clsCode||'');
        const p=document.getElementById('loginPassword');if(p)p.focus();
    },220);
}

/* ========== AUTH FLOW · CREDENTIALS FIRST 5.5 ========== */
function hvAuthSetPanel(id,show){const el=document.getElementById(id);if(el)el.classList.toggle('hidden',!show);}
function hvAuthReset(){
    window.__hvLoginRole='';window.__hvRegisterRole='';window.__hvPendingLoginRole='';window.__hvPendingLoginCode='';window.__hvPortalLoginCode='';
    ['loginRoleStage','loginRoleCodeStage','loginRoleCodeWrap','registerStudentPanel','registerTeacherPanel'].forEach(id=>hvAuthSetPanel(id,false));
    hvAuthSetPanel('loginCredentialsStage',true);hvAuthSetPanel('registerRoleStage',true);
    const code=document.getElementById('loginRoleCode');if(code)code.value='';
    const loginEmail=document.getElementById('loginEmail'),loginPassword=document.getElementById('loginPassword');if(loginEmail){try{loginEmail.value=localStorage.getItem('lastStudentUsername')||'';}catch(_){loginEmail.value='';}}if(loginPassword)loginPassword.value='';
    document.querySelectorAll('[data-login-role],[data-register-role]').forEach(el=>{el.classList.remove('selected');el.setAttribute('aria-pressed','false');});
    const regCode=document.getElementById('regTeacherCode');if(regCode)regCode.value='';
    const studentCode=document.getElementById('regStudentClassCode');if(studentCode)studentCode.value='';
}
function showAuth(tab){
    const a=document.getElementById('authOverlay');if(!a)return;
    a.classList.remove('hidden');a.style.display='flex';a.setAttribute('aria-hidden','false');
    hvAuthReset();switchAuthTab(tab||'login');
    try{if(typeof gsap!=='undefined')gsap.fromTo(a,{opacity:0},{opacity:1,duration:.24,ease:'power2.out'});}catch(e){}
    document.body.classList.add('hv-auth-open');
}
function hideAuth(){
    const a=document.getElementById('authOverlay');if(!a)return;
    const finish=()=>{a.classList.add('hidden');a.style.display='';a.setAttribute('aria-hidden','true');document.body.classList.remove('hv-auth-open');};
    try{if(typeof gsap!=='undefined')gsap.to(a,{opacity:0,duration:.18,ease:'power2.out',onComplete:finish});else finish();}catch(e){finish();}
}
function switchAuthTab(tab){
    const tabs={login:'authTabLoginBtn',register:'authTabRegisterBtn',parent:'authTabParentBtn'};
    Object.entries(tabs).forEach(([key,id])=>{const el=document.getElementById(id);if(el){el.classList.toggle('active',key===tab);el.setAttribute('aria-pressed',key===tab?'true':'false');}});
    ['loginForm','registerForm','parentForm'].forEach(id=>hvAuthSetPanel(id,false));
    const fid={login:'loginForm',register:'registerForm',parent:'parentForm'}[tab]||'loginForm';hvAuthSetPanel(fid,true);
    const title=document.getElementById('authMainTitle'),sub=document.getElementById('authMainSubtitle');
    const copy={login:['Chào mừng trở lại','Nhập tài khoản và mật khẩu. Sau đó chọn Học sinh hoặc Giáo viên để xác minh.'],register:['Bắt đầu hành trình','Chọn cách tham gia phù hợp: nhận tài khoản học sinh hoặc đăng ký giáo viên.'],parent:['Cổng phụ huynh','Theo dõi hành trình học tập của con.']}[tab]||['Chào mừng',''];
    if(title)title.textContent=copy[0];if(sub)sub.textContent=copy[1];
    if(tab==='login'){
        hvAuthSetPanel('loginCredentialsStage',true);hvAuthSetPanel('loginRoleStage',false);hvAuthSetPanel('loginRoleCodeStage',false);window.__hvLoginRole='';
    }
    if(tab==='register'){
        // Student registration is the default and only self-service registration path.
        // Teacher access remains an authenticated login flow, not a public sign-up role.
        hvAuthSetPanel('registerRoleStage',false);
        hvAuthSetPanel('registerStudentPanel',true);
        hvAuthSetPanel('registerTeacherPanel',false);
        window.__hvRegisterRole='student';
        const username=document.getElementById('regStudentUsername');
        if(username)setTimeout(()=>username.focus(),40);
    }
}
function hvProceedToLoginRoles(skipValidation){
    const email=document.getElementById('loginEmail'),pass=document.getElementById('loginPassword');
    if(!skipValidation){
        if(email&&!email.reportValidity())return;
        if(pass&&!pass.value){pass.focus();pass.setCustomValidity('Vui lòng nhập mật khẩu.');pass.reportValidity();pass.setCustomValidity('');return;}
    }
    hvAuthSetPanel('loginCredentialsStage',false);hvAuthSetPanel('loginRoleStage',true);hvAuthSetPanel('loginRoleCodeStage',false);
    window.__hvLoginRole='';
    document.querySelectorAll('[data-login-role]').forEach(el=>{el.classList.remove('selected');el.setAttribute('aria-pressed','false');});
}
function hvAdvanceLoginRole(){hvProceedToLoginRoles(false);}
function hvBackToLoginCredentials(){
    hvAuthSetPanel('loginRoleStage',false);hvAuthSetPanel('loginRoleCodeStage',false);hvAuthSetPanel('loginCredentialsStage',true);
    window.__hvLoginRole='';const code=document.getElementById('loginRoleCode');if(code)code.value='';
    document.querySelectorAll('[data-login-role]').forEach(el=>{el.classList.remove('selected');el.setAttribute('aria-pressed','false');});
    const email=document.getElementById('loginEmail');if(email)setTimeout(()=>email.focus(),40);
}
function hvBackLoginCredentials(){
    hvAuthSetPanel('loginRoleCodeStage',false);hvAuthSetPanel('loginRoleStage',true);window.__hvLoginRole='';
    document.querySelectorAll('[data-login-role]').forEach(el=>{el.classList.remove('selected');el.setAttribute('aria-pressed','false');});
    const code=document.getElementById('loginRoleCode');if(code)code.value='';
}
function hvChooseLoginRole(role){
    if(role!=='student'&&role!=='teacher')return;window.__hvLoginRole=role;
    document.querySelectorAll('[data-login-role]').forEach(el=>{el.classList.toggle('selected',el.dataset.loginRole===role);el.setAttribute('aria-pressed',el.dataset.loginRole===role?'true':'false');});
    const label=document.getElementById('loginRoleCodeLabel'),hint=document.getElementById('loginRoleCodeHint'),icon=document.getElementById('loginRoleCodeIcon'),input=document.getElementById('loginRoleCode');
    if(label)label.textContent=role==='student'?'MÃ LỚP CỦA BẠN':'MÃ GIÁO VIÊN';
    if(hint)hint.textContent=role==='student'?'Nhập mã lớp do giáo viên cung cấp để xác minh tài khoản học sinh.':'Nhập mã giáo viên đã được nhà trường/Tổ trưởng cấp.';
    if(icon)icon.className=role==='student'?'fa-solid fa-school':'fa-solid fa-id-badge';
    if(input){input.value=role==='student'?String(window.__hvPortalLoginCode||''):'';input.placeholder=role==='student'?'LOP-10A1-XXXX':'Mã giáo viên';input.autocapitalize='characters';}
    window.__hvPortalLoginCode='';
    const heading=document.getElementById('loginCredentialHeading'),subtitle=document.getElementById('loginCredentialSubtitle');
    if(heading)heading.textContent=role==='student'?'Xác minh học sinh':'Xác minh giáo viên';
    if(subtitle)subtitle.textContent=role==='student'?'Tài khoản và mật khẩu đã nhập sẽ được xác minh cùng mã lớp.':'Tài khoản và mật khẩu đã nhập sẽ được xác minh cùng mã giáo viên.';
    hvAuthSetPanel('loginCredentialsStage',false);hvAuthSetPanel('loginRoleStage',false);hvAuthSetPanel('loginRoleCodeStage',true);hvAuthSetPanel('loginRoleCodeWrap',true);
    if(input)setTimeout(()=>input.focus(),40);
}
function hvChooseRegisterRole(role){
    if(role!=='student'&&role!=='teacher')return;window.__hvRegisterRole=role;
    document.querySelectorAll('[data-register-role]').forEach(el=>{el.classList.toggle('selected',el.dataset.registerRole===role);el.setAttribute('aria-pressed',el.dataset.registerRole===role?'true':'false');});
    hvAuthSetPanel('registerRoleStage',false);
    if(role==='student'){
        hvAuthSetPanel('registerStudentPanel',true);hvAuthSetPanel('registerTeacherPanel',false);
        const code=document.getElementById('regStudentClassCode');if(code)setTimeout(()=>code.focus(),40);
    }else{
        hvAuthSetPanel('registerStudentPanel',false);hvAuthSetPanel('registerTeacherPanel',true);
        const name=document.getElementById('regName');if(name)setTimeout(()=>name.focus(),40);
    }
}
function hvBackRegisterRoles(){
    window.__hvRegisterRole='';hvAuthSetPanel('registerStudentPanel',false);hvAuthSetPanel('registerTeacherPanel',false);hvAuthSetPanel('registerRoleStage',true);
    document.querySelectorAll('[data-register-role]').forEach(el=>{el.classList.remove('selected');el.setAttribute('aria-pressed','false');});
}
function hvStartStudentPortal(){
    if(window.__hvRegisterRole!=='student'){showToast('Hãy chọn vai trò Học sinh trước.','error');return;}
    const code=String((document.getElementById('regStudentClassCode')||{}).value||'').trim().toUpperCase();
    if(!code){showToast('Vui lòng nhập mã lớp.','error');return;}
    hideAuth();showAccountPortal();
    setTimeout(()=>{const input=document.getElementById('portalClassCode');if(input)input.value=code;try{portalLookup();}catch(e){showToast('Không tra cứu được lớp: '+(e.message||e),'error');}},90);
}

/* ========== OVERLAY LOADING & DẤU TÍCH ĐĂNG NHẬP THÀNH CÔNG ========== */
const hvAuthOverlay = (function(){
    let el = null, hideTimer = null;
    function ensure(){
        if (!document.getElementById('hvAuthOverlayStyle')) {
            const st = document.createElement('style');
            st.id = 'hvAuthOverlayStyle';
            st.textContent = `
                #hvAuthOverlay{position:fixed;inset:0;z-index:2147483600;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(15,23,42,.56);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);opacity:0;pointer-events:none;transition:opacity .22s ease}
                #hvAuthOverlay.is-open{opacity:1;pointer-events:auto}
                .hv-auth-ov-card{width:min(320px,90vw);padding:28px 24px 24px;border-radius:22px;background:#ffffff;color:#0f172a;text-align:center;box-shadow:0 24px 60px rgba(2,6,23,.32);transform:scale(.94);transition:transform .24s cubic-bezier(.22,1,.36,1)}
                #hvAuthOverlay.is-open .hv-auth-ov-card{transform:scale(1)}
                html[data-theme="dark"] .hv-auth-ov-card{background:#0f172a;color:#f1f5f9;border:1px solid rgba(148,163,184,.2)}
                .hv-auth-ov-icon{width:58px;height:58px;margin:0 auto 14px;display:flex;align-items:center;justify-content:center;position:relative}
                .hv-auth-ov-spinner{width:50px;height:50px;border-radius:50%;border:4px solid rgba(13,148,136,.18);border-top-color:#0d9488;animation:hvAuthSpin .75s linear infinite}
                .hv-auth-ov-check{width:54px;height:54px;border-radius:50%;background:linear-gradient(135deg,#10b981,#0d9488);display:flex;align-items:center;justify-content:center;box-shadow:0 10px 24px rgba(16,185,129,.35);animation:hvAuthPop .34s cubic-bezier(.22,1.28,.36,1) forwards}
                .hv-auth-ov-check svg{width:30px;height:30px;stroke:#fff;stroke-width:3.2;stroke-linecap:round;stroke-linejoin:round;fill:none}
                .hv-auth-ov-check path{stroke-dasharray:42;stroke-dashoffset:42;animation:hvAuthDraw .32s .08s ease-out forwards}
                .hv-auth-ov-title{font-size:16px;font-weight:800;line-height:1.35;margin:0}
                .hv-auth-ov-sub{font-size:12.5px;opacity:.72;margin:6px 0 0;line-height:1.4}
                @keyframes hvAuthSpin{to{transform:rotate(360deg)}}
                @keyframes hvAuthPop{0%{transform:scale(.55);opacity:0}100%{transform:scale(1);opacity:1}}
                @keyframes hvAuthDraw{to{stroke-dashoffset:0}}
            `;
            document.head.appendChild(st);
        }
        if (!el || !document.body.contains(el)) {
            el = document.createElement('div');
            el.id = 'hvAuthOverlay';
            el.setAttribute('role', 'status');
            el.setAttribute('aria-live', 'polite');
            el.innerHTML = '<div class="hv-auth-ov-card"><div class="hv-auth-ov-icon"></div><p class="hv-auth-ov-title"></p><p class="hv-auth-ov-sub"></p></div>';
            document.body.appendChild(el);
        }
        return el;
    }
    function loading(title, sub){
        clearTimeout(hideTimer);
        const box = ensure();
        box.querySelector('.hv-auth-ov-icon').innerHTML = '<div class="hv-auth-ov-spinner"></div>';
        box.querySelector('.hv-auth-ov-title').textContent = title || 'Đang đăng nhập...';
        const s = box.querySelector('.hv-auth-ov-sub');
        s.textContent = sub || 'Vui lòng chờ trong giây lát';
        s.style.display = sub === '' ? 'none' : 'block';
        requestAnimationFrame(() => box.classList.add('is-open'));
    }
    function success(title, sub, done){
        clearTimeout(hideTimer);
        const box = ensure();
        box.querySelector('.hv-auth-ov-icon').innerHTML = '<div class="hv-auth-ov-check"><svg viewBox="0 0 24 24"><path d="M5 13l4 4L19 7"/></svg></div>';
        box.querySelector('.hv-auth-ov-title').textContent = title || 'Đăng nhập thành công';
        const s = box.querySelector('.hv-auth-ov-sub');
        s.textContent = sub || '';
        s.style.display = sub ? 'block' : 'none';
        box.classList.add('is-open');
        try { if (typeof SoundEngine !== 'undefined' && SoundEngine.play) SoundEngine.play('success'); } catch(_){}
        hideTimer = setTimeout(() => {
            if (typeof done === 'function') { try { done(); } catch(_){} }
            box.classList.remove('is-open');
        }, 820);
    }
    function hide(){
        clearTimeout(hideTimer);
        if (el) el.classList.remove('is-open');
    }
    return { loading, success, hide };
})();
window.hvAuthOverlay = hvAuthOverlay;

function showApp(){try{SupabaseDB.startRealtime();}catch(_){}try{if(!SupabaseDB._full)SupabaseDB.syncFromCloud().then(function(){try{SupabaseDB.renderAll();}catch(_){}});}catch(_){}const landing=document.getElementById('landingPage');if(landing)landing.style.display='none';const portal=document.getElementById('portalPage');if(portal)portal.style.display='none';const s=document.getElementById('appShell');if(!s)return;s.classList.remove('hidden');s.classList.add('flex');try{if(typeof gsap!=='undefined')gsap.fromTo(s,{opacity:0,y:8},{opacity:1,y:0,duration:.28,ease:'power2.out'});}catch(e){}}
function showLanding(){try{hideCommunity();}catch(_){}const landing=document.getElementById('landingPage');if(landing)landing.style.display='block';const portal=document.getElementById('portalPage');if(portal)portal.style.display='none';const s=document.getElementById('appShell');if(s){s.classList.add('hidden');s.classList.remove('flex');}window.scrollTo({top:0,behavior:'smooth'});}

async function handleLogin(e){
    e.preventDefault();
    if(!window.__hvLoginRole){
        const credentialStage=document.getElementById('loginCredentialsStage');
        if(credentialStage&&!credentialStage.classList.contains('hidden')){hvProceedToLoginRoles(false);return;}
        showToast('Hãy chọn Học sinh hoặc Giáo viên trước.','error');return;
    }
    const email=String(document.getElementById('loginEmail').value||'').trim();
    const pass=document.getElementById('loginPassword').value;
    const codeInput=document.getElementById('loginRoleCode');
    const rawCode=String(codeInput&&codeInput.value||'').trim();
    if(!email||!pass){showToast('Vui lòng nhập email và mật khẩu.','error');return;}
    if(!rawCode){if(codeInput){codeInput.focus();codeInput.setCustomValidity('Vui lòng nhập mã theo vai trò đã chọn.');codeInput.reportValidity();codeInput.setCustomValidity('');}showToast(window.__hvLoginRole==='student'?'Vui lòng nhập mã lớp.':'Vui lòng nhập mã giáo viên.','error');return;}
    const role=window.__hvLoginRole;
    const tcode=role==='teacher'?rawCode:'';
    const ccode=role==='student'?hvCleanCred(rawCode).replace(/\s+/g,'').toUpperCase():'';
    // Học sinh: dùng mã lớp cùng email/mật khẩu qua RPC an toàn.
    if(role==='student'){
        if(!SupabaseDB.online){SoundEngine.play('error');showToast('Cần kết nối Supabase để xác thực tài khoản học sinh.','error');return;}
        hvAuthOverlay.loading('Đang đăng nhập...');
        try{
            let row=null,lastErr=null,usedEmail=email;
            for(const cand of hvCredCandidates(email,pass)){
                const r=await SupabaseDB.client.rpc('hv_student_login',{p_class_code:ccode,p_email:cand.e,p_password:cand.p});
                if(r.error){lastErr=r.error;continue;}
                if(r.data&&r.data[0]){row=r.data[0];usedEmail=cand.e;break;}
            }
            if(!row){if(lastErr)throw lastErr;throw new Error('Thông tin đăng nhập chưa chính xác. Hãy kiểm tra email, mật khẩu và mã lớp.');}
            currentUser={name:row.student_name,email:usedEmail,role:'student',classId:row.class_id,studentId:row.student_id,sessionToken:row.token,teacherCode:row.teacher_code||''};
            currentClassIdForUser=row.class_id;try{onlineStudents.add(row.student_id);}catch(_){}safeSetItem('hv_session_token',row.token);safeSessionSet('hv_current_user',JSON.stringify(currentUser));
            try{SupabaseDB.startRealtime();}catch(_){}hideAuth();hvAuthOverlay.success('Đăng nhập thành công','Chào '+row.student_name+'!',()=>{showApp();setupNavigationByRole();updateUserUI();});
        }catch(err){hvAuthOverlay.hide();SoundEngine.play('error');showToast(err.message||'Không đăng nhập được.','error');}
        return;
    }
    // Giáo viên/Admin: chỉ yêu cầu mã sau khi đã chọn vai trò.
    const parsed=parseTeacherCode(tcode);
    if(!parsed.valid){SoundEngine.play('error');currentUser=null;showToast('Mã giáo viên không hợp lệ.','error');return;}
    hvAuthOverlay.loading('Đang đăng nhập...');
    let cloudErr='';
    if(SupabaseDB.online){
        const r=await hvSignInRobust(email,pass);
        if(r.ok){
            const profile=r.profile||{},meta=r.user.user_metadata||{};
            let identity=null,identityErr=null;
            // Teacher code in the admin-managed `teachers` row is canonical.
            // This RPC repairs stale profile/Auth metadata after an admin changes the code.
            try{
                const sync=await SupabaseDB.client.rpc('hv_sync_my_teacher_identity');
                if(!sync.error&&sync.data&&sync.data.ok)identity=sync.data;
                else if(sync.error)identityErr=sync.error;
            }catch(err){identityErr=err;}
            // Compatibility fallback for deployments where the additive RPC has not reached PostgREST yet.
            if(!identity){
                try{
                    const tr=await SupabaseDB.client.from('teachers')
                        .select('teacher_code,name,school,auth_user_id')
                        .eq('email',String(r.user.email||email).trim().toLowerCase()).maybeSingle();
                    if(!tr.error&&tr.data){
                        if(tr.data.auth_user_id&&tr.data.auth_user_id!==r.user.id){
                            try{await SupabaseDB.client.auth.signOut({scope:'local'});}catch(_){}
                            currentUser=null;SoundEngine.play('error');
                            hvAuthOverlay.hide();showToast('Hồ sơ giáo viên đang liên kết với tài khoản Cloud khác. Hãy báo quản trị viên kiểm tra.','error');return;
                        }
                        identity={role:'teacher',teacher_code:tr.data.teacher_code,full_name:tr.data.name,school:tr.data.school,source:'teachers'};
                    }
                }catch(_){}
            }
            if(identityErr&&/liên kết với tài khoản Auth khác|liên kết với tài khoản Cloud khác/i.test(String(identityErr.message||identityErr))){
                try{await SupabaseDB.client.auth.signOut({scope:'local'});}catch(_){}
                hvAuthOverlay.hide();currentUser=null;SoundEngine.play('error');showToast(String(identityErr.message||identityErr),'error');return;
            }
            const canonicalRole=String((identity&&identity.role)||profile.role||meta.role||'teacher').toLowerCase();
            const canonicalCode=String((identity&&identity.teacher_code)||profile.teacher_code||meta.teacher_code||'').toLowerCase().trim();
            const canonicalName=(identity&&identity.full_name)||profile.full_name||meta.full_name||email;
            const canonicalSchool=(identity&&identity.school)||profile.school||meta.school||'THCS & THPT Vĩnh Hòa';
            const validRole=parsed.role==='superadmin' ? ['superadmin','admin'].includes(canonicalRole) : canonicalRole==='teacher';
            if(!validRole){hvAuthOverlay.hide();try{await SupabaseDB.client.auth.signOut({scope:'local'});}catch(_){}currentUser=null;SoundEngine.play('error');showToast('Vai trò tài khoản Cloud không khớp với vai trò đã chọn. Hồ sơ hiện ghi: '+canonicalRole+'.','error');return;}
            if(!canonicalCode||canonicalCode!==String(parsed.teacherCode).toLowerCase().trim()){
                try{await SupabaseDB.client.auth.signOut({scope:'local'});}catch(_){}
                currentUser=null;SoundEngine.play('error');
                hvAuthOverlay.hide();showToast('Mã giáo viên chưa khớp mã đang quản lý trên Cloud. Hãy kiểm tra mã trong mục Quản lý giáo viên.','error');return;
            }
            currentUser={name:canonicalName,email:r.user.email,role:parsed.role==='superadmin'?'superadmin':'teacher',teacherCode:canonicalCode,school:canonicalSchool,authId:r.user.id};
            safeSessionSet('hv_current_user',JSON.stringify(currentUser));try{await SupabaseDB.syncFromCloud();}catch(_){}try{SupabaseDB.startRealtime();}catch(_){}hideAuth();
            hvAuthOverlay.success('Đăng nhập thành công','Chào '+currentUser.name+'!',()=>{showApp();setupNavigationByRole();updateUserUI();});return;
        }
        console.warn('Supabase login fallback:',r.error);cloudErr=r.error||'unknown';
    }
    let u=getUsers().find(x=>String(x.email||'').toLowerCase()===email.toLowerCase()&&x.password===pass);
    if(!u)u=DEFAULT_USERS.find(x=>String(x.email||'').toLowerCase()===email.toLowerCase()&&x.password===pass);
    if(!u){hvAuthOverlay.hide();SoundEngine.play('error');showToast(hvCloudErrMsg(cloudErr)||'Email hoặc mật khẩu không đúng.','error');return;}
    currentUser={...u};
    const localRole=String(currentUser.role||'').toLowerCase();
    const localCode=String(currentUser.teacherCode||'').toLowerCase();
    const localRoleAllowed=parsed.role==='superadmin' ? ['superadmin','admin'].includes(localRole) : localRole==='teacher';
    if(!localRoleAllowed||!localCode||localCode!==String(parsed.teacherCode).toLowerCase()){hvAuthOverlay.hide();currentUser=null;SoundEngine.play('error');showToast('Vai trò hoặc mã giáo viên không khớp với hồ sơ tài khoản.','error');return;}
    currentUser.role=parsed.role==='superadmin'?'superadmin':'teacher';currentUser.teacherCode=parsed.teacherCode;
    const teacher=getTeacherByCode(parsed.teacherCode);if(teacher){if(!currentUser.name)currentUser.name=teacher.name;if(!currentUser.school)currentUser.school=teacher.school||'';}
    safeSessionSet('hv_current_user',JSON.stringify(currentUser));
    if(cloudErr&&SupabaseDB.online){try{hvMigrateToast(await hvMigrateLocalTeacher(u,pass,tcode));}catch(_){}}
    if(SupabaseDB.online){try{await SupabaseDB.syncFromCloud();}catch(_){}try{SupabaseDB.startRealtime();}catch(_){}}
    hideAuth();hvAuthOverlay.success('Đăng nhập thành công','Chào '+currentUser.name+'!',()=>{showApp();setupNavigationByRole();updateUserUI();});
}
async function handleRegister(e){
    e.preventDefault();
    if(window.__hvRegisterRole!=='teacher'){showToast('Hãy chọn vai trò Giáo viên để tiếp tục đăng ký.','error');return;}
    const name=String(document.getElementById('regName').value||'').trim();
    const email=String(document.getElementById('regEmail').value||'').trim();
    const password=document.getElementById('regPassword').value;
    const tcode=String(document.getElementById('regTeacherCode').value||'').trim();
    const school=String(document.getElementById('regSchool').value||'').trim()||'THCS & THPT Vĩnh Hòa';
    if(!name||!tcode||!email||!password){showToast('Vui lòng nhập đầy đủ thông tin giáo viên.','error');return;}
    if(password.length<6){showToast('Mật khẩu tối thiểu 6 ký tự.','error');return;}
    const p=parseTeacherCode(tcode);if(!p.valid){showToast('Mã giáo viên không hợp lệ.','error');return;}
    if(p.role==='superadmin'||p.teacherCode===SUPER_ADMIN_CODE){showToast('Mã quản trị không dùng để tự đăng ký. Hãy nhờ quản trị viên tạo hoặc cấp quyền tài khoản.','error');return;}
    hvAuthOverlay.loading('Đang tạo tài khoản...');
    if(SupabaseDB.online){
        const r=await SupabaseDB.signUpTeacher({email,password,name,teacherCode:p.teacherCode,school});
        if(!r.ok){hvAuthOverlay.hide();showToast('Lỗi đăng ký: '+(r.error||''),'error');SoundEngine.play('error');return;}
        const newU={name,email,password,role:p.role,teacherCode:p.teacherCode,school,authId:r.data?.user?.id};
        const users=getUsers();users.push(newU);saveUsers(users);const reg=getTeacherRegistry();reg[p.teacherCode]={name,email,school};saveTeacherRegistry(reg);
        currentUser=newU;safeSessionSet('hv_current_user',JSON.stringify(currentUser));try{await SupabaseDB.syncFromCloud();}catch(_){}hideAuth();
        hvAuthOverlay.success('Đăng ký thành công','Chào '+name+'!',()=>{showApp();setupNavigationByRole();updateUserUI();});return;
    }
    const users=getUsers(),allKnown=[...users,...DEFAULT_USERS];
    if(allKnown.some(x=>String(x.email||'').toLowerCase()===email.toLowerCase())){hvAuthOverlay.hide();showToast('Email này đã được đăng ký. Hãy đăng nhập.','error');SoundEngine.play('error');return;}
    const newU={name,email,password,role:p.role,teacherCode:p.teacherCode,school};users.push(newU);saveUsers(users);
    const reg=getTeacherRegistry();reg[p.teacherCode]={name,email,school};saveTeacherRegistry(reg);currentUser=newU;safeSessionSet('hv_current_user',JSON.stringify(currentUser));hideAuth();broadcastRT('teacher_registered',{email});
    hvAuthOverlay.success('Đăng ký thành công','Chào '+name+'!',()=>{showApp();setupNavigationByRole();updateUserUI();});
}
async function handleParentLogin(e){
    e.preventDefault();
    const code=document.getElementById('parentCode').value.trim().toUpperCase();
    const pass=document.getElementById('parentPassword').value;
    if(!SupabaseDB.online){ showToast('Cần kết nối cloud!','error'); return; }
    hvAuthOverlay.loading('Đang đăng nhập...');
    try{
        const { data, error } = await SupabaseDB.client.rpc('hv_parent_login', {
            p_code: code, p_password: pass
        });
        if(error) throw error;
        const row = data?.[0];
        if(!row) throw new Error('Sai mã PH');
        currentUser = {
            name: 'PH của '+row.child_name, email: 'parent@local',
            role: 'parent', parentCode: code, childId: row.child_id,
            childClassId: row.class_id, sessionToken: row.token
        };
        safeSetItem('hv_session_token', row.token);
        safeSessionSet('hv_current_user', JSON.stringify(currentUser));
        hideAuth();
        hvAuthOverlay.success('Đăng nhập thành công','Xin chào Phụ huynh!',()=>{ showApp(); setupNavigationByRole(); updateUserUI(); });
    }catch(e){ hvAuthOverlay.hide(); showToast(e.message || 'Sai mã','error'); }
}
function handleLogout(){showConfirm('Xác nhận đăng xuất?','Bạn có chắc muốn đăng xuất?',async()=>{try{SupabaseDB.stopPresence();}catch(_){}try{hvReleaseSession();}catch(_){}if(typeof endCall==='function')endCall();if(isStudentRole()&&currentUser){const stu=studentsData.find(s=>s.id===currentUser.studentId);if(stu){onlineStudents.delete(stu.id);saveLocalData();}}try{await SupabaseDB.signOut();}catch(_){}currentUser=null;currentClassIdForUser=null;safeSessionRemove('hv_current_user');showLanding();showToast('Đã đăng xuất!','success');});}
function checkAuth(){const u=safeSessionGet('hv_current_user');if(u){try{currentUser=JSON.parse(u);if(isStudentRole()&&currentUser.classId)currentClassIdForUser=currentUser.classId;hideAuth();showApp();setupNavigationByRole();updateUserUI();return;}catch(e){}}showLanding();}

/* ========== TÊN HIỂN THỊ GIÁO VIÊN — TỰ CẬP NHẬT HỒ SƠ ========== */
function openTeacherNameEditor(){
    if(!isTeacherRole()||!currentUser||!currentUser.teacherCode){showToast('Chức năng này dành cho tài khoản giáo viên.','error');return;}
    const modal=document.getElementById('teacherNameModal');const input=document.getElementById('teacherDisplayNameInput');const status=document.getElementById('teacherNameSaveStatus');
    if(!modal||!input)return;input.value=currentUser.name||'';if(status)status.textContent='Tên hiển thị hiện tại: '+(currentUser.name||'');
    modal.classList.remove('hidden');modal.classList.add('flex');setTimeout(()=>{input.focus();input.select();},60);
}
function closeTeacherNameEditor(){const modal=document.getElementById('teacherNameModal');if(modal){modal.classList.add('hidden');modal.classList.remove('flex');}}
async function saveTeacherDisplayName(e){
    if(e)e.preventDefault();
    if(!isTeacherRole()||!currentUser||!currentUser.teacherCode){showToast('Không có quyền đổi tên giáo viên.','error');return;}
    const input=document.getElementById('teacherDisplayNameInput');const btn=document.getElementById('teacherNameSaveBtn');const status=document.getElementById('teacherNameSaveStatus');
    const name=String(input&&input.value||'').replace(/\s+/g,' ').trim();
    if(name.length<2||name.length>80){showToast('Tên phải có từ 2 đến 80 ký tự.','error');return;}
    if(name===String(currentUser.name||'').trim()){closeTeacherNameEditor();return;}
    const code=currentUser.teacherCode;const email=currentUser.email||'';const school=currentUser.school||'THCS & THPT Vĩnh Hòa';
    if(btn){btn.disabled=true;btn.innerHTML='<i class="fa-solid fa-circle-notch fa-spin mr-1"></i> Đang lưu…';}
    if(status)status.textContent='Đang cập nhật hồ sơ giáo viên…';
    let cloudSaved=false;let cloudWarning='';
    try{
        if(currentUser.authId){
            if(!SupabaseDB.client)SupabaseDB.init();
            if(!SupabaseDB.client||!SupabaseDB.online)throw new Error('Chưa khởi tạo được kết nối Supabase. Hãy kiểm tra Internet rồi thử lại.');
            // Persist the directory record used by class rosters and teacher lists.
            const regBefore=getTeacherRegistry();
            const old=regBefore[code]||{};
            await SupabaseDB.saveTeacherRow({id:old.id,email,name,teacher_code:code,school,auth_user_id:currentUser.authId});
            // Profiles is the canonical name shown at the next sign-in.
            await SupabaseDB.update('profiles',{full_name:name,school},{id:currentUser.authId});
            // Keep Supabase Auth metadata aligned as a fallback if a profile row is absent.
            const authUpdate=await SupabaseDB.client.auth.updateUser({data:{full_name:name,school}});
            if(authUpdate.error)throw authUpdate.error;
            cloudSaved=true;
        }else{
            // Local/demo teacher accounts have no Supabase Auth identity; save clearly as device-local only.
            cloudWarning='Tài khoản này chưa liên kết Supabase Auth; tên mới chỉ lưu trên thiết bị hiện tại.';
        }
        const reg=getTeacherRegistry();reg[code]={...(reg[code]||{}),name,email,school};saveTeacherRegistry(reg);
        currentUser.name=name;currentUser.school=school;
        safeSessionSet('hv_current_user',JSON.stringify(currentUser));
        updateUserUI();
        try{if(typeof renderClasses==='function'&&document.getElementById('tab-classes')&&!document.getElementById('tab-classes').classList.contains('hidden'))renderClasses();}catch(_){}
        try{if(typeof renderTeachersManagement==='function'&&document.getElementById('tab-teachers')&&!document.getElementById('tab-teachers').classList.contains('hidden'))renderTeachersManagement();}catch(_){}
        closeTeacherNameEditor();
        if(cloudSaved){showToast('Đã cập nhật tên giáo viên trên Supabase.','success');try{SupabaseDB.syncFromCloud().then(()=>{try{SupabaseDB.renderAll();}catch(_){}});}catch(_){} }
        else {showToast(cloudWarning,'info');}
    }catch(err){
        console.warn('Teacher display-name update failed',err);
        if(status)status.textContent='Chưa lưu được: '+(err&&err.message?err.message:'Lỗi kết nối');
        showToast('Không thể cập nhật tên trên Cloud: '+(err&&err.message?err.message:'Lỗi không xác định'),'error');
    }finally{
        if(btn){btn.disabled=false;btn.innerHTML='<i class="fa-solid fa-floppy-disk mr-1"></i> Lưu tên';}
    }
}

async function handleSaveSettings(e){e.preventDefault();if(!currentUser)return;const name=document.getElementById('settingsName').value.trim();const email=document.getElementById('settingsEmail').value.trim();const school=document.getElementById('settingsSchool').value.trim();if(currentUser.teacherCode){const reg0=getTeacherRegistry();const ok=await SupabaseDB.commit(async function(){const tid=await SupabaseDB.saveTeacherRow({id:(reg0[currentUser.teacherCode]||{}).id,email,name,teacher_code:currentUser.teacherCode,school});if(currentUser.authId){await SupabaseDB.update('profiles',{full_name:name,school:school},{id:currentUser.authId});}return tid;});if(!ok)return;}currentUser.name=name;currentUser.email=email;currentUser.school=school;if(currentUser.teacherCode){const r=getTeacherRegistry();r[currentUser.teacherCode]={...(r[currentUser.teacherCode]||{}),name,email,school};saveTeacherRegistry(r);}safeSessionSet('hv_current_user',JSON.stringify(currentUser));updateUserUI();showToast('Đã lưu!','success');}

